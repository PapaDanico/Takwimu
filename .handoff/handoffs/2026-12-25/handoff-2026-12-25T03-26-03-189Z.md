---
date: 2026-12-25T03:26:03.189Z
project: Takwimu
session: 15937e93
schema_version: 1
next_steps_count: 4
has_blockers: true
keywords: takwimu, kisumu urban, release 28.8, kisip kusp, fragments, release 28.7, gates, coordination
headline: Takwimu pages session, branch claude/kisumu-phase2. Goal: cut page payload (28.7, done) and publish Kisumu urban program
---

# Session Handoff Snapshot
> **Generated:** 12/25/2026, 3:26:03 AM

## 🎯 High-Level Objective
* **Goal:** Takwimu pages session, branch claude/kisumu-phase2. Goal: cut page payload (28.7, done) and publish Kisumu urban programmes page KISIP/KUSP (28.8, drafted). Intent: civic finance transparency; every value sourced and provisional, never fabricated or apportioned.

## 📌 Current State & Next Steps
* **Status:** Done: 28.7 + follow-up live, both sessions told main free 8a1ec4f. 28.8 page drafted+pushed. Remaining: evidence fix of register count, re-merge evidence branch, full build, gates on clean archive, PR after evidence urban PR merges, owner-approved merge via coordinator, live check, provenance, main is free.
* **Blocker:** census --check fails: docs/research/kisumu-2026-11-27/kisumu-sources.json meta.counts.total 543 vs 548 records (evidence commit d070751). Evidence session session_01T36YaQSdjmxcLAKn5cBYf7 asked to fix.
* **Next Action:** Wait for evidence fix of kisumu-sources.json meta.counts.total, then git merge origin/claude/evidence-siaya-kisumu

### Remaining Queue
- [ ] npm run build, then bash /tmp/claude-0/gates.sh
- [ ] After evidence urban PR merges: merge origin/main, open PR, send MERGING NOW, ask coordinator (session_01T36YaN4wx9gtbouBSvmaoC) to merge with owner approval
- [ ] Live check /counties/kisumu/urban/, provenance line, send 'main is free <sha>' to coordinator and evidence

## 🛠️ Modified Files Delta
* app/counties/[slug]/urban/page.js: new urban page (county planned money, projects by document, national block, conflicts, gaps, documents)
* lib/county-pages.js: urban() function, PAGE_TITLES, Money nav, sources list, KIND_OF_DATASET
* lib/county-registry.js: Kisumu pages and public_kinds add urban
* data/counties/kisumu/urban.json: held false, title suffix (published on /counties/kisumu/urban/)
* README.md: Site 143 pages
* docs/research/kisumu-handover-2026-11-28/census.*, kisumu-coverage.md: regenerated
* docs/production-provenance.md: 28.7 and follow-up live lines
* .handoff/pages-28.7.md, .handoff/pages-28.8.md: notes and plan

## 🚫 Failed Approaches (DO NOT RETRY)
* Approach: static import react-dom/server in route handler → Result: Next 14 webpack error → Lesson: load via import(/* webpackIgnore: true */ 'react-dom/server')
* Approach: merge PR via gh api PUT from this session → Result: blocked by permission check → Lesson: send MERGING NOW, ask coordinator to get owner approval and merge
* Approach: gates.sh sourcing ~/.nvm → Result: nvm.sh not found → Lesson: NVM_DIR=/opt/nvm; also needs global axe-core (npm i -g axe-core)
* Approach: census counting all .html → Result: fragments inflated page count → Lesson: census excludes measure-/table- files
* Approach: ledger fragment without OSR explainer link → Result: check-osr-links failed → Lesson: pass explain link to fiscal fragments

## 🔑 Crucial Context & Implicit Rules
* Gates: bash /tmp/claude-0/gates.sh (clean git archive, Node 20 build without pdftotext, smoke, typecheck, test:reports, qa:axe, qa:crawl, qa:overflow, verify:repro must print Reproducible); recreate script if container is new
* Reading dist/** with Read is denied; use scripts or curl the Netlify preview/live site
* machine-check.js needs local PDFs, not rerun in container (as in 28.1-28.3)
* .handoff/.injected ignored via .git/info/exclude

## Key Decisions
- Decision: fragments = Next route handlers <page>/[fragment]/route.js rendered by lib/fragment.js; react-dom/server via webpackIgnore dynamic import — Reason: reuse page components; static import fails Next 14 build
- Decision: scripts/check-fragments.js gates fragments (noindex, no script, linked from page, not in sitemap, data-obs unless data-no-values) — Reason: fragments must stay inside leak/review scans
- Decision: test-reports and census treat fragments as part of their page, not pages — Reason: summaries link to full tables now in fragments; page count unchanged
- Decision: coordinator — departments/indicators/education stay ~600 KB, no lower threshold, no RSC trim — Reason: more tables behind clicks hurts reading
- Decision: urban page shows national-programme records in separate 'not a Kisumu figure' block, never in Kisumu tables — Reason: most World Bank figures are national
- Decision: ward shown only as printed project location; nothing apportioned — Reason: no document prints programme money by ward
- Decision: merge order evidence urban PR first, then page PR — Reason: coordinator order; page depends on data

## Summary
28.7 shipped: ledger measures, Kisumu findings groups >10, education/health abstract tables >300 cells as static fragments; live main 499dc50 (PR #57). Follow-up PR #58 (calc-b3 records, Kisumu library list as fragments) live main 8a1ec4f; provenance lines on branch (7e92463). 28.8: merged evidence d070751 (kind urban) into branch, drafted /counties/kisumu/urban/ page, published kind in registry; build fails only at census --check due to evidence data (kisumu-sources.json meta.counts.total 543 vs 548 records). Asked evidence to fix.

---
*A short hint surfaces on session start; full context loads only if your next prompt matches a keyword above, or via manual `/handoff-resume`. The same record is available as a sibling `.json` file for external tools.*