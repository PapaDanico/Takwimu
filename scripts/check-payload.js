#!/usr/bin/env node
// Release 28.6 payload budget: no indexable page (sitemap) may weigh more than the limit, HTML and inline RSC payload
// together. 600 KB while abstract tables move to server-built HTML strings; lower to 500 KB once they all have.
// Run: node scripts/check-payload.js dist [limitKB]
const fs = require('fs');
const path = require('path');
const dist = process.argv[2] || 'dist';
const LIMIT = Number(process.argv[3] || 600) * 1024;
const locs = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const sizes = locs.map((u) => { const f = path.join(dist, u, 'index.html'); return [u, fs.existsSync(f) ? fs.statSync(f).size : 0]; });
const over = sizes.filter(([, s]) => s > LIMIT).sort((a, b) => b[1] - a[1]);
const top = [...sizes].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([u, s]) => `${u} ${Math.round(s / 1024)} KB`).join('; ');
if (over.length) { console.error(`check-payload: ${over.length} pages over ${LIMIT / 1024} KB:\n${over.map(([u, s]) => `  ${u} ${Math.round(s / 1024)} KB`).join('\n')}`); process.exit(1); }
console.log(`check-payload: ${sizes.length} indexable pages, none over ${LIMIT / 1024} KB (largest: ${top})`);
