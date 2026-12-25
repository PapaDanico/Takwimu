# CLAUDE.md

<!-- handoff:learnings:begin -->
## Session Learnings (auto-updated by handoff)

### Implicit Rules
- Gates: bash /tmp/claude-0/gates.sh (clean git archive, Node 20 build without pdftotext, smoke, typecheck, test:reports, qa:axe, qa:crawl, qa:overflow, verify:repro must print Reproducible); recreate script if container is new
- Reading dist/** with Read is denied; use scripts or curl the Netlify preview/live site
- machine-check.js needs local PDFs, not rerun in container (as in 28.1-28.3)
- .handoff/.injected ignored via .git/info/exclude

### Key Decisions
- Decision: fragments = Next route handlers <page>/[fragment]/route.js rendered by lib/fragment.js; react-dom/server via webpackIgnore dynamic import — Reason: reuse page components; static import fails Next 14 build
- Decision: scripts/check-fragments.js gates fragments (noindex, no script, linked from page, not in sitemap, data-obs unless data-no-values) — Reason: fragments must stay inside leak/review scans
- Decision: test-reports and census treat fragments as part of their page, not pages — Reason: summaries link to full tables now in fragments; page count unchanged
- Decision: coordinator — departments/indicators/education stay ~600 KB, no lower threshold, no RSC trim — Reason: more tables behind clicks hurts reading
- Decision: urban page shows national-programme records in separate 'not a Kisumu figure' block, never in Kisumu tables — Reason: most World Bank figures are national
- Decision: ward shown only as printed project location; nothing apportioned — Reason: no document prints programme money by ward
- Decision: merge order evidence urban PR first, then page PR — Reason: coordinator order; page depends on data

<!-- handoff:learnings:end -->
