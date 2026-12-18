#!/usr/bin/env node
// Checks every transport file in lib/county-registry.js (kind "transport", e.g. data/counties/kisumu/transport.json: the
// county's rows in KNBS Economic Survey road tables) against schemas/county-transport.schema.json, and:
// - meta.held matches the registry; county code; status stays Provisional;
// - every source is the same document (same SHA-256) in the national source library or the county research register;
// - ids unique; units come from meta.indicators; value_as_printed reads as the value ("-" reads as 0);
//   percentages in 0..100, lengths and costs non-negative; project records name their project, county records do not;
// - one value per edition, period, indicator and project; Class C paved + unpaved = total for each year (to 0.1 km);
// - where two editions print the same period, indicator and project, both are kept (never averaged) and either agree
//   or carry a note saying they differ;
// - no review record cites the dataset.
// Run: node scripts/test-county-transport.js
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const { check } = require('./lib-schema-check');

const errors = [];
let n = 0;
const ok = (c, m) => { n += 1; if (!c) errors.push(m); };
const read = (p) => JSON.parse(fs.readFileSync(path.join(counties.ROOT, p), 'utf8'));
const nationalLib = new Map(read('data/source-library.json').documents.map((d) => [d.document_id, d]));

const slugs = counties.withKind('transport');
slugs.forEach((slug) => {
  const d = counties.load(slug, 'transport');
  const tag = (x) => `${slug} transport ${x}`;
  const out = check(counties.schema('transport'), d, `${slug}-transport`);
  ok(out.length === 0, tag(`schema: ${out.slice(0, 5).join('; ')}`));
  ok(Boolean(d.meta.held) === !counties.isPublicKind(slug, 'transport'), tag(`meta.held must be ${!counties.isPublicKind(slug, 'transport')}`));
  ok(d.meta.county_code === counties.COUNTY_DATA[slug].code, tag('meta.county_code'));
  ok(/^Provisional/.test(d.meta.status), tag('status must stay Provisional'));

  const research = Object.fromEntries((read(counties.COUNTY_DATA[slug].research).sources || []).map((r) => [r.id, r]));
  const src = Object.fromEntries(d.sources.map((s) => [s.source_id, s]));
  d.sources.forEach((s) => {
    const r = nationalLib.get(s.source_id) || research[s.source_id];
    ok(Boolean(r) && r.sha256 === s.sha256, tag(`source ${s.source_id}: not in the source library or research register with the same SHA-256`));
  });

  const ids = new Set();
  const cell = {};
  const byKey = {};
  d.observations.forEach((o) => {
    ok(!ids.has(o.id), tag(`duplicate id ${o.id}`)); ids.add(o.id);
    const ind = d.indicators[o.indicator];
    ok(Boolean(ind), tag(`${o.id}: unknown indicator`));
    ok(Boolean(src[o.source_id]) && src[o.source_id].edition === o.edition, tag(`${o.id}: source or edition`));
    ok(o.unit === (ind || {}).unit, tag(`${o.id}: unit differs from meta.indicators`));
    const printed = o.value_as_printed === '-' ? 0 : Number(o.value_as_printed.replace(/,/g, ''));
    ok(printed === o.value, tag(`${o.id}: value_as_printed does not read as the value`));
    if (o.value_as_printed === '-') ok(/Printed "-"/.test(o.note || ''), tag(`${o.id}: a "-" cell needs a note`));
    ok(o.value >= 0, tag(`${o.id}: negative value`));
    if (o.unit === '%') ok(o.value <= 100, tag(`${o.id}: percentage over 100`));
    ok(o.indicator.startsWith('project_') === Boolean(o.project), tag(`${o.id}: project records name a project; county records do not`));
    if (o.project) ok(Boolean(o.as_at), tag(`${o.id}: project records need as_at`));
    const k = `${o.edition}|${o.period}|${o.indicator}|${o.project || ''}`;
    ok(!cell[k], tag(`two values for ${k}`)); cell[k] = o;
    const k2 = `${o.period}|${o.indicator}|${o.project || ''}`;
    (byKey[k2] = byKey[k2] || []).push(o);
  });

  // Class C: paved + unpaved = total, per edition and year.
  d.observations.filter((o) => o.indicator === 'class_c_total_km').forEach((t) => {
    const p = cell[`${t.edition}|${t.period}|class_c_paved_km|`];
    const u = cell[`${t.edition}|${t.period}|class_c_unpaved_km|`];
    ok(Boolean(p && u) && Math.abs(p.value + u.value - t.value) <= 0.15, tag(`${t.id}: paved + unpaved != total`));
  });

  // The same period printed by two editions: keep both; they agree or a note says they differ.
  let overlaps = 0;
  Object.entries(byKey).filter(([, v]) => v.length > 1).forEach(([k, v]) => {
    overlaps += 1;
    ok(new Set(v.map((o) => o.edition)).size === v.length, tag(`${k}: same edition twice`));
    const vals = new Set(v.map((o) => o.value));
    ok(vals.size === 1 || v.every((o) => /differ/.test(o.note || '')), tag(`${k}: editions print different values and no note says so`));
  });
  ok(overlaps > 0 || d.observations.length === 0, tag('expected at least one period printed by two editions (R2000 2022-2023)'));

  const rv = path.join(counties.ROOT, 'data', 'reviews.json');
  if (fs.existsSync(rv)) ok(!fs.readFileSync(rv, 'utf8').includes(`${slug}-transport-`), tag('a review record cites a transport record; reviews are added by the editor only'));
});

if (errors.length) {
  console.error(`test-county-transport: ${errors.length} of ${n} checks failed`);
  errors.slice(0, 40).forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log(`test-county-transport: ${n} checks passed (${slugs.map((s) => { const d = counties.load(s, 'transport'); return `${s}: ${d.observations.length} values from ${d.sources.length} editions, ${d.gaps.length} gaps`; }).join('; ')})`);
