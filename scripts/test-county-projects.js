#!/usr/bin/env node
// Checks data/counties/<slug>/projects.json (county development project register): schema; every amount carries a unit,
// financial year, document and page that the documents list declares; ids are unique; linked Auditor-General findings exist;
// no contractor, supplier or personal names. Run: node scripts/test-county-projects.js [slug]
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const errors = [];
let checks = 0;
const ok = (c, m) => { checks += 1; if (!c) errors.push(m); };
function checkSchema(s, v, where, root) {
  if (s.$ref) return checkSchema(s.$ref.replace(/^#\//, '').split('/').reduce((o, k) => o[k], root), v, where, root);
  const kind = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);
  if (s.type) { const ts = [].concat(s.type); if (!ts.some((t) => (t === 'integer' ? Number.isInteger(v) : kind(v) === t))) { errors.push(`${where}: expected ${ts.join('|')}`); return; } }
  if (s.enum && !s.enum.includes(v)) errors.push(`${where}: ${JSON.stringify(v)} not allowed`);
  if (typeof v === 'number' && s.minimum !== undefined && v < s.minimum) errors.push(`${where}: below ${s.minimum}`);
  if (typeof v === 'string') { if (s.pattern && !new RegExp(s.pattern).test(v)) errors.push(`${where}: does not match ${s.pattern}`); if (s.minLength && v.length < s.minLength) errors.push(`${where}: too short`); }
  if (Array.isArray(v)) { if (s.minItems && v.length < s.minItems) errors.push(`${where}: fewer than ${s.minItems}`); if (s.items) v.forEach((x, i) => checkSchema(s.items, x, `${where}[${i}]`, root)); }
  else if (v && typeof v === 'object') {
    (s.required || []).forEach((k) => { if (!(k in v)) errors.push(`${where}: missing ${k}`); });
    Object.keys(v).forEach((k) => { if (s.properties && s.properties[k]) checkSchema(s.properties[k], v[k], `${where}.${k}`, root); else if (s.additionalProperties === false) errors.push(`${where}: unexpected ${k}`); });
  }
}
const slugs = process.argv[2] ? [process.argv[2]] : counties.slugs().filter((s) => counties.has(s, 'projects'));
slugs.forEach((slug) => {
  const d = counties.load(slug, 'projects');
  const schema = counties.schema('projects');
  checks += 1; checkSchema(schema, d, `${slug}.projects`, schema);
  const docs = Object.fromEntries(d.documents.map((x) => [x.doc_id, x]));
  const findings = counties.has(slug, 'findings') ? new Set(counties.load(slug, 'findings').findings.map((f) => f.id)) : new Set();
  const ids = new Set();
  d.projects.forEach((p) => {
    ok(!ids.has(p.id), `${p.id}: duplicate id`); ids.add(p.id);
    [...p.aliases, ...p.amounts, ...p.reported_status, ...p.sector_as_printed, ...p.location_as_printed].forEach((x) => {
      const doc = docs[x.doc_id];
      ok(Boolean(doc), `${p.id}: unknown document ${x.doc_id}`);
      if (doc) ok(doc.pdf_pages.includes(x.page), `${p.id}: page ${x.page} is not a listed page of ${x.doc_id}`);
      if (doc && x.fy) ok(doc.fy === x.fy, `${p.id}: fy ${x.fy} differs from ${x.doc_id} (${doc.fy})`);
    });
    if (p.status === 'planned') {
      ok(Boolean(p.planned) && p.amounts.length === 0, `${p.id}: planned project needs a planned block and no reported amounts`);
      if (p.planned) ok(Boolean(docs[p.planned.doc_id]) && docs[p.planned.doc_id].pdf_pages.includes(p.planned.page), `${p.id}: planned page not in its document`);
    } else ok(!p.planned && p.amounts.length > 0 && p.reported_status.length > 0, `${p.id}: implemented project needs amounts and a reported status`);
    p.amounts.forEach((a) => ok(a.kind === 'absorption_pct' ? a.unit === 'percent' && a.value <= 200 : a.unit === 'KSh', `${p.id}: ${a.kind} unit`));
    p.finding_ids.forEach((f) => ok(findings.has(f), `${p.id}: finding ${f} not in the findings file`));
    ok(p.status !== 'completed-reported' || p.reported_status.some((r) => /complet/i.test(r.remark_as_printed || '')), `${p.id}: completed-reported without a printed completion remark`);
  });
  const text = JSON.stringify(d.projects);
  ok(!/\b(Ltd|Limited|Enterprises|Contractors|Construction Co|Company Ltd|M\/s)\b/.test(text), `${slug}: a firm name appears in the projects`);
  ok(!/(?:^|[^A-Za-z])(Hon|H\.\s?E|Dr|Mr|Mrs|Ms|Prof|Eng)\.?\s+[A-Z]/.test(text), `${slug}: an honorific appears in the projects`);
});
if (errors.length) { errors.forEach((e) => console.error('FAIL', e)); console.error(`test-county-projects: ${errors.length} failure(s) in ${checks} checks`); process.exit(1); }
console.log(`test-county-projects: ${checks} checks passed (${slugs.join(', ')})`);
