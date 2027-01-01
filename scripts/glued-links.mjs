#!/usr/bin/env node
/**
 * Glued Links: "according toAcme" and other words that lost their space next to a link.
 *
 * JSX drops the white space around a line break. This source looks right and prints "per theAcme press release":
 *
 *     per the
 *     <a href="https://acme.example">Acme press release</a>
 *
 * The fix is {" "} at the end of the line. Your spell checker reads the source and never sees it; readers and answer
 * engines read the page. The script checks JSX source, and the HTML a page really sends, whatever built it.
 *
 * Usage:
 *   node scripts/glued-links.mjs --dir ./src/app                          JSX and TSX source, and .html files
 *   node scripts/glued-links.mjs --url https://example.com/blog/post      live pages, any site builder
 *   node scripts/glued-links.mjs --sitemap https://example.com/sitemap.xml --sample 30
 *
 * Options:
 *   --dir PATH       Folder to read (.tsx, .jsx, .html).
 *   --url URL        A live page. Repeatable.
 *   --sitemap URL    Read a random sample of its pages.
 *   --sample N       How many (default 20), one a second.
 *   --output FILE    Also write the findings as JSON.
 *
 * Exit codes: 0 none found, 1 error, 2 found.
 */
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { extname, relative } from 'node:path';
import { cli, fail } from '../lib/cli.mjs';
import { walkContentFiles } from './thin-content-detector.mjs';

const UA = 'Mozilla/5.0 (compatible; glued-links/1.0; +https://github.com/TraceCohenTech/ai-seo-playbook)';
const TAG = '(?:a|Link|[A-Z]\\w*Link|strong|b|em|cite)';
const OPEN = new RegExp(`^<${TAG}(?:\\s|>|$)`), CLOSE = new RegExp(`</${TAG}>$`);
/** A lone word ending after a link belongs to the linked word: <a>startup</a>s. */
const SUFFIX = /^(?:s|es|ed|d|ing|'s|’s|n't)\b/;
const plain = (s) => s.replace(/&(?:rsquo|apos|#39|#x27);/g, '’').replace(/&(?:rdquo|quot);/g, '”').replace(/&(?:ldquo|lsquo);/g, '“').replace(/&amp;/g, '&').replace(/&(?:nbsp|#160);/g, ' ');

/** In JSX source: a text line that ends in a word, with the link on the next line, and the reverse. [{ line, before, after }] */
export function gluedInJsx(source) {
  const L = source.replace(/\r\n?/g, '\n').split('\n'), out = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const a = plain(L[i].trim()), b = plain(L[i + 1].trim());
    if (!a || !b || /^(?:\/\/|\*|\/\*|import\b|export\b|return\b|const\b|let\b)/.test(a)) continue;
    // prose: at least two words, no code left open on the line, and no attribute
    const isText = (s) => /\p{L}{2,}[ ,]/u.test(s) && !/[{=][^}"]*$/.test(s) && !/^\w+=/.test(s) && !/=>|&&|\|\||;$/.test(s);
    const said = b.replace(new RegExp(`^<${TAG}[^>]*>`), '');
    if (OPEN.test(b) && !b.includes('/>') && !/^\s/.test(said) && isText(a) && /[\p{L}\p{N},;:.!?%)\]”’]$/u.test(a)) out.push({ line: i + 1, before: a.slice(-40), after: nextWords(L, i + 1) });
    if (CLOSE.test(a) && /^[\p{L}\p{N}($€£“]/u.test(b) && !SUFFIX.test(b) && !/^(?:const|let|return|export)\s/.test(b) && !/^\w+\s*[=:(]|[;{]$/.test(b) && !/\s<\/\w+>$/.test(a)) out.push({ line: i + 1, before: a.replace(/<[^>]*>/g, '').slice(-40) || lastWords(L, i), after: b.slice(0, 40) });
  }
  return out;
}
const nextWords = (L, i) => plain(L.slice(i, i + 4).join(' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 40);
const lastWords = (L, i) => plain(L.slice(Math.max(0, i - 2), i + 1).join(' ').replace(/<[^>]*>?/g, ' ').replace(/\s+/g, ' ').trim()).slice(-40);

/** In the HTML a page sends: a word directly against a link. Navigation, buttons and code are left out. */
export function gluedInHtml(html) {
  const t = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|nav|header|footer|button|pre|code|svg|template|noscript)\b[\s\S]*?<\/\1>/gi, ' '), out = [];
  for (const m of t.matchAll(/([^<>]*[\p{L}\p{N},;:%)])<a\b[^>]*>((?:(?!<\/a>)[\s\S]){0,400}?)<\/a>/giu)) {
    const before = plain(m[1]), after = plain(m[2].replace(/<[^>]*>/g, ''));
    if (/\p{L}{2,}[ ,]/u.test(before) && /^[\p{L}\p{N}]/u.test(after)) out.push({ before: before.slice(-40), after: after.slice(0, 40) });
  }
  for (const m of t.matchAll(/<a\b[^>]*>((?:(?!<\/a>)[\s\S]){0,400}?)<\/a>([\p{L}\p{N}(][^<]*)/giu)) {
    const before = plain(m[1].replace(/<[^>]*>/g, '')), after = plain(m[2]);
    if (/[\p{L}\p{N}]$/u.test(before) && !SUFFIX.test(after) && /[ ,.]/.test(after)) out.push({ before: before.slice(-40), after: after.slice(0, 40) });
  }
  return out;
}

async function main() {
  const a = cli(import.meta.url, { dir: { type: 'string' }, url: { type: 'string', multiple: true }, sitemap: { type: 'string' }, sample: { type: 'string', default: '20' }, output: { type: 'string' } });
  if (!a.dir && !a.url && !a.sitemap) { console.error('Error: give --dir, --url or --sitemap\nRun with --help for usage.'); process.exit(1); }
  const found = [];
  let read = 0;
  if (a.dir) for (const f of walkContentFiles(a.dir, ['.tsx', '.jsx', '.html'])) {
    read++;
    const src = readFileSync(f, 'utf8'), hits = extname(f) === '.html' ? gluedInHtml(src) : gluedInJsx(src);
    for (const h of hits) found.push({ where: `${relative(a.dir, f)}${h.line ? `:${h.line}` : ''}`, ...h });
  }
  const get = async (u) => { const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`); return r.text(); };
  const urls = [...(a.url ?? [])];
  if (a.sitemap) urls.push(...[...(await get(a.sitemap)).matchAll(/<loc>\s*([^<\s]+)/g)].map((m) => m[1].replace(/&amp;/g, '&')).sort(() => Math.random() - 0.5).slice(0, Number(a.sample)));
  for (const [i, u] of urls.entries()) {
    if (i) await new Promise((k) => setTimeout(k, 1000));
    read++;
    for (const h of gluedInHtml(await get(u))) found.push({ where: u, ...h });
  }
  for (const x of found) console.log(`${x.where}  "…${x.before}" + "${x.after}…"`);
  console.log(`${read} ${a.dir ? 'files' : 'pages'} read, ${found.length} ${found.length === 1 ? 'word' : 'words'} glued to a link.`);
  if (a.output) writeFileSync(a.output, JSON.stringify(found, null, 2) + '\n');
  if (found.length) process.exit(2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main().catch(fail);
