#!/usr/bin/env node
// Checks every NG-CDF file in lib/county-registry.js (kind "ngcdf", e.g. data/counties/kisumu/ngcdf.json: the Statement
// of Receipts and Payments of each constituency's NG-CDF accounts, from the Auditor-General reports) against
// schemas/county-ngcdf.schema.json, and:
// - meta.held matches the registry; county code; status stays Provisional;
// - every source is in the county research register with the same SHA-256; duplicates point to a source of the same
//   constituency and year and carry no observations; observations cite a source of their constituency and report year;
// - ids unique; value_as_printed reads as the value (parentheses or a minus sign = negative) unless status doubtful,
//   and doubtful records have no value and a note quoting the print;
// - the current-year column of a report is the report's own year, and the comparative is the year before;
// - in each column, total receipts - total payments = surplus (to 2 shillings) unless the record says it does not sum;
// - every pair of reports that print different figures for the same constituency, year and line is listed in
//   conflicts (side by side, never averaged), and every conflict lists existing records that do differ;
// - basis: cash records are the receipts and payments statement; accrual records (FY 2024/25 IPSAS statement of financial
//   performance) use accrual_* indicators, say they are not comparable, and are checked revenue - expenses = surplus;
// - no personal names: no "Name:" text anywhere in the file;
// - no review record cites the dataset.
// Run: node scripts/test-county-ngcdf.js
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const { check } = require('./lib-schema-check');

const errors = [];
let n = 0;
const ok = (c, m) => { n += 1; if (!c) errors.push(m); };
const read = (p) => JSON.parse(fs.readFileSync(path.join(counties.ROOT, p), 'utf8'));
const fyOf = (y) => `FY ${y - 1}/${String(y).slice(2)}`;
const endOf = (fy) => Number(fy.slice(3, 7)) + 1;

const slugs = counties.withKind('ngcdf');
slugs.forEach((slug) => {
  const d = counties.load(slug, 'ngcdf');
  const tag = (x) => `${slug} ngcdf ${x}`;
  const out = check(counties.schema('ngcdf'), d, `${slug}-ngcdf`);
  ok(out.length === 0, tag(`schema: ${out.slice(0, 5).join('; ')}`));
  ok(Boolean(d.meta.held) === !counties.isPublicKind(slug, 'ngcdf'), tag(`meta.held must be ${!counties.isPublicKind(slug, 'ngcdf')}`));
  ok(d.meta.county_code === counties.COUNTY_DATA[slug].code, tag('meta.county_code'));
  ok(/^Provisional/.test(d.meta.status), tag('status must stay Provisional'));
  ok(!/Name\s*:/i.test(JSON.stringify(d)), tag('personal-name text ("Name:") found in the file'));

  const research = Object.fromEntries((read(counties.COUNTY_DATA[slug].research).sources || []).map((r) => [r.id, r]));
  const src = Object.fromEntries(d.sources.map((s) => [s.source_id, s]));
  d.sources.forEach((s) => {
    const r = research[s.source_id];
    ok(Boolean(r) && r.sha256 === s.sha256, tag(`source ${s.source_id}: not in the research register with the same SHA-256`));
    if (s.duplicate_of) {
      const o = src[s.duplicate_of];
      ok(Boolean(o) && o.constituency === s.constituency && o.fy === s.fy && !o.duplicate_of, tag(`${s.source_id}: duplicate_of must name the first copy of the same report`));
    }
  });

  const ids = new Set();
  const col = {};
  const grp = {};
  d.observations.forEach((o) => {
    ok(!ids.has(o.id), tag(`duplicate id ${o.id}`)); ids.add(o.id);
    const s = src[o.source_id];
    ok(Boolean(s) && !s.duplicate_of && s.constituency === o.constituency && s.fy === o.report_fy, tag(`${o.id}: source, constituency or report year`));
    ok(Boolean(d.indicators[o.indicator]), tag(`${o.id}: unknown indicator`));
    const want = o.vintage === 'current year' ? o.report_fy : fyOf(endOf(o.report_fy) - 1);
    ok(o.period === want, tag(`${o.id}: ${o.vintage} column should be ${want}`));
    if (o.status === 'doubtful') {
      ok(o.value === null && new RegExp(`Printed "${o.value_as_printed.replace(/[()]/g, '\\$&')}"`).test(o.note || ''), tag(`${o.id}: doubtful records have no value and quote the print`));
    } else {
      const raw = o.value_as_printed.replace(/\s/g, '');
      const neg = /^\(|^-/.test(raw);
      const v = Number(raw.replace(/[(),-]/g, '')) * (neg ? -1 : 1);
      ok(Math.abs(v - o.value) < 0.005, tag(`${o.id}: value_as_printed does not read as the value`));
    }
    ok((o.basis === 'accrual') === o.indicator.startsWith('accrual_'), tag(`${o.id}: accrual indicators and basis "accrual" go together`));
    if (o.basis === 'accrual') ok(/not comparable to receipts\/payments/.test(o.note || '') && o.period === 'FY 2024/25', tag(`${o.id}: accrual records are FY 2024/25 and say they are not comparable`));
    const k = `${o.source_id}|${o.period}|${o.basis}`; (col[k] = col[k] || {})[o.indicator] = o;
    if (o.value !== null) { const g = `${o.constituency}|${o.period}|${o.indicator}`; (grp[g] = grp[g] || []).push(o); }
  });

  Object.entries(col).forEach(([k, c]) => {
    const [tr, tp, sd] = ['total_receipts', 'total_payments', 'surplus_deficit'].map((x) => (c[x] ? c[x].value : null));
    const [ar, ae, as] = ['accrual_total_revenue', 'accrual_total_expenses', 'accrual_surplus_deficit'].map((x) => (c[x] ? c[x].value : null));
    if (ar !== null && ae !== null && as !== null) ok(Math.abs(ar - ae - as) <= 2 || /does not sum/.test(c.accrual_surplus_deficit.note || ''), tag(`${k}: accrual revenue - expenses != surplus and no note says so`));
    if (tr !== null && tp !== null && sd !== null) ok(Math.abs(tr - tp - sd) <= 2 || /does not sum/.test(c.surplus_deficit.note || ''), tag(`${k}: receipts - payments != surplus and no note says so`));
  });

  const listed = new Set();
  (d.conflicts || []).forEach((c) => {
    const recs = c.records.map((r) => d.observations.find((o) => o.id === r));
    ok(recs.every(Boolean), tag(`conflict "${c.item}": unknown record`));
    ok(new Set(recs.filter(Boolean).map((o) => o.value)).size > 1, tag(`conflict "${c.item}": its records agree`));
    c.records.forEach((r) => listed.add(r));
  });
  Object.entries(grp).filter(([, v]) => new Set(v.map((o) => o.value)).size > 1).forEach(([g, v]) => ok(v.every((o) => listed.has(o.id)), tag(`${g}: reports differ but no conflict lists them`)));

  const rv = path.join(counties.ROOT, 'data', 'reviews.json');
  if (fs.existsSync(rv)) ok(!fs.readFileSync(rv, 'utf8').includes(`${slug}-ngcdf-`), tag('a review record cites an NG-CDF record; reviews are added by the editor only'));
});

if (errors.length) {
  console.error(`test-county-ngcdf: ${errors.length} of ${n} checks failed`);
  errors.slice(0, 40).forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log(`test-county-ngcdf: ${n} checks passed (${slugs.map((s) => { const d = counties.load(s, 'ngcdf'); return `${s}: ${d.observations.length} values from ${d.sources.filter((x) => !x.duplicate_of).length} reports, ${d.conflicts.length} conflicts, ${d.gaps.length} gaps`; }).join('; ')})`);
