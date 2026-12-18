#!/usr/bin/env node
// Checks every water file in lib/county-registry.js (kind "water", e.g. data/counties/kisumu/water.json: the utility's
// KPI row in each WASREB IMPACT edition) against schemas/county-water.schema.json, and:
// - meta.held matches the registry; county code; status stays Provisional;
// - every source is hashed and is the same document (same SHA-256) in the county research register or the national
//   source library; each source's period and page match its observations;
// - ids unique; one value per edition and indicator, all twelve indicators per edition; units come from meta.indicators;
//   value_as_printed reads as the value; percentages and hours in range; ranks are positive integers;
// - every period is a distinct fiscal year (an edition that covers two years records one, with a note saying so);
// - the FY 2024/25 row agrees with the same IMPACT 18 cells held in indicators.json (wasreb18-utility-*);
// - no review record cites the dataset.
// Run: node scripts/test-county-water.js
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const { check } = require('./lib-schema-check');

const errors = [];
let n = 0;
const ok = (c, m) => { n += 1; if (!c) errors.push(m); };
const read = (p) => JSON.parse(fs.readFileSync(path.join(counties.ROOT, p), 'utf8'));
const nationalLib = new Map(read('data/source-library.json').documents.map((d) => [d.document_id, d]));
const PCT = ['dwq', 'nrw', 'water_coverage', 'metering_ratio', 'personnel_cost_share'];
const RANK = ['rank_in_category', 'rank_overall'];
const IND18 = { dwq: 'utility_dwq', nrw: 'utility_nrw', water_coverage: 'utility_water_coverage', hours_of_supply: 'utility_hours_of_supply', staff_productivity: 'utility_staff_productivity', collection_efficiency: 'utility_collection_efficiency', personnel_cost_share: 'utility_personnel_cost_share', om_cost_coverage: 'utility_om_cost_coverage', metering_ratio: 'utility_metering_ratio', total_score: 'utility_total_score' };

const slugs = counties.withKind('water');
slugs.forEach((slug) => {
  const d = counties.load(slug, 'water');
  const tag = (x) => `${slug} water ${x}`;
  const out = check(counties.schema('water'), d, `${slug}-water`);
  ok(out.length === 0, tag(`schema: ${out.slice(0, 5).join('; ')}`));
  ok(Boolean(d.meta.held) === !counties.isPublicKind(slug, 'water'), tag(`meta.held must be ${!counties.isPublicKind(slug, 'water')}`));
  ok(d.meta.county_code === counties.COUNTY_DATA[slug].code, tag('meta.county_code'));
  ok(/^Provisional/.test(d.meta.status), tag('status must stay Provisional'));

  const research = Object.fromEntries((read(counties.COUNTY_DATA[slug].research).sources || []).map((r) => [r.id, r]));
  const src = Object.fromEntries(d.sources.map((s) => [s.source_id, s]));
  d.sources.forEach((s) => {
    const r = research[s.source_id] || nationalLib.get(s.source_id);
    ok(Boolean(r) && r.sha256 === s.sha256, tag(`source ${s.source_id}: not in the research register or source library with the same SHA-256`));
  });
  const periods = d.sources.map((s) => s.period);
  ok(new Set(periods).size === periods.length, tag('two editions record the same fiscal year'));
  d.sources.filter((s) => s.covers !== s.period).forEach((s) => ok(d.observations.filter((o) => o.source_id === s.source_id).every((o) => /states no year|inferred/.test(o.note || '')), tag(`${s.source_id}: covers ${s.covers} but records ${s.period}; every record needs a note saying how the year was chosen`)));

  const ids = new Set();
  const keys = Object.keys(d.indicators);
  const per = {};
  d.observations.forEach((o) => {
    ok(!ids.has(o.id), tag(`duplicate id ${o.id}`)); ids.add(o.id);
    ok(keys.includes(o.indicator), tag(`${o.id}: unknown indicator`));
    const s = src[o.source_id];
    ok(Boolean(s) && s.edition === o.edition && s.period === o.period && s.kpi_pdf_page === o.pdf_page && s.kpi_table === o.table, tag(`${o.id}: edition, period, page or table differ from its source`));
    ok(o.unit === (d.indicators[o.indicator] || {}).unit, tag(`${o.id}: unit differs from meta.indicators`));
    ok(Number(o.value_as_printed.replace(/,/g, '')) === o.value, tag(`${o.id}: value_as_printed does not read as the value`));
    if (PCT.includes(o.indicator)) ok(o.value >= 0 && o.value <= 100, tag(`${o.id}: percentage out of range`));
    if (o.indicator === 'hours_of_supply') ok(o.value >= 0 && o.value <= 24, tag(`${o.id}: hours out of range`));
    if (RANK.includes(o.indicator)) ok(Number.isInteger(o.value) && o.value >= 1, tag(`${o.id}: rank must be a positive integer`));
    const k = `${o.edition}|${o.indicator}`; ok(!per[k], tag(`two values for ${k}`)); per[k] = o;
  });
  d.sources.forEach((s) => keys.forEach((k) => ok(Boolean(per[`${s.edition}|${k}`]), tag(`${s.source_id}: no ${k} value`))));

  // The FY 2024/25 row is also held in the county indicators file: the two must agree.
  if (counties.has(slug, 'indicators')) {
    const ind = Object.fromEntries(counties.load(slug, 'indicators').observations.filter((o) => o.source_id === 'WASREB-IMPACT-18').map((o) => [o.indicator, o]));
    d.observations.filter((o) => o.source_id === 'WASREB-IMPACT-18' && IND18[o.indicator]).forEach((o) => {
      const i = ind[IND18[o.indicator]];
      ok(Boolean(i) && i.value === o.value && i.pdf_page === o.pdf_page, tag(`${o.id}: differs from indicators.json ${IND18[o.indicator]}`));
    });
  }
  const rv = path.join(counties.ROOT, 'data', 'reviews.json');
  if (fs.existsSync(rv)) ok(!fs.readFileSync(rv, 'utf8').includes(`${slug}-water-`), tag('a review record cites a water record; reviews are added by the editor only'));
});

if (errors.length) {
  console.error(`test-county-water: ${errors.length} of ${n} checks failed`);
  errors.slice(0, 40).forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log(`test-county-water: ${n} checks passed (${slugs.map((s) => { const d = counties.load(s, 'water'); return `${s}: ${d.observations.length} values, ${d.sources.length} editions, ${d.sources[0].period} to ${d.sources[d.sources.length - 1].period}`; }).join('; ')})`);
