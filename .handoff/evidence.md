# Evidence session handoff (25 Dec 2026)

Branch `claude/evidence-siaya-kisumu`, level with main 8a1ec4f (merge 64c626c). Nothing is unmerged. PR #54 was closed as superseded because Release 28.4 (#53) carried its data.

## Rules (owner brief)
- Values for Siaya (041) and Kisumu (042) come from original PDFs. For each one record the SHA-256, the PDF page, and the table, row and column, and read it yourself.
- Every value is Provisional, with source, publication date, period, unit, confidence and page.
- Conflicts go side by side and are never averaged. Gaps are listed and never filled.
- Never invent pages, hashes, licences or approvals. Add nothing to `data/reviews.json`. Set `commercial_reuse` conservatively ("not_stated" when unclear).
- People by role only; no personal data. Contractor names are withheld from all output.
- Social media: public posts only, as leads, with a log.
- Never bypass bot checks, TLS or logins.

## Blocked hosts (gaps, never bypass)
- kefs.go.ke: certificate expired.
- kmhfr.health.go.ke: the proxy tunnel closes, so ward-level facility data is a listed gap.

## Held-kind workflow
1. New kind: `data/counties/kisumu/<kind>.json`, a schema in `schemas/county-<kind>.schema.json`, and a test in `scripts/test-county-<kind>.js` wired into the build.
   - Model it on `ngcdf.json` and its schema/test: sources[], observations[], conflicts[], gaps[].
   - The kind stays out of Kisumu's `public_kinds`. The pages session owns publishing (the `public_kinds` flip and the page).
2. After a data change, the build may ask for any of:
   - `node scripts/test-unpublished-counties.js dist --record-pdfs`
   - `node scripts/census.js --dist dist` (regenerate the census; never hand-edit it)
   - `node scripts/export-research-deliverables.js`
   - `node scripts/review-queue.js`
   - README "Status" count edits
3. Machine checks and review packs:
   - `node scripts/machine-check.js --index <pdf index> --county kisumu --keep-existing`
   - `node scripts/review-packs.js --county kisumu`
4. Update `docs/research/kisumu-handover-2026-11-28/delta-manifest.md` (one row per series), plus the dispositions file if it is an abstract table.
5. New gates since 23 Dec:
   - `qa:overflow` fails on any page wider than its viewport.
   - `check-payload.js` fails a new page over 600 KB or any recorded page that grows. Re-record only with the coordinator's agreement.
   - `test-abstract-html`: every public abstract record must be a `<td data-obs>` cell.

## Gates and merge protocol
- Run all 8 on a clean `git archive` of the head: build, smoke, typecheck, test:reports, qa:axe, qa:crawl, qa:overflow, verify:repro (must print "Reproducible"). About 75 minutes. Use NODE_PATH=$(npm root -g); Playwright is global.
- Check that origin/main hasn't moved.
- Send "MERGING NOW" to the pages session (session_01T36YaPmqcQrtAf8Ej7wpww) and the coordinator (session_01T36YaN4wx9gtbouBSvmaoC).
- Merge with `gh api -X PUT repos/papadanico/takwimu/pulls/N/merge -f merge_method=merge -f sha=<head>`, then send "main is free <sha>".
- Verify the Netlify deploy (site bf11e227-c98e-4258-aff6-d7660459aef1; check commit_ref, about 10-12 minutes) and the live URLs.
- Add a line to `docs/production-provenance.md` in time order, marking the previous line superseded.
- One merge at a time. Draft PRs end with the Claude Code footer and session link; no model names. Push often.

## Status 25 Dec 2026 (second evidence session)
- PR #60 carries urban (KISIP/KUSP, 61 values), adp (ADPs FY 2018/19-2025/26, 115 values, 14 county-total comparisons with CoB), and both kinds in lib/county-review.js with machine checks (tesseract installed via apt-get). Head 7f4aba0 passed all 8 gates (Reproducible 68abc472). The owner approved the merge; the coordinator merges it.
- Item 3 (FY2017/18 doubtful department cells) is blocked: libraryir.parliament.go.ke closes the proxy tunnel mid-exchange (5 tries, 25 Dec), and cob.go.ke has a bot check. Not bypassed; retry later.
- Gate runner: /tmp/claude-0/gates.sh <sha> (it git-inits the archive so verify:repro works; axe-core must be installed globally: npm i -g axe-core).

## Queue (coordinator order, each held, one PR)
1. **KISIP/KUSP** as kind `urban`. Not started: no sources, records or draft yet.
   - Tentative shape, already sent to pages (confirm it once the sources are read): `data/counties/kisumu/urban.json` and `schemas/county-urban.schema.json`.
   - Observation fields: programme (KISIP1|KISIP2|KUSP), phase, settlement|null, sub_county, ward|null, indicator, value, unit (KES|USD|count|km), basis (planned|actual|disbursed), period, source_id, page, table, row, column, confidence, read_method, status "Provisional", note.
   - Record at the level the document prints it, and never apportion down to settlements.
   - Sources: World Bank documents (PAD, ISR, ICR) and county documents only. Cross-reference the 10 KUSP lines in grants.json; don't duplicate them.
   - Pages is drafting Release 28.8 against this shape.
2. **Kisumu ADPs**: annual development plans, planned vs actual where the CoB reports allow.
3. **FY2017/18 doubtful department cells**: re-check against the original CoB PDF pages.

## Open items
- Scratch tools from this session (gate runner, per-source parsers p10-p25) lived in /tmp and are gone with the container. Each kind's data file and test in the repo are the record.
- PDFs read in this session aren't in the repo, except those in `data/source-manifest.json` (SHA-256 recorded). Fetch them again from the URLs in each source record.
