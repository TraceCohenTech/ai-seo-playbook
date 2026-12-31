# 7. What we changed and what we learned from the fall 2026 updates

Our search traffic dropped sharply in October 2026. It is still down at the end of December, and we are working on
getting it back. This chapter is what we checked, what we changed, and what Google itself has said since. The summer
results in this repo are real, and each carries its dates ([RESULTS.md](../../RESULTS.md)); they do not describe today.

Every statement below is marked as one of three things: **Google says** (with a link to Google's own page), **we
measured** (on [valueaddvc.com](https://valueaddvc.com)), or **we think** (a reading we cannot prove).

## The updates, by Google's own dashboard

| Update | Dates | What Google said about it |
|---|---|---|
| [September 2026 spam update](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history) | from Sep 24, 13 days 16 hours | |
| [November 2026 core update](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history) | from Nov 10, 13 days 20 hours | |
| [December 2026 core update](https://status.search.google.com/incidents/AXrqxXXdtSjj3672ux7X) | Dec 2 to Dec 18 | "how our systems understand and rank relevant content (including for longer and more complex questions)" |
| [December 2026 spam update](https://status.search.google.com/incidents/heo3hA3QQ3rnMjqxFW5z) | Dec 8 to Dec 9 | applies globally and to all languages |
| [January 2027 core update](https://status.search.google.com/incidents/fU879N8NogSGvAqh2dqp) | announced Dec 16, not released as of Dec 31 | "how our systems evaluate content, including freshness, especially when people ask longer, more complex questions" |

Our drop came on October 19. **We measured:** the dashboard lists no ranking update that starts or runs on that day, and
Search Console shows no manual action. The November and December updates have not brought our traffic back.

## Filter, demotion or indexing problem?

A sudden drop can come from three different causes, and each needs a different response. Diagnose first.

| Signal | Sitewide filter | Demotion | Indexing problem |
|---|---|---|---|
| Impressions | Fall by about the same share everywhere | Fall, often unevenly | Fall on the pages that dropped out |
| Position when shown | Held | Worse (page one becomes page two or three) | n/a, the page is not shown at all |
| URL Inspection | Indexed | Indexed | Not indexed, or excluded |
| Across page types, countries, devices | Uniform | Varies by page or topic | Follows the template or section that broke |

**We measured**, in the five weeks after the drop: it was about equally deep on every page type, in every large country
and on both devices; pages that were still shown held their positions; and most of the blog pages we sampled were still
in the index. **We think** that means Google chose not to show the site for most queries, which is why we call it a
filter. Google has not told us so.

If a drop sits in one section, country or device, it is **localized**. Look at what changed there (a template, a
redirect, a hreflang rule, a mobile bug) before you assume anything sitewide.

[`filter-detector`](../../scripts/filter-detector.mjs) runs this test offline on Search Console exports. Its verdicts are
SITEWIDE FILTER, DEMOTION, LOCALIZED, INDEXING PROBLEM, NO CLIFF or INCONCLUSIVE. The thresholds are heuristics, they are
listed in `--help`, and you can change each one.

```bash
node scripts/filter-detector.mjs --pages pages.jsonl --countries countries.csv --devices devices.csv \
  --cliff YYYY-MM-DD --pre-days 17 --indexed-share 0.95
```

## What we think contributed

Google does not say why a site is shown less. These are things we did in the weeks before. We cannot prove that any one
of them was the cause.

1. **A content burst.** About 49 new posts and about 218 rewritten posts went live between October 14 and 18. This is our
   leading explanation, because it was the biggest change in the days before.
2. **Paid cards next to rankings.** A sponsor page offered a labelled, paid card at the top of ranking pages, and
   sponsored articles. The links were marked, and the page said rankings were not for sale. A paid card above a ranked
   list can still read as paid placement.
3. **Unqualified paid links.** Some paid and affiliate links did not carry `rel="sponsored"`.
4. **Review markup on affiliate tool pages.** Review structured data on pages that earned affiliate revenue.

## What we changed

| Change | Why |
|---|---|
| Every paid or affiliate link carries `rel="sponsored"`, and a test fails the build if one does not | Google asks for it (below) |
| Sponsor cards sit in their own block, apart from the ranking and never numbered | A reader must see at a glance what is paid |
| Review markup is gone from the affiliate tool pages | We should not mark up reviews of products that pay us |
| Automated content is capped per day | A burst like October's cannot happen again |
| Fewer, deeper pages; existing pages are improved before new ones are written | The pages that held up best were mostly deep dives on companies people search for by name |
| Every chart and figure is checked against its source | [Chapter 8](08-checking-figures-and-charts.md) |
| Every change is proved before the merge and again on the live site | [Chapter 9](09-prove-it-before-you-ship.md) |
| No page can leave the sitemap without a named decision | [Chapter 3](03-incidents-and-guardrails.md#pages-that-vanish-by-accident) |
| A page's date changes only when its content really did | Google asks for it (below) |

One mistake after the drop: we renamed about 45 page addresses with 308 redirects (October 31 and November 5), hoping
cleaner URLs would help. We saw no benefit, and it added churn to a site that needed calm. We stopped.

## What Google likes and does not like, in its own words

Read on December 31, 2026. Follow the links; Google changes these pages.

| Google says | Where |
|---|---|
| Core updates "don't target specific sites or individual web pages". Wait at least a full week after one completes before you analyze your site. | [Core updates](https://developers.google.com/search/docs/appearance/core-updates) |
| "Avoid doing 'quick fix' changes (like removing some page element because you heard it was bad for SEO)." | [Core updates](https://developers.google.com/search/docs/appearance/core-updates) |
| "Deleting content is a last resort, and only to be considered if you think the content can't be salvaged." | [Core updates](https://developers.google.com/search/docs/appearance/core-updates) |
| Improvements can show in a few days, "but it could take several months", and there is no guarantee. | [Core updates](https://developers.google.com/search/docs/appearance/core-updates) |
| Adding a lot of new content, or removing a lot of old content, to seem "fresh" does not help: "No, it won't". | [Helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) |
| "Avoid changing a page's date unless the content has substantially changed." | [Attribution and factuality](https://developers.google.com/search/docs/fundamentals/gen-ai-attribution-factuality) |
| "Check your pages for factual errors, and update them when information changes." | [Attribution and factuality](https://developers.google.com/search/docs/fundamentals/gen-ai-attribution-factuality) |
| Many pages made mainly to manipulate rankings are scaled content abuse, "no matter how it's created". | [Spam policies](https://developers.google.com/search/docs/essentials/spam-policies) |
| A separate page for every variation of a question, made mainly to manipulate rankings or AI answers, breaks that same policy. | [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) |
| Buying or selling links for ranking is link spam. Mark ads and paid placements with `rel="sponsored"`. | [Spam policies](https://developers.google.com/search/docs/essentials/spam-policies), [outbound links](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links) |
| Unique content will likely matter more for AI search "than any of the other suggestions in this guide". | [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) |

What it says about AI answers, and about llms.txt, is in [chapter 1](01-geo-aeo.md#what-google-says-about-geo-and-aeo).

## Our predictions, scored

On November 27, 2026, before the work, we wrote down three predictions and promised to publish the misses.

1. **Blog impressions would rise to a set level by December 25. Wrong.** They stayed below even the floor we had set for
   giving up on the idea. Four weeks of fewer, deeper pages did not turn search around.
2. **Visits from AI assistants would grow by about half.** Not scored yet.
3. **At least 3 of 10 short videos titled as search queries would show in Google's video block.** Not scored yet.

We will add 2 and 3 here when they are scored.

## Lessons

1. **No bursts.** Publishing or rewriting hundreds of pages in a few days gives a search engine every reason for
   distrust. Cap automated output per day and keep it capped.
2. **Keep paid placements visibly apart from rankings.** Mark every paid link, and enforce it with a test. A policy
   document does not stop a missing attribute.
3. **No address churn.** After a drop, renaming URLs only adds noise. Fix the cause, then wait.
4. **Diagnose before you act.** Rewrites can help a demoted page. They are unlikely to help a page that still ranks well
   whenever it is shown. Check page types, countries, devices, position when shown, and indexing. Then decide.
5. **Do not judge an update while it rolls out.** Note the start and end dates, wait a week, compare full weeks.
6. **Write predictions down before the work.** It is the only way we would have admitted that the first one failed.
