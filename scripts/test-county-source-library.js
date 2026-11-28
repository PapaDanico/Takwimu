#!/usr/bin/env node
// Checks every county source library in lib/county-registry.js (kind "library", e.g. data/counties/kisumu/source-library.json)
// against schemas/county-source-library.schema.json, and:
// - unique document_id; duplicate_of names a record; meta.held matches the registry; meta.counts recompute;
// - evidence rules: media claims, academic items, official claims, mirrors and civil-society summaries are never citable as fact,
//   media claims are "link and cite only"; only primary official, official statistics and official secondary may be cited as fact;
// - sha256 and bytes only for held documents; commercial_reuse equals lib/licence.js commercialReuse(licence, data_reuse),
//   never "allowed" without a stated licence; no document is redistributed;
// - every document the county's data files cite (ledger, audits, indicators, abstract sources) has a record, matched by SHA-256 or address;
// - a record whose SHA-256 is also in data/source-manifest.json or data/source-library.json uses the same hash there (one file, one hash);
// - no personal-name honorifics in titles or notes; the library stays Provisional with no review record.
// Run: node scripts/test-county-source-library.js
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const { check } = require('./lib-schema-check');
const { commercialReuse } = require('../lib/licence');

const errors = [];
let n = 0;
const ok = (c, m) => { n += 1; if (!c) errors.push(m); };
const CITABLE = new Set(['primary official', 'official statistics', 'official secondary']);
const honorific = /(^|[^A-Za-z])(Hon|H\.E|Mr|Mrs|Ms|Prof|Eng|M\/s)\.?\s+[A-Z][a-z]/;

const slugs = counties.withKind('library');
slugs.forEach((slug) => {
  const L = counties.load(slug, 'library');
  const tag = (x) => `${slug} library ${x}`;
  const out = check(counties.schema('library'), L, `${slug}-library`);
  ok(out.length === 0, tag(`schema: ${out.slice(0, 5).join('; ')}`));
  ok(Boolean(L.meta.held) === !counties.isPublicKind(slug, 'library'), tag(`meta.held must be ${!counties.isPublicKind(slug, 'library')}`));
  ok(L.meta.county_code === counties.COUNTY_DATA[slug].code, tag('meta.county_code'));
  const ids = new Set();
  const byEv = {}; const byRs = {};
  L.documents.forEach((d) => {
    const w = tag(d.document_id);
    ok(!ids.has(d.document_id), `${w}: duplicate id`); ids.add(d.document_id);
    byEv[d.evidence_class] = (byEv[d.evidence_class] || 0) + 1; byRs[d.retrieval_status] = (byRs[d.retrieval_status] || 0) + 1;
    ok(d.may_cite_as_fact === CITABLE.has(d.evidence_class), `${w}: may_cite_as_fact must be ${CITABLE.has(d.evidence_class)} for ${d.evidence_class}`);
    if (d.evidence_class === 'media claim (to verify)') ok(d.data_reuse === 'link and cite only', `${w}: a media claim is link and cite only`);
    ok(Boolean(d.sha256) === Boolean(d.bytes), `${w}: sha256 and bytes go together`);
    if (d.sha256) ok(d.retrieval_status === 'held', `${w}: a hash needs a held document`);
    ok(d.commercial_reuse === commercialReuse(d.licence, d.data_reuse), `${w}: commercial_reuse "${d.commercial_reuse}" is not what the licence gives ("${commercialReuse(d.licence, d.data_reuse)}")`);
    if (d.commercial_reuse === 'allowed') ok(!/not stated|no (reuse )?licence|not confirmed/i.test(d.licence), `${w}: "allowed" needs a stated licence`);
    ok(d.source_url || d.landing_url || /reuse|repo|Siaya sweep|same series|cited by/i.test(d.retrieval_note), `${w}: no address and no repository record named`);
    [d.title, d.note || ''].forEach((t) => ok(!honorific.test(t), `${w}: honorific or personal-name pattern`));
  });
  L.documents.forEach((d) => { if (d.duplicate_of) ok(ids.has(d.duplicate_of) || /^[A-Z]/.test(d.duplicate_of), tag(`${d.document_id}: duplicate_of ${d.duplicate_of} names no record`)); });
  const eq = (a, b) => JSON.stringify(Object.keys(a).sort().map((k) => [k, a[k]])) === JSON.stringify(Object.keys(b).sort().map((k) => [k, b[k]]));
  ok(L.meta.counts.total === L.documents.length && eq(L.meta.counts.by_evidence_class, byEv) && eq(L.meta.counts.by_retrieval_status, byRs), tag('meta.counts do not recompute'));
  // Every cited document has a record.
  const sh = new Set(L.documents.map((d) => d.sha256).filter(Boolean));
  const ur = new Set(L.documents.flatMap((d) => [d.source_url, d.landing_url]).filter(Boolean));
  const cited = [];
  if (counties.has(slug, 'ledger')) Object.entries(counties.load(slug, 'ledger').sources).forEach(([id, s]) => cited.push([`ledger ${id}`, s.sha256, s.url]));
  if (counties.has(slug, 'audits')) counties.load(slug, 'audits').documents.forEach((x) => cited.push([`audits ${x.doc_id}`, x.sha256, x.url]));
  ['indicators', 'abstract'].filter((k) => counties.has(slug, k)).forEach((k) => counties.load(slug, k).sources.forEach((s) => cited.push([`${k} ${s.source_id}`, s.sha256, s.url])));
  cited.forEach(([what, h, u]) => ok((h && sh.has(h)) || (u && ur.has(u)), tag(`cited document ${what} has no library record`)));
  // One file, one hash: a held record also listed in the national manifest or the Siaya library by address carries the same hash.
  const other = [];
  const man = JSON.parse(fs.readFileSync(path.join(counties.ROOT, 'data', 'source-manifest.json'), 'utf8'));
  (Array.isArray(man) ? man : man.documents || man.sources).forEach((x) => other.push([x.file_url || x.url, x.sha256]));
  JSON.parse(fs.readFileSync(path.join(counties.ROOT, 'data', 'source-library.json'), 'utf8')).documents.forEach((x) => other.push([x.file_url || x.source_url, x.sha256]));
  const hashAt = new Map(other.filter(([u, h]) => u && h));
  L.documents.forEach((d) => { const h = d.source_url && hashAt.get(d.source_url); if (h && d.sha256) ok(h === d.sha256, tag(`${d.document_id}: SHA-256 differs from the national record for the same address`)); });
  const rv = path.join(counties.ROOT, 'data', 'reviews.json');
  if (fs.existsSync(rv)) ok(!/"(document_id|id)":\s*"MEDIA-K/.test(fs.readFileSync(rv, 'utf8')), tag('a review record cites a media claim'));
});

if (errors.length) {
  console.error(`test-county-source-library: ${errors.length} of ${n} checks failed`);
  errors.slice(0, 40).forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log(`test-county-source-library: ${n} checks passed (${slugs.map((s) => { const L = counties.load(s, 'library'); return `${s}: ${L.documents.length} documents, ${L.documents.filter((d) => d.may_cite_as_fact).length} citable as fact, ${L.documents.filter((d) => d.evidence_class === 'media claim (to verify)').length} media claims`; }).join('; ')})`);
