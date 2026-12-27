# Pages session: Release 28.8 (Kisumu urban page: KISIP/KUSP), prepare only

Status 25 Dec 2026: no data yet. Evidence has not started KISIP/KUSP. No merge until its kind is on main (held).

## Tentative data shape (evidence, 25 Dec; may change after the sources are read)
- Kind `urban`, file `data/counties/kisumu/urban.json`, schema `schemas/county-urban.schema.json`, test `scripts/test-county-urban.js`. Same pattern as ngcdf: `sources[]`, `observations[]`, `conflicts[]`, `gaps[]`.
- Observation fields: programme (KISIP1 | KISIP2 | KUSP), phase, settlement (or null), sub_county, ward (or null), indicator (e.g. tenure_regularised_households, km_roads, allocation, disbursement), value, unit (KES | USD | count | km), basis (planned | actual | disbursed), period, source_id, page, table, row, column, confidence, read_method, status "Provisional", note.
- Amounts sit at the level the document prints them. Programme-wide records have settlement null. Nothing is apportioned. The KUSP grant lines in grants.json stay there and are cross-referenced.

## Page plan (/counties/kisumu/urban/), same pattern as water, transport and ngcdf
1. PageHead and CountyProvisional (the label appears once). Abbrs: KISIP, KUSP, ISR, ICR, PAD.
2. How to read: World Bank (PAD, ISR, ICR, financial reports) and county documents only, with no media or self-reports among the values. Contractor names are withheld. Values are shown as printed; planned, actual and disbursed figures are never added together. The ward gap is stated: wards are blank unless a document prints them, and nothing is apportioned to wards or settlements.
3. Programmes table: one row per programme and phase, with period, total allocation (unit and basis as printed) and source and page.
4. Settlements table: only settlement-level records, with sub-county, ward (or "not printed"), indicator, value, basis and source. There is no map unless wards are printed.
5. Programme-wide indicators (roads km, households regularised) by basis and period, each with a chart and its inline table view if there are two or more periods.
6. Conflicts side by side (the ngcdf pattern). Gaps listed, including the kisip.go.ke timeouts and the ward gap.
7. A cross-reference to the grants page lines (KUSP/KISIP grants, 10 records), linked and not repeated.
8. Payload under 600 KB. A table over 300 cells uses the 28.7 fragment pattern (FragmentDetails plus [fragment]/route.js).

## Publishing checklist (CLAUDE.md), once the data is on main and the owner asks to publish
- Registry: add `urban` to Kisumu pages and public_kinds, set meta.held false, and append "(published on /counties/kisumu/urban/)" to the title.
- lib/county-pages.js: add urban(slug), counts and nav.
- Regenerate machine-check and review-packs. Update the README page count (census).
- Tests: test-unpublished-counties covers public_kinds; add the urban page to the smoke checks.
