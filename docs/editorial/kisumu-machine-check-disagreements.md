# Kisumu: machine-check disagreements, read on the page image (28 Nov 2026)

`data/counties/kisumu/machine-checks.json` lists eleven values (seven from the first real run; four grants cells added after Release 23, when the CoB FY 2018/19 PDF was checked against the published grants) where the machine's second reading did not find the stored number on the page. The machine check is not editorial review and approves nothing (see its rule). Each value below was read by eye on the rendered page of the same file (SHA-256 as in the machine-check record). No value was changed.

| Record | Source, PDF page | Stored | Printed on the page | Outcome |
|---|---|---|---|---|
| kisumu-fiscal-ledger K060 (OSR actual, FY 2016/17) | CoB FY 2018/19 annual report, p.139, Figure 3.66 (chart label) | 1,004.04 KSh m | 1,004.04 | Matches; a chart label the second reading missed |
| kisumu-fiscal-ledger K089 (recurrent budget, FY 2018/19) | same report, p.143, Table 3.49, Total | 7,246 KSh m | 7,246 | Matches |
| kisumu-fiscal-ledger K090 (development budget, FY 2018/19) | p.143, Table 3.49, Total | 4,629 KSh m | 4,629 | Matches |
| kisumu-fiscal-ledger K093 (conditional grants budgeted, FY 2018/19) | p.140, Table 3.47, Total | 2,149.130137 KSh m | 2,149,130,137 (KSh) | Matches (printed in shillings) |
| kisumu-fiscal-ledger K094 (conditional grants received, FY 2018/19) | p.140, Table 3.47, Total | 1,682.326354 KSh m | 1,682,326,354 (KSh) | Matches (printed in shillings) |
| kisumu-grants kisumu-grant-2018-19-total: cara_allocation | CoB FY 2018/19 annual report, p.140, Table 3.47, Total | 2,149,130,137 KSh | 2,149,130,137 | Matches; the shaded bold total row defeats the OCR second reading |
| kisumu-grants kisumu-grant-2018-19-total: budget | p.140, Table 3.47, Total | 2,149,130,137 KSh | 2,149,130,137 | Matches (same row) |
| kisumu-grants kisumu-grant-2018-19-total: receipts | p.140, Table 3.47, Total | 1,682,326,354 KSh | 1,682,326,354 | Matches (same row) |
| kisumu-grants kisumu-grant-2018-19-total: receipts_pct | p.140, Table 3.47, Total | 78.3% | 78.3 | Matches (same row) |
| kisumu-departments 2021/22 Public Works, roads & Transport, exchequer_rec | CoB FY 2021/22 annual report, p.204, Table 3.115 | 191.78 KSh m | "1 191.78" (a stray mark before 191.78) | Kept as 191.78: the printed expenditure-to-exchequer ratio (106.1%) and the column total confirm it; the cell carries a note |
| kisumu-abstract csa24-t1-4-21-kisumu-west-2019 | Kisumu Statistical Abstract 2024, p.127, Table 1.4.21 | 1.81 | 1.81 | Matches |

Found while checking the last row, on the same page (Table 1.4.21, outpatient utilisation rate):
- Kisumu Central 2023 is printed "377". The same row prints 2.22-3.63 in earlier years and other sub-counties print 0.8-1.56, so this is probably 3.77 with the decimal point lost. It is kept as printed, with confidence 1 and a note.
- The table's "Total" row is the sum of the sub-county rates (10.57 in 2019), not a county rate. The note on each total row says so.

Also seen on p.143 of the CoB FY 2018/19 report: Table 3.49 is a department table for FY 2018/19. It is not yet in `departments.json` (FY 2021/22-2024/25), and is a candidate for extending the department series.

## Run of 29 Nov 2026: GCP, CBTS and projects

The source hashes for the GCP and IBP CBTS sources were not visible to the check before this run. `lib/county-review.js` now also reads the `sources` blocks of `gcp.json` and `governance.json`, and falls back to the source library. This is a fix to the lookup, not to the data. The run used the stored copies of the KNBS GCP 2025 and 2024 reports, the IBP CBTS 2021 county summaries, the CBTS 2022 Kisumu summary and the CIDP III. It found no new disagreements.

| Dataset | Agree | Disagree | Not checkable | Why not checkable |
|---|---|---|---|---|
| kisumu-gcp | 140 | 0 | 14 | Values with fewer than three significant digits (growth rates and shares) are too short to match safely |
| kisumu-governance | 0 | 0 | 22 | 7 scores or ranks of one or two digits; 15 text items (document availability, quotes) |
| kisumu-projects | 116 | 0 | 35 | The 35 CIDP III planned projects store their cost as printed (text), not as a number |

The 36 values not checkable here (14 GCP, 22 CBTS) were read from the text layer and checked against the rendered page when they were entered. They remain Provisional until an editor reviews them.
