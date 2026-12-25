# Pages session: Release 28.7 (table fragments)

Branch `claude/kisumu-phase2`. main was c058813 (28.6) when 28.7 started.

## What 28.7 does
- Ledger pages (Siaya and registry counties): the page server-renders the initial measure (table plus its open cases); every measure is a static fragment `measure-<key>.html` in the route folder. `components/LedgerView.js` fetches a fragment on selection (`#led-table[data-loaded=<key>]` when in place); a list of plain links opens each fragment without JS. `?case=`/`#case` opens the case's measure via `caseIndex`.
- Kisumu findings: groups with more than 10 findings (`FRAG_FINDINGS`, components/county/FindingsTable.js) show a summary plus `components/FragmentDetails.js` ("Full table" details loading `table-<group>.html`).
- Kisumu education and health: abstract tables over 300 cells (`FRAG_CELLS`, components/county/AbstractTables.js) show size, years and the printed county total row, plus "Full table" from `table-<id>.html`. Chart table views and small tables stay inline.
- Fragments: route handlers `app/counties/.../[fragment]/route.js` -> `lib/fragment.js` (standalone doc, noindex, no script, provisional label, back link, optional explainer link). react-dom/server must be a webpackIgnore dynamic import.

## Gates touched
- New `scripts/check-fragments.js` (in build): noindex, no script, one data-fragment, data-obs, linked from page, not in sitemap; every data-fragment-href exists.
- `test-unpublished-counties.js`: fragments allowed under published pages and counted as shown; `test-abstract-html.js` reads `table-*.html`; `census.js` excludes fragments from the page count; smoke waits for `data-loaded`.
- check-osr-links scans fragments: fiscal fragments pass `explain` with the /learn/#own-source-revenue link.

## Payload (KB, before -> after)
Siaya ledger 1916 -> 1043; Kisumu ledger 1086 -> under 500; Kisumu education 1483 -> 596; Kisumu health 768 -> under 500; Kisumu findings 1171 -> under 500.

## Next
- Siaya ledger is still 1043 KB: the rest is OsrLedger, OsrSeries and PendingAtDate (not measure tables).
- Other pages over 500 KB: /kenya/, /datasets/, /counties/siaya/{audits,analysis/spending,sources,projects}, reports/siaya-fiscal-accountability, kisumu indicators/departments/library.

## 28.7 follow-up (coordinator decisions, 24 Dec)
- (a) Siaya ledger calc-b3 "every record with inputs" moved to /counties/siaya/ledger/table-calc-b3.html (FragmentDetails); the two OSR B3 charts keep their built-in inline table views and now state a source. Siaya ledger 1043 -> 554 KB.
- (b) Kisumu library: primary official list (369) shows a summary (years, publishers) and the ten most recent inline; "Full list" loads table-library.html (values: false, data-no-values: no provisional label or data-obs required). Library 850 KB -> under 500.
- (c) Departments, indicators and education stay at about 600 KB under their ratchet (no lower threshold, no RSC trim). 28.7 closes after this merge.
