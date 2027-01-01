# 3. Incidents and guardrails: the day we noindexed our own site

## What happened

A routine change broadened a Next.js middleware `matcher` so that it ran on every request, to support a
subdomain rewrite. Deep in that middleware, an admin-only branch set
`X-Robots-Tag: noindex, nofollow, noarchive`. It had only ever been scoped by the matcher, never by
an explicit path check. For **28 hours** every public page told Google not to index it.

The same day, crawler fan-out on thousands of newly-rendered entity pages rate-limited the site's
self-fetches of its own data (HTTP 429). A retry with no backoff threw inside `generateMetadata`, and
Googlebot got **500s** on entity pages.

Daily impressions fell within days, while the 28-day rolling reports barely moved. Clicks were back at their earlier
level about a week after the fix, by September 22. (The search traffic we lost later this fall is a different event:
[chapter 7](07-incident-sitewide-filter-oct-2026.md).)

## Guardrails we built (all deterministic, zero LLM calls)

| Guardrail | Catches | How |
|---|---|---|
| Header check on key public URLs (CI, every deploy + periodic) | a stray `X-Robots-Tag: noindex` | Assert its absence on `/`, main hubs and a sample of pages |
| 5xx probe on entity templates | render-time errors served to crawlers | Hit a sample of dynamic routes every few hours |
| [`traffic-guard.mjs`](../../scripts/traffic-guard.mjs), daily | traffic cliffs and slow recoveries | 3 baselines: weekday, 7-day, and a clicks-only 4–5-week baseline |
| Protected-file pre-push gate | risky edits to SEO-critical files | Pushes touching middleware, the Next config, robots, sitemaps or the root layout need an explicit reviewed tag in the commit message |
| Deploy verification | "merged" ≠ "live" | Poll a `/version.json` for the merge SHA, then test live pages |
| Heartbeat for scheduled jobs | a dead server or stuck cron | Alert if no automation commit lands for N hours |

## Pages that vanish by accident

In December 2026 we corrected some company data. The data feeds a score, the score decides which pages may be indexed, and
one page out of about 7,500 quietly lost its place. Nothing failed, and no one was told. A page can leave search this way
through any data fix, template change or import.

So we keep a list of every page our released sitemaps have ever shown. A test compares each new build with it. A page that
is missing fails the test until someone fixes it or signs for it, with a reason, a name and a date.
[`visible-pages`](../../scripts/visible-pages.mjs) does the same for any site with a sitemap:

```console
$ node scripts/visible-pages.mjs --sitemap ./out/sitemap.xml
LOST   /funding
5 pages on the list, 3 in the sitemap, 1 lost without a decision.
Fix the page, or name it in visible-pages-removals.json with a reason, who approved it and the date.
```

Make the list from the **live** sitemap, right after a release. A list made from the build you are about to ship would
already miss the page you are about to lose.

## A loading screen that never left

On 12 of our tool pages a "Loading..." screen could stay on top of a tool that worked. Every check was green: status 200,
right title, right text. Only the reader could not use the page.

The tool sat in an `<iframe>` that was already in the server's HTML. The script removed the loading screen when the frame's
`load` event fired. When the tool arrived **before** the script had started, the event was missed, and the screen stayed. On
a fast connection to the tool and a slow one to the scripts, that is the normal order.

We forced the race both ways, on 12 pages at two screen widths. With the scripts held back, the tool was covered 24 times
out of 24. After the fix, 0 out of 24. The fix has two parts:

- Put the loading screen **behind** the content. Then it cannot cover anything, whatever the script does.
- When the script starts, check whether the content has already arrived. Never rely on the event alone.

The same trap waits in images, videos, fonts and embeds. Test it by delaying your own scripts for a few seconds and looking
at a screenshot.

## Rules we now follow

1. **Scope every header or robots rule with an explicit path check**, never only through a matcher or
   route group that someone may broaden later.
2. **Retry with backoff, and fall back gracefully in metadata.** A metadata function that throws turns a
   rate limit into a 500 for Googlebot.
3. **Alert on daily data.** Rolling windows are for trends, not incidents.
4. **Verify what a URL actually serves**: title, canonical, robots meta, `X-Robots-Tag`. Not just the
   status code. A "live" subdomain once returned 200 while serving the main site's homepage.
5. **Watch the deploy, not the merge.** Our build filter skipped deploys for changes under `scripts/`,
   but that folder held the build-time data generators. A data-quality fix merged, showed green, and
   never went live. Test that your "skip build" rules can't swallow code that runs during the build.
6. **Previews aren't production.** Behind deployment protection, pages that fetch their own data got
   302'd to a login and returned 500 on the preview. So we verify entity-page changes on production
   immediately after deploy, with a rollback ready.
7. **Audits must not become incidents.** Crawling your own site hard can trip your host's bot
   protection. Sample and pace ([`sitemap-health.mjs`](../../scripts/sitemap-health.mjs)).
8. **Alerts must reach a human.** Our cron alerts used macOS notification commands, which silently did
   nothing on the Linux server they had moved to. Test the alert path end to end.
9. **A page leaves the sitemap by decision only**, with a reason, a name and a date.
10. **Nothing that waits for a script may cover the content.**
