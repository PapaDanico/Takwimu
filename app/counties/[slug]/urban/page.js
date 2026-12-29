import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import { paramsFor } from '../../../../components/county/params';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('urban');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/urban/`, { title: `${m.name}: urban programmes (KISIP, KUSP)`, description: `The Kenya Urban Support Program (KUSP) and the Kenya Informal Settlements Improvement Projects (KISIP 1 and 2) in ${m.name} County, as World Bank project documents and the county's Annual Development Plans print them: money planned for the county, projects and their reported costs, and national programme figures kept apart. Nothing is split across wards.` });
}

const PROG = { KUSP: 'KUSP', KISIP1: 'KISIP 1', KISIP2: 'KISIP 2' };

// One printed value with its record key; a withheld or doubtful record says so instead of a value.
function Val({ o }) {
  if (o.review && o.review.hide) return <span data-obs={o.review.key} className="muted withheld">{o.review.label}</span>;
  if (o.status === 'doubtful') return <span data-obs={o.review.key} className="muted" title={o.note || ''}>Doubtful as printed (&ldquo;{o.value_as_printed}&rdquo;)</span>;
  return <span data-obs={o.review.key}>{o.value_as_printed}</span>;
}
const unitOf = (o) => (o.unit === 'percent' ? '' : o.unit);
const where = (o) => (o.ward ? <>{o.area}<br /><small>Ward as printed: {o.ward}</small></> : o.area);

export default async function CountyUrban(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const u = cp.urban(slug);
  const base = `/counties/${slug}/urban/`;
  const label = (k) => (u.indicators[k] ? u.indicators[k].label : k.replace(/_/g, ' '));
  const cite = (o) => { const s = u.src[o.source_id] || {}; return <small data-dup="cite">{s.url ? <a href={s.url} rel="noopener">{s.doc_type}</a> : s.doc_type}, PDF p. {o.pdf_page}{o.printed_page ? ` (printed p. ${o.printed_page})` : ''}{o.table ? `, ${o.table.split(':')[0]}` : ''}</small>; };
  const wardGap = u.gaps.find((g) => /ward/i.test(g.item));
  const otherGaps = u.gaps.filter((g) => g !== wardGap);
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Urban programmes" title="Urban programmes: KISIP and KUSP"
        sub={`The World Bank-financed Kenya Urban Support Program (KUSP) and Kenya Informal Settlements Improvement Projects (KISIP 1 and 2) in ${m.name} County, as the World Bank's project documents and the county's Annual Development Plans print them.`}
        path={base} shareText={`${m.name}: urban programmes KISIP and KUSP`} />
      <PageToc items={[['ur-read', 'How to read this page'], ['ur-county', 'Money planned for the county'], ['ur-local', 'Projects in the city and municipalities'], ['ur-national', `National programme figures (not ${m.name})`], ['ur-conf', 'Where two documents differ'], ['ur-gaps', 'Gaps'], ['ur-src', 'Documents read']]} />

      <section className="card gold" aria-labelledby="ur-read">
        <h2 id="ur-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[u.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Sources are World Bank project documents (appraisal and completion reports) and the county&rsquo;s Annual Development Plans only. News reports and self-reports are not used for any value. Contractor names are withheld.</li>
          <li>Each value is shown as the document prints it, with its unit, page and table. Planned, projected, actual and achieved figures are kept apart and never added together, and nothing is converted between currencies.</li>
          <li>Most World Bank figures are for the national programme across many counties. They are listed separately, marked &ldquo;not a {m.name} figure&rdquo;, and never used as a {m.name} value.</li>
          <li><b>Wards.</b> {wardGap ? wardGap.reason : 'No document read prints programme money by ward.'} Nothing on this page is apportioned to wards, settlements or municipalities.</li>
          <li>A malformed figure is shown as &ldquo;doubtful as printed&rdquo;, with no value.</li>
          <li>Controller of Budget receipts named KUSP or KISIP are on <Link href={`/counties/${slug}/grants/`}>grants and partners</Link> and are not repeated here.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="ur-county">
        <h2 id="ur-county">Money planned for the county</h2>
        <p className="lead">County-level figures: projected receipts and planned costs printed in each year&rsquo;s Annual Development Plan. These are plans, not money received.</p>
        <TableWrap label={`${m.name} urban programmes: county-level planned figures`}>
          <table className="data">
            <caption className="sr-only">{m.name} County figures for KUSP and KISIP as printed in Annual Development Plans: programme, item, period, value, unit, basis and source</caption>
            <thead><tr><th scope="col">Programme and item</th><th scope="col">Period</th><th scope="col">As printed</th><th scope="col">Unit and basis</th><th scope="col">Source</th></tr></thead>
            <tbody>{u.county.map((o) => (
              <tr key={o.id}><th scope="row">{PROG[o.programme] || o.programme}: {label(o.indicator)}{o.area !== `${m.name} County` ? <><br /><small>{o.area}</small></> : null}</th><td>{o.period}</td><td><Val o={o} /></td><td>{unitOf(o)} {o.basis}</td><td>{cite(o)}</td></tr>
            ))}</tbody>
          </table>
        </TableWrap>
      </section>

      <section className="card" aria-labelledby="ur-local">
        <h2 id="ur-local">Projects in the city and municipalities</h2>
        <p className="lead">Project-level figures by document, as printed. A project cost is the cost of that project, not an allocation to the area or ward where it sits.</p>
        {u.localBySource.map((g) => (
          <div key={g.source.source_id}>
            <h3 id={`ur-${g.source.source_id.toLowerCase()}`}>{g.source.title}</h3>
            <TableWrap label={`${g.source.title}: ${m.name} urban programme figures`}>
              <table className="data">
                <caption className="sr-only">{g.source.title}: project or item, location as printed, figure, value, unit, basis, period and page</caption>
                <thead><tr><th scope="col">Project or item</th><th scope="col">Location as printed</th><th scope="col">Figure</th><th scope="col">As printed</th><th scope="col">Unit and basis</th><th scope="col">Period and page</th></tr></thead>
                <tbody>{g.rows.map((o) => (
                  <tr key={o.id}><th scope="row">{PROG[o.programme] || o.programme}: {o.row}</th><td>{where(o)}</td><td>{label(o.indicator)}</td><td><Val o={o} /></td><td>{unitOf(o)} {o.basis}</td><td>{o.period}<br /><small data-dup="cite">PDF p. {o.pdf_page}{o.printed_page ? ` (printed p. ${o.printed_page})` : ''}</small></td></tr>
                ))}</tbody>
              </table>
            </TableWrap>
          </div>
        ))}
      </section>

      <section className="card" aria-labelledby="ur-national">
        <h2 id="ur-national">National programme figures (not {m.name})</h2>
        <p className="lead">These World Bank figures cover the whole programme across Kenya. They are context only: <span className="tag warn">Not a {m.name} figure</span> and they are not added to or compared with any figure above.</p>
        <TableWrap label="National programme figures (not county figures)">
          <table className="data">
            <caption className="sr-only">KUSP and KISIP figures printed for the national programme, not for {m.name}: item, area as printed, value, unit, basis, period and source</caption>
            <thead><tr><th scope="col">Programme and item</th><th scope="col">Area as printed</th><th scope="col">As printed</th><th scope="col">Unit and basis</th><th scope="col">Period and source</th></tr></thead>
            <tbody>{u.national.map((o) => (
              <tr key={o.id}><th scope="row">{PROG[o.programme] || o.programme}: {label(o.indicator)}</th><td>{o.area}</td><td><Val o={o} /></td><td>{unitOf(o)} {o.basis}</td><td>{o.period}<br />{cite(o)}</td></tr>
            ))}</tbody>
          </table>
        </TableWrap>
      </section>

      <section className="card" aria-labelledby="ur-conf">
        <h2 id="ur-conf">Where two documents differ</h2>
        <p className="lead">{u.conflicts.length} items where two documents print different figures for the same thing. Both are shown, and neither is chosen or averaged.</p>
        <ol className="ds-list">{u.conflicts.map((x) => (
          <li key={x.item} className="ds">
            <h3>{x.item}</h3>
            <ul className="plain">{x.cells.map((o) => <li key={o.id}><Val o={o} /> {unitOf(o)} ({label(o.indicator)}, {o.basis}, {o.period}); {cite(o)}</li>)}</ul>
            {x.note ? <p className="how">{x.note}</p> : null}
          </li>
        ))}</ol>
      </section>

      <section className="card" aria-labelledby="ur-gaps">
        <h2 id="ur-gaps">Gaps</h2>
        <ul className="how">{otherGaps.map((g) => <li key={g.item}><b>{g.item}</b> ({g.status}): {g.reason}</li>)}</ul>
      </section>

      <section className="card" aria-labelledby="ur-src">
        <h2 id="ur-src">Documents read</h2>
        <ul className="how">{u.sources.map((x) => <li key={x.source_id}>{x.url ? <a href={x.url} rel="noopener">{x.title}</a> : x.title}; <small data-dup="cite">{x.publisher}, {x.publication_date}; {x.doc_type}{x.wb_project_id ? `, ${x.wb_project_id}` : ''}</small></li>)}</ul>
        <p className="how">Every document with its hash is also on the <Link href={`/counties/${slug}/sources/`}>{m.name} sources</Link> page. County spending by department is on <Link href={`/counties/${slug}/departments/`}>budget by department</Link>.</p>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
