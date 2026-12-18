import { LineChart, ColumnChart } from '../Charts';
import TableWrap from '../TableWrap';
import Reviewed from '../Reviewed';
import { fmtNum } from '../../lib/format';

// Gross County Product for a registry county (kind "gcp"), the same layers as Siaya's economy page: total output at
// current and constant 2016 prices by KNBS edition, value added by activity, the later edition's revisions and what
// is not published. Two editions are shown side by side and never averaged. `e` is lib/county-pages.js gcp(slug).
export const GCP_TOC = [['eco-what', 'Gross County Product'], ['eco-current', 'Current prices'], ['eco-constant', 'Constant prices'], ['eco-sectors', 'By activity'], ['eco-rev', 'Revisions'], ['eco-gaps', 'Not published']];
const n = (v) => fmtNum(v);
const signed = (v) => (v > 0 ? `+${n(v)}` : v < 0 ? `−${n(-v)}` : '0');
const Cite = ({ c, extra }) => <>{c.edition}, <a href={c.url}>{c.table}</a>, {c.page}, {c.read}{extra}. Confidence {c.confidence} of 5</>;

export default function GcpSections({ e, name }) {
  const [g25, g24] = e.growth;
  const [s25, s24] = e.share;
  return (<>
    <section className="card" aria-labelledby="eco-what">
      <h2 id="eco-what">Gross County Product: what it measures, and what it does not</h2>
      <ul className="how">
        <li><b>County output is not county government revenue.</b> Gross County Product (GCP) is the value added by every farm, business, school, clinic and public office in {name}, as the Kenya National Bureau of Statistics (KNBS) measures it. It is not the county government&rsquo;s budget or income.</li>
        <li><b>Two editions, side by side.</b> KNBS&rsquo;s GCP 2025 and GCP 2024 reports overlap and revise each other; both are shown, neither replaces the other. Licence: {e.licence} (non-commercial reuse only, with attribution).</li>
        {s25 && s24 ? <li><b>No share of national GDP is published.</b> What KNBS publishes is {name}&rsquo;s share of the value added by all 47 counties together: <Reviewed b={s25.review}>{s25.value}%</Reviewed> for {s25.period} (<Cite c={s25.cite} />) and <Reviewed b={s24.review}>{s24.value}%</Reviewed> for {s24.period} (<Cite c={s24.cite} />).</li> : null}
        {g25 && g24 ? <li><b>Annual real growth is not published.</b> KNBS gives only an average for each five-year window, read from a chart: <Reviewed b={g25.review}>{g25.value}%</Reviewed> a year for {g25.period} (<Cite c={g25.cite} />) and <Reviewed b={g24.review}>{g24.value}%</Reviewed> for {g24.period} (<Cite c={g24.cite} />).</li> : null}
      </ul>
    </section>

    <section className="card" aria-labelledby="eco-current">
      <h2 id="eco-current">Total output at current prices</h2>
      <p className="lead">GCP in KSh million, at the prices of each year, so part of the rise is inflation. In {e.latestYear} the GCP 2025 edition puts {name}&rsquo;s output at <Reviewed b={e.latestTotal.review}>{() => <>KSh {n(e.latestTotal.value)} million</>}</Reviewed>{e.latestTotal.provisional ? ' (provisional)' : ''}.</p>
      <LineChart labels={e.years} unit="KSh million" yFormat="int" naText="Not in this edition"
        ariaLabel={`${name} Gross County Product at current prices, ${e.years[0]} to ${e.years[e.years.length - 1]}, KSh million, by KNBS edition`}
        series={e.current.map((s, i) => ({ name: s.name, color: i + 1, dash: i === 1, values: s.values }))} />
      <p className="src">Sources: {e.current.map((s, i) => <span key={s.vintage}>{i ? '; ' : ''}<Cite c={s.cite} extra={s.provisional.length ? ` (${s.provisional.join(', ')} provisional)` : ''} /></span>)}.</p>
    </section>

    <section className="card" aria-labelledby="eco-constant">
      <h2 id="eco-constant">Total output at constant 2016 prices</h2>
      <p className="lead">The same measure valued at 2016 prices, which removes the effect of price changes. KSh million.</p>
      <LineChart labels={e.years} unit="KSh million" yFormat="int" naText="Not in this edition"
        ariaLabel={`${name} Gross County Product at constant 2016 prices, ${e.years[0]} to ${e.years[e.years.length - 1]}, KSh million, by KNBS edition`}
        series={e.constant.map((s, i) => ({ name: s.name, color: i + 1, dash: i === 1, values: s.values }))} />
      <p className="src">Sources: {e.constant.map((s, i) => <span key={s.vintage}>{i ? '; ' : ''}<Cite c={s.cite} extra={s.provisional.length ? ` (${s.provisional.join(', ')} provisional)` : ''} /></span>)}.</p>
    </section>

    <section className="card" aria-labelledby="eco-sectors">
      <h2 id="eco-sectors">What {name} produced in {e.latestYear}, by activity</h2>
      <p className="lead">Gross value added by economic activity, current prices, KSh million, largest first.{e.largest ? <> The largest is {e.largest.sector_label.toLowerCase()}, at KSh {n(e.largest.value)} million.</> : null}{e.fisim ? <> A negative adjustment for financial services (FISIM) of KSh {n(e.fisim.value)} million brings the activities to the GCP total.</> : null}</p>
      <ColumnChart labels={e.activities.map((a) => (a.withdrawn ? `${a.short} (withdrawn)` : a.short))} unit="KSh million" yFormat="int" naText="Withdrawn after editorial review"
        ariaLabel={`${name} gross value added by economic activity, ${e.latestYear}, current prices, KSh million`}
        series={[{ name: `Value added, ${e.latestYear}`, color: 1, values: e.activities.map((a) => a.value) }]} />
      <p className="src">Source: <Cite c={e.sectorCite} extra={e.largest && e.largest.provisional ? `; ${e.latestYear} is provisional` : ''} />. Chart labels are shortened; the table view gives KNBS&rsquo;s activity groups.</p>
    </section>

    <section className="card" aria-labelledby="eco-rev">
      <h2 id="eco-rev">How the 2025 edition revised the 2024 edition</h2>
      <p className="lead">Both editions cover {e.revisions[0].period} to {e.revisions[e.revisions.length - 1].period}. Values side by side, KSh million; the difference is the later edition minus the earlier one.</p>
      <TableWrap label={`${name} GCP in the GCP 2024 and GCP 2025 editions, overlapping years`}>
        <table className="data" id="revisions">
          <caption className="sr-only">{name} GCP in the GCP 2024 and GCP 2025 editions, overlapping years, KSh million</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Prices</th><th scope="col">GCP 2024 edition</th><th scope="col">GCP 2025 edition</th><th scope="col">Difference</th></tr></thead>
          <tbody>
            {e.revisions.map((r) => (
              <tr key={`${r.price_basis}${r.period}`}>
                <th scope="row">{r.period}</th>
                <td>{r.price_basis === 'current' ? 'Current' : 'Constant 2016'}</td>
                <td><Reviewed b={r.earlierReview}>{() => n(r.earlier_value)}</Reviewed><br /><small>{r.earlier.table.split(':')[0]}, {r.earlier.page}, confidence {r.earlier.confidence}</small></td>
                <td><Reviewed b={r.laterReview}>{() => n(r.later_value)}</Reviewed><br /><small>{r.later.table.split(':')[0]}, {r.later.page}, confidence {r.later.confidence}</small></td>
                <td>{r.withheld ? <span className="muted withheld">Withheld: {r.withheld.reason}</span> : <>{signed(r.difference)} ({r.difference_pct > 0 ? '+' : ''}{r.difference_pct.toFixed(1)}%)</>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </section>

    <section className="card" aria-labelledby="eco-gaps">
      <h2 id="eco-gaps">What is not published</h2>
      {e.gaps.length ? <ul className="how">{e.gaps.map((g) => <li key={`${g.indicator}${g.vintage}${g.period}`}><b>{g.indicator.replace(/_/g, ' ')}, {g.period}{g.vintage !== 'both' ? ` (${e.EDITION[g.vintage]})` : ''}:</b> {g.reason}</li>)}</ul> : null}
      {e.editionGaps ? <p className="how">{e.editionGaps} limits of the KNBS editions apply to every county alike (no share of national GDP, activity values only for the latest years, no activity breakdown at constant prices): they are listed once, on <a href="/counties/siaya/economy/#eco-gaps">Siaya&rsquo;s economy page</a>.</p> : null}
      <p className="src">Reports: {e.sources.map((s, i) => <span key={s.vintage}>{i ? '; ' : ''}{s.publisher}, <a href={s.library_url}>{s.title}</a> (PDF created {s.pdf_created}, {s.licence})</span>)}.</p>
    </section>
  </>);
}
