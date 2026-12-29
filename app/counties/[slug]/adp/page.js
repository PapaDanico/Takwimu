import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import { LineChart } from '../../../../components/Charts';
import { paramsFor } from '../../../../components/county/params';
import { fmtNum } from '../../../../lib/format';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('adp');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  const a = cp.adp(params.slug);
  return pageMeta(`/counties/${params.slug}/adp/`, { title: `${m.name}: development plans (ADP)`, description: `What ${m.name} County's Annual Development Plans proposed to spend, ${a.years[0]} to ${a.years[a.years.length - 1]}: each plan's proposed budget by sector as printed, and the county totals beside the Controller of Budget's approved budget and expenditure for the same year.` });
}

const m1 = (v) => fmtNum(v, { dp: 1 });
const yr = (fy) => fy.replace('FY ', '');

// One printed ADP value with its record key; a withheld record says so instead of a value.
function Val({ o }) {
  if (!o) return <span className="muted">Not printed</span>;
  if (o.review && o.review.hide) return <span data-obs={o.review.key} className="muted withheld">{o.review.label}</span>;
  return <span data-obs={o.review.key}>{o.value_as_printed}</span>;
}
// A CoB total as the comparison computes it (recurrent + development as printed, added); withheld with its record.
const Cob = ({ c }) => (!c ? <span className="muted">Not held</span> : c.withheld ? <span className="muted withheld">Withheld after editorial review</span> : <>{m1(c.cob_value)}</>);
const Diff = ({ c }) => (!c || c.withheld ? '' : <>{c.difference > 0 ? '+' : ''}{m1(c.difference)}</>);

export default async function CountyAdp(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const a = cp.adp(slug);
  const base = `/counties/${slug}/adp/`;
  const C = a.comparisons;
  const sectorGap = a.gaps.find((g) => /department/i.test(g.item));
  const wardGap = a.gaps.find((g) => /ward/i.test(g.item));
  const otherGaps = a.gaps.filter((g) => g !== sectorGap && g !== wardGap);
  const cobVal = (c) => (c && !c.withheld ? c.cob_value : null);
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Development plans" title="Development plans (ADP)"
        sub={`What ${m.name} County's Annual Development Plans proposed to spend each year, ${a.years[0]} to ${a.years[a.years.length - 1]}, by sector as printed, and how the plans' county totals compare with the budget the county later approved and the money it spent.`}
        path={base} shareText={`${m.name}: development plans against budget and spending`} />
      <PageToc items={[['adp-read', 'How to read this page'], ['adp-county', 'Planned, budgeted and spent: county totals'], ['adp-sectors', 'Proposed budget by sector'], ['adp-gaps', 'Gaps'], ['adp-src', 'Plans read']]} />

      <section className="card gold" aria-labelledby="adp-read">
        <h2 id="adp-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[a.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>An Annual Development Plan sets out what the county proposes to spend in the coming year. It is a plan, prepared before the budget, not money approved or spent.</li>
          <li>Sector amounts are shown as each plan prints them. Amounts printed in billions or shillings are given in KSh million, and the original is kept. Where a plan&rsquo;s sectors do not add up to its printed total, the note says so; no figure is corrected.</li>
          <li><b>Sectors are not departments.</b> {sectorGap ? sectorGap.reason : ''} Planned against actual is therefore compared for county totals only. Budgets and spending by department are on <Link href={`/counties/${slug}/departments/`}>budget by department</Link>; every source&rsquo;s fiscal totals are on <Link href={`/counties/${slug}/ledger/`}>fiscal reconciliation</Link>; individual projects are on <Link href={`/counties/${slug}/projects/`}>projects</Link>.</li>
          <li><b>Wards.</b> {wardGap ? wardGap.reason : 'No ward figures are coded.'}</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="adp-county">
        <h2 id="adp-county">Planned, budgeted and spent: county totals</h2>
        <p className="lead">Each plan&rsquo;s printed county total beside the Controller of Budget&rsquo;s figures for the same year: the approved budget and the expenditure, each recurrent plus development as printed and added here (a Takwimu calculation). KSh million. A difference is planning against budgeting or spending, not an error in either document.</p>
        <LineChart labels={C.map((c) => yr(c.fy))} unit="KSh million" yFormat="int" naText="Not held"
          ariaLabel={`${m.name} County: Annual Development Plan proposed total against the Controller of Budget approved budget and expenditure, by fiscal year, KSh million`}
          source="County Annual Development Plans (proposed budget by sector, total row); Controller of Budget county budget implementation reports (budget performance by department, total row)"
          series={[
            { name: 'Plan (ADP) total', color: 1, values: C.map((c) => (c.adp && !(c.adp.review && c.adp.review.hide) ? c.adp.value : null)) },
            { name: 'Approved budget (CoB)', color: 2, values: C.map((c) => cobVal(c.budget)) },
            { name: 'Expenditure (CoB)', color: 3, values: C.map((c) => cobVal(c.spent)) },
          ]} />
        <TableWrap label={`${m.name}: plan totals against CoB budget and expenditure`}>
          <table className="data" id="adp-compare">
            <caption className="sr-only">{m.name} County Annual Development Plan total by fiscal year, as printed, beside the Controller of Budget approved budget and expenditure (recurrent plus development, added), KSh million, with the differences</caption>
            <thead><tr><th scope="col">Fiscal year</th><th scope="col">Plan total, as printed</th><th scope="col" className="num">Approved budget (CoB)</th><th scope="col" className="num">Budget minus plan</th><th scope="col" className="num">Expenditure (CoB)</th><th scope="col" className="num">Spent minus plan</th></tr></thead>
            <tbody>{C.map((c) => (
              <tr key={c.fy}><th scope="row">{c.fy}</th><td><Val o={c.adp} />{c.adp && c.adp.note ? <><br /><small>{c.adp.note}</small></> : null}</td><td className="num"><Cob c={c.budget} /></td><td className="num"><Diff c={c.budget} /></td><td className="num"><Cob c={c.spent} /></td><td className="num"><Diff c={c.spent} /></td></tr>
            ))}</tbody>
          </table>
        </TableWrap>
        <p className="src">CoB figures are the total row of the Controller of Budget&rsquo;s budget performance by department for each year, with the table and page on <Link href={`/counties/${slug}/departments/`}>budget by department</Link>.</p>
      </section>

      <section className="card" aria-labelledby="adp-sectors">
        <h2 id="adp-sectors">Proposed budget by sector</h2>
        <p className="lead">Each plan&rsquo;s sectoral resource requirements, as printed. Sector names change between plans and are kept as each plan prints them.</p>
        {a.plans.map((p) => (
          <details key={p.fy} className="fold-table" open={p.fy === a.years[a.years.length - 1]}>
            <summary>{p.fy} plan: {p.rows.length} sectors{p.total ? `, total ${p.total.value_as_printed}` : ''}</summary>
            <TableWrap label={`${m.name} ADP ${p.fy}: proposed budget by sector`}>
              <table className="data">
                <caption className="sr-only">{m.name} Annual Development Plan {p.fy}: proposed budget by sector as printed, with the share printed and the page</caption>
                <thead><tr><th scope="col">Sector, as printed</th><th scope="col">Amount, as printed</th><th scope="col" className="num">KSh million</th><th scope="col">Share printed</th></tr></thead>
                <tbody>{[...p.rows, ...(p.total ? [p.total] : [])].map((o) => (
                  <tr key={o.id} className={o.is_total ? 'total' : undefined}><th scope="row">{o.is_total ? <b>{o.sector}</b> : o.sector}{o.note ? <><br /><small>{o.note}</small></> : null}</th><td><Val o={o} /></td><td className="num">{o.review && o.review.hide ? '' : m1(o.value)}</td><td>{o.pct_as_printed || ''}</td></tr>
                ))}</tbody>
              </table>
            </TableWrap>
            <p className="src">{p.source ? <a href={p.source.url} rel="noopener">{p.source.title}</a> : 'Annual Development Plan'}{p.total ? <>, {p.total.table}, PDF p. {p.total.pdf_page}{p.total.printed_page ? ` (printed p. ${p.total.printed_page})` : ''}</> : null}.</p>
          </details>
        ))}
      </section>

      <section className="card" aria-labelledby="adp-gaps">
        <h2 id="adp-gaps">Gaps</h2>
        <ul className="how">{otherGaps.map((g) => <li key={g.item}><b>{g.item}</b> ({g.status}): {g.reason}</li>)}</ul>
      </section>

      <section className="card" aria-labelledby="adp-src">
        <h2 id="adp-src">Plans read</h2>
        <ul className="how">{a.sources.map((x) => <li key={x.source_id}><a href={x.url} rel="noopener">{x.title}</a>; <small data-dup="cite">{x.publisher}, {x.plan_fy}</small></li>)}</ul>
        <p className="how">Every document with its hash is on the <Link href={`/counties/${slug}/sources/`}>{m.name} sources</Link> page.</p>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
