#!/usr/bin/env node
// Checks every urban-programmes file in lib/county-registry.js (kind "urban", e.g. data/counties/kisumu/urban.json:
// KISIP 1 and 2 and KUSP from World Bank project documents and county ADPs) against schemas/county-urban.schema.json, and:
// - meta.held matches the registry; county code; status stays Provisional;
// - sources are World Bank or county documents only (no Controller of Budget source: those receipts live in grants.json),
//   and every source is in the county research register with the same SHA-256;
// - ids unique and carry the record's programme; each observation cites a listed source that covers its programme;
//   indicator known and the unit matches the indicator's unit;
// - value_as_printed reads as the value unless status doubtful (a figure printed without "M" needs a note "read as <n>M"); doubtful records have no value and quote the print;
// - level and place fields agree: ward only at level "ward", settlement only at level "settlement"; national programme
//   records are named as such and say they are not Kisumu values (never divided by county);
// - a gap states the ward-level position, so nothing is read as a ward allocation;
// - conflicts list existing records that differ; any two records with the same programme, area, indicator, period and
//   row that differ must be listed in a conflict (side by side, never averaged);
// - contractor names withheld: no company-name text (Ltd, Limited, Contractors, Enterprises, Company) in records;
// - no personal names ("Name:") and no review record cites the dataset.
// Run: node scripts/test-county-urban.js
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const { check } = require('./lib-schema-check');

const errors = [];
let n = 0;
const ok = (c, m) => { n += 1; if (!c) errors.push(m); };
const read = (p) => JSON.parse(fs.readFileSync(path.join(counties.ROOT, p), 'utf8'));

const slugs = counties.withKind('urban');
slugs.forEach((slug) => {
  const d = counties.load(slug, 'urban');
  const tag = (x) => `${slug} urban ${x}`;
  const out = check(counties.schema('urban'), d, `${slug}-urban`);
  ok(out.length === 0, tag(`schema: ${out.slice(0, 5).join('; ')}`));
  ok(Boolean(d.meta.held) === !counties.isPublicKind(slug, 'urban'), tag(`meta.held must be ${!counties.isPublicKind(slug, 'urban')}`));
  ok(d.meta.county_code === counties.COUNTY_DATA[slug].code, tag('meta.county_code'));
  ok(/^Provisional/.test(d.meta.status), tag('status must stay Provisional'));
  const text = JSON.stringify({ o: d.observations, c: d.conflicts, g: d.gaps });
  ok(!/Name\s*:/i.test(JSON.stringify(d)), tag('personal-name text ("Name:") found in the file'));
  ok(!/\b(Ltd|Limited|Contractors?|Enterprises|Company)\b/.test(text), tag('company-name text found; contractor names are withheld'));

  const research = Object.fromEntries((read(counties.COUNTY_DATA[slug].research).sources || []).map((r) => [r.id, r]));
  const src = Object.fromEntries(d.sources.map((s) => [s.source_id, s]));
  d.sources.forEach((s) => {
    const r = research[s.source_id];
    ok(Boolean(r) && r.sha256 === s.sha256, tag(`source ${s.source_id}: not in the research register with the same SHA-256`));
    ok(/^(WB |County )/.test(s.doc_type), tag(`source ${s.source_id}: World Bank or county documents only`));
    ok(!/controller of budget|cob/i.test(`${s.source_id} ${s.publisher}`), tag(`source ${s.source_id}: CoB receipts belong in grants.json`));
    ok(s.doc_type.startsWith('WB ') === s.source_id.startsWith('WB-'), tag(`source ${s.source_id}: WB- ids for World Bank documents only`));
  });

  const ids = new Set();
  const grp = {};
  d.observations.forEach((o) => {
    ok(!ids.has(o.id), tag(`duplicate id ${o.id}`)); ids.add(o.id);
    ok(o.id.startsWith(`${slug}-urban-${o.programme.toLowerCase()}-`), tag(`${o.id}: id must carry the programme`));
    const s = src[o.source_id];
    ok(Boolean(s) && s.programmes.includes(o.programme), tag(`${o.id}: source missing or does not cover ${o.programme}`));
    const i = d.indicators[o.indicator];
    ok(Boolean(i) && i.unit === o.unit, tag(`${o.id}: unknown indicator or unit differs from the indicator's`));
    if (o.status === 'doubtful') {
      ok(o.value === null && (o.note || '').includes(`Printed "${o.value_as_printed}"`), tag(`${o.id}: doubtful records have no value and quote the print`));
    } else {
      ok(typeof o.value === 'number', tag(`${o.id}: value missing`));
      const m = o.value_as_printed.replace(/(\d)[ ,]+(?=\d)/g, '$1').match(/(\d+(?:\.\d+)?)\s*([mMbB](?:illion|ILLION)?)?/);
      const mult = !m || !m[2] || /illion/i.test(m[2]) ? 1 : (/[mM]/.test(m[2]) ? 1e6 : 1e9);
      const unitless = Boolean(m) && !m[2] && (o.note || '').includes(`read as ${m[1]}M`) && Math.abs(Number(m[1]) * 1e6 - o.value) < 0.005;
      ok(Boolean(m) && (Math.abs(Number(m[1]) * mult - o.value) < 0.005 || unitless), tag(`${o.id}: value_as_printed does not read as the value (a figure printed without its unit needs a note saying it is "read as <n>M")`));
    }
    ok((o.ward !== null) === (o.level === 'ward'), tag(`${o.id}: ward is set only at level "ward"`));
    ok((o.settlement !== null) === (o.level === 'settlement'), tag(`${o.id}: settlement is set only at level "settlement"`));
    if (o.level === 'national programme') ok(/^Kenya/.test(o.area) && /not a Kisumu value/.test(o.note || ''), tag(`${o.id}: national programme records name Kenya and say they are not a Kisumu value`));
    if (o.value !== null) { const g = `${o.programme}|${o.area}|${o.indicator}|${o.period}|${o.row}`; (grp[g] = grp[g] || []).push(o); }
  });

  ok(d.gaps.some((g) => /ward/i.test(g.item) && /apportion/i.test(g.reason)), tag('a gap must state the ward-level position (nothing apportioned)'));

  const listed = new Set();
  d.conflicts.forEach((c) => {
    const recs = c.records.map((r) => d.observations.find((o) => o.id === r));
    ok(recs.every(Boolean), tag(`conflict "${c.item}": unknown record`));
    ok(new Set(recs.filter(Boolean).map((o) => o.value)).size > 1, tag(`conflict "${c.item}": its records agree`));
    c.records.forEach((r) => listed.add(r));
  });
  Object.entries(grp).filter(([, v]) => new Set(v.map((o) => o.value)).size > 1).forEach(([g, v]) => ok(v.every((o) => listed.has(o.id)), tag(`${g}: records differ but no conflict lists them`)));

  const rv = path.join(counties.ROOT, 'data', 'reviews.json');
  if (fs.existsSync(rv)) ok(!fs.readFileSync(rv, 'utf8').includes(`${slug}-urban-`), tag('a review record cites an urban record; reviews are added by the editor only'));
});

if (errors.length) {
  console.error(`test-county-urban: ${errors.length} of ${n} checks failed`);
  errors.slice(0, 40).forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log(`test-county-urban: ${n} checks passed (${slugs.map((s) => { const d = counties.load(s, 'urban'); return `${s}: ${d.observations.length} values from ${d.sources.length} documents, ${d.conflicts.length} conflicts, ${d.gaps.length} gaps`; }).join('; ')})`);
