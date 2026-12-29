// View models for the county pages that come from the registry (app/counties/[slug]/: hub, ledger, audits, people,
// sources), for every county whose state is "published" in lib/county-states.js and whose files live under
// data/counties/<slug>/. Siaya keeps its own pages and libraries. Nothing here reads a file kind that the county's
// `public_kinds` allowlist does not list (fail closed). The ledger view reuses lib/ledger.js with the county's own
// review badges (lib/county-review.js), machine checks and correction notes; every value keeps its public review
// label ("Provisional: awaiting editorial review" until a record in data/reviews.json says otherwise), source,
// publication date, period, unit, confidence and page. Server and build only.
const counties = require('./county-registry');
const cr = require('./county-review');
const { bySlug } = require('./counties');
const { ledger: buildLedger, pageUrlIn, READ } = require('./ledger');
const { machineBadgeFrom } = require('./machine-badge');
const { notesFor } = require('./correction-notes');
const { CLASS_ORDER } = require('./editorial');

const PAGE_TITLES = { '': 'County hub', ledger: 'Fiscal reconciliation', audits: 'Audit opinions', people: 'Population', indicators: 'Social and economic indicators', health: 'Health', education: 'Education', economy: 'Economy and markets', governance: 'Governance and public services', agriculture: 'Agriculture and fisheries', environment: 'Water and environment', social: 'Social protection and community services', safety: 'Road safety and communications', departments: 'Budget by department', findings: 'Audit findings', library: 'Research library', projects: 'Projects', water: 'Water utility (KIWASCO)', transport: 'Roads and transport', ngcdf: 'NG-CDF by constituency', urban: 'Urban programmes', adp: 'Development plans', grants: 'Grants and partners', analysis: 'Analysis', brief: 'Fiscal brief', wards: 'Wards and constituencies', sources: 'Sources' };

function guard(slug, kind) {
  if (!counties.ON_PAGES.includes(slug)) throw new Error(`county-pages: ${slug} is not published (lib/county-states.js)`);
  if (kind && !counties.isPublicKind(slug, kind)) throw new Error(`county-pages: ${slug} ${kind} is not in public_kinds`);
}
const load = (slug, kind) => { guard(slug, kind); return counties.has(slug, kind) ? counties.load(slug, kind) : null; };

const meta = (slug) => { guard(slug); const c = bySlug(slug); return { slug, name: c.name, code: c.code, code3: String(c.code).padStart(3, '0'), pages: counties.pages(slug) }; };
const nav = (slug) => meta(slug).pages.map((p) => [`/counties/${slug}/${p ? `${p}/` : ''}`, PAGE_TITLES[p] || p]);
// The hub's page list in the same themes as Siaya's (lib/siaya-nav.js SIAYA_GROUPS), one template for every county.
// Only pages the registry publishes are listed; a theme with none is dropped. Unthemed pages fall into Evidence.
const HUB_THEMES = [
  ['Money', ['analysis', 'ledger', 'departments', 'adp', 'grants', 'ngcdf', 'urban', 'brief']],
  ['People and services', ['people', 'indicators', 'health', 'education', 'economy', 'agriculture', 'social']],
  ['Places', ['wards', 'environment', 'water', 'transport', 'safety']],
  ['Accountability', ['audits', 'findings', 'projects', 'governance']],
  ['Evidence', ['sources', 'library']],
];
const navGroups = (slug) => {
  const pages = meta(slug).pages.filter((p) => p);
  const themed = new Set(HUB_THEMES.flatMap(([, ps]) => ps));
  const href = (p) => [`/counties/${slug}/${p}/`, PAGE_TITLES[p] || p];
  return HUB_THEMES.map(([label, ps]) => ({ label, links: [...ps.filter((p) => pages.includes(p)), ...(label === 'Evidence' ? pages.filter((p) => !themed.has(p)) : [])].map(href) }))
    .filter((g) => g.links.length);
};

const MC = {};
const machine = (slug) => {
  if (!MC[slug]) { let f = { checks: [] }; try { f = JSON.parse(require('fs').readFileSync(counties.abs(counties.COUNTY_DATA[slug].review.machine_checks), 'utf8')); } catch (e) { /* none yet */ } MC[slug] = machineBadgeFrom(f); }
  return MC[slug];
};

// Conflict register of the county (data/counties/<slug>/conflicts.json): both values side by side, never chosen.
// The "effect" field is an internal note written before publication and is not shown.
function conflicts(slug) {
  const C = load(slug, 'conflicts');
  if (!C) return [];
  return C.conflicts.map((c) => ({ id: c.id, measure: c.measure, unit: c.unit, values: c.values, definitions: c.definitions, hypothesis: c.hypothesis, status: c.status, page_image_checked: Boolean(c.page_image_checked), ledger_cases: c.ledger_cases || [] }));
}

function ledger(slug) {
  const L = load(slug, 'ledger');
  const dataset = cr.datasetName(slug, 'ledger');
  const mb = machine(slug);
  const BY_LEDGER = {};
  conflicts(slug).forEach((c) => c.ledger_cases.forEach((id) => { (BY_LEDGER[id] = BY_LEDGER[id] || []).push(c.id); }));
  const h = {
    dataset, L, pageUrl: pageUrlIn(L),
    badge: (id) => cr.badge(slug, dataset, id), machine: (id) => mb(dataset, id), notes: (id) => notesFor(dataset, id),
    classOf: {}, curated: (id) => BY_LEDGER[id] || [],
    classCounts: () => Object.fromEntries(CLASS_ORDER.map((k) => [k, k === 'unexplained' ? L.discrepancies.length : 0])),
    // Shown beside each value on the county pages (components/LedgerTables.js reads these only when present).
    extra: (o) => {
      const b = cr.badge(slug, dataset, o.id) || {};
      const s = L.sources[o.source_id] || {};
      return { refDataset: dataset, state_label: b.label, disputed: Boolean(b.disputed), needs_page_check: Boolean(o.needs_page_check), published: s.publication_date || 'not stated', period: `FY ${o.fy}`, conflictHref: `/counties/${slug}/ledger/#conflicts` };
    },
  };
  const l = buildLedger(h);
  return { ...l, dataset, conflictBase: `/counties/${slug}/ledger/` };
}

// Audit opinions, one row per fiscal year and one column per audited entity, as printed; secondary summaries say so.
function audits(slug) {
  const A = load(slug, 'audits');
  const dataset = cr.datasetName(slug, 'audits');
  const mb = machine(slug);
  const docs = Object.fromEntries(A.documents.map((d) => [d.doc_id, d]));
  const entityKeys = Object.keys(A.meta.entities).filter((k) => A.opinions.some((o) => o.entity === k) || A.gaps.some((g) => g.entity === k));
  const opinions = A.opinions.map((o) => {
    const d = docs[o.doc_id] || {};
    const id = `opinion:${o.entity}:${o.fy}`;
    const b = cr.badge(slug, dataset, id) || {};
    return {
      id, entity: o.entity, fy: o.fy, opinion: o.opinion, tier: o.tier, quote: o.quote || '', note: o.opinion_note || '', page: o.page, confidence: o.confidence,
      read: READ[o.read_method] || o.read_method || 'not recorded', needs_page_check: Boolean(o.needs_page_check), doc: d.title || o.doc_id, url: d.url || null,
      issuer: d.issuer || '', report_date: d.report_date || null, date_note: d.date_note || '', period: d.period || `FY ${o.fy}`,
      review: b, state_label: b.label, machine: mb(dataset, id),
    };
  });
  const years = [...new Set([...opinions.map((o) => o.fy), ...A.gaps.map((g) => g.fy)])].sort();
  return { dataset, meta: A.meta, entities: entityKeys.map((k) => ({ key: k, label: A.meta.entities[k] })), years, opinions, gaps: A.gaps, caveats: A.caveats, documents: A.documents.length };
}

function people(slug) {
  const P = load(slug, 'population');
  const dataset = cr.datasetName(slug, 'population');
  const mb = machine(slug);
  const src = P.sources;
  const points = P.points.map((p) => {
    const s = src[p.source.source_id] || {};
    const b = cr.badge(slug, dataset, p.id) || {};
    return { ...p, src_title: s.title || p.source.source_id, src_url: s.url || null, publisher: s.publisher || '', published: s.publication_date || 'not stated', read: READ[p.source.read_method] || p.source.read_method, review: b, state_label: b.label, machine: mb(dataset, p.id), also: (p.also_printed_in || []).map((x) => ({ ...x, title: (src[x.source_id] || {}).title || x.source_id, url: (src[x.source_id] || {}).url || null })) };
  });
  const sub = P.by_sub_county ? { ...P.by_sub_county, src_title: (src[P.by_sub_county.source.source_id] || {}).title, src_url: (src[P.by_sub_county.source.source_id] || {}).url, published: (src[P.by_sub_county.source.source_id] || {}).publication_date || 'not stated' } : null;
  return { dataset, meta: P.meta, points, sub, denominator: P.denominator || null, print_differences: P.print_differences || [], gaps: P.gaps || [] };
}

// Indicators (poverty, household survey, water utility, statistical abstract, agriculture, fisheries): one table per
// domain, every value as printed with its kind (survey estimate, official statistic, publisher claim, proposed target),
// denominator, comparator and cell reference. Conflicts in the file are shown side by side; gaps are listed.
const DOMAIN_ORDER = ['poverty', 'household survey', 'statistical abstract', 'water utility', 'agriculture', 'fisheries'];
const DOMAIN_TITLE = { poverty: 'Poverty', 'household survey': 'Household survey (KDHS 2022)', 'statistical abstract': 'County Statistical Abstract', 'water utility': 'Water and sanitation utility', agriculture: 'Agriculture', fisheries: 'Fisheries' };
function indicators(slug) {
  const I = load(slug, 'indicators');
  const dataset = cr.datasetName(slug, 'indicators');
  const mb = machine(slug);
  const src = Object.fromEntries(I.sources.map((x) => [x.source_id, x]));
  const inConflict = {};
  I.conflicts.forEach((c) => c.observations.forEach((id) => { (inConflict[id] = inConflict[id] || []).push(c.id); }));
  // The utility's FY 2024/25 KPI cells are also in the water series; once that is published they are shown there only
  // (owner directive 18 Dec 2026: one home per table) and this page links to it. The other utility rows stay here.
  const WATER_KPI = /^wasreb18-utility-(dwq|nrw|water-coverage|hours-of-supply|staff-productivity|collection-efficiency|personnel-cost-share|om-cost-coverage|metering-ratio|total-score)-/;
  const waterHome = counties.isPublicKind(slug, 'water');
  const rows = I.observations.filter((o) => !(waterHome && WATER_KPI.test(o.id))).map((o) => {
    const s = src[o.source_id] || {};
    const b = cr.badge(slug, dataset, o.id) || {};
    return { ...o, src_title: s.title || o.source_id, src_url: s.url || null, publisher: s.publisher || '', published: s.publication_date || 'not stated', src_note: s.note || '', review: b, state_label: b.label, machine: mb(dataset, o.id), conflicts: inConflict[o.id] || [] };
  });
  const domains = [...new Set(rows.map((r) => r.domain))].sort((a, b) => (DOMAIN_ORDER.indexOf(a) + 99) % 99 - (DOMAIN_ORDER.indexOf(b) + 99) % 99 || a.localeCompare(b))
    .map((d) => ({ key: d, title: DOMAIN_TITLE[d] || d, rows: rows.filter((r) => r.domain === d) }));
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const conflictsList = I.conflicts.map((c) => ({ ...c, values: c.observations.map((id) => byId[id]).filter(Boolean) }));
  return { dataset, meta: I.meta, domains, conflicts: conflictsList, gaps: I.gaps, sources: I.sources.length, waterHome };
}

// Wards and constituencies: the IEBC registry, the two boundary layers (ward polygons; constituencies as the union of
// their wards), registered voters by constituency (IEBC) and, apart, the 2019 census by KNBS sub-county. No county total is
// ever shared out to wards; a ward or sub-county without a reported value shows as not available.
function wards(slug) {
  const g = load(slug, 'geography');
  const fs = require('fs');
  const geo = counties.COUNTY_DATA[slug].geo;
  const rd = (f) => JSON.parse(fs.readFileSync(counties.abs(f), 'utf8'));
  const P = counties.isPublicKind(slug, 'population') ? load(slug, 'population') : null;
  const sub = P && P.by_sub_county ? P.by_sub_county : null;
  // KNBS sub-county figures stay keyed to the KNBS list (including Kadibo, printed ".."); they are never drawn on the
  // IEBC constituency map. Registered voters (IEBC) are keyed to the constituencies, the same hierarchy as the map.
  const census = sub ? { label: `Population, ${sub.year} census`, unit: 'persons', rows: g.knbs_sub_counties.map((k) => ({ ...k, value: sub.values[k.slug] ?? null })), source: P.sources[sub.source.source_id], ref: sub.source, note: sub.note } : null;
  const voters = { label: 'Registered voters, 2022', unit: 'persons', values: Object.fromEntries(g.constituencies.map((c) => [c.id, c.registered_voters_2022.value])), source: g.sources.find((s) => s.id === 'IEBC-ROV-2022') };
  return { g, wardsGeo: rd(geo.wards), consGeo: rd(geo.constituencies), census, voters };
}

// Statistical abstract tables (kind abstract), rebuilt as printed: one table per table_id, rows and columns in print
// order, each cell the value as printed with its review state and page. Only records the registry makes public
// (public_tables) are read; a table id outside the allowlist throws (fail closed).
function abstractTables(slug, tableIds) {
  const A = load(slug, 'abstract');
  const dataset = cr.datasetName(slug, 'abstract');
  const src = Object.fromEntries(A.sources.map((x) => [x.source_id, x]));
  return tableIds.map((t) => {
    const recs = A.observations.filter((o) => o.table_id === t);
    if (!recs.length || !recs.every((o) => counties.isPublicRecord(slug, 'abstract', o.id))) throw new Error(`county-pages: abstract table ${t} is not public for ${slug}`);
    const cols = [...new Set(recs.map((o) => o.column))];
    // A row label printed more than once (a "Total" after each sub-county's wards) is keyed by its occurrence in print
    // order and labelled with the sub-county of the rows above it; a repeat that cannot be placed throws.
    const knbs = Object.fromEntries(((counties.has(slug, 'geography') ? counties.load(slug, 'geography').knbs_sub_counties : []) || []).map((k) => [k.slug, k.name]));
    const rowKey = {};
    const rowLabel = {};
    const rows = [];
    cols.forEach((c) => {
      const seen = {};
      let group = null;
      recs.filter((o) => o.column === c).forEach((o) => {
        // A recorded dimension (age_group) is part of the row: "Kisumu East, Under 5 years".
        const base = o.age_group ? `${o.row}, ${o.age_group}` : o.row;
        seen[base] = (seen[base] || 0) + 1;
        const key = `${base}#${seen[base]}`;
        rowKey[o.id] = key;
        if (o.sub_county) group = o.sub_county;
        if (!(key in rowLabel)) {
          const repeated = recs.filter((x) => x.column === c && (x.age_group ? `${x.row}, ${x.age_group}` : x.row) === base).length > 1;
          if (repeated && !/^total$/i.test(o.row)) throw new Error(`county-pages: ${t} repeats row "${base}" without a recorded dimension`);
          rowLabel[key] = repeated ? `${o.row}, ${knbs[o.sub_county] || knbs[group] || o.sub_county || group || 'county'}` : base;
          rows.push(key);
        }
      });
    });
    const cell = {};
    recs.forEach((o) => {
      const b = cr.badge(slug, dataset, o.id) || {};
      cell[`${rowKey[o.id]}\u0000${o.column}`] = { id: o.id, v: o.value_as_printed ?? (o.value == null ? null : String(o.value)), review: b, state_label: b.label, needs_page_check: !/checked against the page image/.test(o.read_method || ''), page: o.pdf_page };
    });
    const s = src[recs[0].source_id] || {};
    const pages = [...new Set(recs.map((o) => o.pdf_page))].sort((a, b) => a - b);
    const printed = [...new Set(recs.map((o) => o.printed_page).filter(Boolean))].sort((a, b) => a - b);
    // A note is said once per table, sentence by sentence: records repeat a shared preamble (method, source line,
    // geography) with one sentence of their own, so whole-note dedupe listed the preamble once per record.
    const sentences = (n) => n.split(/(?<=\.)\s+(?=[A-Z])/).map((x) => x.trim()).filter(Boolean);
    const all = [...new Set(recs.flatMap((o) => (o.note ? sentences(o.note) : [])))];
    // Sum checks that pass are counted in one line; a sum that does not add is listed on its own.
    const SUM_OK = /^Sum check(?: for .+)?: .+ add to the printed (?:Total|total|subtotal)(?: \([\d,.]+\))?\.$/;
    const ok = all.filter((x) => SUM_OK.test(x)).length;
    // How a table was read is in its citation (read) and on the sources page (#abstract-tables), not in every note list.
    const METHOD = /^(Machine-parsed from the PDF text layer|Domain: )/;
    const notes = [...all.filter((x) => !SUM_OK.test(x) && !METHOD.test(x)), ...(ok ? [`Sum checks: ${ok} printed totals equal the sum of their rows.`] : [])];
    return { id: t, title: recs[0].table, unit: recs[0].unit, kind: recs[0].kind, rows, rowLabel, cols, cell, src_title: s.title, src_url: s.url, published: s.publication_date || 'not stated', pages, printed, confidence: Math.min(...recs.map((o) => o.confidence)), read: [...new Set(recs.map((o) => o.read_method))].join('; '), notes, n: recs.length, sectorOf: recs[0].sector };
  });
}
const sectorTables = (slug, sector) => {
  const A = load(slug, 'abstract');
  // In table-number order (1.4.1 before 1.4.3 and 1.4.21), whatever order the records were added in.
  const num = (id) => id.replace(/^[a-z]+\d*-/, '').split('.').map(Number);
  const cmp = (a, b) => { const x = num(a); const y = num(b); for (let i = 0; i < Math.max(x.length, y.length); i += 1) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  return [...new Set(A.observations.filter((o) => o.sector === sector && counties.isPublicRecord(slug, 'abstract', o.id)).map((o) => o.table_id))].sort(cmp);
};

// Values by ward from one ward-level abstract table and column (e.g. registered voters 2022 in 1.7.1, ECDE enrolment
// 2023 in 1.3.4), joined to the ward map by the IEBC ward slug only; a ward the table does not print stays "not
// available" and a printed row with no ward slug is listed, never placed. Only public records are read.
function wardValues(slug, tableId, column, label) {
  const A = load(slug, 'abstract');
  const recs = A.observations.filter((o) => o.table_id === tableId && o.column === column);
  if (!recs.length || !recs.every((o) => counties.isPublicRecord(slug, 'abstract', o.id))) return null;
  const values = {};
  const unmatched = [];
  recs.filter((o) => !/^total$/i.test(o.row)).forEach((o) => { if (o.ward_slug) values[o.ward_slug] = o.value; else unmatched.push({ row: o.row, value: o.value_as_printed }); });
  const src = A.sources.find((x) => x.source_id === recs[0].source_id) || {};
  return { values, unmatched, label, unit: recs[0].unit, src_title: src.title, src_url: src.url, published: src.publication_date, table: recs[0].table, pdf_page: recs[0].pdf_page, printed_page: recs[0].printed_page, note: recs[0].note, confidence: Math.min(...recs.map((o) => o.confidence)) };
}
const wardVoters = (slug, year) => { const v = wardValues(slug, 'csa24-1.7.1', `${year}: Total`, `Registered voters, ${year} (KNBS reproduction of IEBC figures)`); return v ? { ...v, unit: 'persons' } : null; };

// Every document cited on the county's pages, with its hash where held.
// Department budget, exchequer, spending and absorption, one table per fiscal year as the Controller of Budget prints
// it (department names as printed; no row is mapped across years). A "-" printed stays a dash, never zero. Each cell
// carries its review badge; the file's own checks (column sums) and comparisons (with the all-county table) are shown.
function departments(slug) {
  const D = load(slug, 'departments');
  const L = load(slug, 'ledger');
  const dataset = cr.datasetName(slug, 'departments');
  const cols = Object.keys(D.columns);
  const years = [...new Set(D.records.map((r) => r.fy))].sort();
  const tables = years.map((fy) => {
    const recs = D.records.filter((r) => r.fy === fy);
    const s = (L && L.sources[recs[0].source_id]) || {};
    const rows = recs.map((r) => ({ id: r.id, department: r.department, is_total: r.is_total, confidence: r.confidence,
      cells: Object.fromEntries(cols.map((k) => { const c = r.cells[k] || { value: null, status: 'missing' }; const b = c.status === 'printed' ? cr.badge(slug, dataset, `${r.id}:${k}`) : null; return [k, { ...c, key: `${dataset}:${r.id}:${k}`, review: b }]; })) }));
    return { fy, table: recs[0].table, pdf_page: recs[0].pdf_page, printed_page: recs[0].printed_page, pages: [...new Set(recs.map((r) => r.pdf_page))].sort((a, b) => a - b), source_id: recs[0].source_id, src_title: s.title || recs[0].source_id, src_url: s.url || null, published: s.publication_date || 'not stated', headers: D.headers_by_year[fy] || {}, confidence: Math.min(...recs.map((r) => r.confidence)), rows,
      notes: recs.flatMap((r) => Object.entries(r.cells).filter(([, c]) => c.note).map(([k, c]) => ({ id: `${r.id}:${k}`, department: r.department, column: D.columns[k], note: c.note }))),
      checks: D.checks.filter((x) => x.fy === fy), comparisons: D.comparisons.filter((x) => x.fy === fy) };
  });
  return { dataset, meta: D.meta, columns: D.columns, cols, tables, gaps: D.gaps };
}

// Coded Auditor-General findings, one per numbered report paragraph, grouped by entity and year; offices and entities
// only, no personal or firm names. Each links its report page; categories are counted as the file codes them.
const ENTITY_ORDER = ['county_executive', 'county_assembly', 'county_revenue_fund', 'receiver_of_revenue', 'water_company', 'county_government'];
function findings(slug) {
  const F = load(slug, 'findings');
  const A = load(slug, 'audits');
  const dataset = cr.datasetName(slug, 'findings');
  const docs = Object.fromEntries(A.documents.map((d) => [d.doc_id, d]));
  const label = Object.fromEntries((A.meta && A.meta.entities ? Object.entries(A.meta.entities) : []).map(([k, v]) => [k, v]));
  const all = F.findings.map((f) => { const d = docs[f.doc_id] || {}; const b = cr.badge(slug, dataset, f.id) || {}; return { ...f, review: b, state_label: b.label, needs_page_check: Boolean(b.needs_page_check), doc_title: d.title || f.doc_id, doc_url: d.url ? `${d.url}#page=${f.page}` : null, published: d.report_date || 'not stated' }; });
  const groups = [...new Set(all.map((f) => `${f.entity}|${f.fy}`))].sort((a, b) => { const [ea, fa] = a.split('|'); const [eb, fb] = b.split('|'); return fb.localeCompare(fa) || ENTITY_ORDER.indexOf(ea) - ENTITY_ORDER.indexOf(eb); }).map((k) => { const [entity, fy] = k.split('|'); const list = all.filter((f) => f.entity === entity && f.fy === fy); return { entity, entityLabel: label[entity] || entity, fy, doc_title: list[0].doc_title, doc_url: (docs[list[0].doc_id] || {}).url || null, published: list[0].published, list }; });
  const cats = [...new Set(all.map((f) => f.category))].sort();
  const fys = [...new Set(all.map((f) => f.fy))].sort();
  const byCat = cats.map((c) => ({ category: c, counts: Object.fromEntries(fys.map((fy) => [fy, all.filter((f) => f.category === c && f.fy === fy && !(f.review && f.review.hide)).length])) }));
  return { dataset, meta: F.meta, groups, cats, fys, byCat, gaps: F.gaps.map((g) => ({ ...g, entityLabel: label[g.entity] || g.entity })), total: all.length };
}

function sources(slug) {
  guard(slug);
  const out = {};
  const add = (id, s, kinds) => { if (!out[id]) out[id] = { id, title: s.title || id, publisher: s.publisher || s.issuer || '', published: s.publication_date || s.report_date || 'not stated', period: s.reference_period || s.period || '', url: s.url || null, sha256: s.sha256 || null, licence: s.licence || '', used_on: new Set() }; kinds.forEach((k) => out[id].used_on.add(k)); };
  const L = load(slug, 'ledger');
  if (L) { const used = new Set(L.observations.map((o) => o.source_id)); Object.entries(L.sources).filter(([id]) => used.has(id)).forEach(([id, s]) => add(id, s, ['ledger'])); }
  const A = load(slug, 'audits');
  if (A) { const used = new Set(A.opinions.map((o) => o.doc_id)); A.documents.filter((d) => used.has(d.doc_id)).forEach((d) => add(d.doc_id, { ...d, publisher: d.issuer }, ['audits'])); }
  const P = load(slug, 'population');
  if (P) Object.entries(P.sources).forEach(([id, s]) => add(id, s, ['people']));
  const G = counties.isPublicKind(slug, 'geography') ? load(slug, 'geography') : null;
  if (G) G.sources.filter((s) => s.url).forEach((s) => add(s.id, { ...s, publication_date: s.published }, ['wards']));
  const AB = counties.isPublicKind(slug, 'abstract') ? load(slug, 'abstract') : null;
  if (AB) { const used = new Set(AB.observations.filter((o) => counties.isPublicRecord(slug, 'abstract', o.id)).map((o) => o.source_id)); AB.sources.filter((x) => used.has(x.source_id)).forEach((x) => add(x.source_id, x, ['health', 'education', 'economy', 'governance', 'agriculture', 'environment', 'social', 'safety'].filter((p) => counties.pages(slug).includes(p)))); }
  const DP = counties.isPublicKind(slug, 'departments') && L ? load(slug, 'departments') : null;
  if (DP) [...new Set(DP.records.map((r) => r.source_id))].filter((id) => L.sources[id]).forEach((id) => add(id, L.sources[id], ['departments']));
  const FD = counties.isPublicKind(slug, 'findings') && A ? load(slug, 'findings') : null;
  if (FD) { const used = new Set(FD.findings.map((f) => f.doc_id)); A.documents.filter((d) => used.has(d.doc_id)).forEach((d) => add(d.doc_id, { ...d, publisher: d.issuer }, ['findings'])); }
  const I = counties.isPublicKind(slug, 'indicators') ? load(slug, 'indicators') : null;
  if (I) I.sources.forEach((s) => add(s.source_id, s, ['indicators']));
  ['water', 'transport', 'ngcdf', 'urban', 'adp'].filter((k) => counties.isPublicKind(slug, k) && counties.pages(slug).includes(k)).forEach((k) => { const X = load(slug, k); const used = new Set(X.observations.map((o) => o.source_id)); X.sources.filter((x) => used.has(x.source_id)).forEach((x) => add(x.source_id, x, [k])); });
  return Object.values(out).map((s) => ({ ...s, used_on: [...s.used_on] })).sort((a, b) => a.title.localeCompare(b.title));
}

// Counts cover the kinds this county publishes (public_kinds); held kinds (e.g. indicators) are not on its pages.
const KIND_OF_DATASET = { 'fiscal-ledger': 'ledger', audits: 'audits', population: 'population', indicators: 'indicators', abstract: 'abstract', departments: 'departments', findings: 'findings', grants: 'grants', gcp: 'gcp', governance: 'governance', projects: 'projects', water: 'water', transport: 'transport', ngcdf: 'ngcdf', urban: 'urban', adp: 'adp' };
const counts = (slug) => {
  guard(slug);
  const c = { total: 0, approved: 0, pending: 0, disputed: 0, rejected: 0, needs_page_check: 0 };
  cr.entries(slug).filter((e) => counties.isPublicRecord(slug, KIND_OF_DATASET[e.dataset.slice(slug.length + 1)], e.id)).forEach((e) => {
    c.total += 1; if (e.state_code === 'APPROVED') c.approved += 1; else if (e.state_code === 'REJECTED') c.rejected += 1; else c.pending += 1;
    if (e.state_code === 'DISPUTED') c.disputed += 1; if (e.needs_page_check) c.needs_page_check += 1;
  });
  return c;
};
const datasets = (slug) => { guard(slug); return cr.datasets(slug); };


// The county source library (kind "library"): one record per document with its evidence class. Media reports, official
// claims, mirrors and civil-society summaries are never cited as fact (may_cite_as_fact false): the page lists them as
// link-and-cite only, labelled secondary, with the primary document that would confirm them. Notes are not shown.
const LIBRARY_ORDER = ['primary official', 'official statistics', 'official secondary', 'official mirror (secondary copy)', 'official claim (to reconcile)', 'civil-society secondary', 'media claim (to verify)', 'academic (contextual only)'];
function library(slug) {
  const L = load(slug, 'library');
  const docs = L.documents.filter((d) => !d.duplicate_of);
  const classes = [...new Set(docs.map((d) => d.evidence_class))].sort((a, b) => (LIBRARY_ORDER.indexOf(a) + 1 || 99) - (LIBRARY_ORDER.indexOf(b) + 1 || 99));
  const groups = classes.map((k) => ({ evidence_class: k, citable: docs.some((d) => d.evidence_class === k && d.may_cite_as_fact), docs: docs.filter((d) => d.evidence_class === k).sort((a, b) => String(b.publication_date || '').localeCompare(String(a.publication_date || '')) || a.title.localeCompare(b.title)).map((d) => ({
    id: d.document_id, title: d.title, publisher: d.publisher || 'Not stated', published: d.publication_date || d.publication_date_as_recorded || 'not stated', period: d.reference_period || '', url: d.source_url || d.landing_url || null,
    status: d.retrieval_status, sha256: d.sha256 || null, licence: d.licence || 'Not stated', data_reuse: d.data_reuse || 'Not stated', may_cite_as_fact: Boolean(d.may_cite_as_fact), primary_backing: d.may_cite_as_fact ? null : (d.primary_backing || null),
  })) }));
  return { meta: L.meta, total: docs.length, duplicates: L.documents.length - docs.length, groups, held: docs.filter((d) => d.sha256).length };
}

// Conditional grants and additional allocations by year, as the Controller of Budget prints them: grant names as
// printed (not mapped across years); a funder named only where the printed name itself names one (funder_named).
// Each value carries its review badge; the file's checks are shown, including a narrative list that does not add up.
function grants(slug) {
  const G = load(slug, 'grants');
  const L = load(slug, 'ledger');
  const dataset = cr.datasetName(slug, 'grants');
  const cols = ['cara_allocation', 'budget', 'receipts', 'receipts_pct'];
  const years = [...new Set(G.records.map((r) => r.fy))].sort();
  const tables = years.map((fy) => {
    const recs = G.records.filter((r) => r.fy === fy);
    const s = (L && L.sources[recs[0].source_id]) || {};
    const rows = recs.map((r) => ({ id: r.id, grant: r.grant_as_printed, funder: r.funder_named, is_total: /^(total\b|conditional grants \(table)/i.test(r.grant_as_printed), confidence: r.confidence,
      cells: Object.fromEntries(cols.map((k) => { const x = r.cells[k] || { value: null, status: 'not printed' }; return [k, { ...x, key: `${dataset}:${r.id}:${k}`, review: x.status === 'printed' ? cr.badge(slug, dataset, `${r.id}:${k}`) : null }]; })) }));
    const notes = [...new Set(recs.flatMap((r) => Object.values(r.cells).map((x) => x.note).filter(Boolean)))];
    const present = cols.filter((k) => recs.some((r) => r.cells[k] && r.cells[k].status !== 'not in source' && r.cells[k].value != null));
    return { fy, table: recs[0].table, pdf_page: recs[0].pdf_page, printed_page: recs[0].printed_page, src_title: s.title || recs[0].source_id, src_url: s.url || null, published: s.publication_date || 'not stated', confidence: Math.min(...recs.map((r) => r.confidence)), rows, cols: present, notes, checks: G.checks.filter((x) => x.fy === fy) };
  });
  return { dataset, meta: G.meta, tables, gaps: G.gaps, named: G.records.filter((r) => r.funder_named).length, total: G.records.length };
}

// Gross County Product (kind "gcp"): the two KNBS editions side by side, through the same view as Siaya's economy page
// (lib/economy.js economyOf); review badges from lib/county-review.js.
function gcp(slug) {
  const G = load(slug, 'gcp');
  const dataset = cr.datasetName(slug, 'gcp');
  const e = require('./economy').economyOf(G, (id) => cr.badge(slug, dataset, id)).economy();
  // A limit of the KNBS editions themselves (same indicator, edition, period and reason as on Siaya's economy page) is
  // the same for every county: it is listed once, on Siaya's page, and linked from here (owner directive 18 Dec 2026).
  const siaya = require('./economy').eco.gaps;
  const sig = (g) => `${g.indicator}|${g.vintage}|${g.period}|${g.reason}`;
  const editionWide = new Set(siaya.map(sig));
  return { dataset, ...e, gaps: e.gaps.filter((g) => !editionWide.has(sig(g))), editionGaps: e.gaps.filter((g) => editionWide.has(sig(g))).length, licence: [...new Set(G.sources.map((x) => x.licence))].join('; ') };
}

// Budget transparency (kind "governance"): IBP Kenya CBTS editions kept apart, each item as printed with its page; the
// survey's own conflicts side by side; APRM listed as a gap when no county report is published.
function cbts(slug) {
  const G = load(slug, 'governance');
  const dataset = cr.datasetName(slug, 'governance');
  const src = Object.fromEntries(G.sources.map((x) => [x.source_id, x]));
  return { dataset, method: G.ibp_cbts.method_note, caveats: G.caveats || [], gaps: G.gaps || [], aprm: G.aprm, sources: G.sources,
    editions: G.ibp_cbts.editions.map((e) => ({ edition: e.edition, year: e.year, assessed: e.documents_assessed, src: src[e.source_id] || { title: e.source_id }, items: e.items.map((i) => ({ ...i, review: cr.badge(slug, dataset, i.id) || {} })) })),
    conflicts: G.ibp_cbts.conflicts.map((x) => ({ ...x, positions: x.positions.map((q) => ({ ...q, src: src[q.source_id] || { title: q.source_id } })) })) };
}

// County projects (kind "projects"): Controller of Budget highest-expenditure tables and the county plan's flagship
// projects, names and amounts as printed; no contractor is named; audit findings linked by id.
// The county water utility's key performance indicators by year (kind "water"): one cell per indicator and WASREB IMPACT
// edition, as printed in the edition's ranking table, with its review badge. Nothing is converted or carried between years.
function water(slug) {
  const W = load(slug, 'water');
  const dataset = cr.datasetName(slug, 'water');
  const periods = [...new Set(W.observations.map((o) => o.period))].sort();
  const cell = {};
  // The latest edition's cells are also records of the indicators file (wasreb18-utility-*, the same printed cells): the
  // cell here is their one home, so it carries both records and is withheld if either is.
  const indSet = cr.datasetName(slug, 'indicators');
  const indIds = new Set(counties.has(slug, 'indicators') ? load(slug, 'indicators').observations.map((o) => o.id) : []);
  W.observations.forEach((o) => {
    const alsoId = o.edition === 18 ? `wasreb18-utility-${o.indicator.replace(/_/g, '-')}-${slug}` : null;
    const also = alsoId && indIds.has(alsoId) ? cr.badge(slug, indSet, alsoId) || {} : null;
    cell[`${o.indicator}|${o.period}`] = { ...o, review: cr.badge(slug, dataset, o.id) || {}, also };
  });
  const src = Object.fromEntries(W.sources.map((x) => [x.source_id, x]));
  const byPeriod = Object.fromEntries(periods.map((p) => [p, W.observations.find((o) => o.period === p)]));
  return { dataset, meta: W.meta, indicators: Object.entries(W.indicators).map(([key, v]) => ({ key, ...v })), periods, cell, src, byPeriod, sources: W.sources, gaps: W.gaps || [] };
}

// Roads and road works (kind "transport"): the county's cells in KNBS Economic Survey road tables (KeRRA Class C, Roads
// 2000, major road works) and the Statistical Abstract road tables, each with its review badge. Where two editions print
// the same year both cells are kept side by side; nothing is averaged, summed or carried between years.
function transport(slug) {
  const T = load(slug, 'transport');
  const dataset = cr.datasetName(slug, 'transport');
  const obs = T.observations.map((o) => ({ ...o, review: cr.badge(slug, dataset, o.id) || {} }));
  const byId = Object.fromEntries(obs.map((o) => [o.id, o]));
  const of = (re) => obs.filter((o) => re.test(o.indicator));
  const years = (rows) => [...new Set(rows.map((o) => o.period))].sort();
  const editions = (rows) => [...new Set(rows.map((o) => o.edition))].sort();
  const classC = of(/^class_c_/);
  const r2000 = of(/^r2000_/);
  const proj = of(/^project_/);
  const projects = [...new Set(proj.map((o) => o.project))].map((name) => ({ name, editions: editions(proj).map((e) => { const rows = proj.filter((o) => o.project === name && o.edition === e); return rows.length ? { edition: e, as_at: rows[0].as_at, cell: Object.fromEntries(rows.map((o) => [o.indicator, o])) } : { edition: e, as_at: null, cell: {} }; }) }));
  const network = of(/^road_km_by_class$/);
  const netRows = [...new Set(network.map((o) => o.row_index))].sort((a, b) => a - b).map((i) => { const rows = network.filter((o) => o.row_index === i); return { i, label: rows[0].road_class || rows[0].row, surface: rows[0].service_type || '', note: rows.find((o) => o.note) ? rows.find((o) => o.note).note : '', cell: Object.fromEntries(rows.map((o) => [o.subcounty || o.column, o])) }; });
  const netCols = [...new Set(network.map((o) => o.subcounty || o.column))].sort((a, b) => (a === 'Total') - (b === 'Total'));
  const covered = of(/^road_km_covered_/);
  const agencyRows = [...new Set(covered.map((o) => `${o.period}|${o.agency}`))].sort().map((k) => { const [period, agency] = k.split('|'); return { period, agency, cell: Object.fromEntries(covered.filter((o) => o.period === period && o.agency === agency).map((o) => [o.indicator.replace('road_km_covered_', ''), o])) }; });
  const src = Object.fromEntries(T.sources.map((x) => [x.source_id, x]));
  const tables = [...new Set(obs.map((o) => `${o.source_id}|${o.table}`))].map((k) => { const o = obs.find((x) => `${x.source_id}|${x.table}` === k); return { source_id: o.source_id, table: o.table, pdf_page: o.pdf_page, printed_page: o.printed_page, read_method: o.read_method, confidence: o.confidence, n: obs.filter((x) => `${x.source_id}|${x.table}` === k).length }; });
  return { dataset, meta: T.meta, indicators: T.indicators, src, sources: T.sources, tables,
    classC: { years: years(classC), cell: Object.fromEntries(classC.map((o) => [`${o.indicator}|${o.period}`, o])) },
    r2000: { years: years(r2000), editions: editions(r2000), cell: Object.fromEntries(r2000.map((o) => [`${o.indicator}|${o.period}|${o.edition}`, o])) },
    projects, projectEditions: editions(proj), network: { rows: netRows, cols: netCols, period: years(network)[0] }, agencyRows,
    psv: of(/^psv_count$/),
    conflicts: (T.conflicts || []).map((x) => ({ ...x, cells: x.records.map((id) => byId[id]).filter(Boolean) })),
    gaps: T.gaps || [] };
}

// NG-CDF accounts by IEBC constituency (kind "ngcdf"): each cell of the Statement of Receipts and Payments in the
// Auditor-General reports, with its review badge. Each report prints its own year and the year before; both vintages are
// kept per constituency, year and line, side by side. Accrual-basis statements (basis "accrual", FY 2024/25 on) are a
// separate series and never placed in the cash-basis table. Nothing is apportioned to wards or joined to sub-counties.
function ngcdf(slug) {
  const N = load(slug, 'ngcdf');
  const dataset = cr.datasetName(slug, 'ngcdf');
  const obs = N.observations.map((o) => ({ ...o, review: cr.badge(slug, dataset, o.id) || {} }));
  const byId = Object.fromEntries(obs.map((o) => [o.id, o]));
  const cash = obs.filter((o) => o.basis !== 'accrual');
  const accrual = obs.filter((o) => o.basis === 'accrual');
  const constituencies = [...new Set(N.observations.map((o) => o.constituency))];
  const periods = [...new Set(cash.map((o) => o.period))].sort();
  const cell = {};
  cash.forEach((o) => { const k = `${o.constituency}|${o.indicator}|${o.period}`; (cell[k] = cell[k] || {})[o.vintage === 'current year' ? 'cur' : 'prior'] = o; });
  const src = Object.fromEntries(N.sources.map((x) => [x.source_id, x]));
  const reports = constituencies.map((c) => ({ constituency: c, rows: N.sources.filter((x) => x.constituency === c && obs.some((o) => o.source_id === x.source_id)).sort((a, b) => a.fy.localeCompare(b.fy)) }));
  return { dataset, meta: N.meta, indicators: N.indicators, constituencies, periods, cell, src, reports, accrual,
    accrualPeriods: [...new Set(accrual.map((o) => o.period))].sort(),
    conflicts: (N.conflicts || []).map((x) => ({ ...x, cells: x.records.map((id) => byId[id]).filter(Boolean) })),
    gaps: N.gaps || [] };
}

// Urban programmes KISIP 1 and 2 and KUSP (kind "urban"): each printed cell of a World Bank project document or a
// county Annual Development Plan, with its review badge, at the level the document prints it. Records for the national
// programme are kept apart (never a Kisumu value); nothing is apportioned to municipalities, settlements or wards.
function urban(slug) {
  const U = load(slug, 'urban');
  const dataset = cr.datasetName(slug, 'urban');
  const obs = U.observations.map((o) => ({ ...o, review: cr.badge(slug, dataset, o.id) || {} }));
  const byId = Object.fromEntries(obs.map((o) => [o.id, o]));
  const src = Object.fromEntries(U.sources.map((x) => [x.source_id, x]));
  const order = U.sources.map((x) => x.source_id);
  const national = obs.filter((o) => o.level === 'national programme');
  const county = obs.filter((o) => o.level === 'county');
  const local = obs.filter((o) => !['national programme', 'county'].includes(o.level));
  const bySource = (list) => order.map((id) => ({ source: src[id], rows: list.filter((o) => o.source_id === id) })).filter((g) => g.rows.length);
  return { dataset, meta: U.meta, indicators: U.indicators, src, national, county, local, localBySource: bySource(local),
    sources: U.sources.filter((x) => obs.some((o) => o.source_id === x.source_id)),
    conflicts: (U.conflicts || []).map((x) => ({ ...x, cells: x.records.map((id) => byId[id]).filter(Boolean) })),
    gaps: U.gaps || [] };
}

// Annual Development Plans (kind "adp"): each row of each plan's proposed-budget-by-sector table as printed, with its
// review badge, by plan year. Sector names are never mapped to CoB departments. County totals are compared with the
// CoB budget and expenditure totals (computed in the data file, labelled computed); a comparison is withheld when its
// CoB record is withheld. Nothing is apportioned to wards.
function adp(slug) {
  const A = load(slug, 'adp');
  const dataset = cr.datasetName(slug, 'adp');
  const dept = cr.datasetName(slug, 'departments');
  const obs = A.observations.map((o) => ({ ...o, review: cr.badge(slug, dataset, o.id) || {} }));
  const byId = Object.fromEntries(obs.map((o) => [o.id, o]));
  const years = [...new Set(obs.map((o) => o.plan_fy))].sort();
  const src = Object.fromEntries(A.sources.map((x) => [x.source_id, x]));
  const plans = years.map((fy) => ({ fy, rows: obs.filter((o) => o.plan_fy === fy && !o.is_total), total: obs.find((o) => o.plan_fy === fy && o.is_total) || null, source: src[(obs.find((o) => o.plan_fy === fy) || {}).source_id] }));
  const compYears = [...new Set((A.comparisons || []).map((c) => c.fy))].sort();
  const comparisons = compYears.map((fy) => {
    const of = (re) => (A.comparisons || []).find((c) => c.fy === fy && re.test(c.cob_measure));
    const wrap = (c) => (c ? { ...c, withheld: c.cob_records.some((id) => (cr.badge(slug, dept, id) || {}).hide) } : null);
    return { fy, adp: byId[(of(/./) || {}).adp_record], budget: wrap(of(/budget/)), spent: wrap(of(/expenditure/)) };
  });
  return { dataset, meta: A.meta, years, plans, comparisons, sources: A.sources, gaps: A.gaps || [] };
}

// The brief's "services, roads and constituency funds" rows: printed values only (no sums), each with its record's
// review badge, source, period and unit; only kinds this county publishes, and only on their own pages' terms.
function briefServices(slug) {
  guard(slug);
  const rows = [];
  const pub = (k) => counties.isPublicKind(slug, k) && counties.pages(slug).includes(k);
  if (pub('water')) {
    const w = water(slug); const p = w.periods[w.periods.length - 1];
    [['water_coverage', 'Water coverage, county utility'], ['nrw', 'Non-revenue water, county utility']].forEach(([k, label]) => { const o = w.cell[`${k}|${p}`]; if (o) rows.push({ page: 'water', label, cells: [o], text: `${o.value_as_printed}${o.unit === '%' ? '%' : ` ${o.unit}`}`, period: p, source: `WASREB IMPACT ${o.edition}, ${o.table.split(':')[0]}` }); });
  }
  if (pub('transport')) {
    const o = transport(slug).classC.cell['class_c_total_km|2024'];
    if (o) rows.push({ page: 'transport', label: 'Rural (Class C) roads', cells: [o], text: `${o.value_as_printed} km`, period: o.period, source: `KNBS Economic Survey ${o.edition}, ${o.table.split(':')[0]} (KeRRA)` });
  }
  if (counties.isPublicKind(slug, 'abstract') && counties.isPublicRecord(slug, 'abstract', `csa24-t1-4-16-total-actual-level-2-2023`)) {
    const A = load(slug, 'abstract'); const ds = cr.datasetName(slug, 'abstract');
    const cells = [2, 3, 4, 5].map((n) => A.observations.find((o) => o.id === `csa24-t1-4-16-total-actual-level-${n}-2023`)).filter(Boolean).map((o) => ({ ...o, review: cr.badge(slug, ds, o.id) || {} }));
    if (cells.length === 4) rows.push({ page: 'health', label: 'Health facilities, levels 2 / 3 / 4 / 5', cells, text: cells.map((o) => o.value_as_printed).join(' / '), period: '2023', source: 'Statistical Abstract 2024, Table 1.4.16 (printed totals)' });
  }
  if (pub('ngcdf')) {
    const n = ngcdf(slug);
    rows.push({ page: 'ngcdf', label: 'NG-CDF accounts by constituency', cells: [], text: `${n.constituencies.length} constituencies, KSh; ${n.conflicts.length} lines printed differently by two reports`, period: `FY ${n.periods[0].replace('FY ', '')} to ${n.accrualPeriods.length ? n.accrualPeriods[n.accrualPeriods.length - 1].replace('FY ', '') : n.periods[n.periods.length - 1].replace('FY ', '')}`, source: 'Auditor-General reports on each constituency' });
  }
  return rows;
}

function projects(slug) {
  const P = load(slug, 'projects');
  const dataset = cr.datasetName(slug, 'projects');
  const docs = Object.fromEntries((P.documents || []).map((d) => [d.doc_id, d]));
  const rows = P.projects.map((p) => ({ ...p, amounts: p.amounts.map((a, k) => ({ ...a, review: cr.badge(slug, dataset, `${p.id}:amount:${k}`) || {} })), plannedReview: p.planned ? cr.badge(slug, dataset, `${p.id}:planned`) || {} : null }));
  return { dataset, meta: P.meta, docs, gaps: P.gaps || [], reported: rows.filter((p) => p.status !== 'planned'), planned: rows.filter((p) => p.status === 'planned') };
}

// Inputs of the county reports (components/report/): every public kind of a published county except boundaries and
// the conflict register, keyed by its path under data/ ("counties/kisumu/fiscal-ledger.json"). Held kinds never pass.
function reportInputs() {
  return counties.ON_PAGES.flatMap((slug) => (counties.COUNTY_DATA[slug].public_kinds || []).filter((k) => counties.has(slug, k) && !['geography', 'conflicts'].includes(k)).map((kind) => ({ key: counties.file(slug, kind).replace(/^data\//, ''), slug, kind, data: load(slug, kind) })));
}
const fileKey = (slug, kind) => { guard(slug, kind); return counties.file(slug, kind).replace(/^data\//, ''); };
const badgeFor = (slug, kind, id) => cr.badge(slug, cr.datasetName(slug, kind), id);
const isPublic = (slug, kind) => counties.isPublicKind(slug, kind);

module.exports = { water, transport, ngcdf, urban, adp, briefServices, navGroups, library, grants, gcp, cbts, projects, reportInputs, fileKey, badgeFor, isPublic, meta, nav, ledger, audits, people, departments, findings, indicators, wards, abstractTables, sectorTables, wardVoters, wardValues, sources, conflicts, counts, datasets, PAGE_TITLES, ON_PAGES: counties.ON_PAGES };
