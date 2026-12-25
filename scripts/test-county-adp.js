#!/usr/bin/env node
// Checks every ADP file in lib/county-registry.js (kind "adp", e.g. data/counties/kisumu/adp.json: each Annual
// Development Plan's proposed budget by sector, as printed, with county totals compared to the Controller of Budget
// department table) against schemas/county-adp.schema.json, and:
// - meta.held matches the registry; county code; status stays Provisional;
// - every source is in the county research register with the same SHA-256; observations cite a source of their plan year;
// - ids unique; one total row per plan; value_as_printed reads as the value in KSh million (B = thousand million,
//   M = million, a plain shillings figure with commas and .00 = shillings) unless a note says how it was read;
// - each plan's sector rows add to its total (to 0.05%) unless the total's note says it does not sum;
// - comparisons: county totals only, the ADP record is that year's total, the CoB records exist in the departments file
//   for the same year and are total rows, cob_value is recurrent + development as stored there, and difference is
//   cob_value - adp_value; department-level comparisons only between identical names (none are mapped);
// - no review record cites the dataset.
// Run: node scripts/test-county-adp.js
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const { check } = require('./lib-schema-check');

const errors = [];
let n = 0;
const ok = (c, m) => { n += 1; if (!c) errors.push(m); };
const read = (p) => JSON.parse(fs.readFileSync(path.join(counties.ROOT, p), 'utf8'));
const near = (a, b, t = 0.006) => Math.abs(a - b) <= t;

const slugs = counties.withKind('adp');
slugs.forEach((slug) => {
  const d = counties.load(slug, 'adp');
  const tag = (x) => `${slug} adp ${x}`;
  const out = check(counties.schema('adp'), d, `${slug}-adp`);
  ok(out.length === 0, tag(`schema: ${out.slice(0, 5).join('; ')}`));
  ok(Boolean(d.meta.held) === !counties.isPublicKind(slug, 'adp'), tag(`meta.held must be ${!counties.isPublicKind(slug, 'adp')}`));
  ok(d.meta.county_code === counties.COUNTY_DATA[slug].code, tag('meta.county_code'));
  ok(/^Provisional/.test(d.meta.status), tag('status must stay Provisional'));

  const research = Object.fromEntries((read(counties.COUNTY_DATA[slug].research).sources || []).map((r) => [r.id, r]));
  const src = Object.fromEntries(d.sources.map((s) => [s.source_id, s]));
  d.sources.forEach((s) => ok(Boolean(research[s.source_id]) && research[s.source_id].sha256 === s.sha256, tag(`source ${s.source_id}: not in the research register with the same SHA-256`)));

  const ids = new Set();
  const byPlan = {};
  d.observations.forEach((o) => {
    ok(!ids.has(o.id), tag(`duplicate id ${o.id}`)); ids.add(o.id);
    ok(Boolean(src[o.source_id]) && src[o.source_id].plan_fy === o.plan_fy, tag(`${o.id}: source or plan year`));
    (byPlan[o.plan_fy] = byPlan[o.plan_fy] || []).push(o);
    if (o.status === 'doubtful') { ok(o.value === null, tag(`${o.id}: doubtful records have no value`)); return; }
    const p = o.value_as_printed.replace(/\s/g, '');
    let v;
    if (/^[\d,]+\.\d{2}$/.test(p) && /shilling/i.test(o.unit_as_printed)) v = Number(p.replace(/,/g, '')) / 1e6;
    else if (/B$/i.test(p)) v = Number(p.replace(/[B,]/gi, '')) * 1000;
    else v = Number(p.replace(/[M,]/gi, ''));
    ok(near(v, o.value) || /read as/.test(o.note || ''), tag(`${o.id}: value_as_printed ${o.value_as_printed} does not read as ${o.value} KSh million`));
  });

  Object.entries(byPlan).forEach(([fy, rows]) => {
    const tots = rows.filter((o) => o.is_total);
    ok(tots.length === 1, tag(`${fy}: needs exactly one total row`));
    if (tots.length !== 1) return;
    const t = tots[0];
    const sum = rows.filter((o) => !o.is_total).reduce((a, o) => a + (o.value || 0), 0);
    ok(Math.abs(sum - t.value) <= Math.max(1, t.value * 0.0005) || /Does not sum/.test(t.note || ''), tag(`${fy}: sectors add to ${sum.toFixed(2)}, total ${t.value}, and no note says it does not sum`));
    if (/Does not sum/.test(t.note || '')) ok(Math.abs(sum - t.value) > Math.max(1, t.value * 0.0005), tag(`${fy}: total says it does not sum but it does`));
  });

  const dep = counties.has(slug, 'departments') ? counties.load(slug, 'departments') : { records: [] };
  const depById = Object.fromEntries(dep.records.map((r) => [r.id, r]));
  const obsById = Object.fromEntries(d.observations.map((o) => [o.id, o]));
  d.comparisons.forEach((c) => {
    const a = obsById[c.adp_record];
    ok(Boolean(a) && a.plan_fy === c.fy && near(a.value, c.adp_value), tag(`comparison ${c.fy} ${c.cob_measure}: ADP record`));
    if (c.level === 'county total') ok(Boolean(a) && a.is_total, tag(`comparison ${c.fy}: county-total comparisons use the ADP total row`));
    const keys = /budget/.test(c.cob_measure) ? ['budget_rec', 'budget_dev'] : ['expenditure_rec', 'expenditure_dev'];
    const use = /development/.test(c.cob_measure) && !/recurrent/.test(c.cob_measure) ? keys.slice(1) : keys;
    let total = 0;
    c.cob_records.forEach((id) => {
      const r = depById[id];
      ok(Boolean(r) && `FY ${r.fy}` === c.fy, tag(`comparison ${c.fy}: CoB record ${id} missing or another year`));
      if (!r) return;
      if (c.level === 'county total') ok(r.is_total, tag(`comparison ${c.fy}: ${id} is not a total row`));
      else ok(Boolean(a) && r.department.toLowerCase().replace(/[^a-z]/g, '') === a.sector.toLowerCase().replace(/[^a-z]/g, ''), tag(`comparison ${c.fy}: department names are not identical`));
      use.forEach((k) => { total += (r.cells[k] && typeof r.cells[k].value === 'number') ? r.cells[k].value : NaN; });
    });
    ok(near(total, c.cob_value, 0.01), tag(`comparison ${c.fy} ${c.cob_measure}: cob_value ${c.cob_value} != ${total}`));
    ok(near(c.cob_value - c.adp_value, c.difference, 0.01), tag(`comparison ${c.fy}: difference`));
  });

  const rv = path.join(counties.ROOT, 'data', 'reviews.json');
  if (fs.existsSync(rv)) ok(!fs.readFileSync(rv, 'utf8').includes(`${slug}-adp-`), tag('a review record cites an ADP record; reviews are added by the editor only'));
});

if (errors.length) {
  console.error(`test-county-adp: ${errors.length} of ${n} checks failed`);
  errors.slice(0, 40).forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log(`test-county-adp: ${n} checks passed (${slugs.map((s) => { const d = counties.load(s, 'adp'); return `${s}: ${d.observations.length} values from ${d.sources.length} plans, ${d.comparisons.length} comparisons, ${d.gaps.length} gaps`; }).join('; ')})`);
