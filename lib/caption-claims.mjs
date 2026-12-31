// Does a chart's caption say what its bars show? We read 889 charts by hand in December 2026, and the most common
// mistake was a caption such as "nearly tripled", "accelerated" or "more than all the others combined" that the chart's
// own numbers contradict. Only the numbers in the chart are used, so a caption about something the chart does not draw
// is left alone where that can be told. About half of the hits on our old charts were real mistakes; the other half were
// captions about a figure the chart does not show, which a reader cannot check either.
//
//   captionProblems({ caption: "Nearly tripled in two years", points: [{ name: "2024", value: 48 }, { name: "2026", value: 77 }] })

const WORDS = { double: 2, doubled: 2, doubling: 2, twice: 2, triple: 3, tripled: 3, tripling: 3, quadruple: 4, quadrupled: 4, quintupled: 5, doubles: 2, triples: 3, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const COUNT = { two: 2, three: 3, four: 4, five: 5, six: 6 };
const UP = { nearly: [0.82, 1.005], almost: [0.82, 1.005], "close to": [0.82, 1.005], "just under": [0.82, 1.005], "more than": [0.995, 1.45], over: [0.995, 1.45], "at least": [0.995, 1.45] };
const LOOSE = [0.88, 1.13];
const TIME = /\b(?:19|20)\d\d(?!\d)|\bQ[1-4]\b|\bH[12]\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b|\b(?:Seed|Series [A-K])\b/i;

/** The claims in one caption that the chart's own numbers contradict, as sentences. */
export function captionProblems({ caption, points }) {
  const v = points.map((p) => p.value), problems = [], t = caption, inOrder = points.every((p) => TIME.test(p.name));
  const pos = v.filter((x) => x > 0); if (pos.length < 2) return [];
  const show = (x) => Number(x.toPrecision(3));
  const ratios = []; for (let i = 0; i < v.length; i++) for (let j = 0; j < v.length; j++) if (i !== j && v[i] > 0 && v[j] > 0 && v[i] >= v[j]) ratios.push(v[i] / v[j]);
  // A share of the whole, or one bar against the rest, can also be what the caption means.
  const sum = pos.reduce((a, b) => a + b, 0); for (const x of pos) { ratios.push(sum / x); if (sum > x) ratios.push(x / (sum - x)); }

  if (/\b(?:together|combined|total)\b/i.test(t) && pos.length <= 8) for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) for (const x of pos) { const two = pos[i] + pos[j]; ratios.push(Math.max(two / x, x / two)); }

  // "accelerated": in a series over time the last step has to be a faster rise than the one before.
  if (inOrder && v.length >= 3 && v.every((x) => x > 0) && /\b(?:growth|revenue|funding|pace)\b[^.;]*\b(?:has |have |is |are )?(?:accelerat(?:ed|es|ing)|sped up|speeding up)\b/i.test(t)) {
    const g = v.slice(1).map((x, i) => x / v[i] - 1), [a, b] = g.slice(-2);
    if (b <= a) problems.push(`says growth accelerated, but the last step is ${show(b * 100)}% after ${show(a * 100)}%`);
  }
  // "6x every other sector combined", "worth more than the next three put together": one bar against a sum of others.
  const said = [];
  for (const m of t.matchAll(/(?=\b(?:nearly|almost|close to|just under|more than|over|at least|roughly|about|around|double|twice|triple|quadruple|\w+ times|\d+(?:\.\d+)?x)\b)(?:\b(nearly|almost|close to|just under|more than|over|at least|roughly|about|around)\s+)?(?:\b(double|twice|triple|quadruple|three|four|five|six|seven|eight|nine|ten)\b(?:[- ]times)?|(\d+(?:\.\d+)?)(?:x\b|[- ]times\b))?([^.;—]{0,90}?)\b(?:combined|put together|together)\b/gi)) {
    const text = m[4] ?? "", count = m[2] ? WORDS[m[2].toLowerCase()] ?? 0 : m[3] ? Number(m[3]) : 1;
    if (!m[1] && !m[2] && !m[3]) continue;
    if (m[2] && !count) continue;
    if (!/\b(?:other|others|rest|next|every|all|prior|previous|three|two|four|and)\b/i.test(text)) continue;
    const every = /\b(?:every other|all other|all the other|all others|the rest|all prior|every prior|prior \w+ rounds)\b/i.test(text);
    const n = COUNT[text.match(/\b(?:next|other|prior|previous)\s+(two|three|four|five|six)\b|\b(two|three|four|five|six) (?:other|prior|previous)\b/i)?.slice(1).find(Boolean)?.toLowerCase()];
    const [lo, hi] = UP[(m[1] ?? "").toLowerCase()] ?? LOOSE, top = pos.length <= 10 && !every ? pos : [Math.max(...pos)];
    const found = [];
    for (const x of top) {
      const rest = [...pos]; rest.splice(rest.indexOf(x), 1);
      if (every || pos.length > 10) found.push(x / rest.reduce((p, q) => p + q, 0));
      else for (let bits = 1; bits < 1 << rest.length; bits++) { const set = rest.filter((_, i) => bits & (1 << i)); if (set.length >= 2 && (!n || set.length === n || rest.length < n)) found.push(x / set.reduce((p, q) => p + q, 0)); }
    }
    if (!found.length) continue;
    said.push([m.index, m.index + m[0].length]);
    // "more than the rest" has no ceiling; "more than 6x" does.
    if (!found.some((r) => r >= count * lo && (count === 1 || r <= count * hi))) problems.push(`says "${m[0].trim()}", but by the bars it is at most ${show(Math.max(...found))} times`);
  }
  // "each round doubled the last", "doubled at every step", "climbed steadily": every step on its own.
  const step = "(?:round|step|raise|rung|year|quarter|level|stage|milestone)s?";
  const each = t.match(new RegExp(`\\b(?:each|every)\\b(?![^.;]{0,40}\\b(?:doubled|tripled) or)[^.;]{0,30}?\\b(doubled|tripled)\\b(?! or)|\\b(doubled|tripled|doubles|triples)\\b(?! or)[^.;]{0,24}\\b(?:every|each)\\s+(?:single\\s+)?${step}\\b`, "i"));
  if (each && inOrder && v.every((x) => x > 0)) {
    const k = WORDS[(each[1] ?? each[2]).toLowerCase()], off = v.slice(1).map((x, i) => x / v[i]).filter((r) => r < k * 0.75 || r > k * 1.35);
    said.push([each.index, each.index + each[0].length]);
    if (off.length) problems.push(`says "${each[0]}", but one step is ${show(off[0])} times`);
  }
  const steady = t.match(/\b(?:grew|rose|climbed|risen|increased) (?:steadily|at every \w+|every \w+|in every \w+)|\bno down round\b/i);
  if (steady && inOrder) { const i = v.findIndex((x, k) => k && x < v[k - 1]); if (i > 0) problems.push(`says "${steady[0]}", but it falls from ${show(v[i - 1])} to ${show(v[i])}`); }
  // "nearly tripled", "roughly 5x", "3 times": some two bars have to stand in that ratio.
  const CLAIM = /(?:\b(nearly|almost|close to|just under|more than|over|at least|roughly|about|around|approximately)\s+)?(?:\b(doubled?|doubles|doubling|twice|tripled?|triples|tripling|quadrupled?|quintupled)\b|(?<![\d.$-])(?:(\d+(?:\.\d+)?)\s?(?:-|to)\s?)?(\d+(?:\.\d+)?)(?:x(?:'d)?\b(?!['\u2019]s)|[- ]times\b|-fold\b))/gi;
  for (const m of t.matchAll(CLAIM)) {
    if (said.some(([a, b]) => a <= m.index && m.index < b)) continue;
    const around = t.slice(m.index + m[0].length, m.index + m[0].length + 26);
    if (/^\s*(?:the )?(?:[\w-]+ )?(?:revenue|ARR|sales|earnings|multiple|EBITDA|DPI|TVPI|MOIC|return|digits?)\b/i.test(around)) continue; // a multiple of something else
    const k = m[2] ? WORDS[m[2].toLowerCase()] : Number(m[4]), low = Number(m[3] ?? k); if (!(k >= 1.5)) continue; // "3-4x" runs from low to k
    if (!m[2] && (v.some((x) => Math.abs(x - k) < 1e-9) || /\bmultiples?\b/i.test(t.slice(Math.max(0, m.index - 40), m.index)))) continue; // the bars are multiples themselves
    const [lo, hi] = UP[(m[1] ?? "").toLowerCase()] ?? LOOSE;
    if (ratios.some((r) => r >= low * lo && r <= k * hi)) continue;
    const near = ratios.reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a));
    problems.push(`says "${m[0].trim()}", but no two bars stand in that ratio (the nearest is ${show(near)} times)`);
  }
  return problems;
}
