#!/usr/bin/env node
// Payload budget (Release 28.6): an indexable page (sitemap) may not grow past its recorded size in
// data/payload-budget.json (HTML plus inline RSC payload), and a page with no record may not exceed the default limit.
// The budget only ratchets down: --record writes the current sizes, keeping any lower recorded value. Pages over the
// target (500 KB) are listed so they can be worked down; the coordinator's target is 500 KB for every page.
// Run: node scripts/check-payload.js dist [--record]
const fs = require('fs');
const path = require('path');
const dist = process.argv[2] || 'dist';
const RECORD = process.argv.includes('--record');
const DEFAULT_KB = 600;
const TARGET_KB = 500;
const file = path.join(__dirname, '..', 'data', 'payload-budget.json');
const budget = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).pages : {};
const locs = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const kb = (u) => { const f = path.join(dist, u, 'index.html'); return fs.existsSync(f) ? Math.ceil(fs.statSync(f).size / 1024) : 0; };
const sizes = Object.fromEntries(locs.map((u) => [u, kb(u)]));
if (RECORD) {
  const pages = {};
  Object.entries(sizes).filter(([, s]) => s > TARGET_KB).forEach(([u, s]) => { pages[u] = Math.min(s, budget[u] || Infinity); });
  fs.writeFileSync(file, `${JSON.stringify({ note: 'Per-page size limits in KB for pages over the 500 KB target; each may only go down (scripts/check-payload.js --record).', target_kb: TARGET_KB, default_kb: DEFAULT_KB, pages }, null, 2)}\n`);
  console.log(`check-payload: recorded ${Object.keys(pages).length} pages over ${TARGET_KB} KB in data/payload-budget.json`);
  process.exit(0);
}
const over = Object.entries(sizes).filter(([u, s]) => s > (budget[u] || DEFAULT_KB));
const above = Object.entries(sizes).filter(([, s]) => s > TARGET_KB).length;
if (over.length) { console.error(`check-payload: ${over.length} pages over their budget:\n${over.map(([u, s]) => `  ${u} ${s} KB (budget ${budget[u] || DEFAULT_KB} KB)`).join('\n')}`); process.exit(1); }
console.log(`check-payload: ${locs.length} indexable pages within budget; ${above} still over the ${TARGET_KB} KB target (data/payload-budget.json)`);
