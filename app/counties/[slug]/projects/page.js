import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import Reviewed from '../../../../components/Reviewed';
import { paramsFor } from '../../../../components/county/params';
import { fmtNum } from '../../../../lib/format';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('projects');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/projects/`, { title: `${m.name}: projects`, description: `${m.name} County development projects: those the Controller of Budget lists with the highest spending each year, with amounts and status as printed, and the flagship projects planned in the county integrated development plan 2023-2027. No contractor is named.` });
}

const KIND = { approved_budget: 'Approved budget', expenditure_in_fy: 'Spent in the year', absorption_pct: 'Share of budget spent', contract_sum: 'Contract sum', paid_to_date: 'Paid to date', paid_in_fy: 'Paid in the year', cumulative_expenditure: 'Spent to date' };
const STATUS = { 'completed-reported': 'Reported completed', active: 'Ongoing', unknown: 'Not stated', planned: 'Planned' };
const amt = (a) => (a.unit === 'KSh' ? `KSh ${fmtNum(a.value)}` : a.unit === '%' ? `${fmtNum(a.value)}%` : `${fmtNum(a.value)} ${a.unit}`);
const docTitle = (L, id) => (L.docs[id] && (L.docs[id].table || L.docs[id].title)) || id;
const shortTable = (L, id) => {
  const t = docTitle(L, id);
  const m = t.match(/^Table [\d.-]+/i);
  return m ? m[0] : t;
};

export default async function CountyProjects(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const L = cp.projects(slug);
  const base = `/counties/${slug}/projects/`;
  // A note several rows share is printed once under the table and referenced by number.
  const NOTES = [...new Set(L.reported.flatMap((p) => p.notes || []))];
  const REPORTED_DOCS = [...new Set(L.reported.flatMap((p) => p.amounts.map((a) => a.doc_id)))];
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Projects" title="Projects"
        sub={`Development projects in ${m.name} County: the ones the Controller of Budget lists with the highest spending each year, and the flagship projects in the county plan for 2023 to 2027, as printed. No contractor is named.`}
        path={base} shareText={`${m.name}: projects`} />
      <PageToc items={[['pr-read', 'How to read this page'], ['pr-reported', `Projects in the Controller of Budget reports (${L.reported.length})`], ['pr-planned', `Flagship projects planned, 2023-2027 (${L.planned.length})`], ['pr-gaps', 'Gaps']]} />

      <section className="card gold" aria-labelledby="pr-read">
        <h2 id="pr-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[L.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Names, locations, amounts and status are as each document prints them. A project the reports name differently from year to year is listed once, with the other names it appears under; nothing is added up across years.</li>
          <li>Status is what the Controller of Budget reports: &ldquo;reported completed&rdquo; means the report says so, not that anyone has inspected the work. Planned costs are kept as the plan prints them (its column is in KSh million, but some entries are written in billions or millions); they are not converted.</li>
          <li>Contractor names are withheld from all published output pending review. Where an audit finding concerns a project, it is linked to the <Link href={`/counties/${slug}/findings/`}>audit findings</Link> page.</li>
          <li>Locations are as printed and are not matched to IEBC wards: the reports&rsquo; place names are not electoral units.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="pr-reported">
        <h2 id="pr-reported">Projects in the Controller of Budget reports</h2>
        <p className="lead">The projects each year&rsquo;s report lists with the highest development spending in the county, with the amounts and remarks it prints.</p>
        <TableWrap label={`${m.name}: projects in the Controller of Budget reports`}>
          <table className="data">
            <caption className="sr-only">{m.name} County projects listed by the Controller of Budget, with location, amounts, reported status and source page</caption>
            <thead><tr><th scope="col">Project, as printed</th><th scope="col">Location, as printed</th><th scope="col">Amounts, as printed</th><th scope="col">Status reported</th></tr></thead>
            <tbody>{L.reported.map((p) => (
              <tr key={p.id} id={p.id}>
                <th scope="row">{p.name}{p.aliases.filter((a) => a.name !== p.name).length ? <><br /><small>Also printed as: {[...new Set(p.aliases.filter((a) => a.name !== p.name).map((a) => a.name))].join('; ')}</small></> : null}{p.finding_ids && p.finding_ids.length ? <><br /><small><Link href={`/counties/${slug}/findings/`}>Audit finding</Link> ({p.finding_ids.length})</small></> : null}</th>
                <td>{[...new Set(p.location_as_printed.map((x) => x.text))].join('; ') || <span className="muted">Not printed</span>}</td>
                <td><ul className="plain">{p.amounts.map((a, k) => <li key={k}><Reviewed b={a.review.key ? a.review : null}>{() => amt(a)}</Reviewed>: {KIND[a.kind] || a.kind.replace(/_/g, ' ')}, FY {a.fy} <small>({shortTable(L, a.doc_id)}, PDF p. {a.page})</small></li>)}</ul>{p.notes && p.notes.length ? <small>See note {p.notes.map((n) => NOTES.indexOf(n) + 1).join(', ')}.</small> : null}</td>
                <td>{STATUS[p.status] || p.status}{p.reported_status.filter((r) => r.implementation_pct_as_printed != null || r.remark_as_printed).map((r) => <span key={r.fy + r.page}><br /><small>FY {r.fy}: {r.implementation_pct_as_printed != null ? `${r.implementation_pct_as_printed}% implemented` : ''}{r.implementation_pct_as_printed != null && r.remark_as_printed ? '; ' : ''}{r.remark_as_printed || ''} (PDF p. {r.page})</small></span>)}</td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
        {REPORTED_DOCS.length ? <ul className="how" aria-label="Source tables for the table above">{REPORTED_DOCS.map((id) => <li key={id}><small>{docTitle(L, id)}.</small></li>)}</ul> : null}
        {NOTES.length ? <ol className="how" aria-label="Notes on printed figures">{NOTES.map((n) => <li key={n}>{n}</li>)}</ol> : null}
      </section>

      <section className="card" aria-labelledby="pr-planned">
        <h2 id="pr-planned">Flagship projects planned, 2023 to 2027</h2>
        <p className="lead">The flagship projects in the county integrated development plan (CIDP III). These are plans, not spending: whether each was funded or built is not yet recorded here.</p>
        <TableWrap label={`${m.name}: flagship projects planned`}>
          <table className="data">
            <caption className="sr-only">{m.name} County flagship projects in the county integrated development plan 2023-2027, with location, estimated cost, time frame, source of funds and lead agency as printed</caption>
            <thead><tr><th scope="col">Project, as printed</th><th scope="col">Location, as printed</th><th scope="col">Estimated cost, as printed</th><th scope="col">Time frame</th><th scope="col">Source of funds</th><th scope="col">Lead agency</th></tr></thead>
            <tbody>{L.planned.map((p) => (
              <tr key={p.id} id={p.id}>
                <th scope="row">{p.name}<br /><small>PDF p. {p.planned.page}</small></th>
                <td>{[...new Set(p.location_as_printed.map((x) => x.text))].join('; ') || <span className="muted">Not printed</span>}</td>
                <td><Reviewed b={p.plannedReview && p.plannedReview.key ? p.plannedReview : null}>{() => p.planned.estimated_cost_as_printed || <span className="muted">Not printed</span>}</Reviewed></td>
                <td>{p.planned.time_frame_as_printed || '–'}</td>
                <td>{p.planned.source_of_funds_as_printed || '–'}</td>
                <td>{p.planned.lead_agency_as_printed || '–'}</td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
        <p className="how">Cost column as headed in the plan: &ldquo;{L.planned[0] ? L.planned[0].planned.cost_column_header : ''}&rdquo;. Source: {L.planned[0] ? docTitle(L, L.planned[0].planned.doc_id) : ''}, {L.planned[0] ? L.planned[0].planned.table : ''}.</p>
      </section>

      <section className="card" aria-labelledby="pr-gaps">
        <h2 id="pr-gaps">Gaps</h2>
        <ul className="how">{L.gaps.map((g) => <li key={g}>{g}</li>)}</ul>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
