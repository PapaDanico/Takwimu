import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import { ColumnChart } from '../../../../components/Charts';
import { paramsFor } from '../../../../components/county/params';
import { fmtNum } from '../../../../lib/format';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('transport');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/transport/`, { title: `${m.name}: roads and transport`, description: `${m.name} County's roads as KNBS prints them: rural (Class C) roads by surface, the Roads 2000 programme, major road works in progress, road length by class, sub-county and agency, and public service vehicles, with each source edition side by side.` });
}

const fmt = (o) => (o.unit === '%' ? `${fmtNum(o.value)}%` : fmtNum(o.value));
const ok = (o) => o && !(o.review && o.review.hide) && o.value != null;

function Cell({ o }) {
  if (!o) return <td><span className="muted">Not printed</span></td>;
  if (o.review && o.review.hide) return <td data-obs={o.review.key}><span className="muted withheld">{o.review.label}</span></td>;
  return <td data-obs={o.review.key}>{o.value == null ? <span className="muted">Not printed</span> : fmt(o)}{o.provisional ? <sup title="Provisional in the source">*</sup> : null}</td>;
}

const ES = (e) => `ES ${e}`;

export default async function CountyTransport(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const t = cp.transport(slug);
  const base = `/counties/${slug}/transport/`;
  const C = t.classC;
  const R = t.r2000;
  const rCols = R.years.flatMap((y) => R.editions.filter((e) => R.cell[`r2000_length_at_start_km|${y}|${e}`]).map((e) => [y, e]));
  const overlap = R.years.filter((y) => rCols.filter(([yy]) => yy === y).length > 1);
  const rKeys = Object.keys(t.indicators).filter((k) => k.startsWith('r2000_'));
  const agree = (y) => rKeys.every((k) => { const v = rCols.filter(([yy]) => yy === y).map(([, e]) => R.cell[`${k}|${y}|${e}`]).map((o) => (o ? o.value : null)); return v.every((x) => x === v[0]); });
  const pKeys = ['project_length_km', 'project_completion_pct', 'project_cost_ksh_m'];
  const agencies = [...new Set(t.agencyRows.map((r) => r.agency))];
  const aYears = [...new Set(t.agencyRows.map((r) => r.period))];
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Roads and transport" title="Roads and transport"
        sub={`Roads in ${m.name} County as the Kenya National Bureau of Statistics prints them: the county's rows in the Economic Survey road tables (editions 2024 to 2026) and the road tables of the county Statistical Abstract 2024. Each value keeps its edition, table and page.`}
        path={base} shareText={`${m.name}: roads and transport`} />
      <PageToc items={[['tr-read', 'How to read this page'], ['tr-classc', 'Rural (Class C) roads'], ['tr-r2000', 'Roads 2000 programme'], ['tr-works', 'Major road works'], ['tr-class', 'Road length by class and sub-county'], ['tr-agency', 'Road length by agency'], ['tr-psv', 'Public service vehicles'], ['tr-conf', 'Measures that differ'], ['tr-src', 'Tables read'], ['tr-gaps', 'Gaps']]} />

      <section className="card gold" aria-labelledby="tr-read">
        <h2 id="tr-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[t.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Each value is one printed cell, read from the PDF text layer and checked against the rendered page. A value marked <sup>*</sup> is provisional in the source. Nothing is averaged, summed or carried from one year to another.</li>
          <li>Where two Economic Survey editions print the same year, both values are shown side by side and the page says whether they agree.</li>
          <li>The agencies measure roads differently: Kenya Rural Roads Authority (KeRRA) Class C roads, the Statistical Abstract&rsquo;s road classes, and lengths &ldquo;covered&rdquo; by each agency are separate measures. Where they print different lengths for the same year they are listed under <a href="#tr-conf">measures that differ</a>.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="tr-classc">
        <h2 id="tr-classc">Rural (Class C) roads</h2>
        <p className="lead">KeRRA Class C roads in the county by surface, kilometres, {C.years[0]} to {C.years[C.years.length - 1]} (Economic Survey 2026, Table 11.9). The 2025 rise in unpaved length comes mainly from the 2025 Road Inventory and Condition Surveys, which mapped roads not mapped before; the Survey says it is not new construction in the year.</p>
        <ColumnChart labels={C.years} unit=" km" yFormat="int" naText="Not printed"
          ariaLabel={`${m.name} Class C rural roads, paved and unpaved, kilometres, ${C.years.join(', ')}, Economic Survey 2026`}
          series={[['class_c_paved_km', 'Paved'], ['class_c_unpaved_km', 'Unpaved']].map(([k, name], i) => ({ name, color: i + 1, values: C.years.map((y) => { const o = C.cell[`${k}|${y}`]; return ok(o) ? o.value : null; }) }))} />
        <TableWrap label={`${m.name} Class C rural roads by surface and year`}>
          <table className="data">
            <caption className="sr-only">{m.name} Class C rural roads by surface, kilometres, as printed in Economic Survey 2026 Table 11.9</caption>
            <thead><tr><th scope="col">Surface (km)</th>{C.years.map((y) => <th key={y} scope="col">{y}</th>)}</tr></thead>
            <tbody>{['class_c_paved_km', 'class_c_unpaved_km', 'class_c_total_km'].map((k) => (
              <tr key={k}><th scope="row">{t.indicators[k].label.replace('Class C (rural) roads, ', '')}</th>{C.years.map((y) => <Cell key={y} o={C.cell[`${k}|${y}`]} />)}</tr>
            ))}</tbody>
          </table>
        </TableWrap>
        <p className="src">Source: KNBS Economic Survey 2026, Table 11.9 (data from KeRRA); footnote: some roads move to a higher class after upgrading to bitumen.</p>
      </section>

      <section className="card" aria-labelledby="tr-r2000">
        <h2 id="tr-r2000">Roads 2000 programme</h2>
        <p className="lead">The labour-based Roads 2000 programme in the county, as printed in two Economic Survey editions. {overlap.length ? `${overlap.join(' and ')} ${overlap.length > 1 ? 'are' : 'is'} printed in both; ${overlap.every(agree) ? 'the two editions print the same values' : `the editions differ for ${overlap.filter((y) => !agree(y)).join(' and ')}`}, shown side by side.` : ''} The estimated cost is for the whole project to completion, not spending in the year.</p>
        <TableWrap label={`${m.name} Roads 2000 programme by year and edition`}>
          <table className="data">
            <caption className="sr-only">{m.name} Roads 2000 programme by year, each column one Economic Survey edition</caption>
            <thead><tr><th scope="col">Measure (unit)</th>{rCols.map(([y, e]) => <th key={`${y}${e}`} scope="col">{y}<br /><small>{ES(e)}</small></th>)}</tr></thead>
            <tbody>{rKeys.map((k) => (
              <tr key={k}><th scope="row">{t.indicators[k].label.replace('Roads 2000 programme: ', '')} <small>({t.indicators[k].unit})</small></th>{rCols.map(([y, e]) => <Cell key={`${y}${e}`} o={R.cell[`${k}|${y}|${e}`]} />)}</tr>
            ))}</tbody>
          </table>
        </TableWrap>
        <p className="src">Source: KNBS Economic Survey 2024 and 2025, Roads 2000 tables (data from KeRRA). A dash printed for additional length is held as 0.</p>
      </section>

      <section className="card" aria-labelledby="tr-works">
        <h2 id="tr-works">Major road works</h2>
        <p className="lead">Road works in progress whose named ends both lie in the county, as at December of each year (Economic Survey, Selected Major Road Works in Progress). Contractors are not printed and not shown. Projects that cross into other counties are listed as gaps.</p>
        <TableWrap label={`${m.name} major road works by edition`}>
          <table className="data">
            <caption className="sr-only">{m.name} major road works in progress: length, completion and estimated cost as printed in each Economic Survey edition</caption>
            <thead><tr><th scope="col">Project</th><th scope="col">As at</th><th scope="col">Length (km)</th><th scope="col">Completion</th><th scope="col">Estimated cost (KSh million)</th></tr></thead>
            <tbody>{t.projects.flatMap((p) => p.editions.map((e, i) => (
              <tr key={`${p.name}${e.edition}`}>{i === 0 ? <th scope="row" rowSpan={p.editions.length}>{p.name}</th> : null}<td>{e.as_at || <span className="muted">Not printed ({ES(e.edition)})</span>}<br /><small>{ES(e.edition)}</small></td>{pKeys.map((k) => (e.as_at ? <Cell key={k} o={e.cell[k]} /> : <td key={k}><span className="muted">Not printed</span></td>))}</tr>
            )))}</tbody>
          </table>
        </TableWrap>
        <p className="src">Source: KNBS Economic Survey 2024, 2025 and 2026, Selected Major Road Works in Progress (data from the State Department for Roads). County budget projects are on <Link href={`/counties/${slug}/projects/`}>projects</Link>.</p>
      </section>

      <section className="card" aria-labelledby="tr-class">
        <h2 id="tr-class">Road length by class and sub-county, {t.network.period}</h2>
        <p className="lead">Kilometres by road class and KNBS sub-county, as printed in the Statistical Abstract (data from KURA, KeRRA and KeNHA). Three rows are all printed &ldquo;Urban Roads&rdquo; with no agency and are kept apart by row. Where printed totals do not equal their parts, the row says so. An empty cell was printed blank.</p>
        <TableWrap label={`${m.name} road length by class and sub-county, ${t.network.period}`}>
          <table className="data">
            <caption className="sr-only">{m.name} road length by class and sub-county, kilometres, Statistical Abstract 2024 Table 2.5.1</caption>
            <thead><tr><th scope="col">Class (surface)</th>{t.network.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>{t.network.rows.map((r) => (
              <tr key={r.i}><th scope="row">{r.label}{r.surface ? <small> ({r.surface})</small> : null}{r.note ? <><br /><small className="muted">{r.note}</small></> : null}</th>{t.network.cols.map((c) => (r.cell[c] ? <Cell key={c} o={r.cell[c]} /> : <td key={c} />))}</tr>
            ))}</tbody>
          </table>
        </TableWrap>
        <p className="src">Source: Kisumu County Statistical Abstract 2024, Table 2.5.1. Sub-counties are KNBS sub-counties (including Kadibo), not IEBC constituencies; see <Link href={`/counties/${slug}/wards/`}>wards and constituencies</Link>.</p>
      </section>

      <section className="card" aria-labelledby="tr-agency">
        <h2 id="tr-agency">Road length by agency, {aYears[0]} to {aYears[aYears.length - 1]}</h2>
        <p className="lead">Kilometres of road &ldquo;covered&rdquo; by each national road agency, by surface (Statistical Abstract Table 2.5.3). The Abstract does not define &ldquo;covered&rdquo;. Cells printed &ldquo;..&rdquo; are not shown and are listed as gaps.</p>
        <TableWrap label={`${m.name} road length covered by agency and surface`}>
          <table className="data">
            <caption className="sr-only">{m.name} road length covered by agency, surface and year, kilometres, Statistical Abstract 2024 Table 2.5.3</caption>
            <thead><tr><th scope="col">Year</th><th scope="col">Agency</th><th scope="col">Earth</th><th scope="col">Gravel</th><th scope="col">Bitumen</th><th scope="col">Total</th></tr></thead>
            <tbody>{aYears.flatMap((y) => agencies.map((a) => { const r = t.agencyRows.find((x) => x.period === y && x.agency === a); return r ? (
              <tr key={`${y}${a}`}><th scope="row">{y}</th><td>{a}</td>{['earth', 'gravel', 'bitumen', 'total'].map((k) => <Cell key={k} o={r.cell[k]} />)}</tr>
            ) : null; }))}</tbody>
          </table>
        </TableWrap>
        <p className="src">Source: Kisumu County Statistical Abstract 2024, Table 2.5.3. KeNHA: Kenya National Highways Authority; KURA: Kenya Urban Roads Authority; KeRRA: Kenya Rural Roads Authority.</p>
      </section>

      <section className="card" aria-labelledby="tr-psv">
        <h2 id="tr-psv">Public service vehicles, 2023</h2>
        <TableWrap label={`${m.name} public service vehicles by category, 2023`}>
          <table className="data">
            <caption className="sr-only">{m.name} public service vehicles by category, 2023, Statistical Abstract 2024 Table 2.5.4</caption>
            <thead><tr><th scope="col">Category</th><th scope="col">Number, 2023</th></tr></thead>
            <tbody>{t.psv.map((o) => <tr key={o.id}><th scope="row">{o.category || o.row}</th><Cell o={o} /></tr>)}</tbody>
          </table>
        </TableWrap>
        <p className="src">Source: Kisumu County Statistical Abstract 2024, Table 2.5.4 (county Department of Infrastructure, Energy and Public Works, and PSV SACCO associations). Round figures as printed; not registration counts.</p>
      </section>

      <section className="card" aria-labelledby="tr-conf">
        <h2 id="tr-conf">Measures that differ</h2>
        {t.conflicts.map((x) => (
          <div key={x.item}>
            <h3>{x.item}</h3>
            <TableWrap label={x.item}>
              <table className="data">
                <caption className="sr-only">{x.item}: each printed length with its source, side by side</caption>
                <thead><tr><th scope="col">Measure, as printed</th><th scope="col">Value (km)</th><th scope="col">Source</th></tr></thead>
                <tbody>{x.cells.map((o) => <tr key={o.id}><th scope="row">{t.indicators[o.indicator].label}{o.agency ? `, ${o.agency}` : ''}{o.road_class ? `: ${o.road_class}` : ''}</th><Cell o={o} /><td data-dup="cite"><small>{(t.src[o.source_id] || {}).title}, {o.table.split(':')[0]}, PDF p. {o.pdf_page}</small></td></tr>)}</tbody>
              </table>
            </TableWrap>
            <p className="how">{x.note}</p>
          </div>
        ))}
      </section>

      <section className="card" aria-labelledby="tr-src">
        <h2 id="tr-src">Tables read</h2>
        <TableWrap label={`${m.name} roads and transport: tables read`}>
          <table className="data">
            <caption className="sr-only">Source tables read for {m.name} roads and transport, with page, reading method, confidence and number of values</caption>
            <thead><tr><th scope="col">Publication</th><th scope="col">Table and page</th><th scope="col">How read</th><th scope="col">Values</th></tr></thead>
            <tbody>{t.tables.map((x) => { const s = t.src[x.source_id] || {}; return (
              <tr key={`${x.source_id}${x.table}`}><th scope="row"><a href={s.url} rel="noopener">{s.title || x.source_id}</a><br /><small>{s.publisher}; {s.publication_date || 'date not stated'}</small></th><td data-dup="cite"><small>{x.table}, PDF p. {x.pdf_page}</small></td><td><small>{x.read_method}; confidence {x.confidence} of 5</small></td><td>{x.n}</td></tr>
            ); })}</tbody>
          </table>
        </TableWrap>
      </section>

      <section className="card" aria-labelledby="tr-gaps">
        <h2 id="tr-gaps">Gaps</h2>
        <ul className="how">{t.gaps.map((g) => <li key={g.item}><b>{g.item}</b> ({g.status}): {g.reason}</li>)}</ul>
        <p className="how">Reported road traffic accidents are on <Link href={`/counties/${slug}/safety/`}>road safety and communications</Link>; roads spending by the county is in the department budgets on <Link href={`/counties/${slug}/departments/`}>budget by department</Link>.</p>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
