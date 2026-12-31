// Finds figures a reader cannot check, and charts that say more than they show. Pure functions: text in, findings out.
import { captionProblems } from './caption-claims.mjs';

/** Money, percentages, multiples and scaled counts: the figures readers quote. Years, dates and bare small numbers are left alone. */
const FIGURE = /(?:US)?[$€£]\s?\d[\d,.]*(?:\s?(?:trillion|billion|million|thousand|tn|bn|[TBMKk])\b)?|\b\d[\d,.]*\s?(?:%|percent\b)|\b\d[\d,.]*\s?(?:trillion|billion|million)\b|\b\d+(?:\.\d+)?x\b|\b\d{1,3}(?:,\d{3})+\b/g;
const LINK = /\]\(\s*<?https?:\/\/([^)\s>]+)|\bhref=(?:"|'|\{["'`])https?:\/\/([^"'`]+)|<https?:\/\/([^>\s]+)>|^\[[^\]]+\]:\s*https?:\/\/(\S+)/gm;
/** The writer says the number is theirs or made up, so no outside source can exist. */
const OWN = /\b(?:our (?:own )?(?:arithmetic|calculation|math|count|data|survey|measurement)|we (?:counted|measured|calculated|tracked)|for example|hypothetical(?:ly)?|suppose|say you)\b/i;

const lineAt = (text, i) => text.slice(0, i).split('\n').length;
const blank = (s) => s.replace(/[^\n]/g, ' ');

/** Removes what is not prose, and keeps every line break so that line numbers stay right. */
export function prose(text, ext = '.md') {
  let t = text.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, blank);
  if (ext === '.md' || ext === '.mdx') t = t.replace(/^---\n[\s\S]*?\n---/, blank).replace(/^(```|~~~)[\s\S]*?^\1/gm, blank).replace(/`[^`\n]*`/g, blank);
  if (ext === '.mdx') t = t.replace(/^(?:import|export)\b.*$/gm, blank);
  // In a component file, what stands before the first block tag is code and data, not prose.
  if (ext === '.tsx' || ext === '.jsx') { const i = t.search(/<(?:p|article|section|div|main|h[1-6]|ul|table)\b[^>]*>/); t = i < 0 ? blank(t) : blank(t.slice(0, i)) + t.slice(i); }
  return t;
}

/** Blocks separated by blank lines, or by block tags in HTML and JSX: { line, text }. */
export function blocks(text, ext = '.md') {
  const marked = ext === '.md' || ext === '.mdx' ? text : text.replace(/<\/?(?:p|li|ul|ol|h[1-6]|table|tr|section|div|blockquote|figure)\b[^>]*>/gi, (m) => (/^<\//.test(m) ? '\u0000' + m.slice(1) : m.replace('<', '\u0000<')));
  const out = [];
  let at = 0;
  for (const part of marked.split(ext === '.md' || ext === '.mdx' ? /(\n[ \t]*\n+)/ : /(\u0000)/)) {
    if (part.trim() && part !== '\u0000') out.push({ line: lineAt(marked, at + part.search(/\S/)), text: part });
    at += part.length;
  }
  return out;
}

const hostOf = (m) => (m[1] ?? m[2] ?? m[3] ?? m[4] ?? '').split(/[/?#]/)[0].toLowerCase().replace(/^www\./, '');
/** Links to other sites in a piece of source. A link to your own site is not a source. */
export const outsideLinks = (text, ownHost = '') => [...text.matchAll(LINK)].map(hostOf).filter((h) => h && h !== ownHost.replace(/^www\./, '') && !(ownHost && h.endsWith('.' + ownHost.replace(/^www\./, ''))));

const shown = (text) => text.replace(/\]\([^)]*\)/g, ']').replace(/<[^>]*>/g, ' ').replace(/https?:\/\/\S+/g, ' ');

/**
 * Blocks with figures and no link to another site in the block itself or within `near` blocks of it.
 * Returns [{ line, figures, excerpt }]. A block that says the number is the writer's own is left out.
 */
export function unsourcedFigures(source, { ext = '.md', near = 1, ownHost = '' } = {}) {
  const all = blocks(prose(source, ext), ext), linked = all.map((b) => outsideLinks(b.text, ownHost).length > 0);
  return all.flatMap((b, i) => {
    const text = shown(b.text).replace(/\s+/g, ' ').trim(), figures = [...new Set((text.match(FIGURE) ?? []).map((f) => f.trim().replace(/[.,]$/, '')))];
    if (!figures.length || OWN.test(text) || /^#{1,6}\s/.test(text)) return [];
    for (let k = Math.max(0, i - near); k <= Math.min(all.length - 1, i + near); k++) if (linked[k]) return [];
    return [{ line: b.line, figures, excerpt: text.slice(0, 110) }];
  });
}

/** Captions and source lines that admit the numbers are not anyone's. A title that starts with "Example" may show made-up inputs. */
const ADMITS = [
  [/illustrat|hypothetical/i, 'calls its own numbers illustrative'],
  [/\b(?:split|shares?|allocations?|breakdown|composition)\b[^.]{0,80}\bnot (?:been |publicly )?(?:disclosed|published)/i, 'shows a split that nobody disclosed'],
  [/typical estimates|blended estimates?|(?:blended|synthesi[sz]ed|compiled) from/i, 'blends sources into a number that none of them published'],
];

/**
 * Problems of one chart: { title, caption, source, sourceUrl, points: [{ name, value, display }] }.
 * `linked` says whether a source link stands near the chart on the page.
 */
export function chartProblems(chart, { linked = false } = {}) {
  const { title = '', caption = '', source = '', sourceUrl = '', points = [] } = chart, out = [];
  if (!/^Example\b/.test(title)) for (const [re, why] of ADMITS) if (re.test([title, caption, source].join(' | '))) { out.push(why); break; }
  if (points.some((p) => p.value > 0 && /^(?:undisclosed|not disclosed|n\/a|unknown|tbd)$/i.test(String(p.display ?? '').trim()))) out.push('draws a bar for a value it says is not known');
  if (caption && points.length > 1) out.push(...captionProblems({ caption, points }).map((p) => `caption ${p}`));
  if (!linked && !/^https?:\/\//.test(sourceUrl) && !/^Example\b/.test(title)) out.push(source ? `names a source (${source.slice(0, 60)}) but links to none` : 'has no source');
  return out;
}

const unquote = (s) => { try { return JSON.parse(`"${s.replace(/\\'/g, "'").replace(/(?<!\\)"/g, '\\"')}"`); } catch { return s; } };
const ATTR = (tag, names) => { for (const n of names) { const m = tag.match(new RegExp(`\\b${n}=(?:"([^"]*)"|'([^']*)'|\\{\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|'((?:[^'\\\\]|\\\\.)*)'|\`([^\`$]*)\`)\\s*\\})`)); if (m) return unquote(m.slice(1).find((x) => x !== undefined) ?? ''); } return ''; };

/**
 * Charts written as JSX components whose name ends in "Chart", with their data inline or in a constant of the same file:
 *   <BarChart title="…" caption="…" source="…" data={rows} />   rows = [{ name: "2025", value: 12 }, …]
 * Charts whose data cannot be read, or that draw several series, are skipped and counted by the caller through `readable`.
 */
export function chartsInJsx(source) {
  const out = [];
  for (const m of source.matchAll(/<([A-Z]\w*Chart)\b/g)) {
    const end = source.indexOf('/>', m.index);
    if (end < 0) continue;
    const tag = source.slice(m.index, end), from = tag.match(/\b(?:data|rows|items)=\{\s*(?:(\w+)\s*\}|(\[))/);
    let body = '';
    if (from?.[1]) body = source.match(new RegExp(`const ${from[1]}\\b[^=]*=\\s*\\[([\\s\\S]*?)\\n?\\s*\\];`))?.[1] ?? '';
    else if (from) body = tag.slice(tag.indexOf('[', from.index));
    const keys = [...tag.matchAll(/\b(?:key|dataKey)[:=]\s*["'](\w+)["']/g)].map((k) => k[1]).filter((k) => !/^(?:name|label|date)$/.test(k)), key = keys[0] ?? 'value';
    const points = [...body.matchAll(/\{([^{}]*)\}/g)].map(([, row]) => ({
      name: row.match(/\b(?:name|label|x)["']?\s*:\s*["']([^"']*)["']/)?.[1] ?? '',
      value: Number((row.match(new RegExp(`\\b${key}["']?\\s*:\\s*(-?[\\d._]+)`))?.[1] ?? 'NaN').replace(/_/g, '')),
      display: row.match(/\bdisplay["']?\s*:\s*["']([^"']*)["']/)?.[1],
    })).filter((p) => Number.isFinite(p.value));
    out.push({
      line: lineAt(source, m.index), title: ATTR(tag, ['title', 'heading']), caption: ATTR(tag, ['caption', 'takeaway', 'description', 'subtitle']),
      source: ATTR(tag, ['source', 'sources', 'credit']), sourceUrl: ATTR(tag, ['sourceUrl', 'sourceHref', 'href']), points: new Set(keys).size > 1 ? [] : points, readable: points.length > 1 && new Set(keys).size <= 1,
    });
  }
  return out;
}

/** A source link within `lines` lines above or below a line of the file. */
export function linkNear(source, line, { lines = 25, ownHost = '' } = {}) {
  return outsideLinks(source.split('\n').slice(Math.max(0, line - 1 - lines), line + lines).join('\n'), ownHost).length > 0;
}
