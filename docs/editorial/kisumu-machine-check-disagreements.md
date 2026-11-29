# Kisumu: machine-check disagreements, read on the page image (28 Nov 2026)

`data/counties/kisumu/machine-checks.json` lists twenty-eight values (nine FY 2015/16 department total cells added 29 Nov 2026, in the last section; seven from the first real run; four grants cells added after Release 23, when the CoB FY 2018/19 PDF was checked against the published grants; eight FY 2018/19 department total cells added 29 Nov 2026, in the last section) where the machine's second reading did not find the stored number on the page. The machine check is not editorial review and approves nothing (see its rule). Each value below was read by eye on the rendered page of the same file (SHA-256 as in the machine-check record). No value was changed.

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

Also seen on p.143 of the CoB FY 2018/19 report: Table 3.49 is a department table for FY 2018/19. It was added to `departments.json` on 29 Nov 2026 (see below).

## Run of 29 Nov 2026: GCP, CBTS and projects

The source hashes for the GCP and IBP CBTS sources were not visible to the check before this run. `lib/county-review.js` now also reads the `sources` blocks of `gcp.json` and `governance.json`, and falls back to the source library. This is a fix to the lookup, not to the data. The run used the stored copies of the KNBS GCP 2025 and 2024 reports, the IBP CBTS 2021 county summaries, the CBTS 2022 Kisumu summary and the CIDP III. It found no new disagreements.

| Dataset | Agree | Disagree | Not checkable | Why not checkable |
|---|---|---|---|---|
| kisumu-gcp | 140 | 0 | 14 | Values with fewer than three significant digits (growth rates and shares) are too short to match safely |
| kisumu-governance | 0 | 0 | 22 | 7 scores or ranks of one or two digits; 15 text items (document availability, quotes) |
| kisumu-projects | 116 | 0 | 35 | The 35 CIDP III planned projects store their cost as printed (text), not as a number |

The 36 values not checkable here (14 GCP, 22 CBTS) were read from the text layer and checked against the rendered page when they were entered. They remain Provisional until an editor reviews them.

## FY 2018/19 department table (Table 3.49), added 29 Nov 2026

All 165 cells were read from the rendered page image (pp.142-143 at 170 dpi; one cell at 400 dpi). Six column sums agree with the printed totals within rounding, and every printed ratio recomputes from the printed amounts. The machine check gave 127 agree, 8 disagree and 6 not checkable (percentages under three significant digits, four of them printed without a decimal). All 8 disagreements are on the shaded bold total row on p.143, the same row type that defeated the second reading for ledger K089 and K090 above. Read by eye on the page:

| Record | Stored | Printed on the page | Outcome |
|---|---|---|---|
| kisumu-dept-2018-19-total: budget_rec | 7246 | 7,246 | Matches |
| kisumu-dept-2018-19-total: budget_dev | 4629 | 4,629 | Matches |
| kisumu-dept-2018-19-total: exchequer_rec | 7153 | 7,153 | Matches |
| kisumu-dept-2018-19-total: exchequer_dev | 3211 | 3,211 | Matches |
| kisumu-dept-2018-19-total: exp_to_exchequer_rec_pct | 79.7 | 79.7 | Matches |
| kisumu-dept-2018-19-total: exp_to_exchequer_dev_pct | 83.3 | 83.3 | Matches |
| kisumu-dept-2018-19-total: absorption_rec_pct | 78.7 | 78.7 | Matches |
| kisumu-dept-2018-19-total: absorption_dev_pct | 57.8 | 57.8 | Matches |

Noted on the page, kept as printed with a cell note: Agriculture, Livestock and Fisheries' recurrent exchequer issues (271.85) exceed its recurrent budget (271.77).

## FY 2020/21 department table (Table 3.96), added 29 Nov 2026

CoB FY 2020/21 annual report (SHA-256 498e5e00..., matching the ledger source record), pp.182-183, 14 departments and the total, 145 cells, read from the page image at 150 dpi. The text layer is OCR and was not used for values. Column sums agree with the printed totals within 0.02, and every printed ratio recomputes. The totals agree with ledger K121, K122, K130 and K131 (p.181) and K132 and K133 (p.180). Machine check: 130 agree, 0 disagree, 15 not checkable (values under three significant digits).

Read differently from the publisher's OCR: Business, Cooperatives & Marketing, development budget. The page shows 161.26; the text layer gives "151.25". The column total and the printed 17.4% absorption confirm 161.26, and the machine check's second reading found 161.26 on the page.

## FY 2017/18 department table (Table 3.51), added 29 Nov 2026

CoB FY 2017/18 annual report (SHA-256 78589c57..., matching the ledger source record), pp.141-142, 14 departments and the total, read from the page image (150 dpi, the suspect cells again at 400 dpi). The table prints figures that cannot be right as they stand, mostly lost decimal points that the report's own ratios expose. Twelve cells are kept as text with status "doubtful" and no value; each note quotes the printed text and what the printed ratios imply. None of the implied readings is used as a value. They are:

| Department | Column | Printed | What the printed ratios imply |
|---|---|---|---|
| Office of the Governor & County Administration | expenditure, recurrent | 3562 | 356.2 |
| Finance and Planning | budget, recurrent | 6570 | 657.0 |
| Agriculture, Livestock & Fisheries | expenditure, development | 517 | about 51.1 |
| Education, Youth, Gender, Culture & Sports | budget, recurrent | 3545 | about 353.9 |
| Roads, Transport and Public Works | budget, development | 4397 | 439.7 |
| Roads, Transport and Public Works | exchequer, development | 2426 | about 239 |
| Health Services | expenditure, development | 20 | 2.0 |
| City of Kisumu | budget, recurrent | 6698 | about 669.2 |
| City of Kisumu | exchequer, recurrent | 6698 | about 669.2 |
| City of Kisumu | expenditure, development | 708 | about 70.0 |
| Total | budget, development | 2,8257 | about 2,824 (ledger K063: 2.84 billion) |
| Total | expenditure, recurrent | 5,2649 | about 5,757 (ledger K072: 5.76 billion) |

Every amount column holds a doubtful cell, so no column sum is checked for this year. Every ratio that can be recomputed from printed amounts agrees. Machine check of the printed cells: 109 agree, 0 disagree, 12 not checkable.

Two disagreements with the report's own summary pages are kept side by side, not reconciled (`ledger_comparisons`, agrees: false): the recurrent budget total is 6,389.65 million in Table 3.51 against 6.38 billion on p.136 (K062), and recurrent absorption is 90.1% in Table 3.51 against 90.3% on p.139 (K074).

## FY 2016/17 department table (Table 3.51), added 29 Nov 2026

CoB FY 2016/17 annual report (SHA-256 a206f4fe..., matching the ledger source record), pp.147-148, 14 departments and the total, read from the page image at 150 dpi. All six column sums equal the printed totals exactly, and the totals agree with ledger K044, K045, K053 and K054 (p.148) and K055 and K056 (p.144). Machine check: 136 agree, 0 disagree, 4 not checkable.

One printed ratio does not recompute: Education, Youth, Culture and Social Services, development expenditure to exchequer issues, is printed 165.3%, the same figure as its development absorption rate; the printed amounts give 90.7% (79.03 / 87.13). Kept as printed with a note.

## FY 2015/16 department table (Table 3.51), added 29 Nov 2026

CoB FY 2015/16 annual report (SHA-256 24cdd9e5..., matching the ledger source record; a scanned report with no text layer), p.146, 14 departments and the total, read from the page image at 150 dpi. Column sums agree with the printed totals within 0.01, every printed ratio recomputes, and the totals agree with ledger K026-K038 (6 of 6). Machine check (OCR second reading): 119 agree, 9 disagree, 18 not checkable. All 9 disagreements are on the shaded total row, read by eye on the page:

| Record | Stored | Printed on the page | Outcome |
|---|---|---|---|
| kisumu-dept-2015-16-total: budget_rec | 5603.95 | 5,603.95 | Matches |
| kisumu-dept-2015-16-total: budget_dev | 4033.67 | 4,033.67 | Matches |
| kisumu-dept-2015-16-total: exchequer_rec | 5599.3 | 5,599.30 | Matches |
| kisumu-dept-2015-16-total: exchequer_dev | 1904.56 | 1,904.56 | Matches |
| kisumu-dept-2015-16-total: expenditure_rec | 4611.47 | 4,611.47 | Matches |
| kisumu-dept-2015-16-total: expenditure_dev | 1828.67 | 1,828.67 | Matches |
| kisumu-dept-2015-16-total: exp_to_exchequer_rec_pct | 82.3 | 82.3 | Matches |
| kisumu-dept-2015-16-total: absorption_rec_pct | 82.3 | 82.3 | Matches |
| kisumu-dept-2015-16-total: absorption_dev_pct | 45.3 | 45.3 | Matches |

## FY 2014/15 department table (Table 21), added 29 Nov 2026

CoB FY 2014/15 annual report (SHA-256 7e215374..., matching the ledger source record), pp.135-136, 13 departments and the total, read from the page image at 150 dpi. The table prints zeros as 0.00 (kept as zero). All six column sums equal the printed totals exactly. Machine check: 107 agree, 0 disagree, 32 not checkable (zeros and short values).

One printed ratio does not recompute: Finance and Economic Planning, development expenditure to exchequer issues, is printed 84.5%, the same figure as its development absorption rate; the printed amounts give 96.9%. Kept as printed with a note.

Department table against the same report's summary pages (`ledger_comparisons`, kept side by side, not reconciled): the budget and expenditure totals agree with ledger K002, K003, K010 and K011, but the absorption rates differ: the table's totals give 86.7% recurrent and 47.2% development, the summary on p.134 prints 86.6% (K012) and 47.4% (K013).

## Department series: the four summary-page disagreements in one place

| FY | Measure | Department table | Summary page (ledger) |
|---|---|---|---|
| 2014/15 | absorption, recurrent | 86.7% | 86.6% (K012, p.134) |
| 2014/15 | absorption, development | 47.2% | 47.4% (K013, p.134) |
| 2017/18 | budget, recurrent | 6,389.65 million | 6.38 billion (K062, p.136) |
| 2017/18 | absorption, recurrent | 90.1% | 90.3% (K074, p.139) |

Neither figure is preferred; both stay published with their page references until an editor reviews them.

## FY 2019/20 department table (Table 3-84), added 29 Nov 2026

The CoB FY 2019/20 annual report was not among the ledger sources and is not in the Parliament library (only the Senate's review of it is). It was downloaded on 29 Nov 2026 from the public cob.go.ke download link (no login or check; the page's reCAPTCHA belongs to its contact form). File: 425 pages, PDF created 8 Oct 2020, SHA-256 ef41deda74c0a3266bb78a3972b25a2d4b165d5769de36be2ab0021e3d9733e8. Because cob.go.ke publishes no checksum, the document is not added to data/source-manifest.json (its policy hashes only checksum-matched library copies); it is registered as COB-COB-REPORT-2019-20 in the Kisumu research register and the ledger's source registry, with that hash.

Table 3-84, p.171 (printed p.152), 14 departments and the total, read from the page image at 150 dpi (the born-digital text layer agrees cell for cell). Column sums agree with the printed totals within 0.02. The totals agree with ledger K113 and K114 (county CBROP 2020) and K273-K276 (KIPPRA CFSP 2021), 6 of 6. Machine check: 134 agree, 0 disagree, 8 not checkable.

Eleven printed development expenditure-to-exchequer ratios (including the total's 117.8%, computed 111.2%) and one recurrent absorption rate (Agriculture, 94.6% printed, 92.6% computed) do not recompute from the printed amounts. Each cell is kept as printed and carries a note with the computed figure.
