// Review state and review-pack entries for the counties in lib/county-registry.js other than Siaya (Siaya's values go
// through lib/review-status.js and lib/review-pack.js, which this file does not change). Dataset names are
// "<slug>-fiscal-ledger", "<slug>-audits", "<slug>-population", "<slug>-indicators", "<slug>-abstract",
// "<slug>-departments" and "<slug>-grants" (one value per printed cell) and "<slug>-findings" (one value per coded audit finding). The rule is the same as for Siaya: every value is
// REVIEW_PENDING ("Provisional: awaiting editorial review") until a record in data/reviews.json says otherwise, a
// value in an open conflict case is DISPUTED, and APPROVED needs a record whose SHA-256 equals the source document's
// hash as held now. Nothing here writes data/reviews.json. Server and build only.
const counties = require('./county-registry');
const rs = require('./review-status');

const KINDS = ['ledger', 'audits', 'population', 'indicators', 'abstract', 'departments', 'findings', 'grants', 'gcp', 'governance', 'projects', 'water', 'transport', 'ngcdf', 'urban', 'adp'];
const IND_KINDS = ['indicators', 'abstract'];
const datasetName = (slug, kind) => `${slug}-${kind === 'ledger' ? 'fiscal-ledger' : kind}`;
const datasets = (slug) => KINDS.filter((k) => counties.has(slug, k)).map((k) => datasetName(slug, k));

function sources(slug) {
  const m = {};
  if (counties.has(slug, 'ledger')) Object.entries(counties.load(slug, 'ledger').sources).forEach(([id, s]) => { m[id] = { id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.publication_date }; });
  if (counties.has(slug, 'audits')) counties.load(slug, 'audits').documents.forEach((d) => { m[d.doc_id] = { id: d.doc_id, title: d.title, url: d.url, sha256: d.sha256, publication_date: d.report_date }; });
  if (counties.has(slug, 'population')) Object.entries(counties.load(slug, 'population').sources).forEach(([id, s]) => { m[id] = { id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.publication_date }; });
  IND_KINDS.filter((k) => counties.has(slug, k)).forEach((k) => counties.load(slug, k).sources.forEach((s) => { m[s.source_id] = { id: s.source_id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.publication_date }; }));
  if (counties.has(slug, 'gcp')) counties.load(slug, 'gcp').sources.forEach((s) => { m[s.document_id] = { id: s.document_id, title: s.title, url: s.file_url, sha256: s.sha256, publication_date: s.publication_date }; });
  if (counties.has(slug, 'ngcdf')) counties.load(slug, 'ngcdf').sources.forEach((s) => { if (!m[s.source_id]) m[s.source_id] = { id: s.source_id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.publication_date }; });
  if (counties.has(slug, 'transport')) counties.load(slug, 'transport').sources.forEach((s) => { if (!m[s.source_id]) m[s.source_id] = { id: s.source_id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.publication_date }; });
  if (counties.has(slug, 'water')) counties.load(slug, 'water').sources.forEach((s) => { if (!m[s.source_id]) m[s.source_id] = { id: s.source_id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.publication_date }; });
  ['urban', 'adp'].filter((k) => counties.has(slug, k)).forEach((k) => counties.load(slug, k).sources.forEach((s) => { if (!m[s.source_id]) m[s.source_id] = { id: s.source_id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.publication_date || null }; }));
  if (counties.has(slug, 'governance')) counties.load(slug, 'governance').sources.forEach((s) => { m[s.source_id] = { id: s.source_id, title: s.title, url: s.url, sha256: s.sha256, publication_date: s.cover_date }; });
  // Library documents fill any id not described by a dataset's own sources.
  if (counties.has(slug, 'library')) counties.load(slug, 'library').documents.forEach((d) => { if (!m[d.document_id]) m[d.document_id] = { id: d.document_id, title: d.title, url: d.source_url, sha256: d.sha256, publication_date: d.publication_date }; });
  return m;
}

const READ = { text: 'PDF text layer', 'ocr-tesseract': 'OCR (tesseract)', 'ocr-rapidocr': 'OCR (RapidOCR)' };
const READ_KIND = { text: 'text', 'ocr-tesseract': 'ocr', 'ocr-rapidocr': 'ocr' };

// One entry per value, in the shape of lib/review-pack.js entries.
function items(slug) {
  const out = [];
  const src = sources(slug);
  const conflicts = counties.has(slug, 'conflicts') ? counties.load(slug, 'conflicts').conflicts : [];
  const disputed = new Set(conflicts.filter((c) => c.status === 'open').flatMap((c) => c.observations || []));
  const mk = (dataset, id, o) => ({ dataset, id, ...o, source: o.sources.map((s) => src[s] || { id: s, title: s, url: null, sha256: null }), disputed: disputed.has(`${dataset}|${id}`) });
  if (counties.has(slug, 'ledger')) {
    const L = counties.load(slug, 'ledger');
    L.observations.forEach((o) => out.push(mk(datasetName(slug, 'ledger'), o.id, {
      label: `${o.measure}, FY ${o.fy}`, kind: 'fiscal value', sources: [o.source_id], value: o.value, unit: o.unit, period: `FY ${o.fy}`, scope: o.scope,
      pdf_page: o.pdf_page, printed_page: o.printed_page, read: READ[o.read_method], read_kind: READ_KIND[o.read_method], printed_text: o.original_text,
      note: [o.note, o.basis && `Basis: ${o.basis}`, o.second_reading && `Second reading (${o.second_reading.method}): ${o.second_reading.agrees ? 'agrees' : 'differs'}. ${o.second_reading.note}`, o.needs_page_check && 'Needs a look at the page image.'].filter(Boolean).join(' ') || null,
      needs_page_check: Boolean(o.needs_page_check),
    })));
  }
  if (counties.has(slug, 'audits')) {
    counties.load(slug, 'audits').opinions.forEach((o) => out.push(mk(datasetName(slug, 'audits'), `opinion:${o.entity}:${o.fy}`, {
      label: `${o.entity}, FY ${o.fy}: ${o.opinion}`, kind: o.tier === 'secondary' ? 'audit opinion (secondary summary)' : 'audit opinion', sources: [o.doc_id], value: o.opinion, unit: 'opinion (text)', period: `FY ${o.fy}`, scope: o.entity,
      pdf_page: o.page, printed_page: null, read: READ[o.read_method] || null, read_kind: READ_KIND[o.read_method] || null, printed_text: o.quote || null, note: o.opinion_note, needs_page_check: Boolean(o.needs_page_check),
    })));
  }
  if (counties.has(slug, 'departments')) {
    const D = counties.load(slug, 'departments');
    D.records.forEach((r) => Object.entries(r.cells).filter(([, c]) => c.status === 'printed' && c.value != null).forEach(([col, c]) => out.push(mk(datasetName(slug, 'departments'), `${r.id}:${col}`, {
      label: `${r.department}, ${D.columns[col]}, FY ${r.fy}`, kind: r.is_total ? 'department table total' : 'department value', sources: [r.source_id], value: c.value, unit: /_pct$/.test(col) ? '%' : 'KSh million', period: `FY ${r.fy}`, scope: r.department,
      pdf_page: r.pdf_page, printed_page: r.printed_page, read: 'page image (read by Claude; not yet compared by a person)', read_kind: 'image', printed_text: null, note: c.note || null, needs_page_check: false,
    }))));
  }
  if (counties.has(slug, 'grants')) {
    const G = counties.load(slug, 'grants');
    G.records.forEach((r) => Object.entries(r.cells).filter(([, c]) => c.status === 'printed' && c.value != null).forEach(([col, c]) => out.push(mk(datasetName(slug, 'grants'), `${r.id}:${col}`, {
      label: `${r.grant_as_printed}, ${col.replace(/_/g, ' ')}, FY ${r.fy}`, kind: 'conditional grant value', sources: [r.source_id], value: c.value, unit: /_pct$/.test(col) ? '%' : 'KSh', period: `FY ${r.fy}`, scope: r.grant_as_printed,
      pdf_page: r.pdf_page, printed_page: r.printed_page, read: 'page image (read by Claude; not yet compared by a person)', read_kind: 'image', printed_text: null, note: c.note || null, needs_page_check: false,
    }))));
  }
  if (counties.has(slug, 'gcp')) {
    const G = counties.load(slug, 'gcp');
    const srcOf = Object.fromEntries(G.sources.map((x) => [x.vintage, x.document_id]));
    G.observations.forEach((o) => out.push(mk(datasetName(slug, 'gcp'), o.id, {
      label: `${o.indicator}${o.sector ? `, ${o.sector_label}` : ''}, ${o.period} (${o.vintage}, ${o.price_basis})`, kind: 'gross county product (KNBS)', sources: [srcOf[o.vintage]], value: o.value, unit: o.unit, period: o.period, scope: 'county',
      pdf_page: o.pdf_page, printed_page: o.printed_page_shown ? o.printed_page : null, read: /^ocr/.test(o.read_method) ? 'OCR of a chart label' : 'PDF text layer', read_kind: /^ocr/.test(o.read_method) ? 'ocr' : 'text', printed_text: null, note: o.note || null, needs_page_check: /^ocr/.test(o.read_method),
    })));
  }
  if (counties.has(slug, 'governance')) {
    const G = counties.load(slug, 'governance');
    G.ibp_cbts.editions.forEach((e) => e.items.forEach((i) => out.push(mk(datasetName(slug, 'governance'), i.id, {
      label: `${i.measure}, ${e.edition}`, kind: 'budget transparency survey item (IBP Kenya)', sources: [i.source_id], value: i.value !== undefined ? i.value : (i.quote || null), unit: i.unit || 'text', period: String(e.year), scope: 'county',
      pdf_page: i.page_pdf, printed_page: null, read: 'PDF text layer, checked against the rendered page', read_kind: 'text', printed_text: i.quote || null, note: i.note || i.reason || null, needs_page_check: false,
    }))));
  }
  if (counties.has(slug, 'water')) {
    const W = counties.load(slug, 'water');
    W.observations.forEach((o) => out.push(mk(datasetName(slug, 'water'), o.id, {
      label: `${W.indicators[o.indicator].label}, ${o.period} (WASREB IMPACT ${o.edition})`, kind: 'water utility indicator (WASREB IMPACT ranking table)', sources: [o.source_id], value: o.value, unit: o.unit, period: o.period, scope: 'KIWASCO service area',
      pdf_page: o.pdf_page, printed_page: null, read: o.read_method, read_kind: /text layer/.test(o.read_method) ? 'text' : 'image', printed_text: o.value_as_printed, note: o.note || null, needs_page_check: false,
    })));
  }
  if (counties.has(slug, 'transport')) {
    const T = counties.load(slug, 'transport');
    T.observations.forEach((o) => out.push(mk(datasetName(slug, 'transport'), o.id, {
      label: `${T.indicators[o.indicator].label}${[o.project, o.road_class, o.subcounty, o.agency, o.category].filter(Boolean).map((x) => `, ${x}`).join('')}, ${o.as_at || o.period} (${/^KNBS-CSA/.test(o.source_id) ? 'Statistical Abstract 2024' : `Economic Survey ${o.edition}`})`, kind: /^KNBS-CSA/.test(o.source_id) ? 'roads table cell (Kisumu County Statistical Abstract)' : 'roads table cell (KNBS Economic Survey)', sources: [o.source_id], value: o.value, unit: o.unit, period: o.period, scope: o.project || o.subcounty || 'county',
      pdf_page: o.pdf_page, printed_page: o.printed_page, read: o.read_method, read_kind: /text layer/.test(o.read_method) ? 'text' : 'image', printed_text: o.value_as_printed, note: o.note || null, needs_page_check: false,
    })));
  }
  if (counties.has(slug, 'ngcdf')) {
    const N = counties.load(slug, 'ngcdf');
    N.observations.forEach((o) => out.push(mk(datasetName(slug, 'ngcdf'), o.id, {
      label: `${N.indicators[o.indicator].label}, ${o.constituency}, ${o.period} (${o.report_fy} report, ${o.vintage})`, kind: 'NG-CDF statement cell (Auditor-General report)', sources: [o.source_id], value: o.value, unit: o.unit, period: o.period, scope: `${o.constituency} constituency`,
      pdf_page: o.pdf_page, printed_page: o.printed_page, read: o.read_method, read_kind: 'image', printed_text: o.value_as_printed, note: o.note || null, needs_page_check: o.status === 'doubtful',
    })));
  }
  if (counties.has(slug, 'urban')) {
    const U = counties.load(slug, 'urban');
    U.observations.filter((o) => o.value !== null).forEach((o) => out.push(mk(datasetName(slug, 'urban'), o.id, {
      label: `${U.indicators[o.indicator].label}, ${o.programme}, ${o.row}, ${o.period}`, kind: `urban programme value (${o.level}${o.level === 'national programme' ? ', not a county figure' : ''})`, sources: [o.source_id], value: o.value, unit: o.unit, period: o.period, scope: o.ward ? `${o.area}, ${o.ward}` : o.area,
      pdf_page: o.pdf_page, printed_page: o.printed_page, read: o.read_method, read_kind: 'text', printed_text: o.value_as_printed, note: o.note || null, needs_page_check: o.confidence < 3,
    })));
  }
  if (counties.has(slug, 'adp')) {
    const A = counties.load(slug, 'adp');
    A.observations.filter((o) => o.value !== null).forEach((o) => out.push(mk(datasetName(slug, 'adp'), o.id, {
      label: `${o.sector}, proposed budget, ADP ${o.plan_fy}`, kind: o.is_total ? 'ADP proposed budget total' : 'ADP proposed budget by sector', sources: [o.source_id], value: o.value, unit: 'KSh million', period: o.plan_fy, scope: o.sector,
      pdf_page: o.pdf_page, printed_page: o.printed_page, read: o.read_method, read_kind: 'text', printed_text: o.value_as_printed, note: o.note || null, needs_page_check: o.confidence < 3,
    })));
  }
  if (counties.has(slug, 'projects')) {
    const P = counties.load(slug, 'projects');
    P.projects.forEach((p) => {
      p.amounts.forEach((a, k) => out.push(mk(datasetName(slug, 'projects'), `${p.id}:amount:${k}`, {
        label: `${p.name}, ${a.kind.replace(/_/g, ' ')}, FY ${a.fy}`, kind: 'project amount (Controller of Budget table)', sources: [a.doc_id], value: a.value, unit: a.unit, period: `FY ${a.fy}`, scope: p.name,
        pdf_page: a.page, printed_page: null, read: 'page image', read_kind: 'image', printed_text: null, note: null, needs_page_check: false,
      })));
      if (p.planned) out.push(mk(datasetName(slug, 'projects'), `${p.id}:planned`, {
        label: `${p.name}, estimated cost as printed`, kind: 'planned project (county integrated development plan)', sources: [p.planned.doc_id], value: p.planned.estimated_cost_as_printed, unit: p.planned.cost_column_header, period: p.planned.time_frame_as_printed || null, scope: p.name,
        pdf_page: p.planned.page, printed_page: null, read: 'PDF text layer', read_kind: 'text', printed_text: p.planned.estimated_cost_as_printed, note: null, needs_page_check: false,
      }));
    });
  }
  if (counties.has(slug, 'findings')) {
    counties.load(slug, 'findings').findings.forEach((f) => out.push(mk(datasetName(slug, 'findings'), f.id, {
      label: `${f.entity}, FY ${f.fy}: ${f.title}`, kind: `audit finding (${f.category})`, sources: [f.doc_id], value: f.title, unit: 'finding (text, with amounts as printed)', period: `FY ${f.fy}`, scope: f.entity,
      pdf_page: f.page, printed_page: null, read: /OCR/i.test(f.note || '') ? 'OCR text layer (Parliament library copy)' : 'PDF text layer', read_kind: /OCR/i.test(f.note || '') ? 'ocr' : 'text', printed_text: f.report_heading ? f.report_heading.text : null, note: f.note || null, needs_page_check: /OCR/i.test(f.note || ''),
    })));
  }
  if (counties.has(slug, 'population')) {
    counties.load(slug, 'population').points.forEach((p) => out.push(mk(datasetName(slug, 'population'), p.id, {
      label: `Population, ${p.year} (${p.kind})`, kind: 'population', sources: [p.source.source_id], value: p.value, unit: 'persons', period: String(p.year), scope: 'county',
      pdf_page: p.source.pdf_page, printed_page: p.source.printed_page, read: READ[p.source.read_method], read_kind: READ_KIND[p.source.read_method], printed_text: p.source.as_printed, note: p.note, needs_page_check: false,
    })));
  }
  IND_KINDS.filter((k) => counties.has(slug, k)).forEach((kind) => {
    const I = counties.load(slug, kind);
    const own = new Set(I.conflicts.filter((c) => c.status === 'open').flatMap((c) => c.observations));
    I.observations.forEach((o) => out.push(mk(datasetName(slug, kind), o.id, {
      label: `${o.label}, ${o.area}, ${o.period}`, kind: `${o.domain} (${o.kind})`, sources: [o.source_id], value: o.value === null ? o.value_as_printed : o.value, unit: o.unit, period: o.period, scope: o.area,
      pdf_page: o.pdf_page, printed_page: o.printed_page, read: o.read_method, read_kind: /HTML/.test(o.read_method) ? null : 'text', printed_text: o.value_as_printed,
      note: [o.note, own.has(o.id) && `In an open conflict case in the ${kind} file.`].filter(Boolean).join(' ') || null, needs_page_check: !/checked against the page image/.test(o.read_method || ''),
    })));
  });
  return out;
}

// Review state, as lib/review-status.js computes it for Siaya.
function stateOf(e) {
  const r = rs.inForce.filter((x) => x.dataset === e.dataset && x.record_ids.includes(e.id)).sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
  const anchored = e.source.some((s) => s.sha256);
  const base = { state: e.disputed ? 'DISPUTED' : 'REVIEW_PENDING', anchored, record: null };
  if (!r) return base;
  if (r.decision !== 'approved') return { state: { rejected: 'REJECTED', disputed: 'DISPUTED', superseded: 'SUPERSEDED' }[r.decision], anchored, record: r.id };
  const current = (e.source.find((s) => s.id === r.source_document_id) || {}).sha256;
  if (!current || current !== r.source_sha256) return { ...base, record: r.id };
  return { state: 'APPROVED', anchored, record: r.id };
}

let CACHE = {};
function entries(slug) {
  if (CACHE[slug]) return CACHE[slug];
  const all = items(slug).map((e) => { const s = stateOf(e); return { ...e, state: rs.PUBLIC_LABEL[s.state], state_code: s.state, anchored: s.anchored }; });
  // Others: the same dataset, measure and period (side by side, nothing chosen).
  const groups = {};
  all.forEach((e) => { const k = `${e.dataset}|${e.label}`; (groups[k] || (groups[k] = [])).push(e); });
  all.forEach((e) => { e.others = (groups[`${e.dataset}|${e.label}`] || []).filter((x) => x !== e).map((x) => ({ dataset: x.dataset, id: x.id, value: x.value, unit: x.unit, source: x.sources.join(', '), pdf_page: x.pdf_page })); });
  CACHE[slug] = all;
  return all;
}
const counts = (slug) => {
  const c = { total: 0, approved: 0, pending: 0, disputed: 0, rejected: 0, needs_page_check: 0 };
  entries(slug).forEach((e) => { c.total += 1; if (e.state_code === 'APPROVED') c.approved += 1; else if (e.state_code === 'REJECTED') c.rejected += 1; else c.pending += 1; if (e.state_code === 'DISPUTED') c.disputed += 1; if (e.needs_page_check) c.needs_page_check += 1; });
  return c;
};

// What a page may receive about one value, in the shape of lib/review-status.js badge(): the public label and
// whether to withhold it. fromRecord is true only when a record in data/reviews.json set the state; a value in an
// open conflict case carries `disputed` instead (the page shows the case beside it).
function badge(slug, dataset, id) {
  const e = entries(slug).find((x) => x.dataset === dataset && x.id === id);
  if (!e) return null;
  const s = stateOf(e);
  // Without a record a disputed value is still unreviewed: its label stays provisional and `disputed` adds the case.
  const shown = s.record ? s.state : (s.state === 'DISPUTED' ? 'REVIEW_PENDING' : s.state);
  return {
    key: `${dataset}:${id}`, state: shown.toLowerCase(), label: rs.PUBLIC_LABEL[shown], reason: s.record ? `See review record ${s.record}.` : null,
    hide: s.state === 'REJECTED', approved: s.state === 'APPROVED', href: null, fromRecord: Boolean(s.record) && s.state !== 'REVIEW_PENDING',
    disputed: e.disputed, needs_page_check: e.needs_page_check,
  };
}

module.exports = { entries, counts, datasets, datasetName, sources, badge };
