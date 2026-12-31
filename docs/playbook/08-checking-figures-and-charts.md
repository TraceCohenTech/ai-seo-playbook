# 8. Checking figures and charts

**In December 2026 we read 889 of our own charts against their sources. 90 were wrong or misleading and 44 were out of
date: about one in seven.** Most had passed every check we had, because the checks read the text and nobody read the
picture. This chapter is what was wrong with them, and the rules that find such charts.

## What we found

All 889 charts stood on pages where a script had raised at least one flag, so the share for a whole site is lower. In a
sample of 20 charts it had not flagged, one was wrong.

| Result | Charts |
|---|---|
| The figures were in the source, or most of them were | 283 |
| Not found in the sources we could open | 241 |
| Our own count or calculation, not redone | 82 |
| The source refuses automated reading, so not checked | 81 |
| No source link at all | 68 |
| **Wrong or misleading** | **90** |
| **Out of date** | **44** |

The 90, sorted by their main fault:

| Fault | Charts | What it looks like |
|---|---|---|
| The caption contradicts the bars | 32 | "Each round doubled the last" over $30M, $35M and $70M. "6x all others combined" where the bars say 4x. |
| Two measures, dates or methods on one scale | 28 | Dollars next to gigawatts. One company's September figure in a race with another's from early last year. |
| A value the source does not support | 23 | A reported target drawn as a closed price. One round drawn as all money raised. |
| Bars that are not data | 7 | Yes and no drawn as 1 and 0. A missing figure drawn as zero. |

The commonest fault is also the cheapest to find, because **the chart holds its own evidence**. No source is needed to see
that $30M to $35M is not double.

## The rules that flag a chart

Each is a reason to look. None is a verdict.

1. The caption makes a claim the bars do not bear out: doubled, tripled, accelerated, "more than the rest combined".
2. No outside link in the article, or none within 25 lines of the chart.
3. At least half of the sources named under the chart are linked nowhere on the page.
4. Two units in one chart, or the words "blended", "compiled from" or "typical estimates".
5. A forecast, target or estimate among measured values.
6. A bar with a height for a value the page calls undisclosed.
7. The chart calls its own numbers "illustrative". Made-up inputs are fine in a worked example whose title says "Example".
8. The figure disagrees with a newer one on another page of your own site.

We tested rules 2, 3, 4, 5 and 8 on 40 random charts that we also read by hand. They caught all 12 wrong ones and
all 8 whose figures could not be confirmed, and they also flagged 5 of the 13 right ones. Two rules were added after we
had seen that sample, so expect a little less on yours.

[`claims-checker`](../../scripts/claims-checker.mjs) covers rules 1, 2, 6 and 7 and part of 4. It also lists paragraphs with
a figure and no source link nearby. It needs no network and no model:

```console
$ node scripts/claims-checker.mjs --dir tests/fixtures/checks/site
chart   funding/page.tsx:11  "Acme rounds, $M": caption says "Each round roughly doubled", but one step is 1.17 times
chart   pricing/page.tsx:5  "Where the revenue comes from (illustrative)": calls its own numbers illustrative
figure  market.md:6  $48 billion, 31%: no source link nearby

3 files, 2 charts read. 1 block with an unsourced figure, 2 chart problems.
```

On an old site the list is long: ours had thousands of paragraphs with an unlinked figure. Start with your most read pages,
and use `--file` with `--strict` in CI so that new pages start clean. About half of the caption warnings on our old charts
were real mistakes. The other half were captions about a figure the chart does not draw, which a reader cannot check
either.

**What no script finds:** a figure the linked source does not contain, or one that belongs to another company, date or
measure. Someone has to open the source. [`evidence-verifier`](../../scripts/evidence-verifier.mjs) helps when you store
each fact with its URL and quote.

## Fixing them

1. Open the source. If there is none, look for the original document, not another article.
2. Ask whether every bar is the same measure, date and status. If not, split the chart or drop it.
3. No source found? Remove the chart **and** the same claim in the text, title, description, FAQ and tiles. A figure that
   is gone from the chart and still in the title is not fixed.
4. A wrong figure gets a dated correction line.
5. Change the caption to what the bars show, or draw the figure the caption talks about.
6. Do it in order of readers. A page with many readers and a wrong chart comes before ten pages nobody opens.

## A small one: words glued to a link

JSX drops the space at a line break, so "according to" and a link on the next line print as "according toAcme". The source
looks right, and a spell checker reads the source. [`glued-links`](../../scripts/glued-links.mjs) finds them in JSX or in
live HTML from any site builder. The fix is `{" "}` at the end of the line.
