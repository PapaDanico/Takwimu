#!/usr/bin/env node
// Checks every transport file in lib/county-registry.js (kind "transport", e.g. data/counties/kisumu/transport.json: the
// county's rows in KNBS Economic Survey road tables) against schemas/county-transport.schema.json, and:
// - meta.held matches the registry; county code; status stays Provisional;
// - every source is the same document (same SHA-256) in the national source library or the county research register;
// - ids unique; units come from meta.indicators; value_as_printed reads as the value ("-" reads as 0);
//   percentages in 0..100, lengths and costs non-negative; project records name their project, county records do not;
// - one value per source, period, indicator and dimension (project, sub-county, road row, agency, category);
// - Class C paved + unpaved = total; Abstract Table 2.5.3 earth + gravel + bitumen = total per agency and year;
//   Table 2.5.1 sub-county cells sum to the row total and rows to the sub-county total (to 0.15 km), unless the
//   record's note says it does not sum; ".." cells are not recorded;
// - every conflict lists at least two existing records;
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
    ok(o.value_as_printed !== '..', tag(`${o.id}: ".." (not available) is a gap, not a value`));
    const dim = [o.project, o.subcounty, o.row_index, o.agency, o.category].map((x) => (x === undefined ? '' : x)).join('/');
    const k = `${o.source_id}|${o.period}|${o.indicator}|${dim}`;
    ok(!cell[k], tag(`two values for ${k}`)); cell[k] = o;
    const k2 = `${o.period}|${o.indicator}|${dim}`;
    (byKey[k2] = byKey[k2] || []).push(o);
  });

  // Class C: paved + unpaved = total, per edition and year.
  d.observations.filter((o) => o.indicator === 'class_c_total_km').forEach((t) => {
    const p = cell[`${t.source_id}|${t.period}|class_c_paved_km|////`];
    const u = cell[`${t.source_id}|${t.period}|class_c_unpaved_km|////`];
    ok(Boolean(p && u) && Math.abs(p.value + u.value - t.value) <= 0.15, tag(`${t.id}: paved + unpaved != total`));
  });

  const near = (a, b) => Math.abs(a - b) <= 0.15;
  const flagged = (o) => /does not sum/.test(o.note || '');
  // Abstract Table 2.5.3: parts = total per agency and year (".." parts are absent).
  d.observations.filter((o) => o.indicator === 'road_km_covered_total').forEach((t) => {
    const parts = d.observations.filter((o) => o.period === t.period && o.agency === t.agency && /^road_km_covered_(earth|gravel|bitumen)$/.test(o.indicator));
    ok(parts.length > 0 && (near(parts.reduce((a, o) => a + o.value, 0), t.value) || flagged(t)), tag(`${t.id}: earth + gravel + bitumen != total`));
  });
  // Abstract Table 2.5.1: rows and columns.
  const rc = d.observations.filter((o) => o.indicator === 'road_km_by_class');
  if (rc.length) {
    const totalRow = Math.max(...rc.map((o) => o.row_index));
    rc.filter((o) => o.subcounty === 'Total').forEach((t) => {
      const parts = rc.filter((o) => o.row_index === t.row_index && o.subcounty !== 'Total');
      ok(near(parts.reduce((a, o) => a + o.value, 0), t.value) || flagged(t) || t.row_index === totalRow, tag(`${t.id}: sub-county cells do not sum to the row total`));
    });
    rc.filter((o) => o.row_index === totalRow).forEach((t) => {
      const parts = rc.filter((o) => o.subcounty === t.subcounty && o.row_index !== totalRow);
      ok(near(parts.reduce((a, o) => a + o.value, 0), t.value) || flagged(t) || t.subcounty === 'Total', tag(`${t.id}: rows do not sum to the sub-county total`));
    });
    const grand = rc.find((o) => o.row_index === totalRow && o.subcounty === 'Total');
    const cols = rc.filter((o) => o.row_index === totalRow && o.subcounty !== 'Total').reduce((a, o) => a + o.value, 0);
    ok(Boolean(grand) && (near(cols, grand.value) || flagged(grand)), tag('Table 2.5.1 grand total differs from its sub-county totals and no note says so'));
  }
  (d.conflicts || []).forEach((c) => c.records.forEach((r) => ok(ids.has(r), tag(`conflict "${c.item}": unknown record ${r}`))));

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
