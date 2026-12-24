# CLAUDE.md

<!-- handoff:learnings:begin -->
## Session Learnings (auto-updated by handoff)

### Implicit Rules
- Stack: Next.js 14 static export; deploy target Netlify (main auto-deploys); use gh api REST only (no GraphQL, no GitHub MCP)
- Every value is labelled 'Provisional: awaiting editorial review'; data/reviews.json gets no invented records; contractor names withheld; no forms, cookies or trackers
- After a PDF-affecting change: run make-reports-pdf.js and make-brief-pdf.js (Kisumu and Siaya), rebuild, run test-unpublished-counties.js dist --record-pdfs, then census.js --dist dist
- Publishing a kind: add it to public_kinds and pages, set meta.held false, append '(published on /counties/kisumu/X/)' to the title, regenerate machine-check and review-packs, update the README page count
- Commit and push often: usage-limit stops happen, and a stop hook demands a clean tree

### Key Decisions
- Decision: one merge at a time; send MERGING NOW before merging and 'main is free' with the SHA after the live check, to both the parent (session_01T36YaN4wx9gtbouBSvmaoC) and evidence (session_01T36YaPEWwtd16J7PQWzUBd) sessions — Reason: main auto-deploys to production; avoids races
- Decision: run all gates on a clean git archive via /tmp/claude-0/gates.sh with a 2h timeout — Reason: Netlify only runs npm run build; the local gates are the CI
- Decision: health facilities extend the existing health page through abstract public_tables — Reason: owner anti-duplication rule
- Decision: payload budget ratchets per page (data/payload-budget.json; --record only lowers) — Reason: a flat 600 KB limit blocks 14 unrelated pages
- Decision: 28.7 = inline summary plus a static full-table HTML fragment per table over about 300 cells (noindex, not in the sitemap, leak-scanned, plain link without JS) — Reason: coordinator rejected per-table sub-pages and download-only tables
- Decision: 28.7 fragments are Next route handlers (<page>/[fragment]/route.js, files measure-<key>.html or table-<id>.html) rendered by lib/fragment.js; react-dom/server is loaded via a webpackIgnore dynamic import (a static import fails the build) — Reason: reuses the page components exactly; scripts/check-fragments.js gates them
- Decision: Lighthouse 98 parked — Reason: axe is clean; its incompletes are pre-existing gradient contrast items
- Decision: Kisumu NG-CDF accrual FY2024/25 kept as a separate table (basis field), never apportioned to wards — Reason: different accounting basis and boundaries

<!-- handoff:learnings:end -->
