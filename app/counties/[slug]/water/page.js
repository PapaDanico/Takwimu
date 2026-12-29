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
export const generateStaticParams = () => paramsFor('water');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/water/`, { title: `${m.name}: water utility`, description: `${m.name} County's water utility year by year, as the Water Services Regulatory Board's IMPACT reports print it: water quality, non-revenue water, coverage, hours of supply, staff productivity, revenue collection, cost coverage, metering, score and rank.` });
}

// Percentage indicators charted together (same unit); every indicator is in the table.
const CHARTED = [['water_coverage', 'Coverage'], ['nrw', 'Non-revenue water'], ['collection_efficiency', 'Collection'], ['metering_ratio', 'Metering']];
const fmtCell = (o) => (o.unit === '%' ? `${fmtNum(o.value)}%` : fmtNum(o.value));

function Cell({ o }) {
  if (!o) return <td><span className="muted">Not printed</span></td>;
  const hidden = [o.review, o.also].find((b) => b && b.hide);
  // A cell that is also a record of the indicators file carries both keys (inner span), and is withheld if either is.
  const inner = (x) => (o.also ? <span data-obs={o.also.key}>{x}</span> : x);
  if (hidden) return <td data-obs={o.review.key}>{inner(<span className="muted withheld">{hidden.label}</span>)}</td>;
  return <td data-obs={o.review.key}>{inner(o.value == null ? <span className="muted">Not printed</span> : fmtCell(o))}</td>;
}

export default async function CountyWater(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const w = cp.water(slug);
  const base = `/counties/${slug}/water/`;
  const yr = (p) => p.replace('FY ', '');
  const latest = w.periods[w.periods.length - 1];
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Water utility" title="Water utility"
        sub={`The county water utility (${w.meta.utility.split(',')[0]}), FY ${yr(w.periods[0])} to FY ${yr(latest)}, as the Water Services Regulatory Board (WASREB) prints it in its annual IMPACT report: one row per indicator, one column per edition.`}
        path={base} shareText={`${m.name}: water utility performance`} />
      <PageToc items={[['wa-read', 'How to read this page'], ['wa-trend', 'Coverage, losses and collection'], ['wa-all', 'Every indicator by year'], ['wa-src', 'Editions read'], ['wa-gaps', 'Gaps']]} />

      <section className="card gold" aria-labelledby="wa-read">
        <h2 id="wa-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[w.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Each value is the utility&rsquo;s cell in the overall ranking table of one WASREB IMPACT edition, as printed and read from the rendered page. Column order and some headings differ between editions; each value keeps the column it was read from. No value is carried from one year to another.</li>
          <li>Ranks compare the utility with other publicly owned utilities in the same edition; the size category and the number of utilities change between editions, so ranks are not compared across years here.</li>
          <li>The scoring regime changed between editions, so a total score is read against its own edition only. Non-revenue water is water produced but not billed: lower is better.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="wa-trend">
        <h2 id="wa-trend">Coverage, losses and collection</h2>
        <p className="lead">Water coverage, non-revenue water, revenue collection efficiency and metering ratio, each printed in per cent, by fiscal year. A year with no printed value is a gap in the line.</p>
        <LineChart labels={w.periods.map(yr)} unit="%" yFormat="int" naText="Not printed"
          ariaLabel={`${m.name} water utility: coverage, non-revenue water, collection efficiency and metering ratio by fiscal year, per cent, WASREB IMPACT`}
          series={CHARTED.map(([k, name], i) => ({ name, color: i + 1, values: w.periods.map((p) => { const o = w.cell[`${k}|${p}`]; return o && !(o.review && o.review.hide) ? o.value : null; }) }))} />
        <p className="src">Source: WASREB IMPACT reports {w.byPeriod[w.periods[0]].edition} to {w.byPeriod[latest].edition}, the utility&rsquo;s row in each overall ranking table; each edition, table and page under <a href="#wa-src">editions read</a>.</p>
      </section>

      <section className="card" aria-labelledby="wa-all">
        <h2 id="wa-all">Every indicator by year</h2>
        <TableWrap label={`${m.name} water utility: every indicator by fiscal year`}>
          <table className="data">
            <caption className="sr-only">{m.name} water utility key performance indicators by fiscal year, as printed in the WASREB IMPACT editions</caption>
            <thead><tr><th scope="col">Indicator (unit)</th>{w.periods.map((p) => <th key={p} scope="col">{yr(p)}</th>)}</tr></thead>
            <tbody>
              {w.indicators.map((ind) => (
                <tr key={ind.key}><th scope="row">{ind.label} <small>({ind.unit})</small></th>{w.periods.map((p) => <Cell key={p} o={w.cell[`${ind.key}|${p}`]} />)}</tr>
              ))}
              <tr><th scope="row">Size category, as printed</th>{w.periods.map((p) => <td key={p}><small>{(w.byPeriod[p] && w.byPeriod[p].category) || '–'}</small></td>)}</tr>
            </tbody>
          </table>
        </TableWrap>
      </section>

      <section className="card" aria-labelledby="wa-src">
        <h2 id="wa-src">Editions read</h2>
        <TableWrap label={`${m.name} water utility: WASREB editions read`}>
          <table className="data">
            <caption className="sr-only">WASREB IMPACT editions read for the {m.name} water utility, with the year covered, table, page, reading method and confidence</caption>
            <thead><tr><th scope="col">Edition</th><th scope="col">Year covered</th><th scope="col">Table and page</th><th scope="col">How read</th></tr></thead>
            <tbody>{w.periods.map((p) => { const o = w.byPeriod[p]; const s = w.src[o.source_id] || {}; return (
              <tr key={p}><th scope="row"><a href={s.url} rel="noopener">{s.title || o.source_id}</a><br /><small>{s.publisher}; {s.publication_date || 'date not stated'}</small></th><td>{p}</td><td data-dup="cite"><small>{o.table}, PDF p. {o.pdf_page}</small></td><td><small>{o.read_method}; confidence {o.confidence} of 5</small></td></tr>
            ); })}</tbody>
          </table>
        </TableWrap>
      </section>

      <section className="card" aria-labelledby="wa-gaps">
        <h2 id="wa-gaps">Gaps</h2>
        <ul className="how">{w.gaps.map((g) => <li key={g.item}><b>{g.item}</b> ({g.status}): {g.reason}</li>)}</ul>
        <p className="how">Audit opinions on the utility are on <Link href={`/counties/${slug}/audits/`}>audit opinions</Link>; piped water connections by sub-county on <Link href={`/counties/${slug}/environment/`}>water and environment</Link>.</p>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
