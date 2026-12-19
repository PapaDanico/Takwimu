// Report templates for registry counties (lib/county-registry.js), as data: the same block types and rules as the
// Siaya reports in build.js (every number is a fig pointing into a data file; findings and interpretation apart; no
// contractor or personal names). Only public kinds are read (model.js DATA holds nothing else for a county), and only
// abstract records inside public_tables. Report E (programme atlas) has no county programme register yet: not built.
import { DATA, P, fig, countyFile, countyBadge } from './model';
import { meta as countyMeta, ledger as countyLedger, isPublic } from '../../lib/county-pages';
import * as ca from '../../lib/county-analysis';

const fyLabel = (fy) => (fy ? `FY ${fy}` : fy);
const words = (s) => String(s || '').replace(/_/g, ' ');
// Topic labels as the county findings page prints them (the web edition checks them against that page).
export const FINDING_TOPIC = { payroll: 'Payroll and staff costs', unsupported_expenditure: 'Spending without supporting documents', transfers: 'Transfers', cash_and_bank: 'Cash and bank', budget_control: 'Budget control', governance: 'Governance and oversight', projects: 'Projects', financial_reporting: 'Financial reporting', procurement: 'Procurement', ict: 'ICT systems', pending_bills: 'Pending bills', imprest: 'Imprest (staff advances)', assets: 'Assets', other: 'Other' };

function ctx(slug) {
  const m = countyMeta(slug);
  const f = (kind) => countyFile(slug, kind);
  const has = (kind) => isPublic(slug, kind) && Boolean(DATA[f(kind)]);
  const page = (p, label) => ({ href: `/counties/${slug}/${p ? `${p}/` : ''}`, label: `${m.name} ${label}` });
  const T = {
    hub: page('', 'county hub'), ledger: page('ledger', 'fiscal reconciliation (every source value)'), analysis: page('analysis', 'analysis (absorption, spending per person, comparisons)'),
    departments: page('departments', 'budget by department'), audits: page('audits', 'audit opinions'), findings: page('findings', 'audit findings'), people: page('people', 'population'),
    indicators: page('indicators', 'social and economic indicators'), health: page('health', 'health'), education: page('education', 'education'), agriculture: page('agriculture', 'agriculture and fisheries'),
    environment: page('environment', 'water and environment'), social: page('social', 'social protection'), economy: page('economy', 'trade and markets'),
  };
  // A fig for a record of a county file, by array and record id; the review badge comes from lib/county-review.js.
  const obs = (kind, arr, id, o = {}) => {
    const file = f(kind);
    const list = DATA[file][arr];
    const i = list.findIndex((r) => r.id === id);
    if (i < 0) throw new Error(`report: no ${id} in ${file}#/${arr}`);
    const r = list[i];
    return fig(file, P(arr, i, 'value'), { rec: r, period: r.fy ? fyLabel(r.fy) : r.period || (r.year != null ? String(r.year) : null), source: r.source_id || (r.source && r.source.source_id), page: r.pdf_page != null ? r.pdf_page : r.source && r.source.pdf_page, printed: r.printed_page != null ? r.printed_page : r.source && r.source.printed_page, review: countyBadge(file, id) || undefined, ...o });
  };
  const L = has('ledger') ? DATA[f('ledger')] : null;
  const l = countyLedger(slug);
  // The Controller of Budget's value for a measure and year (the rule of components/county/CountyTrends.js), or null.
  const cob = (measure, fy) => { const v = ca.cobValue(l, measure, fy); return v.gap ? null : obs('ledger', 'observations', v.rec.id, { label: L.measures[measure].label }); };
  const ind = (pred) => (has('indicators') ? DATA[f('indicators')].observations.filter(pred) : []);
  const indRows = (pred) => ind(pred).map((o) => ({ f: obs('indicators', 'observations', o.id, { label: o.label, notes: [o.kind, o.denominator ? `Denominator: ${o.denominator}` : null].filter(Boolean) }) }));
  return { slug, m, f, has, T, obs, L, l, cob, ind, indRows };
}

// Population points: census count and projections, never interpolated.
const popRows = (c) => (c.has('population') ? DATA[c.f('population')].points.map((p) => {
  const i = DATA[c.f('population')].points.indexOf(p);
  return { f: fig(c.f('population'), P('points', i, 'value'), { rec: p, label: `Population (${p.kind === 'census' ? '2019 census count' : 'KNBS projection'})`, period: String(p.year), unit: 'persons', source: p.source.source_id, page: p.source.pdf_page, printed: p.source.printed_page, confidence: p.confidence, review: countyBadge(c.f('population'), p.id) || undefined }) };
}) : []);

// Audit opinions, County Executive, every year held.
const opinionRows = (c) => {
  if (!c.has('audits')) return [];
  const A = DATA[c.f('audits')];
  return A.opinions.map((o, i) => [o, i]).filter(([o]) => o.entity === 'county_executive' && o.opinion).sort((a, b) => a[0].fy.localeCompare(b[0].fy)).map(([o, i]) => ({
    f: fig(c.f('audits'), P('opinions', i, 'opinion'), { rec: o, label: `Audit opinion, County Executive${o.tier === 'secondary' ? ' (secondary summary)' : ''}`, period: fyLabel(o.fy), source: o.doc_id, page: o.page, confidence: o.confidence, notes: o.needs_page_check ? ['Needs page check'] : [], review: countyBadge(c.f('audits'), `opinion:${o.entity}:${o.fy}`) || undefined }),
  }));
};

// Budget and spending chart (Controller of Budget, one publisher for every year; gaps stay gaps).
const budgetChart = (c) => ({
  type: 'chart', kind: 'column', title: `Budget and spending, KSh million (Controller of Budget values)`, unit: 'KSh million', labels: c.L.years.map(fyLabel),
  series: [['budget_total', 'Budget'], ['expenditure_total', 'Spending']].map(([mm, name]) => ({ name, figs: c.L.years.map((fy) => { const x = c.cob(mm, fy); return x ? { ...x, scale: x.unit === 'KSh billion' ? 1000 : 1 } : null; }) })),
});

// The 47-county table: the county and the all-county total row for a measure, every year held.
function cobRows(c, key, label) {
  const file = 'counties-cob.json';
  return DATA[file].years.flatMap((y, yi) => {
    const ci = y.counties.findIndex((r) => r.slug === c.slug);
    const r = y.counties[ci];
    // A value withdrawn in review is null here (masked) but keeps its row, which prints as withdrawn; a null the table
    // itself records (status blank, doubtful or not in table) is a gap and is left out.
    if (!r || !r[key] || r[key].value === undefined || (r[key].value === null && r[key].status)) return [];
    const out = [{ f: fig(file, P('years', yi, 'counties', ci, key, 'value'), { rec: r[key], label: `${c.m.name}: ${label}`, period: fyLabel(y.fy), source: y.source_id, page: r[key].pdf_page, printed: r[key].printed_page, confidence: 'OCR (read the same way for all 47 counties)', note: r[key].table }) }];
    if (y.total_row && y.total_row[key] && y.total_row[key].value !== undefined && !(y.total_row[key].value === null && y.total_row[key].status)) out.push({ f: fig(file, P('years', yi, 'total_row', key, 'value'), { rec: y.total_row[key], label: `All 47 counties: ${label}`, period: fyLabel(y.fy), source: y.source_id, page: y.total_row[key].pdf_page, printed: y.total_row[key].printed_page, confidence: 'OCR (read the same way for all 47 counties)', note: y.total_row[key].table }) });
    return out;
  });
}

// ---------- Report A: Evidence Compendium ----------
function reportA(slug) {
  const c = ctx(slug);
  const exp25 = c.cob('expenditure_total', '2024/25');
  const bud25 = c.cob('budget_total', '2024/25');
  const pov = c.indRows((o) => o.domain === 'poverty' && /headcount rate/.test(o.label));
  const ops = opinionRows(c);
  const lastOp = ops.length ? ops[ops.length - 1] : null;
  return [
    { id: 'summary', title: 'Summary', topics: [c.T.hub, c.T.analysis], findings: [
      { type: 'list', items: [
        ...(bud25 ? [['Budget, FY 2024/25 (Controller of Budget): ', bud25, '.']] : []),
        ...(exp25 ? [['Spending, FY 2024/25 (Controller of Budget): ', exp25, '.']] : []),
        ...(lastOp ? [['Latest Auditor-General opinion held on the County Executive: ', lastOp.f, '.']] : []),
        ['No figure in this report has yet been approved by a reviewer. Conflicting figures are kept side by side on the county pages, never averaged.'],
      ] },
    ], interpretation: ['This compendium is a synthesis: one headline per topic, with the detail in Report B (public finance and audit), Report C (health and household conditions) and Report D (agriculture, fisheries and water). It makes no recommendation about any named individual.'] },
    { id: 'people', title: 'Population', topics: [c.T.people], findings: [
      { type: 'figs', home: c.T.people, caption: 'Population: the 2019 census count and KNBS projections as printed in the county statistical abstract (projections are not counts)', rows: popRows(c) },
    ], interpretation: ['Projections after 2019 are KNBS figures, not counts; the next census will revise them.'] },
    { id: 'poverty', title: 'Poverty and household conditions', topics: [c.T.indicators], findings: [
      { type: 'figs', home: c.T.indicators, caption: 'Poverty headcount rates (survey estimates without confidence intervals)', rows: pov },
      { type: 'p', text: 'Household access to water, sanitation, energy and education (KDHS 2022) is in Report C (Household conditions and education).' },
    ], interpretation: ['Survey estimates carry sampling error that the fact sheets do not print; small differences between years or counties may not be real.'] },
    { id: 'finance', title: 'Public finance and audit', topics: [c.T.ledger, c.T.analysis, c.T.audits], findings: [
      { type: 'p', text: 'This synthesis gives the headline figures only (budget, spending and the latest audit opinion are in the summary). The budget and spending series, the share of the budget spent, departments, the 47-county comparison and every audit opinion and finding are in Report B (Fiscal Accountability); other publishers’ figures for the same years are on the fiscal reconciliation page.' },
    ], interpretation: ['An audit opinion is the auditor’s finding about the financial statements, not a verdict on any person.'] },
  ];
}

// ---------- Report B: Fiscal Accountability ----------
function reportB(slug) {
  const c = ctx(slug);
  const ab = ca.absorption(slug);
  const abFig = (fy, k) => { const r = ab.find((x) => x.fy === fy); return r && r[k].rec ? c.obs('ledger', 'observations', r[k].rec.id, { label: `${k === 'recurrent' ? 'Recurrent' : 'Development'} absorption` }) : null; };
  const D = c.has('departments') ? DATA[c.f('departments')] : null;
  const latest = D ? [...new Set(D.records.map((r) => r.fy))].sort().pop() : null;
  const depRows = D ? D.records.map((r, i) => [r, i]).filter(([r]) => r.fy === latest && !r.is_total && r.cells.absorption_dev_pct && r.cells.absorption_dev_pct.status === 'printed').map(([r, i]) => ({ label: r.department, f: fig(c.f('departments'), P('records', i, 'cells', 'absorption_dev_pct', 'value'), { rec: r, label: r.department, unit: '%', period: fyLabel(r.fy), source: r.source_id, page: r.pdf_page, printed: r.printed_page, confidence: r.confidence, note: r.cells.absorption_dev_pct.note || null, review: countyBadge(c.f('departments'), `${r.id}:absorption_dev_pct`) || undefined }) })) : [];
  const F = c.has('findings') ? DATA[c.f('findings')] : null;
  const fys = F ? [...new Set(F.findings.map((x) => x.fy))].sort() : [];
  const cats = F ? [...new Set(F.findings.map((x) => x.category))].sort() : [];
  const findingRows = cats.map((k) => [FINDING_TOPIC[k] || words(k), ...fys.map((fy) => String(F.findings.filter((x) => x.category === k && x.fy === fy).length))]);
  const exp25 = c.cob('expenditure_total', '2024/25');
  const bud25 = c.cob('budget_total', '2024/25');
  return [
    { id: 'summary', title: 'Summary', topics: [c.T.analysis, c.T.ledger, c.T.findings], findings: [
      { type: 'list', items: [
        ...(bud25 ? [['Budget, FY 2024/25 (Controller of Budget): ', bud25, '.']] : []),
        ...(exp25 ? [['Spending, FY 2024/25 (Controller of Budget): ', exp25, '.']] : []),
        ...(abFig('2024/25', 'development') ? [['Development absorption, FY 2024/25 (Controller of Budget): ', abFig('2024/25', 'development'), '.']] : []),
        [`${F ? F.findings.length : 0} coded Auditor-General findings across ${F ? new Set(F.findings.map((x) => x.doc_id)).size : 0} reports are counted by topic in the section “Audit findings by topic”; amounts are never added up.`],
      ] },
    ], interpretation: ['This report makes no recommendations about named individuals.'] },
    { id: 'trends', title: 'Budget and spending', topics: [c.T.ledger, c.T.analysis], findings: [budgetChart(c)], interpretation: ['A year with no Controller of Budget figure, or with two that differ, is a gap in the chart, never filled.'] },
    { id: 'absorption', title: 'Share of the budget spent', topics: [c.T.analysis], findings: [
      { type: 'chart', kind: 'line', title: 'Absorption by year, per cent (Controller of Budget)', unit: '%', labels: ab.map((r) => fyLabel(r.fy)), series: [['recurrent', 'Recurrent'], ['development', 'Development']].map(([k, name]) => ({ name, figs: ab.map((r) => abFig(r.fy, k)) })) },
    ], interpretation: [(() => { const both = ab.filter((r) => r.recurrent.value != null && r.development.value != null); const more = both.filter((r) => r.recurrent.value > r.development.value).length; return `Recurrent spending (salaries and running costs) was absorbed more fully than development spending in ${more} of the ${both.length} years with both figures; the analysis page sets the years side by side.`; })()] },
    ...(D ? [{ id: 'departments', title: `Development absorption by department, ${fyLabel(latest)}`, topics: [c.T.departments], findings: [
      { type: 'figs', home: c.T.departments, check: depRows.map((r) => r.label), caption: `Share of the development budget spent, by department as printed, ${fyLabel(latest)} (Controller of Budget department table)`, rows: depRows },
    ], interpretation: ['Department names change between years and are not followed across years. Where the report’s own figures disagree the printed figure is shown and the difference footnoted on the departments page.'] }] : []),
    { id: 'compare', title: `${c.m.name} beside all 47 counties`, topics: [c.T.analysis], findings: [
      { type: 'figs', caption: `Overall absorption, ${c.m.name} and all 47 counties (Controller of Budget all-county tables, read by OCR)`, rows: cobRows(c, 'overall_absorption_pct', 'overall absorption') },
    ], interpretation: ['One table each year, read the same way for every county, so the two rows compare like with like.'] },
    { id: 'audit', title: 'Audit opinions and findings', topics: [c.T.audits, c.T.findings], findings: [
      { type: 'figs', home: c.T.audits, caption: 'Auditor-General opinions on the County Executive', rows: opinionRows(c) },
      ...(F ? [{ type: 'records', home: c.T.findings, check: findingRows.map((r) => r[0]), caption: 'Audit findings by topic and year (count of coded report paragraphs; not a measure of seriousness)', columns: ['Topic', ...fys.map(fyLabel)], rows: findingRows }] : []),
    ], interpretation: ['Findings are the auditor’s observations, not legal conclusions and not verdicts on any person. Reports held but not yet coded are listed on the findings page; their absence here is not a clean report.'] },
  ];
}

// ---------- Report C: Health and Community Services ----------
function reportC(slug) {
  const c = ctx(slug);
  const kd = (re) => c.indRows((o) => o.domain === 'household survey' && re.test(o.label));
  const imm = c.indRows((o) => o.domain === 'statistical abstract' && /immunis/i.test(o.label));
  return [
    { id: 'summary', title: 'Summary', topics: [c.T.health, c.T.indicators], findings: [
      { type: 'p', text: `Household survey estimates for ${c.m.name} from the KDHS 2022 county fact sheet and administrative immunisation figures from the county statistical abstract, each as printed. The health and social protection pages show every statistical-abstract table in full.` },
    ], interpretation: ['Survey estimates and administrative counts measure different things and are never merged.'] },
    { id: 'maternal', title: 'Mothers and children', topics: [c.T.indicators], findings: [
      { type: 'figs', home: c.T.indicators, caption: 'Maternal and child health, KDHS 2022 county fact sheet (survey estimates)', rows: kd(/antenatal|deliver|birth|immunis|vaccin|stunt|wast|underweight|breast|contracept|family planning|fertility/i) },
      { type: 'figs', caption: 'Full immunisation of under-one children (administrative figures, county statistical abstract)', rows: imm },
    ], interpretation: ['Administrative coverage divides children immunised by a target population and can exceed survey estimates.'] },
    { id: 'household', title: 'Household conditions and education', topics: [c.T.indicators, c.T.education], findings: [
      { type: 'figs', home: c.T.indicators, caption: 'Water, sanitation, energy and education, KDHS 2022 county fact sheet (survey estimates)', rows: kd(/drinking water|sanitation|clean fuels|electricity|education|literate|internet|mobile|health insurance/i) },
    ], interpretation: [] },
  ];
}

// ---------- Report D: Development Opportunities ----------
function reportD(slug) {
  const c = ctx(slug);
  return [
    { id: 'summary', title: 'Summary', topics: [c.T.agriculture, c.T.environment], findings: [
      { type: 'p', text: `Crop production, cage fish farming and water utility performance for ${c.m.name}, as the publishers print them. This report sets out evidence only: it estimates no returns, market sizes or project costs.` },
    ], interpretation: ['Lake Victoria capture-fish landings for the county are not held (the publisher’s file could not be retrieved with a valid certificate); see the data gaps.'] },
    { id: 'crops', title: 'Crops', topics: [c.T.indicators, c.T.agriculture], findings: [{ type: 'figs', home: c.T.indicators, caption: 'Crop area and production as printed (official statistics)', rows: c.indRows((o) => o.domain === 'agriculture') }], interpretation: ['Area and production come from one publisher per year; year-to-year changes can reflect weather as well as farming practice.'] },
    { id: 'fish', title: 'Fish farming', topics: [c.T.indicators, c.T.agriculture], findings: [{ type: 'figs', caption: 'Cage culture on Lake Victoria (official statistics)', rows: c.indRows((o) => o.domain === 'fisheries') }], interpretation: [] },
    { id: 'water', title: 'Water utility', topics: [c.T.indicators, c.T.environment], findings: [{ type: 'figs', home: c.T.indicators, caption: 'Water service: regulator and utility figures (claims, baselines and targets are labelled by kind)', rows: c.indRows((o) => o.domain === 'water utility' && o.kind !== 'proposed target') }], interpretation: ['Proposed tariff targets are not shown here; they are targets, not results.'] },
  ];
}

const BUILDERS = { A: reportA, B: reportB, C: reportC, D: reportD };
export const countyReport = (meta) => (BUILDERS[meta.letter] ? BUILDERS[meta.letter](meta.county) : null);

// Gaps of a county's report inputs, listed and never filled.
export function countyGaps(meta) {
  const c = ctx(meta.county);
  const out = [];
  meta.inputs.forEach((file) => {
    const d = DATA[file];
    if (!d) return;
    if (file === c.f('ledger')) Object.entries(d.completeness).forEach(([mm, ys]) => Object.entries(ys).filter(([, x]) => x.missing).forEach(([fy, x]) => out.push({ file, topic: `${d.measures[mm].label}, FY ${fy}`, reason: x.reason || 'No value held.' })));
    else if (Array.isArray(d.gaps)) d.gaps.forEach((g) => out.push({ file, topic: typeof g === 'string' ? 'Gap' : (g.what || g.item || (g.entity ? `Audit findings, ${words(g.entity)}, FY ${g.fy}` : g.topic) || 'Gap'), reason: typeof g === 'string' ? g : (g.reason || g.status || 'Not held.') }));
  });
  return out;
}
