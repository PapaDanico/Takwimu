---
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

---
*A short hint surfaces on session start; full context loads only if your next prompt matches a keyword above, or via manual `/handoff-resume`. The same record is available as a sibling `.json` file for external tools.*