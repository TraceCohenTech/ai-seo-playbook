#!/usr/bin/env node
/**
 * Claims Checker: figures a reader cannot check, and charts whose caption contradicts their own bars.
 *
 * No network, no model, no dependency. It reads your source files and reports:
 *
 *   figure   a paragraph, list or table with money, a percentage, a multiple or a large count, and no link to another
 *            site in it or next to it
 *   chart    a caption the bars contradict ("nearly tripled", "each round doubled", "6x all others combined"),
 *            a chart without a source link nearby, a bar drawn for a value called "undisclosed", and numbers the
 *            chart itself calls illustrative
 *
 * A hit means "look here", never "wrong". It cannot tell whether a linked page really contains the figure: use
 * evidence-verifier.mjs for that. How we use it, and the kinds of mistakes it finds: docs/playbook/08-checking-figures-and-charts.md
 *
 * Usage:
 *   node scripts/claims-checker.mjs --dir ./content
 *   node scripts/claims-checker.mjs --file ./content/new-post.md --strict
 *   node scripts/claims-checker.mjs --dir ./src/app --host example.com --only charts
 *   node scripts/claims-checker.mjs --charts charts.json
 *
 * Options:
 *   --dir PATH       Folder with your pages (.md, .mdx, .tsx, .jsx, .html).
 *   --file PATH      One file. Repeatable. The way to use it in CI: only the files a change touches.
 *   --ext LIST       Other file types, e.g. ".md,.mdx".
 *   --host HOST      Your own site. Links to it do not count as a source.
 *   --near N         A link this many blocks away still counts for a figure (default 1).
 *   --lines N        A link this many lines away still counts for a chart (default 25).
 *   --only WHAT      figures or charts.
 *   --charts FILE    Check charts from any tool, as JSON instead of source files:
 *                    [{ "title", "caption", "source", "sourceUrl", "points": [{ "name", "value", "display" }] }]
 *   --max N          Print at most N findings (default 40). An old site has thousands: start with your most read pages.
 *   --output FILE    Also write all findings as JSON.
 *   --strict         Exit 2 when there is a finding. For CI on new or changed files.
 *
 * In JSX, a chart is a component whose name ends in "Chart", with title, caption (or takeaway), source, and data as
 * [{ name, value }], inline or in a constant of the same file. Other charts: use --charts.
 *
 * Exit codes: 0 done, 1 error, 2 findings with --strict.
 */
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { extname, relative } from 'node:path';
import { cli, fail } from '../lib/cli.mjs';
import { chartProblems, chartsInJsx, linkNear, unsourcedFigures } from '../lib/claims.mjs';
import { parseExts, walkContentFiles } from './thin-content-detector.mjs';

const isMain = process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
if (isMain) try { main(); } catch (e) { fail(e); }

function main() {
  const a = cli(import.meta.url, {
    dir: { type: 'string' }, file: { type: 'string', multiple: true, default: [] }, max: { type: 'string', default: '40' }, charts: { type: 'string' }, ext: { type: 'string' }, host: { type: 'string', default: '' }, near: { type: 'string', default: '1' },
    lines: { type: 'string', default: '25' }, only: { type: 'string' }, output: { type: 'string' }, strict: { type: 'boolean', default: false },
  });
  if (!a.dir && !a.charts && !a.file.length) { console.error('Error: give --dir, --file or --charts\nRun with --help for usage.'); process.exit(1); }
  if (a.only && !['figures', 'charts'].includes(a.only)) { console.error('Error: --only is "figures" or "charts"'); process.exit(1); }
  const found = [], opts = { ownHost: a.host };
  let files = 0, charts = 0, unread = 0;

  if (a.charts) for (const c of JSON.parse(readFileSync(a.charts, 'utf8'))) {
    charts++;
    for (const why of chartProblems(c)) found.push({ kind: 'chart', file: a.charts, title: c.title, why });
  }
  for (const f of [...a.file, ...(a.dir ? walkContentFiles(a.dir, parseExts(a.ext)) : [])]) {
    const src = readFileSync(f, 'utf8'), ext = extname(f).toLowerCase(), file = a.dir && !a.file.includes(f) ? relative(a.dir, f) : f;
    files++;
    if (a.only !== 'figures') for (const c of chartsInJsx(src)) {
      charts++;
      if (!c.readable) unread++;
      for (const why of chartProblems(c, { linked: linkNear(src, c.line, { ...opts, lines: Number(a.lines) }) })) found.push({ kind: 'chart', file, line: c.line, title: c.title, why });
    }
    if (a.only !== 'charts') for (const u of unsourcedFigures(src, { ...opts, ext, near: Number(a.near) })) found.push({ kind: 'figure', file, line: u.line, figures: u.figures, excerpt: u.excerpt });
  }

  // The surest findings first: a chart that contradicts itself, then charts without a source, then figures.
  const rank = (x) => (x.kind === 'figure' ? 2 : /^(?:names a source|has no source)/.test(x.why) ? 1 : 0);
  found.sort((x, y) => rank(x) - rank(y));
  for (const x of found.slice(0, Number(a.max))) {
    const at = `${x.file}${x.line ? `:${x.line}` : ''}`;
    console.log(x.kind === 'chart' ? `chart   ${at}  "${x.title}": ${x.why}` : `figure  ${at}  ${x.figures.slice(0, 4).join(', ')}${x.figures.length > 4 ? ', …' : ''}: no source link nearby`);
  }
  if (found.length > Number(a.max)) console.log(`… and ${found.length - Number(a.max)} more (--max, or --output for all of them)`);
  const n = (k) => found.filter((x) => x.kind === k).length;
  console.log(`\n${files ? `${files} ${files === 1 ? 'file' : 'files'}, ` : ''}${charts} ${charts === 1 ? 'chart' : 'charts'} read${unread ? ` (${unread} without readable data: caption not checked)` : ''}. ${n('figure')} ${n('figure') === 1 ? 'block' : 'blocks'} with an unsourced figure, ${n('chart')} chart ${n('chart') === 1 ? 'problem' : 'problems'}.`);
  if (a.output) writeFileSync(a.output, JSON.stringify(found, null, 2) + '\n');
  if (a.strict && found.length) process.exit(2);
}
