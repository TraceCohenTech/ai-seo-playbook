# The AI SEO Playbook: SEO + GEO + AEO

**Free scripts and field notes that keep a content site found by Google, cited by AI, and correct.**

[![CI](https://github.com/TraceCohenTech/ai-seo-playbook/actions/workflows/ci.yml/badge.svg)](https://github.com/TraceCohenTech/ai-seo-playbook/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node 20+](https://img.shields.io/badge/node-20%2B-339933)

![claims-checker, visible-pages and glued-links finding five problems on a small sample site](docs/images/terminal.svg)

| Start with | It tells you |
|---|---|
| [`claims-checker`](scripts/claims-checker.mjs) | `caption says "Each round roughly doubled", but one step is 1.17 times` |
| [`visible-pages`](scripts/visible-pages.mjs) | `5 pages on the list, 3 in the sitemap, 1 lost without a decision.` |
| [`human-query-split`](scripts/human-query-split.mjs) | Which impressions are people and which are AI agents. On our blog, people clicked 0.95% of the time and machines 0.01%. |

## Quick start

```bash
git clone https://github.com/TraceCohenTech/ai-seo-playbook && cd ai-seo-playbook
node scripts/claims-checker.mjs --dir ../your-site/content
node scripts/visible-pages.mjs --sitemap https://yoursite.com/sitemap.xml --refresh
```

No install, no account, no key. The Search Console scripts also need `npm ci` and
[ten minutes of setup](docs/setup-gsc.md). Every script explains itself with `--help`.

**If it finds something on your site, please [star the repo](https://github.com/TraceCohenTech/ai-seo-playbook). That is how others find it.**

<!-- one line and a link go here -->

## Where this comes from

We run [valueaddvc.com](https://valueaddvc.com), a startup and venture-capital site with about 1,100 articles and thousands
of data pages. From June 25 to September 22, 2026 Google counted **11.08M impressions and 44.8K clicks**; from April 24 to
December 28, 2026, **16M+ and 71K+**. Those are results from those dates and do not describe today: our search traffic
dropped sharply in October, it is still down, and we are working on getting it back.
[What we changed and what we learned](docs/playbook/07-incident-sitewide-filter-oct-2026.md) is chapter 7.

All numbers, with their dates and methods, are in [RESULTS.md](RESULTS.md).

## Four things we learned the hard way

- **Your click rate mixes people and machines.** Almost half of our blog's page-one impressions came from AI agents that never
  click. A new title does nothing for those pages. [Chapter 1](docs/playbook/01-geo-aeo.md)
- **Most "wins" are not wins.** Against pages we left alone, new titles gained roughly 19 to 48 points in clicks. New
  descriptions gained nothing. [Chapter 2](docs/playbook/02-measurement.md)
- **Charts are where errors hide.** We read 889 of our own; 90 were wrong or misleading.
  [Chapter 8](docs/playbook/08-checking-figures-and-charts.md)
- **Google Search ignores `llms.txt`.** Google says so, along with much else about GEO and AEO.
  [Chapter 1](docs/playbook/01-geo-aeo.md#what-google-says-about-geo-and-aeo)

## The playbook

| # | Chapter | You'll learn |
|---|---|---|
| 1 | [GEO and AEO](docs/playbook/01-geo-aeo.md) | Being cited by answer engines, and what Google says about it |
| 2 | [Measurement](docs/playbook/02-measurement.md) | Matched controls, holdouts, and the traps that fake your wins |
| 3 | [Incidents and guardrails](docs/playbook/03-incidents-and-guardrails.md) | The day we noindexed our own site, pages that vanish, a loading screen that never left |
| 4 | [Entity pages](docs/playbook/04-entity-pages.md) | One page per entity, indexing on substance, honest structured data |
| 5 | [The content refresh system](docs/playbook/05-content-refresh-system.md) | Change fewer pages, and only the right ones |
| 6 | [Automation and cost](docs/playbook/06-automation-and-cost.md) | Running cron, AI routines and CI safely and cheaply |
| 7 | [The fall 2026 updates](docs/playbook/07-incident-sitewide-filter-oct-2026.md) | What we changed, what we learned, and what Google itself says |
| 8 | [Checking figures and charts](docs/playbook/08-checking-figures-and-charts.md) | What was wrong in our charts, and the rules that find it |
| 9 | [Prove it before you ship](docs/playbook/09-prove-it-before-you-ship.md) | A saved source for every figure, a merge check, a live check |

Plus a [prompt library](docs/prompt-library.md) with sourcing rules built in, and a [bot-traffic guide](docs/bot-traffic.md).

## All the scripts

<details>
<summary>30 scripts by job</summary>

### Understand your traffic (Search Console)
| Script | What it tells you |
|---|---|
| [`human-query-split`](scripts/human-query-split.mjs) | Human vs AI-agent impressions per page; the real retitle list |
| [`weekly-report`](scripts/weekly-report.mjs) | Week-over-week movers, trending queries, CTR triage |
| [`striking-distance`](scripts/striking-distance.mjs) | Pages at position 5–20 where a push pays off most |
| [`ctr-audit`](scripts/ctr-audit.mjs) | The click gap against a CTR curve fitted to *your* site |
| [`gsc-rewrite-candidates`](scripts/gsc-rewrite-candidates.mjs) | Title rewrite candidates (optionally human queries only) |
| [`cannibalization-detector`](scripts/cannibalization-detector.mjs) | Queries where your own pages compete; flagged for review |
| [`query-gap-miner`](scripts/query-gap-miner.mjs) | Queries you rank for without a page that targets them |
| [`refresh-tracker`](scripts/refresh-tracker.mjs) | Aging pages that are losing traffic |

### Measure changes honestly
| Script | What it tells you |
|---|---|
| [`matched-control-readout`](scripts/matched-control-readout.mjs) | Did the change work, compared with pages you didn't touch? |
| [`rewrite-measurer`](scripts/rewrite-measurer.mjs) | One change date vs a control band of similar-traffic pages; skips the change week and waits for complete data |

### Protect what you've built
| Script | What it catches |
|---|---|
| [`traffic-guard`](scripts/traffic-guard.mjs) | Daily traffic cliffs and slow recoveries (3 baselines) |
| [`filter-detector`](scripts/filter-detector.mjs) | After a cliff: sitewide filter, demotion or localized drop? Works offline on GSC exports |
| [`visible-pages`](scripts/visible-pages.mjs) | Pages that left your sitemap without anyone deciding it |
| [`sitemap-health`](scripts/sitemap-health.mjs) | Sitemap URLs that redirect, 404, are noindexed or canonicalize elsewhere |
| [`redirect-checker`](scripts/redirect-checker.mjs) | Redirect chains and sitemap URLs that redirect |
| [`broken-link-checker`](scripts/broken-link-checker.mjs) | Broken internal and external links |
| [`schema-validator`](scripts/schema-validator.mjs) | Invalid or incomplete JSON-LD (including Next.js and `@graph`) |
| [`meta-length-checker`](scripts/meta-length-checker.mjs) | Titles and descriptions that will be truncated |

### GEO / AEO and data quality
| Script | What it does |
|---|---|
| [`evidence-verifier`](scripts/evidence-verifier.mjs) | Checks every fact's quote is really on its source page before you publish |
| [`claims-checker`](scripts/claims-checker.mjs) | Finds figures without a source and charts whose caption contradicts their bars |
| [`ai-citation-tracker`](scripts/ai-citation-tracker.mjs) | Samples which domains AI engines cite for your queries (official APIs only) |
| [`factual-density-scorer`](scripts/factual-density-scorer.mjs) | How much specific, extractable fact a page carries |
| [`rewrite-detector`](scripts/rewrite-detector.mjs) | News stories re-reporting the same event under a new URL |

### Content quality
| Script | What it finds |
|---|---|
| [`content-audit`](scripts/content-audit.mjs) | Every page scored by traffic and quality, with review labels |
| [`thin-content-detector`](scripts/thin-content-detector.mjs) | Thin pages, with age and traffic guards before any noindex suggestion |
| [`template-detector`](scripts/template-detector.mjs) | AI template phrases (lists in [config/anti-ai-rules.json](config/anti-ai-rules.json)) |
| [`glued-links`](scripts/glued-links.mjs) | Words that lost their space next to a link: "according toAcme" |
| [`orphan-finder`](scripts/orphan-finder.mjs) | Pages nothing links to |

### Feeds and indexing
| Script | Use it for |
|---|---|
| [`websub-ping`](scripts/websub-ping.mjs) | Notifying a WebSub hub when an RSS/Atom feed that declares it changes |
| [`indexing-submitter`](scripts/indexing-submitter.mjs) | **Job posting and livestream pages only**, as Google's policy requires |

To run the weekly report on a schedule, copy [`examples/workflows/weekly-seo-report.yml`](examples/workflows/weekly-seo-report.yml) into your site's repo.

Configs (quality gates, title rules, refresh rules, schema rules…) live in [`config/`](config), and JSON-LD templates in
[`schemas/`](schemas). Sample outputs for the scripts are in [`samples/`](samples), generated from test fixtures.

</details>

<details>
<summary>Which scripts work on your site, and what <code>--dir</code> means</summary>

Some scripts read your site's **source files** instead of (or as well as) Search Console. `--dir` is the folder
in your website's own code repo that holds the pages, not a cache and not a special export format:

| Your site | Point `--dir` at |
|---|---|
| Next.js App Router | `./src/app` or `./app` (`blog/foo/page.tsx` is read as `/blog/foo`) |
| Next.js Pages Router | `./pages` |
| Markdown / MDX (Astro, Hugo, Jekyll, Eleventy, Gatsby…) | your content folder, e.g. `./content` or `./src/content/blog` |
| Static HTML | the built output folder, e.g. `./public` or `./dist` (most `--dir` scripts read `.html`) |
| WordPress, Webflow, Squarespace (no source files) | skip the `--dir` scripts and use the Search Console and URL-based ones |

Run the scripts from this repo and pass the path to your site's repo, e.g.
`node scripts/thin-content-detector.mjs --dir ../my-site/src/app`. Use `--ext` to change which file types are read. For
Markdown, a file's URL is its path inside `--dir`, so if `content/blog/foo.md` is served at `/blog/foo`, add `--url-prefix /blog`
where the script supports it.

| Needs | Scripts |
|---|---|
| Search Console only (`--site`) | human-query-split, weekly-report, striking-distance, ctr-audit, gsc-rewrite-candidates, cannibalization-detector, traffic-guard, matched-control-readout, rewrite-measurer, query-gap-miner (`--dir` optional) |
| A live URL or sitemap | visible-pages, glued-links, sitemap-health, schema-validator (`--url`/`--sitemap`), redirect-checker, indexing-submitter |
| Your source files (`--dir`) | thin-content-detector, claims-checker, glued-links, template-detector, meta-length-checker, factual-density-scorer, orphan-finder, broken-link-checker |
| Source files + Search Console | content-audit, refresh-tracker |
| Search Console exports (offline files) | filter-detector |

Setup details are in [docs/setup-gsc.md](docs/setup-gsc.md).

</details>

## Principles

1. **Measure against a control, or it didn't happen.**
2. **Separate humans from machines** before judging CTR.
3. **Every fact needs a source you can re-check.** AI answer engines reward being right.
4. **Structured data mirrors visible content.** No synthetic dates or invisible FAQs.
5. **Guardrails before automation.** If a machine can publish it, a machine should also be able to catch it.
6. **No tricks that need hiding.** Nothing here disguises automation or games a policy.

## Community

Everything here is free and stays free (MIT). [ROADMAP.md](ROADMAP.md) has what comes next, and
[CONTRIBUTING.md](CONTRIBUTING.md) how to add to it. Findings from other sites, with numbers and dates, are very welcome.

Built by [Trace Cohen](https://valueaddvc.com/tracecohen) at [Value Add VC](https://valueaddvc.com). MIT, see [LICENSE](LICENSE).
