# Results

The single source of truth for every number this repo quotes. Every figure comes from the Google
Search Console API for [valueaddvc.com](https://valueaddvc.com) (property `sc-domain:valueaddvc.com`),
has a stated window, and was pulled on **2026-09-24** unless a section says otherwise. If a number
elsewhere in this repo disagrees with this file, this file wins.

> **These are results from the summer of 2026, not today's traffic.** Our search traffic dropped sharply in October 2026 and
> is still down. What we changed and learned is in [chapter 7](docs/playbook/07-incident-sitewide-filter-oct-2026.md).

## Search performance (90 days to 2026-09-22)

| Window | Impressions | Clicks |
|---|---|---|
| Last 90 days (2026-06-25 → 2026-09-22) | **11.08M** | **44.8K** |
| Previous 90 days (2026-03-27 → 2026-06-24)* | 1.44M | 3.7K |
| Growth, 90d over 90d | **7.7×** | **12.2×** |
| Last 30 days (2026-08-24 → 2026-09-22) | **6.43M** | **24.9K** |

\*The previous window has 62 days of data because the property's data starts on 2026-04-24.

| Month | Impressions | Clicks |
|---|---|---|
| June 2026 | 1.12M | 3.2K |
| August 2026 | 3.46M | 17.1K |
| September 1–22, 2026 | 5.36M | 19.3K |

- **Peak day:** 1,232 clicks (2026-09-08); 367K impressions (2026-09-09)
- **Pages with at least one impression (90d):** 9,827; with at least one click: 3,458
- **Queries ranking in the top 3 (last 30d):** 5,063

## Human vs machine queries

Blog pages, visible queries only, 28 days to 2026-09-21
([`human-query-split.mjs`](scripts/human-query-split.mjs)):

| Query shape | Impressions | CTR |
|---|---|---|
| Human-shaped | 360K | 0.95% |
| Machine-shaped (AI agents, scrapers, SEO tools) | 301K | 0.01% |

## Measured changes

Matched control: untouched pages with ≥300 impressions in the *before* window, same windows
([`matched-control-readout.mjs`](scripts/matched-control-readout.mjs)). Ranges reflect different window
centers and whether the days around the change are excluded (the tool's default excludes ±3 days).
The effect is robust in sign; its size is ~19–48 points of lift over the control. See [Measurement](docs/playbook/02-measurement.md) for method and caveats.

| Change | n | Treated | Control |
|---|---|---|---|
| Title rewrites, Aug 19–21, 2026 | 35 | +27% to +53% clicks | −2% to +8% |
| Snippet rewrites, Sep 3, 2026 | 68 | +2% | +14% |
| Freshness refreshes, Sep 2026 | 10 | −38% | +14% (selection bias: pages picked at their news peak) |

## Since the property's data begins

| Window | Impressions | Clicks |
|---|---|---|
| 2026-04-24 to 2026-12-28 | **16M+** | **71K+** |

Rounded down. Most of it falls in the summer window above.

## The September incident

A site-wide `X-Robots-Tag: noindex` was live for about 28 hours (2026-09-16 to 2026-09-17). Daily impressions fell; clicks
were back at their earlier level by 2026-09-22. See [Incidents and guardrails](docs/playbook/03-incidents-and-guardrails.md).

## AI answers, one check

On 2026-11-27 we ran 30 search queries on Google, logged out, US English: an AI Overview appeared on 30 of 30 and cited us
on 3. See [chapter 1](docs/playbook/01-geo-aeo.md#what-our-own-tests-show).

## Chart audit, December 2026

889 charts read against their sources, all on pages a script had flagged: 90 wrong or misleading, 44 out of date. The full
table is in [chapter 8](docs/playbook/08-checking-figures-and-charts.md).

## Reproduce

```bash
node scripts/weekly-report.mjs --site sc-domain:yoursite.com
node scripts/human-query-split.mjs --site sc-domain:yoursite.com
node scripts/matched-control-readout.mjs --site sc-domain:yoursite.com --changes changes.json
node scripts/filter-detector.mjs --pages pages.jsonl --countries countries.csv --devices devices.csv --cliff YYYY-MM-DD
```
