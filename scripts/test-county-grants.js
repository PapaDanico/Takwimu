#!/usr/bin/env node
// Checks every county grants file in lib/county-registry.js (kind "grants", e.g. data/counties/kisumu/grants.json)
// against schemas/county-grants.schema.json, and:
// - meta.held matches the registry; county code; source_ids are documents in data/source-manifest.json with a SHA-256;
// - ids unique and numbered in order within a year; exactly one total per year;
// - funder_named only when the printed grant name itself names the funder (World Bank/IDA, DANIDA, EU, Sweden, UNICEF);
// - a "dash" or "not in source" cell is null, a "printed" cell is a number; amounts are non-negative;
// - checks recompute: grant rows sum to the printed total (budget, receipts) and printed percentages from printed amounts;
//   a failing check is allowed only for a narrative year (no grant table), and must be present in checks.
// Run: node scripts/test-county-grants.js
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const { check } = require('./lib-schema-check');

const errors = [];
let n = 0;
const ok = (c, m) => { n += 1; if (!c) errors.push(m); };
const man = JSON.parse(fs.readFileSync(path.join(counties.ROOT, 'data', 'source-manifest.json'), 'utf8'));
const docs = new Map((Array.isArray(man) ? man : man.documents || man.sources).map((x) => [x.id, x]));
const FUNDER = [[/World Bank|\bIDA\b/, 'World Bank (IDA), as named'], [/DANIDA/, 'DANIDA (Denmark), as named'], [/\bEU\b/, 'European Union, as named'], [/Sweden/, 'Sweden, as named'], [/UNICEF/, 'UNICEF, as named']];

counties.withKind('grants').forEach((slug) => {
  const G = counties.load(slug, 'grants');
  const tag = (x) => `${slug} grants ${x}`;
  const out = check(counties.schema('grants'), G, `${slug}-grants`);
  ok(out.length === 0, tag(`schema: ${out.slice(0, 5).join('; ')}`));
  ok(Boolean(G.meta.held) === !counties.isPublicKind(slug, 'grants'), tag(`meta.held must be ${!counties.isPublicKind(slug, 'grants')}`));
  ok(G.meta.county_code === counties.COUNTY_DATA[slug].code, tag('meta.county_code'));
  G.meta.source_ids.forEach((s) => ok(docs.has(s) && /^[0-9a-f]{64}$/.test(docs.get(s).sha256 || ''), tag(`source ${s} not in source-manifest with a SHA-256`)));
  const ids = new Set(); const byYear = {};
  G.records.forEach((r) => {
    const w = tag(r.id);
    ok(!ids.has(r.id), `${w}: duplicate`); ids.add(r.id);
    ok(r.id.startsWith(`${slug}-grant-${r.fy.replace('/', '-')}-`), `${w}: id prefix`);
    ok(G.meta.source_ids.includes(r.source_id), `${w}: source_id not in meta`);
    const f = (FUNDER.find(([re]) => re.test(r.grant_as_printed)) || [])[1] || null;
    ok(r.funder_named === (r.id.endsWith('-total') ? null : f), `${w}: funder_named must follow the printed name only (${f})`);
    Object.entries(r.cells).forEach(([c, x]) => {
      if (x.status === 'printed') ok(typeof x.value === 'number' && x.value >= 0, `${w} ${c}: printed cell needs a non-negative number`);
      else ok(x.value === null, `${w} ${c}: ${x.status} cell must be null`);
    });
    (byYear[r.fy] = byYear[r.fy] || []).push(r);
  });
  const ck = new Map(G.checks.map((c) => [`${c.fy}|${c.check}`, c]));
  Object.entries(byYear).forEach(([fy, rs]) => {
    const tots = rs.filter((r) => r.id.endsWith('-total')); const rows = rs.filter((r) => !r.id.endsWith('-total'));
    ok(tots.length === 1, tag(`${fy}: one total`)); if (tots.length !== 1) return;
    rows.forEach((r, i) => ok(r.id.endsWith(`-${String(i + 1).padStart(2, '0')}`), tag(`${r.id}: numbering`)));
    const narrative = rows.every((r) => r.cells.receipts && r.cells.receipts.status === 'not in source');
    ['budget', 'receipts'].forEach((c) => {
      if (!(c in tots[0].cells) || (c === 'receipts' && narrative)) return;
      const s = rows.reduce((a, r) => a + ((r.cells[c] && r.cells[c].value) || 0), 0); const p = tots[0].cells[c].value;
      const k = ck.get(`${fy}|sum of grants, ${c}`);
      ok(k && k.computed === s && k.printed === p, tag(`${fy} sum check ${c} missing or stale`));
      if (Math.abs(s - p) > 1) ok(narrative && k && !k.agrees, tag(`${fy} ${c}: grants add to ${s}, printed total ${p}`));
    });
    rs.forEach((r) => {
      const b = r.cells.budget && r.cells.budget.value; const x = r.cells.receipts && r.cells.receipts.value; const p = r.cells.receipts_pct && r.cells.receipts_pct.value;
      if (!b || !x || p == null) return;
      const comp = Math.round(1000 * x / b) / 10; const k = ck.get(`${fy}|${r.grant_as_printed.slice(0, 60)}: receipts_pct`);
      ok(k && k.computed === comp, tag(`${r.id}: percentage check missing or stale`));
      ok(Math.abs(comp - p) <= (Number.isInteger(p) && fy === '2024/25' ? 0.6 : 0.06), tag(`${r.id}: printed ${p}% vs ${comp}%`));
    });
  });
});

if (errors.length) {
  console.error(`test-county-grants: ${errors.length} of ${n} checks failed`);
  errors.slice(0, 40).forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log(`test-county-grants: ${n} checks passed (${counties.withKind('grants').map((s) => { const G = counties.load(s, 'grants'); return `${s}: ${G.records.length} rows, ${new Set(G.records.map((r) => r.fy)).size} years, ${G.records.filter((r) => r.funder_named).length} with a named funder`; }).join('; ')})`);
