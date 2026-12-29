# Evidence delta manifest: Siaya (041) and Kisumu (042), 28 Nov 2026

What the owner's 28 Nov handovers (`consolidated-siaya-kisumu.md`, `kisumu-complementary-evidence.md`, `handover.md`) added to the data layer, deduplicated against `census.md`, the Kisumu register (`docs/research/kisumu-2026-11-27/kisumu-sources.json`), `data/source-library.json` and `data/source-manifest.json`. Branch `claude/evidence-siaya-kisumu`.

Rules applied: every value comes from original PDF bytes with a SHA-256, the PDF page (not the printed page), table, row and column, read by Takwimu from the text layer and, where `read_method` says so, checked against the rendered page image. Every value is "Provisional: awaiting editorial review". Conflicts sit side by side, never averaged. No review records were written (`data/reviews.json` unchanged). Kisumu rows stay held in `data/counties/kisumu/indicators.json`: Kisumu was published by Release 8 (merged into this branch), but the `indicators` kind is not in its `public_kinds`, so these records stay off the site and the leak guard now scans for them.

## 1. Totals

| | Siaya (published, `data/indicators.json`) | Kisumu (held, `data/counties/kisumu/indicators.json`) |
|---|---|---|
| New values | 117 | 176 |
| Poverty (KPR 2022 Tables 4.3-4.5, Annex A1 SEs) | 18 | 18 |
| KDHS 2022 county fact sheet | 25 (6 duplicates not entered) | 31 (one bounded "<1") |
| Water utility (WASREB IMPACT 18) | 15 | 20 |
| KIWASCO tariff targets and web claims | - | 21 (11 targets/baselines, 10 claims) |
| Statistical abstract 2024 | - (no Siaya edition after 2015) | 47 |
| Agriculture and cage culture (KNBS NAPR 2025) | 39 | 39 |
| Lake fish landings (Economic Survey 2024, 2025) | 20 (lake totals, regional) | - (lake rows belong to the regional file) |
| Conflict cases | 0 | 4 |
| Gaps recorded in the file | 3 | 4 |
| Machine cross-check (second reading) | 72 agree, 45 not checkable, 0 disagree | 103 agree, 73 not checkable, 0 disagree |

After this delta: Siaya 4,122 values in 17 datasets; Kisumu 507 values (331 published, 176 held). 0 approved.

## 2. New sources (original bytes held outside git; hashes recorded)

| Source id | Document | SHA-256 (first 12) | Where registered | Licence; commercial_reuse |
|---|---|---|---|---|
| KNBS-KPR-2022 | Kenya Poverty Report 2022 (KNBS repository) | 89bd399537c8 | manifest `knbs-kpr-2022`, library, Kisumu register `KNBS-POVERTY-2022` (was manual-download) | CC BY-NC 4.0; not_permitted |
| KNBS-ES-2024 | Economic Survey 2024 | 0d07e095289c | manifest, library | CC BY-NC 4.0; not_permitted |
| KNBS-ES-2025 | Economic Survey 2025 | c37245d6eb13 | manifest, library | CC BY-NC 4.0; not_permitted |
| KNBS-KDHS-2022-FS-SIAYA | KDHS 2022 fact sheet, Siaya | 2833644fc3e7 | library | CC BY-NC 4.0; not_permitted |
| KNBS-KDHS-2022-FS-KISUMU | KDHS 2022 fact sheet, Kisumu | 6d24d6c94175 | Kisumu register | CC BY-NC 4.0; not_permitted |
| WASREB-IMPACT-18 | IMPACT 18 (FY 2024/25) | 93c826ddcf57 | already in library (siaya-climate); Kisumu register entry added | not stated; not_stated |
| KIWASCO-TARIFF-PROPOSAL-2026 | KIWASCO proposed tariff, public consultation | 6a099e8bfcb0 | Kisumu register | not stated; not_stated |
| KIWASCO-WEB-HOME / -STORY-2026-11-28 | KIWASCO web pages (HTML snapshots) | a287e800ff61 / 44dedfa1d408 | Kisumu register `KIWASCO-WEB-2026-11-28` | not stated; not_stated |
| KNBS-CSA-KISUMU-2024 | Kisumu Statistical Abstract 2024 (KNBS copy) | 96ce5eaf9585 | Kisumu register | CC BY-SA 4.0; permitted (check each table's own source) |
| KNBS-NAPR-2025 | National Agriculture Production Report 2025 | 72a8a2f73d12 | library | CC BY-NC 4.0; not_permitted |

knbs.or.ke fails TLS from here and was not bypassed; every KNBS file came from the KNBS DSpace repository and its MD5 matched the repository checksum. `commercial_reuse` is a new field in `schemas/county-indicators.schema.json`; if a later change on `main` adds the same field elsewhere, align the vocabulary (`permitted`, `not_permitted`, `not_stated`).

## 3. Duplicates (not re-entered)

| Item | Already held | Note |
|---|---|---|
| Siaya fact sheet: basic drinking water 49, basic sanitation 35 | `siaya-climate.json` kdhs22-water-basic 48.5, kdhs22-sanitation-basic 35.0 (KDHS main report) | same survey, more decimals |
| Siaya fact sheet: skilled birth 95, basic vaccination 88, stunting 19, IPTp3 34 | `siaya-health.json` sba-2022 94.9, imm-basic-2022 88.1, stunt-2022 19.2, iptp3-2022 33.8 (KIR) | same survey |
| Siaya WASREB Table 4.1 LIA population 67,722 and served 63,443; Sibo coverage 62, population in service area and served | `siaya-climate.json` wasreb18-* | only the LIA budget and other KPIs are new |
| Kisumu abstract 2024, county-hosted copy (`KISUMU-CSA-2024`, d3f38c77) | KNBS copy (96ce5eaf) | same 255 pages, same creation date (2025-09-08), identical text layer: a re-saved copy of one edition, not a second vintage |
| Abstract Tables 1.1.1-1.1.2 (population and projections) | `data/counties/kisumu/population.json` | reused; the 1,155,551 / 1,155,574 print difference was already recorded there |
| KDHS fact sheets, KPR 2022 bytes | gap-D sweep (`D-knbs-files.tsv`) held the fact sheets; same SHA-256 | not re-acquired as new evidence |
| Handover's Adaptation Fund concept note (Kisumu 39.0%) | KPR 2022 | reproduces the same survey; not independent, not entered |
| Strathmore SAFIC AgriIntel county profiles | KNBS NAPR 2025 and GCP 2025 (primary) | secondary reproductions; primary tables entered instead |

## 4. Alternate vintages

- Lake Victoria and Lake Kanyaboli landings: Economic Survey 2024 (2019-2023) and 2025 (2020-2024) kept as separate vintages. The overlapping years 2020-2023 are identical in both editions (2023 was provisional in 2024 and is unchanged in 2025).
- Kisumu KDHS fact sheet against the Key Indicators Report: skilled birth 98 (KIR 97.9), basic vaccination 79 (78.9), stunting 9 (9.1), IPTp3 26 (25.5): the same survey rounded; noted on each value.
- KIWASCO web "Our story" cites IMPACT 17 (FY 2023/24: NRW 37.03%, coverage 93.19%, sewer 18.67%); IMPACT 18 (FY 2024/25) gives NRW 32, coverage 93. Different years, not a conflict.

## 5. Conflicts (side by side, open)

| Case | Values | Hypothesis |
|---|---|---|
| kiwasco-collection-efficiency-2024-25 (Kisumu) | IMPACT 18 100%; KIWASCO web 98%; tariff cost table 105%; tariff target table 102% | different definitions (capped KPI, arrears in collections, monthly average) |
| kiwasco-connections (Kisumu) | IMPACT 18 65,697; KIWASCO web 50,053 ("currently") | undated web text or accounts against connections |
| kisumu-piped-households-vs-kiwasco-connections | Abstract 2023: 111,565 households (all providers); IMPACT 18: 65,697 KIWASCO connections | households against connections, all providers against one utility, calendar against fiscal year |
| kisumu-immunisation-admin-vs-kdhs | Abstract 2022: 89.70% administrative full immunisation (under-ones); KDHS 2022: 79% basic antigens (12-23 months) | administrative output over a weak denominator (Kisumu Central above 100%) against a survey estimate |
| KeFS county landings against Economic Survey lake total (not entered) | ES 2019-2023: 90,743; 88,223; 94,349; 86,394; 70,313 t. Handover's KeFS county sums: 92,759; 90,244; 96,367; 88,416; 72,276 t | KeFS side unverifiable (no bytes). Hypothesis: about 2,000 t a year of scope difference (another water body or riverine/dam catch counted in the county table) or a revision; in 2024 the ES total (67,575) equals the handover's five-county sum. Recorded as gap `gap-kefs-vs-es-lake-total` |

Source errors flagged (kept as printed, not corrected): Kisumu abstract Table 3.1.4 Nyakach 2019 = 133,408 households (other years about 13,700-14,500; the county total 223,073 carries the error); Table 2.1.2 "Gross County Product per capita" row labelled "Constant Prices (KSh Million)" (confidence 1). Siaya Lake Kanyaboli 2024 = 14.0 t against 84.3 t in 2023 (provisional; no reason printed).

## 6. Rejected or not entered

| Item | Reason |
|---|---|
| KeFS Fisheries Annual Statistics 2024, Table 3 and Figure 6 (60 county rows in the handover) | publisher TLS: kefs.go.ke sends only its leaf certificate and that certificate expired on 2026-09-14; not bypassed. No Internet Archive snapshot; no other copy found. Not one KeFS value is entered. |
| Handover "Headcount SE (Annex A1)" | entered, but with a caution: the printed SEs repeat across counties (2.27 for Siaya and Nyeri; 2.42 for Kisumu, Vihiga, Kisii, Nyamira), so they may be computed above county level |
| Mapping Poverty Report (Seme 59.7%, Muhoroni 26.0%, 445k poor) | only an unofficial fliphtml5 copy (HTTP 403 to automated clients); quarantined (`gap-kpr-mapping-poverty-kisumu`); never combined with KCHS 478k |
| Derived figures in the handover (combined Siaya+Kisumu headcount 38.68%, combined landings, shares of the five-county total) | Takwimu arithmetic on rounded or unverified inputs; not entered as values |
| Abstract tables excluded for privacy | 1.2.5, 1.2.7 (staff by ethnicity), 3.1.22, 3.1.23, 1.5.10, 2.8.1: small cells or group records |
| prototypes.chemuagencies.com "KMFRI" pages | vendor prototypes, untrusted; excluded |

## 7. Statistical abstracts

- Kisumu 2024: all 219 tables have a disposition in `abstract-dispositions-kisumu-2024.md` (imported 7, reused 3, duplicate 9, not extracted for privacy 6, pending fiscal reconciliation 12, not relevant 10, pending 172). The 219 found on their pages equal the 219 in the abstract's own list of tables.
- Siaya 2024: does not exist in the KNBS repository (Siaya editions: 2015 only) and none was found by web search (`gap-siaya-statistical-abstract-2024`). The 2015 edition is held and used.

## 8. Open gaps and dispositions (acquisition matrix)

Status words: held, partial, blocked, lead (URL recorded, document not read), not attempted (with reason). Owner of every next action: Takwimu research (this data layer) unless marked.

| Domain / item | Siaya | Kisumu | Disposition and next action |
|---|---|---|---|
| Fisheries: KeFS county landings 2013-2024 | blocked | blocked | expired TLS (above). Next: owner downloads in a browser that shows the certificate warning, or requests a copy from KeFS; then hash and read Table 3. Compare with Siaya CSA 2015 Table 6.3 (24,703 t 2013; 28,519 t 2014), which the handover's KeFS values (24,509; 28,385) do not match |
| Fisheries: lake totals 2019-2024 | held | n/a (regional) | done (ES 2024, 2025) |
| Fisheries: cage culture | held (NAPR 2024 Table 8.7) | held (NAPR 8.7; abstract 2.3.6 for 2022-2023) | 2019-2021 Kisumu cage harvest not available |
| Fisheries: KMFRI frame survey, CAS, LVFO | lead | lead | kmfri.go.ke reachable (200); catalogue pages only; next: locate the 2022 Frame Survey PDF |
| Health facilities by sub-county (owner list 2), 23 Dec 2026 | n/a | held (abstract kind) | Statistical Abstract 2024 Tables 1.4.1 (facilities by type and ownership, 2019-2023), 1.4.2 (beds and cots, 2019-2023), 1.4.16 (actual Level 2-5 facilities, 2023): 1,015 sub-county records, all columns add to the printed Totals; never apportioned to wards. Ward-level facility lists (KMHFL) remain a gap: kmhfr.health.go.ke unreachable from the build environment (proxy closes the tunnel), not bypassed. |
| Lake (owner list 1c), 18 Dec 2026 | gap | gap | no new public lake source beyond the indicators.json lake totals. Economic Survey 2026 Table 8.5(a) (KNBS copy, PDF p.242) reprints 2021-2024 unchanged (Lake Victoria 94,349; 86,394; 70,313; 67,575 t) and adds 2025: Lake Victoria 70,231 t, Lake Kanyaboli 17.6 t (provisional); entered in data/indicators.json as a third vintage (ids es2026-fish-landed-*, Lake Victoria (Kenya) and Lake Kanyaboli, never assigned to a county; machine check 9 agree, 1 not checkable). Blocked, not bypassed: kefs.go.ke (expired certificate), repository.eac.int LVFO frame surveys (expired certificate), iotc.org (connection reset at TLS), statistics.kilimo.go.ke (proxy tunnel closed), knbs.or.ke (certificate chain). The lake page stays held. |
| Poverty 2022 | held | held | done; small-area estimates quarantined |
| Poverty 2015/16 and 2021 | partial (2015/16 in history.json; 2021 report not found) | partial (register values) | next: KNBS repository search for the 2021 Kenya Poverty Report |
| KDHS 2022 county | held (fact sheet + KIR + main report) | held (fact sheet; KIR values in gap D) | next: main-report county tables with confidence intervals for the "<1" value |
| Water: WASREB IMPACT 18 | held | held | next: IMPACT 17 and earlier editions for a series; final gazetted KIWASCO tariff (not found) |
| Water: KIWASCO claims | n/a | held as claims | conflicts open |
| Water: LVSWWDA projects (W01), KES 48bn plan (W02) | lead | lead | pages reachable (200); announcements, not allocations; next: strategic plan, contracts and completion certificates |
| Urban: KISIP2 | n/a | lead | kisip.go.ke timed out twice (28 Nov); Kenya News Agency article reachable (claim of KES 1.3bn, six settlements); World Bank financial report PDF reachable (37 MB, not read) |
| Agriculture: crops | held (maize, sweet potato, cassava 2020-2024; sugar by factory) | held (same; rice and sorghum per AFA Yearbook not acquired) | next: AFA Yearbook 2025 tables 63, 69, 71 |
| Economy: GCP | held (siaya-economy.json) | held in gap D (not in a Kisumu data file) | Kisumu GCP file belongs to the phase-2 session's sector pages |
| Fiscal: CoB FY 2019/20 | gap A (done) | gap A (done) | not repeated |
| Fiscal: abstract revenue and spending tables (2.1.3-2.1.6, bursaries) | n/a | pending | compare with the Kisumu fiscal ledger before entry |
| Governance: Siaya ADP 2025/26 participation report | lead | n/a | the county page announces it but attaches no report; next: request the report |
| Governance: Kisumu Assembly participation policy, 6 Jun 2023 notice | n/a | blocked | kisumuassembly.go.ke serves a bot challenge ("One moment, please..."); not bypassed |
| Academic (Simiyu 2019, Sifuna 2014, Othoo 2020, delegated management 2025) | n/a | lead | DOI pages reachable except Taylor & Francis (403); metadata only; not appraised; site studies, never county estimates |
| Social media | lead | not attempted | official Siaya accounts found by reciprocal links on siaya.go.ke (X `siayacounty1`, Facebook, YouTube `@countygovernmentofsiaya1468`, TikTok `@siayacounty`); no individual post inspected (platforms need JavaScript or login; no login used). Kisumu official links not reachable (assembly bot challenge). Roles only, no personal data |
| Demography, health beyond KDHS, education, social protection, gender, transport, energy, climate, environment, housing, tourism, justice | as held before this delta | abstract tables pending (see dispositions) | not attempted this round beyond the abstract; queued by priority |

## 9. Access log (28 Nov 2026)

| Address | Result |
|---|---|
| https://kefs.go.ke/sites/default/files/2025-07/Fisheries%20Annual%20Statistics%202024.pdf | TLS: incomplete chain; with the issuer's intermediate, certificate expired (notAfter 2026-09-14). Not bypassed |
| https://archive.org/wayback/available (KeFS PDF) | no snapshot; web.archive.org CDX connection reset |
| https://www.knbs.or.ke/ (all) | TLS fails (as in gap D); KNBS repository used |
| https://kiwasco.co.ke/, /about-us/our-story/ | 200; HTML snapshots hashed |
| https://wasreb.go.ke/ (IMPACT 18, KIWASCO tariff) | 200 PDF |
| https://www.kisumu.go.ke/wp-content/uploads/FINAL-KISUMU-CSA-2024.pdf | 200 PDF (duplicate edition) |
| https://kisumuassembly.go.ke/ (three addresses) | 200 with a bot-challenge page; not bypassed |
| https://kisip.go.ke/, https://www.kisip.go.ke/ | timeout |
| https://doi.org/10.1080/00220388.2025.2462031 | 403 |
| https://fliphtml5.com/pqhnt/Mapping-Poverty-Report-in-Kenya/148/ | 403 |
| LVSWWDA, GAA, KNA, World Bank, Siaya county pages, KMFRI, Adaptation Fund, MyGov, SAFIC, PMC, PubMed | 200 |

## 10. Files changed

- New: `schemas/county-indicators.schema.json`, `data/indicators.json`, `data/counties/kisumu/indicators.json`, `scripts/test-indicators.js` (in `npm run validate` and `npm run build`), `docs/research/kisumu-handover-2026-11-28/abstract-dispositions-kisumu-2024.md`, this file.
- Wired: `lib/county-registry.js` (kind `indicators`), `lib/county-review.js`, `lib/county-pages.js` (page counts cover public kinds only), `scripts/county-leaks.js` and `scripts/test-unpublished-counties.js` (sentinels for held indicator records), `lib/review-status.js`, `lib/review-pack.js`, `lib/siaya-topics.js` (catalogue `siaya-indicators`), `scripts/build-data.js` (publishes `indicators.json`), `scripts/test-reviews.js`, `schemas/reviews.schema.json`.
- Page: `app/counties/siaya/people/` poverty section shows the 2022 estimates through the review mask (the old "no recent figure" line was wrong after this delta); `data/history.json` poverty gap text updated without values.
- Regenerated: review packs, machine checks, review queue, research deliverables, report PDFs.

## 11. Licence questions (parent session request), checked 28 Nov 2026

Each answer is from the publisher's own record. The KNBS DSpace repository, `repository.knbs.or.ke/server/api/core/items/<id>`, gives fields `dc.rights` and `dc.rights.uri`. knbs.or.ke itself fails TLS from here.

| Document | Repository item | dc.rights (as recorded) | dc.rights.uri | commercial_reuse |
|---|---|---|---|---|
| KNBS Gross County Product 2025 | 7b86f948-dc7c-4862-952a-a18169e6d136 | Attribution-NonCommercial 4.0 International | http://creativecommons.org/licenses/by-nc/4.0/ | non-commercial only |
| KNBS Gross County Product 2024 | 8eb93ffa-014f-4e8f-8ff2-a1c1d6d4187f | Attribution-NonCommercial 4.0 International | http://creativecommons.org/licenses/by-nc/4.0/ | non-commercial only |
| Siaya County Statistical Abstract 2015 | 023678b8-6251-4ea4-8d30-9a201acde629 | Attribution-NonCommercial 4.0 International | http://creativecommons.org/licenses/by-nc/4.0/ | non-commercial only |
| Kenya Demographic and Health Survey 2022, Volume 1 | c2764a2a-2662-49a9-9268-8e065cd507b8 | Attribution-NonCommercial 4.0 International | http://creativecommons.org/licenses/by-nc/4.0/ | non-commercial only |
| KDHS 2022 Siaya fact sheet (and Kisumu, a33ddaa3) | eaf54dcf-c06d-4e57-8ddc-f1fbd51304bd | Attribution-NonCommercial 4.0 International | http://creativecommons.org/licenses/by-nc/4.0/ | non-commercial only |

KDHS copies hosted by the DHS Program (dhsprogram.com FR380 and PR143) fall under the DHS Program terms of use. The terms page (https://dhsprogram.com/Legal/Terms-of-Use.cfm) returned "Error Occurred While Processing Request" on 28 Nov 2026, so this check could not confirm its wording. The existing records keep "link and cite; do not republish tables without permission" for the DHS-hosted copies. The KNBS-hosted KDHS volume is CC BY-NC 4.0. The two copies have different licences, and both rule out commercial reuse.

Conclusion: the `licence_check_needed` flags for KNBS GCP, the Siaya abstract 2015 and KDHS 2022 can be closed as **CC BY-NC 4.0 (non-commercial only)**, on the KNBS repository records above. This matches the `non-commercial-only` value the integrator gave the five KNBS records added in Release 9.

## 12. Kisumu depth (owner, 28 Nov 2026: "Kisumu carries even more detail than Siaya")

- New held kind `abstract`: `data/counties/kisumu/abstract.json`. It uses the indicators schema, adds `sector` (the pages session's domain list) and `sub_county`, and holds 5,989 values. The kind is not in Kisumu's `public_kinds` until its pages exist; the leak guard scans its record ids.
- Method: every row and column of the 60 Kisumu Statistical Abstract 2024 tables whose layout parses cleanly, read from the PDF text layer.
  - A table is accepted only if every data line parses and each row has exactly one cell per column. Two-level headers (e.g. Male / Female / Total under each year) are accepted only when the sub-header line has exactly the right labels.
  - Sub-county rows are summed against the printed Total. Where they do not add up, both are kept as printed and the value is flagged (confidence 2).
  - ".." cells (not available) are not entered.
  - Sampled tables were checked against the page images (1.3.4 ECDE enrolment, 1.6.1-1.6.4 library service); all values matched.
- Not entered:
  - privacy small-cell tables (1.2.5, 1.5.9, 4.3.3);
  - fiscal tables, which await the ledger comparison (2.1.3-2.1.5, 3.1.16, 3.1.17, 3.1.24);
  - population projections already held (1.1.1, 1.1.4);
  - GCP (2.1.1: KNBS GCP reports are the primary);
  - tables already entered as county totals in `indicators.json` (1.4.5, 1.4.12, 2.3.6, 2.1.2);
  - the 115 tables whose layout could not be verified automatically (merged or wrapped headers). These stay pending, each listed in `abstract-dispositions-kisumu-2024.md`.
- One likely source error seen on the page image (kept as printed): Table 1.3.4, Muhoroni / Masogo-Nyang'oma 2020, public 10,672 + private 10,496 = total 21,168, about ten times the neighbouring wards.
- Count after this release: Kisumu 6,496 values (331 ledger, audits and population; 176 indicators; 5,989 abstract) against Siaya's 4,122.
- Ward register (follow-up): Table 1.7.1 registered voters by sub-county, ward and sex for 2013, 2017 and 2022. That is 315 values for 35 printed rows, all in `abstract.json` (table_id `csa24-1.7.1`).
  - Groups come from the page image; every row checks (male + female = total).
  - Each value is keyed to the IEBC ward slug and code from the pages session's `geography.json` (Gazette Notice 13904 of 2025). Two names differ from IEBC's: "Chemelil/ Tamu" is IEBC's chemelil, and "Muhoroni" is IEBC's muhoroni-koru.
  - Printed oddities are kept as printed: "Kobura" appears under both Nyando and Kadibo (the Kadibo row is not matched to an IEBC ward), and only four Nyakach wards are printed (north-nyakach, 1217, is absent).
  - The ward-to-sub-county map also filled `sub_county` on 2,315 other abstract ward rows. 3,257 abstract values now carry an IEBC ward slug. All 315 new values agree with the OCR second reading.
- Count: Kisumu 6,811 values (331 + 176 + 6,304) against Siaya's 4,122.
- Corrections (28 Nov 2026, after a check by the pages session and a new uniqueness test). All values stay as printed; only labels and keys changed, and the count is unchanged at 6,304.
  - Ward joins on sub-county rows removed. The back-fill had joined rows printed as the sub-county "Muhoroni" to ward muhoroni-koru: 241 values in 32 sub-county tables. Ward fields are now set only in tables printed by ward: 1.3.3, 1.3.4 and 1.3.6-1.3.8 (ECDE), 1.4.3 (community health promoters) and 1.7.1. Within those, "Muhoroni/ Koru", "Awasi/ Onjoko", "North Nyakach" and "Kobura" are matched from each page. In those tables Kobura is printed under Kadibo only. Every ward row in the six tables now carries a ward slug: 3,281 ward-keyed values in all. `test-indicators` fails any sub-county row that carries a ward.
  - Table 1.4.3: the eight "Total" rows are sub-county subtotals printed after each sub-county's wards, not county totals. They now carry `sub_county` and geography sub-county, and each is sum-checked against its wards. One subtotal does not add up: Nyakach 2023 female, wards 373 against a printed 375; both kept.
  - Tables 1.4.11 (ART) and 1.4.14 (malaria cases) print two age blocks under the same sub-county labels. The new field `age_group` records "Under 5 years" or "Over 5 years" as printed. In 1.4.11 the 2023 male figure exceeds the female figure in every row, the reverse of 2020-2022. This may be a column swap; the values are kept as printed and flagged (confidence 2).
  - Labels the parser lost where a printed label spans several rows, now assigned by print order from the page layout:
    - 2.2.1 weights and measures: category and unit;
    - 2.3.5 beehives, 2.3.9 irrigated acreage and 3.1.9 trees planted: sub-county.
  - New test: no two values in a table may share row and column unless `age_group`, `sub_county` or `ward` tells them apart.
- Release 19 evidence (28 Nov 2026, merged as main 7f18bbc), all held:
  - `findings`: 104 coded Auditor-General findings, from the County Executive 2023/24 (48) and 2022/23 (56) reports.
  - `departments`: CoB budget, exchequer, expenditure and absorption by department, FY 2014/15 (Table 21), FY 2015/16 and 2016/17 (Table 3.51), FY 2017/18 (Table 3.51, 12 cells doubtful as printed), FY 2018/19 (Table 3.49), FY 2019/20 (Table 3-84, report from cob.go.ke) and FY 2020/21 (Table 3.96), all added 29 Nov 2026, and FY 2021/22-2024/25; 162 rows over eleven years (FY 2014/15-2024/25), read from page images.
  - `water` (added 18 Dec 2026, held): KIWASCO's KPI row (printed "Kisumu") in the WASREB IMPACT overall ranking table, editions 8 to 18, FY 2013/14 to 2024/25 except FY 2015/16 (IMPACT 10 covers 2015/16 and 2016/17 in one table, recorded as 2016/17 with a note); 12 indicators per edition (drinking water quality, non-revenue water, coverage, hours of supply, staff productivity, personnel cost share, collection efficiency, O&M cost coverage, metering, score, two ranks), 132 values read from page images (text layer agreed where present). IMPACT 8-17 downloaded from the public wasreb.go.ke issue pages and hashed. Not yet read: IMPACT 1-7 and the general data tables of IMPACT 8-17. Unlocks the hub's Water (KIWASCO) topic (owner list 1b).
  - `transport` (added 18 Dec 2026, held): Kisumu rows of KNBS Economic Survey road tables, from the registered KNBS repository copies (same SHA-256 as data/source-library.json). KeRRA Class C rural roads by surface type 2023, 2024, 2025* (ES 2026 Table 11.9; the 2025 rise follows the 2025 Road Inventory and Condition Survey mapping previously unmapped roads, noted on each record); Roads 2000 programme status 2021-2024 (ES 2024 and ES 2025 Table 11.9; 2022 and 2023 printed by both editions, kept side by side, they agree); three major road works with both ends in Kisumu (Kisumu Boys - Mamboleo, Mamboleo Junction - Miwani, Miwani - Chemelil) as at December 2023, 2024 and 2025 (Table 11.11). 57 values, read from the text layer and checked against the rendered page; machine check 39 agree, 0 disagree. Gaps listed in the file: Kisumu airport traffic (the survey prints JKIA, MIA and "other airports" only), Kisumu port, KURA urban roads, Class C before 2023, R2000 2020 and 2025, cross-county projects (Kisii - Ahero; Chemelil - Muhoroni - Kipsitet), road accidents. Unlocks the hub's Transport topic for roads (owner list 1d); airport and port remain gaps. Extended the same day with Kisumu County Statistical Abstract 2024 Tables 2.5.1 (2023 road length by class and sub-county), 2.5.3 (KeNHA, KURA and KeRRA length by surface, 2019-2023) and 2.5.4 (2023 public service vehicles): 115 more values (172 in all), ".." cells listed as gaps, sums tested (the abstract's International Trunk row and grand total do not sum as printed and say so); two conflicts of definition shown side by side (KeRRA 2023: Class C 204.9 km in ES 2026 against 454.8 km "covered" in the abstract). Table 2.5.2 excluded (mixed units in one column). Machine check: 5 abstract cells disagree because OCR misread the condensed font; re-read at 300 dpi and kept as printed.
  - `projects` (extended 18 Dec 2026, published kind): the 10 projects of CoB FY 2019/20 Table 3-83 (PDF p.171, report COB-COB-REPORT-2019-20), read from the page at 300 dpi; text layer and machine check agree (30 of 30). FY 2020/21 has no Kisumu project table: the report states the County Treasury did not provide a schedule (PDF p.182); recorded as a gap, not filled.
  - `ngcdf` (added 18 Dec 2026, held): NG-CDF receipts and payments for Kisumu's seven IEBC constituencies (Kisumu East, West, Central, Seme, Nyando, Muhoroni, Nyakach), from 71 Auditor-General reports FY 2013/14 to 2023/24 (Parliament library copies, MD5 checked, SHA-256 registered; 3 duplicate uploads recorded as duplicates). Four lines per year (transfers from the Board, total receipts, total payments, surplus or deficit), 504 values read from page images of scanned reports (the OCR layer was wrong in places and not used); each report's prior-year column kept as a second vintage, 28 differences between reports listed as conflicts, never averaged; 2 malformed prints kept as doubtful. Gaps listed: years with no report. FY 2024/25 accrual-format reports entered as a separate series (basis "accrual", 28 values from the IPSAS Statement of Financial Performance, labelled not comparable to receipts/payments; machine check 28 agree); Kisumu East's FY 2024/25 column heading is printed as the template text "Insert Current FY", 6 Board and National Assembly disbursement reports not read, project annexes not coded. No personal names. Owner list 2 (ward depth): NG-CDF per constituency.
  - `urban` (added 25 Dec 2026, held): KISIP 1, KISIP 2 and KUSP in `data/counties/kisumu/urban.json`, from World Bank project documents (KUSP PAD 117002-KE and ICR00006535; KISIP 1 PAD 58267-KE and ICR00005017; KISIP 2 PAD3360) and Kisumu ADPs 2018/19 to 2024/25 (KIPPRA copies, SHA-256 matched the register). 61 values from born-digital text layers: the KUSP PAD indicative UDG for Kisumu (KSh 773,573,300; the PAD's own KSh 2,000-per-resident rule gives 766,888,000, noted), four national programme figures flagged as not Kisumu values, the ICR's Kisumu parks count (printed "Kisumu (4)" with Kisumu listed twice; confidence 1), ADP revenue projections FY 2018/19 to 2022/23 (UDG and UIG separate where printed), ADP 2018/19 KUSP planned projects (the printed KUSP total 750M does not sum; one "100 – KUSP" cell doubtful), ADP 2022/23 and 2023/24 review tables (cost and completion per project) and ADP 2024/25 plans (KISIP 1.3b; KUSP 100m Ahero-Awasi). Six conflicts side by side (PAD vs ADP planned money; five projects whose ADP 2022/23 "actual" equals the next ADP's estimate). Nothing apportioned to wards or settlements; ward is filled only for project locations printed in ADP 2022/23 Table 8. Gaps: ward-level spending, KISIP 1 Kisumu figures (not in the PAD or ICR), KISIP 2 ISRs (World Bank server error), per-municipality KUSP disbursements (CoB receipts stay in grants.json), ADP 2023/24-2025/26 revenue tables, KUP audit reports (different programme). Contractor names withheld. Test: `scripts/test-county-urban.js`.
  - `adp` (added 25 Dec 2026, held): Kisumu Annual Development Plans FY 2018/19 to 2025/26 in `data/counties/kisumu/adp.json`: each plan's proposed budget by sector (sectoral resource requirements) as printed, 115 values from the KIPPRA copies (SHA-256 matched the register), read from born-digital text layers. Units converted to KSh million (B and shillings); two 2018/19 amounts printed without a unit read from their printed percentages and say so; the 2022/23 heading says ("000") but the amounts are millions (noted, confidence 2). Totals tested: FY 2018/19 (sectors add to 9,759 against 9.309B) and FY 2020/21 (10,789 against 10.4B) do not sum and say so. 14 computed comparisons of each plan's total with the CoB department table total (approved budget and expenditure, recurrent + development) for FY 2018/19 to 2024/25. Sector names are never mapped to CoB departments (gap). Gaps: department-level comparison, FY 2025/26 actuals, ADP 2017/18 and earlier, ADP 2026/27 (county upload failed), ward allocations. Test: `scripts/test-county-adp.js`.
  - `abstract` (extended 25 Dec 2026, held tables): Kisumu Statistical Abstract 2024 Tables 2.1.3 (NG-CDF allocation by constituency, printed under "Sub County"; Kadibo ".."), 2.1.4 (county revenue by source), 2.1.5 (revenue by stream) and 2.1.6 (development and recurrent approved estimates and actual expenditure by department), FY 2019/20 to 2023/24: 598 values from the KNBS repository copy (SHA-256 matched), every column adds to its printed Total and every department's development + recurrent equals its total; machine check 591 agree, 7 not checkable. 29 conflicts listed side by side, never averaged: 13 county totals against the CoB department table (approved estimates agree; actual expenditure differs, e.g. FY 2023/24 development KSh 2,665.6 million in the abstract against 1,550.46 million in CoB), 11 against the fiscal ledger (own-source revenue, equitable share), and 5 inside the abstract (Table 2.1.4 own-source revenue against the Table 2.1.5 stream total). Not in public_tables; the pages session decides publication.
  - `abstract` (extended 27 Dec 2026, held tables): Statistical Abstract 2024 education Tables 1.3.11 (primary enrolment by sub-county, type and sex; 2022 not printed), 1.3.13 (KCPE candidates), 1.3.17 (secondary enrolment by form and sex) and 1.3.18 (public primary teachers by sex), 2019-2023: 866 values by KNBS sub-county (8, incl. Kadibo where printed). 1.3.11, 1.3.13 and 1.3.18 add to their printed Totals; 1.3.17 has print inconsistencies (Kisumu West 2019 row with a blank cell, not entered; several Form sub-totals that do not add; 2021 and 2022 blocks nearly identical), kept as printed with notes and confidence 2 (77 cells). 1.3.13 Kisumu West 2019 repeats Kisumu East. Table 1.3.20 (KCSE mean grade) not entered this round (grade-distribution layout). Not in public_tables.
    - Every department column sums to its printed total, and all 24 totals agree with `counties-cob.json`.
    - One source inconsistency is kept: in 2021/22 the Office of the Governor's recurrent absorption is printed as 38.3%, but its own amounts give 81.4%.
- After Release 19 (next PR):
  - County Assembly 2023/24 findings: 14.
  - KDHS 2014 Kisumu county values (FR308): 14 indicators. These give the 2014 end of the ten-year health pair that Siaya already has in `history.json`; they are public, labelled Provisional.
- CoB FY2019/20 annual county report: still a gap.
  - cob.go.ke serves it behind a bot check, which was not bypassed.
  - A Parliament library search (DSpace discover API, 28 Nov 2026) finds only the Senate committee's report on it (item a33fe8b9), not the CoB report itself.
  - FY 2019/20 therefore stays on county sources (the CFSP 2021 quotation) in the ledger.
