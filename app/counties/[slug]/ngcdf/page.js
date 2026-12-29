import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import { LineChart } from '../../../../components/Charts';
import { paramsFor } from '../../../../components/county/params';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('ngcdf');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/ngcdf/`, { title: `${m.name}: NG-CDF by constituency`, description: `National Government Constituencies Development Fund accounts for each constituency in ${m.name} County, year by year, from the Auditor-General's reports: transfers received, total receipts, total payments and the surplus or deficit, with both printings of each year side by side.` });
}

const yr = (p) => p.replace('FY ', '');
const ACCRUAL = [['accrual_transfers_from_board', 'Transfers from the Board'], ['accrual_total_revenue', 'Total revenue'], ['accrual_total_expenses', 'Total expenses'], ['accrual_surplus_deficit', 'Surplus or (deficit)']];
const ksh = (o) => o.value_as_printed;

// One printed value with its record key; a withheld or doubtful record says so instead of a number.
function Val({ o }) {
  if (o.review && o.review.hide) return <span data-obs={o.review.key} className="muted withheld">{o.review.label}</span>;
  if (o.status === 'doubtful') return <span data-obs={o.review.key} className="muted" title={o.note}>Doubtful as printed (&ldquo;{o.value_as_printed}&rdquo;)</span>;
  return <span data-obs={o.review.key}>{ksh(o)}</span>;
}

// A year's cell: the year's own report first; the next report's prior-year column below it, marked when it differs.
function Cell({ c }) {
  if (!c) return <td><span className="muted">No report</span></td>;
  const { cur, prior } = c;
  const differs = cur && prior && cur.value !== prior.value;
  return (
    <td className={differs ? 'differs' : undefined}>
      {cur ? <Val o={cur} /> : <span className="muted">No report for the year</span>}
      {prior ? <><br /><small>{cur ? (differs ? 'Next report differs: ' : 'Next report, same: ') : 'Next report only: '}<Val o={prior} /></small></> : null}
    </td>
  );
}

export default async function CountyNgcdf(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const n = cp.ngcdf(slug);
  const base = `/counties/${slug}/ngcdf/`;
  const P = n.periods;
  const anchor = (c) => `ng-${c.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  const paid = (c, p) => { const x = n.cell[`${c}|total_payments|${p}`]; const o = x && (x.cur || x.prior); return o && o.value != null && !(o.review && o.review.hide) ? o.value / 1e6 : null; };
  const accrualGaps = n.gaps.filter((g) => /accrual/i.test(g.item));
  const otherGaps = n.gaps.filter((g) => !/accrual/i.test(g.item));
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="NG-CDF by constituency" title="NG-CDF by constituency"
        sub={`The National Government Constituencies Development Fund (CDF before 2016) in each of ${m.name}'s ${n.constituencies.length} constituencies, ${P[0]} to ${P[P.length - 1]}, from the Auditor-General's report on each constituency's accounts. This is national money spent through constituency committees, not county government spending.`}
        path={base} shareText={`${m.name}: NG-CDF by constituency`} />
      <PageToc items={[['ng-read', 'How to read this page'], ['ng-trend', 'Payments by constituency'], ...n.constituencies.map((c) => [anchor(c), c]), ['ng-conf', 'Where two reports differ'], ['ng-accrual', 'Accrual statements from FY 2024/25'], ['ng-src', 'Reports read'], ['ng-gaps', 'Gaps']]} />

      <section className="card gold" aria-labelledby="ng-read">
        <h2 id="ng-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[n.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Each value is a cell of the Statement of Receipts and Payments, in Kenya shillings as printed, read from the page images of scanned reports. The audit opinion and findings are not coded here.</li>
          <li>Each report prints its own year and the year before. In the tables the year&rsquo;s own report comes first and the next report&rsquo;s figure for the same year sits below it. Where the two differ the cell is marked, and every such case is listed under <a href="#ng-conf">where two reports differ</a>. Nothing is averaged.</li>
          <li>A printed figure with malformed digits is shown as &ldquo;doubtful as printed&rdquo; with no value.</li>
          <li>Figures are for IEBC constituencies. They are not split across wards and not joined to KNBS sub-counties, which follow different boundaries; see <Link href={`/counties/${slug}/wards/`}>wards and constituencies</Link>.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="ng-trend">
        <h2 id="ng-trend">Payments by constituency</h2>
        <p className="lead">Total payments in each constituency by fiscal year, KSh million, from the year&rsquo;s own report (or, where none was found, the next report&rsquo;s prior-year column). A year with no report or a doubtful figure is a gap in the line. Every figure is in the tables below.</p>
        <LineChart labels={P.map(yr)} unit="" yFormat="int" naText="No figure"
          ariaLabel={`${m.name} NG-CDF total payments by constituency and fiscal year, KSh million, Auditor-General reports`}
          series={n.constituencies.map((c, i) => ({ name: c, color: (i % 6) + 1, values: P.map((p) => paid(c, p)) }))} />
        <p className="src">Source: Office of the Auditor-General, reports on each constituency&rsquo;s NG-CDF financial statements (Parliament of Kenya library copies); each report is listed under <a href="#ng-src">reports read</a>.</p>
      </section>

      {n.constituencies.map((c) => (
        <section className="card" aria-labelledby={anchor(c)} key={c}>
          <h2 id={anchor(c)}>{c}</h2>
          <TableWrap label={`${c} NG-CDF receipts and payments by fiscal year`}>
            <table className="data">
              <caption className="sr-only">{c} constituency NG-CDF Statement of Receipts and Payments by fiscal year, Kenya shillings as printed; where the next report prints the same year it is shown below</caption>
              <thead><tr><th scope="col">Line (KSh)</th>{P.map((p) => <th key={p} scope="col">{yr(p)}</th>)}</tr></thead>
              <tbody>{Object.entries(n.indicators).filter(([k]) => !k.startsWith('accrual_')).map(([k, v]) => (
                <tr key={k}><th scope="row">{v.label}</th>{P.map((p) => <Cell key={p} c={n.cell[`${c}|${k}|${p}`]} />)}</tr>
              ))}</tbody>
            </table>
          </TableWrap>
        </section>
      ))}

      <section className="card" aria-labelledby="ng-conf">
        <h2 id="ng-conf">Where two reports differ</h2>
        <p className="lead">{n.conflicts.length} lines where the year&rsquo;s own report and the next report print different figures for the same constituency and year. Both are shown; a later report may restate or reclassify.</p>
        <TableWrap label={`${m.name} NG-CDF: lines where two reports differ`}>
          <table className="data">
            <caption className="sr-only">NG-CDF lines where two Auditor-General reports print different figures for the same constituency, year and line, side by side</caption>
            <thead><tr><th scope="col">Constituency, year and line</th><th scope="col">Year&rsquo;s own report</th><th scope="col">Next report</th></tr></thead>
            <tbody>{n.conflicts.map((x) => { const cur = x.cells.find((o) => o.vintage === 'current year'); const prior = x.cells.find((o) => o.vintage !== 'current year'); return (
              <tr key={x.item}><th scope="row">{x.item}</th>
                {[cur, prior].map((o, i) => <td key={i}>{o ? <><Val o={o} /><br /><small data-dup="cite">{(n.src[o.source_id] || {}).fy} report, PDF p. {o.pdf_page}</small></> : <span className="muted">Not printed</span>}</td>)}</tr>
            ); })}</tbody>
          </table>
        </TableWrap>
      </section>

      <section className="card" aria-labelledby="ng-accrual">
        <h2 id="ng-accrual">Accrual statements from FY 2024/25</h2>
        <p className="lead">From FY 2024/25 the reports present accrual-basis statements (financial performance and cash flows) instead of a Statement of Receipts and Payments, with no prior-year column. Revenue and expenses are counted when earned or incurred, not when cash moves, so these figures are not comparable with receipts and payments. They are kept as a separate series and never joined to the cash-basis tables above.</p>
        {n.accrual.length ? (<>
          <TableWrap label={`${m.name} NG-CDF accrual-basis statements, ${n.accrualPeriods.join(', ')}`}>
            <table className="data">
              <caption className="sr-only">{m.name} NG-CDF accrual-basis Statement of Financial Performance by constituency, {n.accrualPeriods.join(', ')}, Kenya shillings as printed</caption>
              <thead><tr><th scope="col">Constituency</th>{ACCRUAL.map(([k, h]) => <th key={k} scope="col">{h}</th>)}</tr></thead>
              <tbody>{n.constituencies.map((c) => (
                <tr key={c}><th scope="row">{c}</th>{ACCRUAL.map(([k]) => { const o = n.accrual.find((x) => x.constituency === c && x.indicator === k); return <td key={k}>{o ? <Val o={o} /> : <span className="muted">Not printed</span>}</td>; })}</tr>
              ))}</tbody>
            </table>
          </TableWrap>
          <p className="src">Source: Office of the Auditor-General, FY 2024/25 reports, Statement of Financial Performance (IPSAS accrual basis); report and page for each constituency under <a href="#ng-src">reports read</a>. Kisumu East&rsquo;s column heading is printed as the template text &ldquo;Insert Current FY&rdquo;; the statement title gives the year.</p>
        </>) : (
          <ul className="how">{accrualGaps.map((g) => <li key={g.item}><b>{g.item}</b> ({g.status}): {g.reason}</li>)}</ul>
        )}
      </section>

      <section className="card" aria-labelledby="ng-src">
        <h2 id="ng-src">Reports read</h2>
        {n.reports.map((r) => (
          <details key={r.constituency}>
            <summary>{r.constituency}: {r.rows.length} reports</summary>
            <ul className="how">{r.rows.map((x) => <li key={x.source_id}><a href={x.url} rel="noopener">{x.fy}</a>, statement on PDF p. {x.statement_pdf_page}; <small data-dup="cite">{x.publisher}, {x.publication_date}</small></li>)}</ul>
          </details>
        ))}
      </section>

      <section className="card" aria-labelledby="ng-gaps">
        <h2 id="ng-gaps">Gaps</h2>
        <ul className="how">{otherGaps.map((g) => <li key={g.item}><b>{g.item}</b> ({g.status}): {g.reason}</li>)}</ul>
        <p className="how">County government spending by department is on <Link href={`/counties/${slug}/departments/`}>budget by department</Link>; audit opinions on the county are on <Link href={`/counties/${slug}/audits/`}>audit opinions</Link>.</p>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
