# 8. Checking figures and charts

**In December 2026 we read a large set of our own charts against their sources, and found mistakes that every earlier check
had missed.** Those checks read the text. Nobody read the picture. This chapter is the kinds of mistakes we found, and the
rules that find such charts. We are still working through our older ones.

## What we found

Most common first:

| Fault | What it looks like |
|---|---|
| The caption contradicts the bars | "Each round doubled the last" over $30M, $35M and $70M. "6x all others combined" where the bars say 4x. |
| Two measures, dates or methods on one scale | Dollars next to gigawatts. One company's September figure in a race with another's from early last year. |
| A value the source does not support | A reported target drawn as a closed price. One round drawn as all money raised. |
| Bars that are not data | Yes and no drawn as 1 and 0. A missing figure drawn as zero. |

Others had been right once and were out of date, or named a source without linking to it.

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

We tried rules 2, 3, 4, 5 and 8 on a small random sample that we also read by hand. They caught every wrong chart in it, and
they flagged some right ones too. Two of the rules were added after we had seen the sample, so expect a little less on yours.

[`claims-checker`](../../scripts/claims-checker.mjs) covers rules 1, 2, 6 and 7 and part of 4. It also lists paragraphs with
a figure and no source link nearby. It needs no network and no model:

```console
$ node scripts/claims-checker.mjs --dir tests/fixtures/checks/site
chart   funding/page.tsx:11  "Acme rounds, $M": caption says "Each round roughly doubled", but one step is 1.17 times
chart   pricing/page.tsx:5  "Where the revenue comes from (illustrative)": calls its own numbers illustrative
figure  market.md:6  $48 billion, 31%: no source link nearby

3 files, 2 charts read. 1 block with an unsourced figure, 2 chart problems.
```

On an old site the list is long. Start with your most read pages,
and use `--file` with `--strict` in CI so that new pages start clean. A caption warning can also mean
that the caption is about a figure the chart does not draw. A reader cannot check that either, so fix it too.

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
