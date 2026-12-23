# Pages session handoff: Release 28.6 (payload)

As at 23 Dec 2026, about 20:00 UTC. main is 10b2fe1 (Release 28.5 live). Work branch: `claude/kisumu-phase2`, which carries the 28.5 provenance line (ca09d41).

## Goal of 28.6 (coordinator, 23 Dec)
- Emit abstract table bodies as one server-built HTML string (option 1), not as React element trees. Do not split tables into per-table sub-pages.
- Keep `data-obs` on every cell. The release guard and leak scan must still see every cell; add a test that proves it.
- Keep table semantics (`th scope`, `caption`) so qa:axe passes.
- Add a payload budget gate: fail any page over 600 KB first, then lower the limit to 500 KB once tables are converted.
- Pages: Kisumu education (1.75 MB), health (918 KB) and ngcdf (393 KB), and the Siaya equivalents.
- Also investigate: preview Lighthouse accessibility on the home page fell from 100 to 98 in 28.5. axe finds 0 violations.

## Where things are
- Abstract tables: `lib/county-pages.js` `abstractTables()` builds rows, cols, cells and notes; `components/county/AbstractTables.js` renders them (server component; `FoldTables` is client and folds `details.fold-table` on phones).
- Cell markup today: `<td data-obs={review.key}>` plus an optional `<span className="sr-only" data-needs-page-check>`. Withheld cells: `<span class="muted withheld">label</span>`.
- Guards that read cells: `scripts/test-unpublished-counties.js` (record-level leak scan of HTML, RSC, CSV, JSON and PDF; `--record-pdfs` rewrites `data/pdf-leak-scan.json`), `scripts/smoke-test.js`, `scripts/test-reviews.js` (`--synthetic` rejects values in memory and checks pages), `scripts/check-duplication.js` (`data-dup` exclusions).
- `qa:overflow` (`scripts/qa/overflow.js`) now fails on any page wider than its viewport. The 28.5 fix: `.tablewrap { position: relative; max-width: 100%; }` plus `min-width: 0` on grid items.

## Gate list (run on a clean `git archive` in /tmp/claude-0/clean via /tmp/claude-0/gates.sh)
1. `npm ci`
2. build as on Netlify (Node 20, no pdftotext)
3. smoke
4. typecheck
5. test:reports
6. qa:axe
7. qa:crawl
8. qa:overflow
9. verify:repro (runs in the checkout; do not edit files while it runs)

Use a long timeout: a full gate run takes 30+ minutes.

## Release protocol
1. Merge origin/main into the work branch.
2. Gate on a clean archive.
3. Send MERGING NOW to the parent (session_01T36YaN4wx9gtbouBSvmaoC) and to evidence (session_01T36YaPEWwtd16J7PQWzUBd).
4. Squash-merge with `gh api`.
5. Check the live site.
6. Add the provenance line to `docs/production-provenance.md`.
7. Send "main is free" with the SHA.

After a PDF-affecting change: reprint the PDFs (`make-reports-pdf.js` and `make-brief-pdf.js`, Kisumu and Siaya), rebuild, run `test-unpublished-counties.js dist --record-pdfs`, then `census.js --dist dist`.

## Open items
- 28.6 as above.
- Homa Bay (043) stays draft until the evidence session has a reviewable set.
- Evidence is collecting KISIP/KUSP (held); no merge is expected from it soon.

## Decisions after 28.6 (coordinator, 23 Dec)
- Ratchet payload budget approved (`data/payload-budget.json`; `check-payload.js --record` only lowers).
- 28.7 (after evidence's next merge):
  - Raw abstract or ledger tables over about 300 cells show an inline summary (totals, years, source and page) plus a `<details>` "Full table".
  - The full table is a static HTML fragment in the same route folder (for example `table-<id>.html`): noindex, not in the sitemap, and covered by the leak and data-obs scans. Without JS it is a plain link to the same fragment.
  - After that, lower each ratchet record.
  - Chart table views stay inline.
- Lighthouse home-page accessibility 98 (from 100): parked. axe is clean; its incompletes are pre-existing gradient contrast items.
