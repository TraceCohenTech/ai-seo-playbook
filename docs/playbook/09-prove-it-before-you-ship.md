# 9. Prove it before you ship

**"Merged" is not "live", and "live" is not "right".** Agents and people both report work as done when they mean that they
have stopped working on it. We now need a file that proves it. A script writes the verdict, and nobody may say "shipped"
without it.

## The three checks

| When | Question | Fails when |
|---|---|---|
| **Before the merge** | Can every new figure be found in a source we saved? | a figure, link or count has no evidence |
| **After the release** | Does the live page show the new fact, and is the old one gone? | the page errors, is noindexed, still has the old figure, or breaks at phone width |
| **Before the next build** | Does the exact commit pass every build step and test? | anything fails, or anything was not run |

Two rules make it work:

- **"Not checked" counts as a failure.** A check that was skipped must never look like a check that passed.
- **Every exception is printed.** An override needs a reason, and it shows up in the verdict line. If you see one, read it.

## The evidence file

One small file per change. Write it while you work; filling it in afterwards from memory defeats the purpose.

```json
{
  "sources": { "https://acme.example/annual-report": "saved/acme-annual-report.txt" },
  "pages": [
    { "path": "/blog/acme", "new": "$1.2 billion in 2026", "old": "$900 million in 2025" }
  ],
  "math": [
    { "page": "/blog/acme", "figure": "33%", "formula": "(a - b) / b", "inputs": { "a": 1200, "b": 900 } }
  ],
  "counts": "6 of the 9 rounds: counted in the table on the page, names listed here",
  "judgment": {
    "meaning": "Same company, measure, year and status as the source: full-year revenue, reported.",
    "comparisons": "Both years are from the same report.",
    "sameFactElsewhere": "/acme-valuation has the old figure too; fixed in this change."
  }
}
```

- **Sources:** the page text you saved when you opened it. Pages change, and a link proves only that a page exists.
- **Old and new:** the check looks for both. An old figure often lives on in the title, the FAQ or the structured data.
- **Math:** any figure you worked out yourself, with its inputs, so that a script can do the sum again.
- **Judgment:** one honest sentence for each question a script cannot answer. "Yes" is not an answer.

## The live check

Ask the page, not the deploy log:

1. The live build contains your commit (serve the commit hash at an address like `/version.json`).
2. Status 200, no `noindex` in the header or the page, the canonical points to itself, one `<h1>`.
3. The new fact is in the visible text and the old one is gone, in the text, title, description and structured data.
4. No sideways scroll at phone width, no script errors.
5. **Look at a screenshot.** The status code, the title and the text can all be right while a loading screen covers the
   page ([chapter 3](03-incidents-and-guardrails.md#a-loading-screen-that-never-left)).

If every page fails at once, suspect the checker first, then open the site by hand straight away.

## Tools here that do parts of it

| Part | Script |
|---|---|
| A quote is really on its source page | [`evidence-verifier`](../../scripts/evidence-verifier.mjs) |
| Figures without a source; captions against bars | [`claims-checker`](../../scripts/claims-checker.mjs) |
| No page has gone missing | [`visible-pages`](../../scripts/visible-pages.mjs) |
| Sitemap pages answer 200, are indexable and canonical | [`sitemap-health`](../../scripts/sitemap-health.mjs) |
| Structured data is complete | [`schema-validator`](../../scripts/schema-validator.mjs) |

## Checklist

- [ ] Every new figure is in a source text you saved
- [ ] The old figure is gone from the title, description, FAQ and structured data too
- [ ] You recounted every "6 of the 9"
- [ ] Skipped checks are reported as failures
- [ ] Someone looked at the live page on a phone-width screen
