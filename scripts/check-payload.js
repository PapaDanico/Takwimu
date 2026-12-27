#!/usr/bin/env node
// Payload budget (Release 28.6): an indexable page (sitemap) may not grow past its recorded size in
// data/payload-budget.json (HTML plus inline RSC payload), and a page with no record may not exceed the default limit.
// The budget only ratchets down: --record writes the current sizes, keeping any lower recorded value. Pages over the
// target (500 KB) are listed so they can be worked down; the coordinator's target is 500 KB for every page.
// Release 28.9 (coordinator, 27 Dec 2026): a record may be raised only for site navigation growth when a new kind is
// published, by at most 1 KB per kind, and the raised entry must say so: { "kb": n, "raised_from": n, "reasons": [...] }.
// Any raise against the merge base with origin/main that has no reason, or more than 1 KB per reason, fails. Data and
// table growth still only lowers.
// Run: node scripts/check-payload.js dist [--record]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const dist = process.argv[2] || 'dist';
const RECORD = process.argv.includes('--record');
const DEFAULT_KB = 600;
const TARGET_KB = 500;
const NOTE = 'Per-page size limits in KB for pages over the 500 KB target; each may only go down (scripts/check-payload.js --record). A raise is allowed only for navigation growth when a kind is published: at most 1 KB per reason, stated in reasons.';
const file = path.join(__dirname, '..', 'data', 'payload-budget.json');
const raw = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).pages : {};
const kbOf = (e) => (typeof e === 'number' ? e : e && e.kb);
const budget = Object.fromEntries(Object.entries(raw).map(([u, e]) => [u, kbOf(e)]));
const errors = [];

// Each raised entry carries its reasons, and raises at most 1 KB per reason.
Object.entries(raw).forEach(([u, e]) => {
  if (typeof e === 'number') return;
  const reasons = Array.isArray(e.reasons) ? e.reasons.filter((r) => typeof r === 'string' && r.trim()) : [];
  if (typeof e.kb !== 'number' || typeof e.raised_from !== 'number') errors.push(`${u}: a raised entry needs kb and raised_from`);
  else if (!reasons.length) errors.push(`${u}: raised from ${e.raised_from} to ${e.kb} KB without a reason`);
  else if (e.kb - e.raised_from > reasons.length) errors.push(`${u}: raised ${e.kb - e.raised_from} KB for ${reasons.length} reason(s); at most 1 KB each`);
});
// Against the merge base with origin/main (where git and the remote are available): any raise must be a reasoned entry.
try {
  const base = execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const old = JSON.parse(execFileSync('git', ['show', `${base}:data/payload-budget.json`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).pages;
  Object.entries(raw).forEach(([u, e]) => {
    const was = kbOf(old[u]);
    if (typeof was === 'number' && kbOf(e) > was) {
      if (typeof e === 'number') errors.push(`${u}: raised from ${was} to ${e} KB with no reason (use { kb, raised_from, reasons })`);
      else if (e.raised_from > was) errors.push(`${u}: raised_from ${e.raised_from} is above the base record ${was}`);
    }
  });
} catch (err) { /* no git history or remote (e.g. a source archive): the in-file checks above still apply */ }

const locs = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const kb = (u) => { const f = path.join(dist, u, 'index.html'); return fs.existsSync(f) ? Math.ceil(fs.statSync(f).size / 1024) : 0; };
const sizes = Object.fromEntries(locs.map((u) => [u, kb(u)]));
if (RECORD) {
  const pages = {};
  Object.entries(sizes).filter(([, s]) => s > TARGET_KB).forEach(([u, s]) => {
    const e = raw[u];
    const v = Math.min(s, budget[u] || Infinity);
    // A raised entry keeps its reasons while it is still above where it was raised from; below that it is a plain record.
    pages[u] = e && typeof e === 'object' && v > e.raised_from ? { ...e, kb: v } : v;
  });
  fs.writeFileSync(file, `${JSON.stringify({ note: NOTE, target_kb: TARGET_KB, default_kb: DEFAULT_KB, pages }, null, 2)}\n`);
  console.log(`check-payload: recorded ${Object.keys(pages).length} pages over ${TARGET_KB} KB in data/payload-budget.json`);
  process.exit(0);
}
if (errors.length) { console.error(`check-payload: ${errors.length} budget records are not allowed:\n  ${errors.join('\n  ')}`); process.exit(1); }
const over = Object.entries(sizes).filter(([u, s]) => s > (budget[u] || DEFAULT_KB));
const above = Object.entries(sizes).filter(([, s]) => s > TARGET_KB).length;
const raised = Object.values(raw).filter((e) => typeof e === 'object').length;
if (over.length) { console.error(`check-payload: ${over.length} pages over their budget:\n${over.map(([u, s]) => `  ${u} ${s} KB (budget ${budget[u] || DEFAULT_KB} KB)`).join('\n')}`); process.exit(1); }
console.log(`check-payload: ${locs.length} indexable pages within budget; ${above} still over the ${TARGET_KB} KB target; ${raised} records raised for navigation growth, each with its reason (data/payload-budget.json)`);
