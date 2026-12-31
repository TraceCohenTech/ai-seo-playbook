#!/usr/bin/env node
/**
 * Visible Pages Guard: no page leaves your sitemap without someone deciding it.
 *
 * Pages drop out of search by accident. A data fix changes a score, a score decides an index rule, and a page that
 * readers were finding is gone. Nobody notices, because nothing failed. This keeps a list of every page your released
 * sitemaps have shown, and compares each new build with it.
 *
 *   visible-pages.txt            one path per line
 *   visible-pages-removals.json  the pages allowed to leave: [{ "path", "reason", "approvedBy", "date" }]
 *
 * Usage:
 *   node scripts/visible-pages.mjs --sitemap https://example.com/sitemap.xml --refresh    first run, and after each release
 *   node scripts/visible-pages.mjs --sitemap ./out/sitemap.xml                            before a release: exit 2 if a page is missing
 *   node scripts/visible-pages.mjs --sitemap https://example.com/sitemap.xml --probe      also say what the missing pages answer now
 *
 * Options:
 *   --sitemap SRC    A sitemap URL or file. Repeatable. A sitemap index is followed.
 *   --list FILE      The list (default visible-pages.txt).
 *   --removals FILE  The approved removals (default visible-pages-removals.json, may be absent).
 *   --refresh        Add the sitemap's new pages to the list. It only ever adds: a page leaves through the removals file.
 *   --probe          Fetch up to 50 missing pages from --origin (or the sitemap's own site), one a second. A page that
 *                    redirects permanently is reported as moved and does not fail the check.
 *   --origin URL     The live site, for --probe with a sitemap file.
 *
 * Exit codes: 0 nothing lost, 1 error, 2 pages lost or a removal without a reason.
 */
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { cli, fail } from '../lib/cli.mjs';

const UA = 'Mozilla/5.0 (compatible; visible-pages/1.0; +https://github.com/TraceCohenTech/ai-seo-playbook)';

export const parseList = (text) => [...new Set(text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('/')))];
export const locs = (xml) => [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)/g)].map((m) => m[1].replace(/&amp;/g, '&'));
/** One spelling per page: no host, no trailing slash. A query string is part of the page. */
export function pathOf(url) {
  const u = new URL(url, 'https://x.invalid');
  return (u.pathname.replace(/\/+$/, '') || '/') + u.search;
}

/** Pages on the list that the new sitemap no longer has and nobody approved. */
export function lostPages({ released, current, removals = [] }) {
  const now = new Set(current), approved = new Set(removals.map((r) => r.path));
  return released.filter((p) => !now.has(p) && !approved.has(p));
}

/** Every removal needs a path, a real reason, a name and a date: that is what makes it a decision. */
export function removalProblems(removals) {
  return removals.flatMap((r, i) => [
    ...(/^\//.test(r.path ?? '') ? [] : ['no path']),
    ...(String(r.reason ?? '').trim().length >= 15 ? [] : ['the reason is too short']),
    ...(String(r.approvedBy ?? '').trim() ? [] : ['nobody approved it']),
    ...(/^\d{4}-\d\d-\d\d$/.test(r.date ?? '') ? [] : ['no date']),
  ].map((why) => `${r.path ?? `entry ${i + 1}`}: ${why}`));
}

/** The list after a release: old pages stay, new ones are added, approved removals go. */
export function refreshed(released, current, removals = []) {
  const gone = new Set(removals.map((r) => r.path));
  return [...new Set([...released, ...current])].filter((p) => !gone.has(p)).sort();
}

async function readSitemap(src, seen = new Set()) {
  if (seen.has(src)) return [];
  seen.add(src);
  let xml;
  if (/^https?:\/\//.test(src)) {
    const r = await fetch(src, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`${src}: HTTP ${r.status}`);
    xml = await r.text();
  } else xml = readFileSync(src, 'utf8');
  const urls = locs(xml);
  if (!/<sitemapindex/.test(xml)) return urls;
  const out = [];
  for (const u of urls) out.push(...(await readSitemap(u, seen)));
  return out;
}

async function answer(url) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(20000) });
    if ([301, 308].includes(r.status)) return { moved: true, say: `moved to ${r.headers.get('location')}` };
    const noindex = /noindex/i.test(r.headers.get('x-robots-tag') ?? '') || /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(r.status === 200 ? await r.text() : '');
    return { say: `${r.status}${noindex ? ', noindex' : ''}` };
  } catch (e) { return { say: `no answer (${e.name})` }; }
}

async function main() {
  const a = cli(import.meta.url, {
    sitemap: { type: 'string', multiple: true, required: true }, list: { type: 'string', default: 'visible-pages.txt' }, removals: { type: 'string', default: 'visible-pages-removals.json' },
    refresh: { type: 'boolean', default: false }, probe: { type: 'boolean', default: false }, origin: { type: 'string' },
  });
  const urls = [];
  for (const s of a.sitemap) urls.push(...(await readSitemap(s)));
  if (!urls.length) throw new Error('the sitemap lists no page: refusing to compare or refresh with an empty one');
  const current = [...new Set(urls.map(pathOf))], removals = existsSync(a.removals) ? JSON.parse(readFileSync(a.removals, 'utf8')) : [];
  const bad = removalProblems(removals);
  if (bad.length) { console.error(`${a.removals} is not a list of decisions yet:\n  ${bad.join('\n  ')}`); process.exit(2); }
  const released = existsSync(a.list) ? parseList(readFileSync(a.list, 'utf8')) : null;

  if (a.refresh) {
    const next = refreshed(released ?? [], current, removals);
    writeFileSync(a.list, next.join('\n') + '\n');
    console.log(`${a.list}: ${next.length} pages, ${next.length - (released?.length ?? 0)} more than before.`);
    return;
  }
  if (!released) throw new Error(`${a.list} does not exist yet. Make it from your live sitemap with --refresh.`);
  let lost = lostPages({ released, current, removals });
  const say = new Map();
  if (a.probe && lost.length) {
    const origin = a.origin ?? new URL(urls.find((u) => /^https?:/.test(u))).origin;
    for (const p of lost.slice(0, 50)) { const r = await answer(origin + p); say.set(p, r); await new Promise((k) => setTimeout(k, 1000)); }
    for (const p of lost) if (say.get(p)?.moved) console.log(`moved  ${p}  ${say.get(p).say}`);
    lost = lost.filter((p) => !say.get(p)?.moved);
  }
  for (const p of lost) console.log(`LOST   ${p}${say.has(p) ? `  ${say.get(p).say}` : ''}`);
  console.log(`${released.length} pages on the list, ${current.length} in the sitemap, ${lost.length} lost without a decision.`);
  if (lost.length) { console.log(`Fix the page, or name it in ${a.removals} with a reason, who approved it and the date.`); process.exit(2); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main().catch(fail);
