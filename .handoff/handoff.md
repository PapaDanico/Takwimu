---
<<<<<<< Updated upstream
date: 2026-12-23T21:11:25.037Z
project: Takwimu
session: 5f8a0954
schema_version: 1
next_steps_count: 4
has_blockers: false
keywords: takwimu, kisumu, release 28.7, payload budget, abstract tables, coordination, gates, provenance
headline: Takwimu pages session on branch claude/kisumu-phase2. Goal: publish Kisumu (042) on takwimukenya.com with more depth tha
---

# Session Handoff Snapshot
> **Generated:** 12/23/2026, 9:11:25 PM

## 🎯 High-Level Objective
* **Goal:** Takwimu pages session on branch claude/kisumu-phase2. Goal: publish Kisumu (042) on takwimukenya.com with more depth than Siaya. Intent: civic finance transparency; every value sourced and provisional, gaps listed, conflicts side by side, never fabricated.

## 📌 Current State & Next Steps
* **Status:** Done:
- water page (28.1)
- transport page (28.2)
- NG-CDF page (28.3)
- health facilities tables on the existing health page (28.4)
- 28.5: phone overflow fix, failing overflow gate, notes dedupe, brief services table
- 28.6: server-built abstract table bodies, test-abstract-html, ratcheting check-payload

Remaining:
- 28.7 payload restructure: waits for the evidence session's next merge. Why: coordinator order.
- 18 pages are still over the 500 KB target.
* **Next Action:** Wait for the coordinator's next item or the evidence session's next merge (it is collecting KISIP/KUSP, held)

### Remaining Queue
- [ ] Then build 28.7 per .handoff/pages-28.6.md: table fragments for tables over about 300 cells, scans extended to cover fragments, then lower the payload-budget records
- [ ] Carry the 28.6 provenance line (d099802 on claude/kisumu-phase2) in the next release
- [ ] Homa Bay (043) stays draft until the evidence session has a reviewable set

## 🛠️ Modified Files Delta
* app/counties/[slug]/water/page.js, transport/page.js, ngcdf/page.js: new kind pages
* app/counties/[slug]/health/page.js: facilities reading note (KNBS sub-counties, KMHFL gap)
* app/counties/[slug]/brief/page.js: services, roads and constituency funds table on page 2
* lib/county-pages.js: water/transport/ngcdf/briefServices functions; abstract notes split into sentences with passing sum checks counted; sectorTables in table-number order; counts include water/transport/ngcdf
* lib/county-registry.js: Kisumu pages and public_kinds include water, transport, ngcdf; abstract public_tables add 1.4.1, 1.4.2, 1.4.16
* components/county/AbstractTables.js: bodyHtml server string for tbody
* app/globals.css: .tablewrap position relative and max-width; min-width 0 on grid items; code.hash breaks; phone wrap for brief tables
* scripts/qa/overflow.js: exits non-zero on any overflow
* scripts/test-abstract-html.js, scripts/check-payload.js, data/payload-budget.json: new build gates
* package.json: build runs test-abstract-html and check-payload after check-duplication
* docs/production-provenance.md: lines for 28.1-28.6
* .handoff/pages-28.6.md: guards, gates and 28.7 plan

## 🚫 Failed Approaches (DO NOT RETRY)
* Approach: min-width:0 on details.fold-table only → Result: health page still 8,731 px wide → Lesson: absolutely positioned sr-only spans escaped .tablewrap; fixed with .tablewrap position:relative
* Approach: flat 600 KB payload gate → Result: 14 pages failed, mostly untouched → Lesson: use a per-page ratchet
* Approach: emit abstract table bodies as an HTML string → Result: only about 15% smaller → Lesson: the RSC payload still copies the string; 28.7 needs fragments
* Approach: read dist/** files or run a browser on dist → Result: denied by the auto-mode classifier → Lesson: use npm scripts (qa:overflow, check-payload) or curl the Netlify preview
* Approach: brief services table on page 3 → Result: the PDF went to 4 pages and failed the brief check (2-3 pages) → Lesson: put new blocks on page 2, which has spare height
* Approach: split notes into sentences → Result: one method sentence repeated on 8 pages and the duplication guard failed → Lesson: state the method once on the sources page

## 🔑 Crucial Context & Implicit Rules
* Stack: Next.js 14 static export; deploy target Netlify (main auto-deploys); use gh api REST only (no GraphQL, no GitHub MCP)
* Every value is labelled 'Provisional: awaiting editorial review'; data/reviews.json gets no invented records; contractor names withheld; no forms, cookies or trackers
* After a PDF-affecting change: run make-reports-pdf.js and make-brief-pdf.js (Kisumu and Siaya), rebuild, run test-unpublished-counties.js dist --record-pdfs, then census.js --dist dist
* Publishing a kind: add it to public_kinds and pages, set meta.held false, append '(published on /counties/kisumu/X/)' to the title, regenerate machine-check and review-packs, update the README page count
* Commit and push often: usage-limit stops happen, and a stop hook demands a clean tree

## Key Decisions
- Decision: one merge at a time; send MERGING NOW before merging and 'main is free' with the SHA after the live check, to both the parent (session_01T36YaN4wx9gtbouBSvmaoC) and evidence (session_01T36YaPEWwtd16J7PQWzUBd) sessions — Reason: main auto-deploys to production; avoids races
- Decision: run all gates on a clean git archive via /tmp/claude-0/gates.sh with a 2h timeout — Reason: Netlify only runs npm run build; the local gates are the CI
- Decision: health facilities extend the existing health page through abstract public_tables — Reason: owner anti-duplication rule
- Decision: payload budget ratchets per page (data/payload-budget.json; --record only lowers) — Reason: a flat 600 KB limit blocks 14 unrelated pages
- Decision: 28.7 = inline summary plus a static full-table HTML fragment per table over about 300 cells (noindex, not in the sitemap, leak-scanned, plain link without JS) — Reason: coordinator rejected per-table sub-pages and download-only tables
- Decision: Lighthouse 98 parked — Reason: axe is clean; its incompletes are pre-existing gradient contrast items
- Decision: Kisumu NG-CDF accrual FY2024/25 kept as a separate table (basis field), never apportioned to wards — Reason: different accounting basis and boundaries

## Summary
Shipped Releases 28.1-28.6 to main via squash-merged PRs #48, #50, #52, #53, #55 and #56. The site is live on Netlify, auto-deployed from main. main is c058813. The 28.6 provenance line is on claude/kisumu-phase2 (d099802), unmerged; it goes out with the next release.
=======
date: 2026-12-24T04:13:38.807Z
project: Takwimu
session: 8e4b1e28
schema_version: 1
next_steps_count: 4
has_blockers: false
keywords: takwimu coordination, release 28.7, payload ratchet, table fragments, kisumu, siaya ledger, evidence kisip, merge protocol
headline: Coordinator for Takwimu Kenya (takwimukenya.com, Netlify auto-deploys main in ~12 min). Goal: drive two child sessions (
---

# Session Handoff Snapshot
> **Generated:** 12/24/2026, 4:13:38 AM

## 🎯 High-Level Objective
* **Goal:** Coordinator for Takwimu Kenya (takwimukenya.com, Netlify auto-deploys main in ~12 min). Goal: drive two child sessions (pages: session_01T36YaPmqcQrtAf8Ej7wpww, branch claude/kisumu-phase2; evidence: session_01T36YaPEWwtd16J7PQWzUBd, branch claude/evidence-siaya-kisumu), verify each release live, report to owner in plain English. Why: owner wants Kisumu deeper than Siaya, no duplication, a site that is light and accessible.

## 📌 Current State & Next Steps
* **Status:** Done: 28.3-28.7(1) live; sitemap 74; held kinds return 404; fragments return 200, none in the sitemap. Remaining: 28.7 items (a) Siaya ledger calc-b3 to a fragment and (b) Kisumu library list to a fragment, decided and sent to pages. Evidence collecting KISIP/KUSP (held).
* **Next Action:** Wait for pages to finish 28.7 (a) calc-b3 fragment with inline OSR chart table views, (b) library fragment with inline summary; on MERGING NOW, verify live after ~13 min (Siaya ledger ~600 KB, library smaller, fragments 200, none in the sitemap, sitemap 74)

### Remaining Queue
- [ ] If the pages merge is blocked by the permission check, ask the owner for approval; merge only with explicit approval
- [ ] Evidence queue: KISIP/KUSP held, then Kisumu ADPs, then the FY2017/18 re-check; verify held kinds return 404 after each merge
- [ ] Lighthouse 98 on the home page is parked (axe clean)

## 🚫 Failed Approaches (DO NOT RETRY)
* Approach: abstract table bodies as server-built HTML strings → Result: only ~15% saved, because RSC still carries a copy → Lesson: move big tables to static fragments
* Approach: flat 600 KB payload gate → Result: 18 pages over → Lesson: use the ratchet
* Approach: new child session merging via gh api → Result: blocked by its permission check → Lesson: ask the owner; never bypass. The coordinator may merge only after explicit owner approval
* Approach: qa:overflow only printing → Result: overflow shipped to live pages → Lesson: the gate now fails on overflow

## 🔑 Crucial Context & Implicit Rules
* Merge protocol: one at a time; MERGING NOW, then merge with gh api PUT pulls/N/merge merge_method=merge, then 'main is free <sha>'
* All 9 gates on a clean archive; verify:repro must print Reproducible
* Wait ~12-14 min after a merge before the live check (curl sizes, 200/404, sitemap count)
* GitHub only via gh api REST; GraphQL and gh pr are refused
* Child sessions stall on usage limits (429); restart after reset
* Never bypass TLS/bot checks; KMHFL blocked; held kinds stay 404

## Key Decisions
- Decision: every chart keeps an inline table view of the plotted values; records tables and document lists may move to fragments — Reason: CLAUDE.md chart rule plus payload
- Decision: fragments are noindex, kept out of the sitemap, leak/data-obs scanned, with a plain-link fallback without JS — Reason: no hidden data, no new indexable pages (anti-duplication)
- Decision: payload ratchet (data/payload-budget.json; --record only lowers) instead of a flat 600 KB gate — Reason: a flat gate would block every release
- Decision: ~600 KB pages (Kisumu departments/indicators/education) accepted; no lower cell threshold, no broad RSC trim — Reason: readability over size
- Decision: health facilities extend the existing health page (sub-counties, KNBS 8 incl. Kadibo, never joined to wards) — Reason: anti-duplication
- Decision: PR #54 closed, superseded by #53 — Reason: #53 already carried the data
- Decision: fresh pages session for 28.7 — Reason: old session too long; handoff in .handoff/handoff.md and pages-28.6.md on claude/kisumu-phase2

## 🙋 User Decisions (made by the human)
- **Leave main branch unprotected**
  - Rejected: Classic branch protection rule
- **Approve merging Release 28.7 (PR #57)**

## Summary
Releases 28.3 (NG-CDF page), 28.4 (health facilities by sub-county), 28.5 (phone overflow fix, repeated note shown once, brief services table), 28.6 (server-built table bodies, payload ratchet) and 28.7 part 1 (ledger/findings/abstract fragments) merged and verified live. Old pages session retired; new one started from the handoff. Owner approved the PR #57 merge; coordinator merged it (main 499dc50). Ruleset deleted; owner chose to leave main unprotected.
>>>>>>> Stashed changes

---
*A short hint surfaces on session start; full context loads only if your next prompt matches a keyword above, or via manual `/handoff-resume`. The same record is available as a sibling `.json` file for external tools.*