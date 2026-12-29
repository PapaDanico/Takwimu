import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import CountyCite from '../../../../components/county/Cite';
import { paramsFor } from '../../../../components/county/params';
import { fmtNum } from '../../../../lib/format';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('grants');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/grants/`, { title: `${m.name}: grants and partners`, description: `${m.name} County conditional grants and additional allocations from the national government and development partners, by year, as the Controller of Budget prints them: budget, receipts and the share received, with funders named only where the printed grant name names them.` });
}

const HEAD = { cara_allocation: 'Allocation in the County Allocation of Revenue Act (KSh)', budget: 'Budget (KSh)', receipts: 'Received (KSh)', receipts_pct: 'Share received, % as printed' };
const fid = (fy) => `fy-${fy.replace('/', '-')}`;

function Cell({ k, c }) {
  if (c.status === 'dash') return <td><span className="muted" title="Printed as a dash">&ndash;</span></td>;
  if (c.value == null) return <td><span className="muted">{c.status === 'not in source' ? 'Not printed this year' : 'Not printed'}</span></td>;
  if (c.review && c.review.hide) return <td><span className="muted withheld">{c.review.label}</span></td>;
  return <td data-obs={c.key}>{fmtNum(c.value)}{k === 'receipts_pct' ? '%' : ''}</td>;
}

export default async function CountyGrants(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const g = cp.grants(slug);
  const base = `/counties/${slug}/grants/`;
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Grants and partners" title="Grants and partners"
        sub={`Money ${m.name} County received for set purposes on top of its equitable share: conditional grants from the national government and loans and grants from development partners, by year, as the Controller of Budget prints them.`}
        path={base} shareText={`${m.name}: grants and partners`} />
      <PageToc items={[['gr-read', 'How to read this page'], ...g.tables.map((t) => [fid(t.fy), `FY ${t.fy}`]), ['gr-gaps', 'Gaps']]} />

      <section className="card gold" aria-labelledby="gr-read">
        <h2 id="gr-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[g.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Each table is one year&rsquo;s grant table from the Controller of Budget&rsquo;s annual county report, row by row as printed and read from the page image. Grant names change between years and are kept as printed; a grant is not followed across years.</li>
          <li>A funder is named only where the printed grant name names it ({g.named} of {g.total} rows). Where the table does not say who finances a programme, no funder is given, even if it is known to be externally financed.</li>
          <li>A dash printed in the report stays a dash, never zero. The totals are the report&rsquo;s own; where the rows do not add up to the printed total, both are shown.</li>
          <li>These grants are part of the county&rsquo;s revenue on the <Link href={`/counties/${slug}/ledger/`}>fiscal reconciliation</Link> page; the departments that spend them are on <Link href={`/counties/${slug}/departments/`}>budget by department</Link>.</li>
        </ul>
      </section>

      {g.tables.map((t) => (
        <section className="card" key={t.fy} aria-labelledby={fid(t.fy)}>
          <h2 id={fid(t.fy)}>FY {t.fy}</h2>
          <p className="how"><CountyCite title={t.src_title} url={t.src_url ? `${t.src_url}#page=${t.pdf_page}` : null} published={t.published} period={`FY ${t.fy}`} unit="KSh; share received in per cent as printed" confidence={t.confidence} pdf={t.pdf_page} printed={t.printed_page} table={t.table} read="page image" /></p>
          <TableWrap label={`${m.name}: conditional grants, FY ${t.fy}`}>
            <table className="data">
              <caption className="sr-only">{m.name} County conditional grants and additional allocations, FY {t.fy}, as printed by the Controller of Budget, with the funder where the grant name names one</caption>
              <thead><tr><th scope="col">Grant, as printed</th><th scope="col">Funder named in the table</th>{t.cols.map((k) => <th scope="col" key={k}>{HEAD[k]}</th>)}</tr></thead>
              <tbody>
                {t.rows.map((r) => (
                  <tr key={r.id} className={r.is_total ? 'total' : undefined}>
                    <th scope="row">{r.is_total ? <b>{r.grant}</b> : r.grant}</th>
                    <td>{r.funder || <span className="muted">Not named</span>}</td>
                    {t.cols.map((k) => <Cell key={k} k={k} c={r.cells[k]} />)}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          {t.notes.length || t.checks.some((c) => !c.agrees) ? (
            <ul className="how" aria-label={`Notes on FY ${t.fy}`}>
              {t.notes.map((n) => <li key={n}>{n}</li>)}
              {t.checks.filter((c) => !c.agrees).map((c) => <li key={c.check}><b>The rows do not add up to the printed total.</b> {c.check.replace(/^sum of grants, /, 'Sum of the listed grants, ')}: {fmtNum(c.computed)} against {fmtNum(c.printed)} printed. Both are shown as printed; the difference is not assigned to any grant.</li>)}
            </ul>
          ) : null}
        </section>
      ))}

      <section className="card" aria-labelledby="gr-gaps">
        <h2 id="gr-gaps">Gaps</h2>
        <ul className="how">{g.gaps.map((x) => <li key={x.item}><b>{x.item}</b> ({x.status}): {x.reason}</li>)}</ul>
        <p className="how">Checks: {g.tables.reduce((a, t) => a + t.checks.length, 0)} sums and shares recomputed from the printed amounts; {g.tables.reduce((a, t) => a + t.checks.filter((c) => !c.agrees).length, 0)} do not agree and are noted under their year.</p>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
