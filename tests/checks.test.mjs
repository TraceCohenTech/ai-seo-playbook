// claims-checker, visible-pages and glued-links: offline, on the fixtures in tests/fixtures/checks. All companies are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { captionProblems } from '../lib/caption-claims.mjs';
import { chartProblems, chartsInJsx, linkNear, unsourcedFigures } from '../lib/claims.mjs';
import { locs, lostPages, parseList, pathOf, refreshed, removalProblems } from '../scripts/visible-pages.mjs';
import { gluedInHtml, gluedInJsx } from '../scripts/glued-links.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), FIX = 'tests/fixtures/checks';
const run = (script, ...args) => { const r = spawnSync(process.execPath, [`scripts/${script}.mjs`, ...args], { cwd: ROOT, encoding: 'utf8', timeout: 30000 }); return { code: r.status, out: r.stdout + r.stderr }; };

// ── captions against bars ──
const years = (...v) => v.map((value, i) => ({ name: String(2023 + i), value }));
const bars = (...v) => v.map((value, i) => ({ name: `Company ${'ABCDEFGH'[i]}`, value }));
const wrong = (caption, points) => assert.equal(captionProblems({ caption, points }).length, 1, caption);
const right = (caption, points) => assert.deepEqual(captionProblems({ caption, points }), [], caption);

test('captions the bars contradict', () => {
  wrong('Revenue growth has accelerated', years(78.7, 290.3, 510, 885));
  wrong('One group took more than 6x every other sector combined', bars(197, 29, 14.6, 3.7, 2.3));
  wrong('Each round roughly doubled the last', years(30, 35, 70));
  wrong('Round size grew steadily', years(40, 60, 50, 145));
  wrong('Adoption nearly doubled', years(48, 68, 77));
});
test('captions the bars support, and captions about something else, are left alone', () => {
  right('Revenue growth accelerated in 2025', years(100, 120, 170));
  right('One group took more than every other sector combined', bars(197, 29, 14.6, 3.7, 2.3));
  right('Each round roughly doubled the last', years(30, 62, 120));
  right('Nearly tripled in two years', years(300, 500, 852));
  right('The same price is 9.3x trailing revenue but 8.0x the run rate', bars(9.3, 8.5, 8));
});

// ── charts ──
test('chart problems: no source, unknown value drawn, own numbers illustrative; "Example" titles may be made up', () => {
  const points = bars(3, 5);
  assert.deepEqual(chartProblems({ title: 'A', points }), ['has no source']);
  assert.match(chartProblems({ title: 'A', source: 'Company filings', points })[0], /links to none/);
  assert.deepEqual(chartProblems({ title: 'A', sourceUrl: 'https://acme.example/x', points }), []);
  assert.deepEqual(chartProblems({ title: 'A', points }, { linked: true }), []);
  assert.match(chartProblems({ title: 'A (illustrative)', points }, { linked: true })[0], /illustrative/);
  assert.match(chartProblems({ title: 'A', points: [{ name: 'B', value: 4, display: 'Undisclosed' }] }, { linked: true })[0], /not known/);
  assert.deepEqual(chartProblems({ title: 'Example: a cap table, hypothetical', points }), []);
});
test('charts are read from JSX: inline data, a constant, a series key; two series are not judged', () => {
  const src = `const rev = [\n  { name: "2024", usd: 1 },\n  { name: "2025", usd: 3_000 },\n];
<AreaChart title="A" takeaway="Up" data={rev} series={[{ key: "usd", label: "x" }]} />
<BarChart title={"B \\"q\\""} caption='C' data={[{ name: "A", value: 10 }, { name: "B", value: 2 }]} />
<LineChart title="D" data={rev} series={[{ key: "usd" }, { key: "eur" }]} />`;
  const got = chartsInJsx(src);
  assert.deepEqual(got.map((c) => [c.line, c.title, c.caption, c.readable]), [[5, 'A', 'Up', true], [6, 'B "q"', 'C', true], [7, 'D', '', false]]);
  assert.deepEqual(got[0].points.map((p) => p.value), [1, 3000]);
});
test('a link to your own site is not a source', () => {
  const src = 'x\n<a href="https://www.example.com/a">a</a>\n';
  assert.equal(linkNear(src, 1), true);
  assert.equal(linkNear(src, 1, { ownHost: 'example.com' }), false);
});

// ── figures ──
const figs = (md, o) => unsourcedFigures(md, o).map((x) => x.figures);
test('figures without a source link nearby', () => {
  assert.deepEqual(figs('Sales rose 31% to $48 billion.\n'), [['31%', '$48 billion']]);
  assert.deepEqual(figs('Sales rose 31%, says [Acme](https://acme.example/r).\n'), []);
  assert.deepEqual(figs('Sales rose 31%.\n\nSource: <https://acme.example/r>\n'), [], 'a link in the next block counts');
  assert.deepEqual(figs('Sales rose 31%.\n\nText.\n\nSource: https://x [a](https://acme.example/r)\n'), [['31%']], 'two blocks away does not');
  assert.deepEqual(figs('Sales rose 31%, see [our page](https://example.com/r).\n', { ownHost: 'example.com' }), [['31%']]);
});
test('years, small counts, code, headings, frontmatter and own counts are not reported', () => {
  assert.deepEqual(figs('---\nx: 40%\n---\n# Up 40%\n\nFounded in 2019 with 3 people.\n\n```\n$5 million\n```\n\nBy our own count, 4,120 robots.\n'), []);
});
test('line numbers survive CRLF, frontmatter and code; component code is not prose', () => {
  assert.equal(unsourcedFigures('---\r\na: 1\r\n---\r\n\r\n```\r\nx\r\n```\r\n\r\nUp 31%.\r\n')[0].line, 9);
  assert.deepEqual(unsourcedFigures('const a = "$5 million";\nexport default () => (\n  <p>\n    Up 31% today.\n  </p>\n);', { ext: '.tsx' }).map((x) => x.figures), [['31%']]);
});
test('claims-checker on the fixtures, --strict and --charts', () => {
  const r = run('claims-checker', '--dir', `${FIX}/site`);
  assert.equal(r.code, 0);
  assert.match(r.out, /funding\/page\.tsx:11 .*says "Each round roughly doubled", but one step is 1\.17 times/);
  assert.match(r.out, /pricing\/page\.tsx:5 .*illustrative/);
  assert.match(r.out, /market\.md:6 {2}\$48 billion, 31%/);
  assert.match(r.out, /3 files, 2 charts read\. 1 block with an unsourced figure, 2 chart problems/);
  assert.equal(run('claims-checker', '--file', `${FIX}/site/market.md`, '--strict').code, 2);
  assert.equal(run('claims-checker').code, 1);
  const f = join(mkdtempSync(join(tmpdir(), 'claims-')), 'c.json');
  writeFileSync(f, JSON.stringify([{ title: 'T', caption: 'Tripled', sourceUrl: 'https://acme.example', points: years(1, 1.5) }]));
  assert.match(run('claims-checker', '--charts', f).out, /1 chart read\. 0 blocks .* 1 chart problem\./);
});

// ── visible pages ──
test('a page missing from the sitemap is lost unless its removal was approved', () => {
  const released = ['/', '/a', '/b', '/c'];
  assert.deepEqual(lostPages({ released, current: ['/', '/a', '/new'], removals: [{ path: '/b' }] }), ['/c']);
  assert.deepEqual(refreshed(released, ['/', '/new'], [{ path: '/b' }]), ['/', '/a', '/c', '/new'], 'refresh keeps a lost page on the list');
});
test('a removal without a reason, a name or a date is not a decision', () => {
  assert.equal(removalProblems([{ path: '/b', reason: 'Merged into /a, which answers both', approvedBy: 'Sam', date: '2026-07-01' }]).length, 0);
  assert.equal(removalProblems([{ path: '/b', reason: 'old' }]).length, 3);
});
test('one spelling per page', () => {
  assert.deepEqual(['https://example.com/', 'https://example.com/a/', 'https://example.com/a?p=2'].map(pathOf), ['/', '/a', '/a?p=2']);
  assert.deepEqual(locs('<loc><![CDATA[https://e.com/a?x=1&amp;y=2]]></loc><loc> https://e.com/b </loc>'), ['https://e.com/a?x=1&y=2', 'https://e.com/b']);
  assert.deepEqual(parseList('/a\r\n# note\n/a\n/b\n'), ['/a', '/b']);
});
test('visible-pages on files: lost, refresh, empty sitemap, missing list', () => {
  const base = ['--removals', `${FIX}/removals.json`, '--list', `${FIX}/visible-pages.txt`];
  const r = run('visible-pages', '--sitemap', `${FIX}/sitemap.xml`, ...base);
  assert.equal(r.code, 2);
  assert.match(r.out, /LOST {3}\/funding\n5 pages on the list, 3 in the sitemap, 1 lost/);
  const dir = mkdtempSync(join(tmpdir(), 'visible-')), list = join(dir, 'l.txt'), empty = join(dir, 'e.xml');
  copyFileSync(join(ROOT, FIX, 'visible-pages.txt'), list);
  assert.equal(run('visible-pages', '--sitemap', `${FIX}/sitemap.xml`, '--list', list, '--refresh').code, 0);
  assert.deepEqual(parseList(readFileSync(list, 'utf8')), ['/', '/funding', '/market', '/old-offer', '/pricing']);
  writeFileSync(empty, '<urlset></urlset>');
  assert.equal(run('visible-pages', '--sitemap', empty, '--list', list, '--refresh').code, 1);
  assert.equal(run('visible-pages', '--sitemap', `${FIX}/sitemap.xml`, '--list', join(dir, 'none.txt')).code, 1);
});
test('--probe tells a moved page from a lost one, and an index is followed', async () => {
  const srv = createServer((q, s) => {
    const o = `http://127.0.0.1:${srv.address().port}`;
    if (q.url === '/index.xml') return s.end(`<sitemapindex><sitemap><loc>${o}/s.xml</loc></sitemap></sitemapindex>`);
    if (q.url === '/s.xml') return s.end(`<urlset><url><loc>${o}/</loc></url></urlset>`);
    if (q.url === '/moved') { s.writeHead(308, { location: '/' }); return s.end(); }
    if (q.url === '/hidden') return s.end('<meta name="robots" content="noindex">');
    s.writeHead(404); s.end();
  });
  await new Promise((k) => srv.listen(0, '127.0.0.1', k));
  const list = join(mkdtempSync(join(tmpdir(), 'visible-')), 'l.txt');
  writeFileSync(list, '/\n/hidden\n/moved\n');
  const { execFile } = await import('node:child_process');
  const r = await new Promise((k) => execFile(process.execPath, ['scripts/visible-pages.mjs', '--sitemap', `http://127.0.0.1:${srv.address().port}/index.xml`, '--list', list, '--probe'], { cwd: ROOT }, (e, out) => k({ code: e?.code ?? 0, out })));
  srv.close();
  assert.equal(r.code, 2);
  assert.match(r.out, /moved {2}\/moved/);
  assert.match(r.out, /LOST {3}\/hidden {2}200, noindex/);
  assert.match(r.out, /1 lost without a decision/);
});

// ── glued links ──
test('JSX: a word before or after a link loses its space at a line break', () => {
  assert.equal(gluedInJsx('<p>\n  Revenue rose, according to\n  <a href="https://acme.example">Acme</a>.\n</p>').length, 1);
  assert.equal(gluedInJsx('<p>\n  Read <a href="https://acme.example">Acme</a>\n  on robots and prices.\n</p>').length, 1);
  assert.equal(gluedInJsx('<p>\n  Revenue rose, according to{" "}\n  <a href="https://acme.example">Acme</a>.\n</p>').length, 0);
  assert.equal(gluedInJsx('<p>\n  Revenue rose, according to <a href="https://acme.example">Acme</a>.\n</p>').length, 0);
  assert.equal(gluedInJsx('// as we said to\n<a href="/x">x</a>\nconst total = sum of all\n<a href="/x">x</a>;').length, 0);
});
test('HTML: a word against a link, but not a suffix, a menu or a proper space', () => {
  assert.equal(gluedInHtml('<p>Rose, according to<a href="/x">Acme</a>.</p>').length, 1);
  assert.equal(gluedInHtml('<p>See <a href="/x">Acme</a>for the prices.</p>').length, 1);
  assert.equal(gluedInHtml('<p>Rose, according to <a href="/x">Acme</a>. The <a href="/y">robot</a>s work.</p>').length, 0);
  assert.equal(gluedInHtml('<nav>All our pages<a href="/x">Acme</a></nav>').length, 0);
});
test('glued-links on the fixtures', () => {
  const r = run('glued-links', '--dir', `${FIX}/site`);
  assert.equal(r.code, 2);
  assert.match(r.out, /funding\/page\.tsx:13 .*according to" \+ "its press release/);
  assert.match(r.out, /1 word glued to a link/);
});
