import Link from 'next/link';
import PageHead from '../PageHead';
import TableWrap from '../TableWrap';
import KenyaMap from '../KenyaMap';
import WardMap from '../WardMap';
import CountyProvisional from './CountyProvisional';
import CountyNav from './CountyNav';
import HubGroups from './HubGroups';
import PageToc from '../PageToc';
import CountyCite, { ValueFlags } from './Cite';
import { fmtNum } from '../../lib/format';
import * as cp from '../../lib/county-pages';

// Hub of a county from the registry (app/counties/[slug]/): what is published, the latest value of each core fiscal
// measure from every source side by side, the gaps, and what is not yet here. Nothing is estimated or filled.
const HEADLINE = ['budget_total', 'expenditure_total', 'osr_total_actual', 'pending_bills_close'];
const amount = (o) => (o.unit === 'KSh billion' ? `KSh ${fmtNum(o.value, { dp: 2 })} billion` : `KSh ${fmtNum(o.value, { dp: 2 })} million`);

// Kisumu topics with no page of their own (owner rule: one canonical home per table): one line each, linking the pages
// that hold the published figures, and the evidence not yet held. A page is added only when a new kind supports it.
const THEMES = {
  kisumu: {
    title: 'City, water, lake and transport',
    lines: [
      ['City of Kisumu', [['departments', 'the city\u2019s budget, spending and absorption, as a department of the county']]],
      ['Water (KIWASCO)', [['indicators', 'regulator and utility service figures'], ['environment', 'piped water connections by sub-county'], ['audits', 'audit opinions on the county-owned water company']]],
      ['Lake Victoria', [['agriculture', 'beach management units, fishing boats, fish outlets and aquaculture'], ['indicators', 'cage fish farming']]],
      ['Transport', [['safety', 'reported road traffic accidents by category']]],
    ],
    gaps: [
      'Urban upgrading programme spending and results in the city (KISIP): not yet held.',
      'Lake Victoria fish landings for the county (KeFS annual statistics): the publisher\u2019s site certificate expired on 14 September 2026, so the file was not retrieved; the check is not bypassed.',
      'National road agencies\u2019 spending on roads in the county (KURA and KeNHA): not yet held.',
    ],
  },
};

export default function CountyHub({ slug }) {
  const m = cp.meta(slug);
  const l = cp.ledger(slug);
  const a = cp.audits(slug);
  const p = cp.people(slug);
  const counts = cp.counts(slug);
  const ind = m.pages.includes('indicators') ? cp.indicators(slug) : null;
  const geo = m.pages.includes('wards') ? cp.wards(slug) : null;
  const census = p.points.find((x) => x.kind === 'census');
  const rows = HEADLINE.filter((k) => l.values[k]).map((k) => {
    const measure = l.measures.find((x) => x.key === k);
    const latest = [...l.values[k]].reverse().find((r) => r.byKind.some((v) => v.length));
    return { measure, fy: latest ? latest.fy : null, values: latest ? latest.byKind.flat() : [] };
  });
  const gaps = l.completeness.reduce((s, r) => s + r.cells.filter((c) => c.missing).length, 0);
  const cells = l.completeness.reduce((s, r) => s + r.cells.length, 0);
  const auditGaps = a.gaps.filter((g) => g.status === 'missing').length;
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow={`County ${m.code3}`} title={`${m.name} County`}
        sub={`${m.name} County's budget, spending, own-source revenue, pending bills, audit opinions, population${ind ? ' and social and economic indicators' : ''}, each figure as its official source printed it, with the page it was read from. Where sources differ, both values are shown side by side.`}
        path={`/counties/${slug}/`} shareText={`${m.name} County on Takwimu Kenya`} />

      <HubGroups name={m.name} groups={cp.navGroups(slug)} />
      {m.pages.includes('brief') ? <p className="asof"><a href={`/reports/${slug}-fiscal-brief.pdf`} download>Download the fiscal brief (PDF, three A4 pages)</a></p> : null}
      <PageToc items={[['hub-read', 'How to read these pages'], ['hub-latest', 'Latest year held'], ['hub-what', 'What is published'], ...(THEMES[slug] ? [['hub-themes', THEMES[slug].title]] : []), ['hub-not', 'Not yet here'], ['hub-loc', `Where ${m.name} is`]]} />
      <section className="card gold" aria-labelledby="hub-read">
        <h2 id="hub-read">How to read these pages</h2>
        <CountyProvisional counts={counts} datasets={cp.datasets(slug)} full />
        <ul className="how">
          <li>Every value carries its source, publication date, period, unit, confidence (1 to 5) and the page it was read from. Until an independent reviewer has checked a value against its page, it stays provisional (the label above).</li>
          <li>Where two official documents give different figures for the same thing, both are shown side by side with their definitions; none is averaged, preferred or corrected here.</li>
          <li>A missing value is listed as a gap with its reason, never filled and never shown as zero.</li>
          <li>Values marked &ldquo;Needs page check&rdquo; were read by machine from a scan and have not yet been compared with the page image.</li>
          <li>Own-source revenue is reported with and without hospital income (FIF) depending on the publisher: see <Link href="/learn/#own-source-revenue">own-source revenue, FIF and A-i-A explained</Link>.</li>
          <li>No individual is named. Audit opinions are findings about financial statements, not verdicts on any person.</li>
        </ul>
      </section>


      <section className="card" aria-labelledby="hub-latest">
        <h2 id="hub-latest">Latest year held, every source</h2>
        <p className="lead">For each core measure, the latest fiscal year for which any value is held, with every source&rsquo;s value side by side. The full ten-year record is on the <Link href={`/counties/${slug}/ledger/`}>fiscal reconciliation</Link> page.</p>
        <TableWrap label={`${m.name}: latest values of core fiscal measures`}>
          <table className="data" id="hub-latest-table">
            <caption className="sr-only">Latest fiscal year held for each core measure, every source&rsquo;s value as printed</caption>
            <thead><tr><th scope="col">Measure</th><th scope="col">Fiscal year</th><th scope="col">Values, as printed, by source</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.measure.key}>
                  <th scope="row">{r.measure.label}</th>
                  <td>{r.fy ? `FY ${r.fy}` : 'No value held'}</td>
                  <td>{r.values.map((o) => (
                    <div key={o.id} className="lv" data-obs={o.review.key}>
                      <b>{amount(o)}</b><ValueFlags label={o.state_label} needsCheck={o.needs_page_check} machine={o.machine} />
                      {o.disputed ? <> <a className="tag warn" href={o.conflictHref}>Disputed: both values shown</a></> : null}
                      <br /><CountyCite title={o.source} url={o.url} published={o.published} period={o.period} unit={o.unit} confidence={o.confidence} pdf={o.pdf_page} printed={o.printed_page} table={o.table} read={o.read} />
                    </div>
                  ))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </section>

      <section className="card" aria-labelledby="hub-what">
        <h2 id="hub-what">What is published</h2>
        <TableWrap label={`${m.name}: what each page holds`}>
          <table className="data" id="hub-what-table">
            <caption className="sr-only">Each {m.name} page, what it holds and its gaps</caption>
            <thead><tr><th scope="col">Page</th><th scope="col">Holds</th><th scope="col">Gaps</th></tr></thead>
            <tbody>
              <tr><th scope="row"><Link href={`/counties/${slug}/ledger/`}>Fiscal reconciliation</Link></th><td>{l.measures.reduce((s, x) => s + x.n, 0)} values for {l.measures.length} measures, FY {l.years[0]} to FY {l.years[l.years.length - 1]}; {l.cases.length} discrepancy cases; {cp.conflicts(slug).length} explained conflict cases</td><td>{gaps} of {cells} measure-year cells hold no value; each gap has its reason</td></tr>
              <tr><th scope="row"><Link href={`/counties/${slug}/audits/`}>Audit opinions</Link></th><td>{a.opinions.length} Auditor-General opinions from {a.documents} documents, {a.opinions.filter((o) => o.tier === 'secondary').length} of them from secondary summaries (labelled)</td><td>{auditGaps} entity-years with no primary report held; audit findings not yet coded</td></tr>
              <tr><th scope="row"><Link href={`/counties/${slug}/people/`}>Population</Link></th><td>{census ? <>2019 census count <b>{fmtNum(census.value)}</b> persons and {p.points.length - 1} KNBS projections, by sub-county for 2019</> : 'No census count held'}</td><td>{p.gaps.length} listed</td></tr>
              {geo ? <tr><th scope="row"><Link href={`/counties/${slug}/wards/`}>Wards and constituencies</Link></th><td>{geo.g.constituencies.length} constituencies and {geo.g.wards.length} wards on a map with IEBC codes and registered voters; census population by KNBS sub-county</td><td>{m.pages.includes('health') ? 'Registered voters by ward (2013, 2017, 2022) from the county statistical abstract; one ward not printed' : 'No ward-level values yet'}</td></tr> : null}
              {m.pages.includes('health') ? <tr><th scope="row"><Link href={`/counties/${slug}/health/`}>Health</Link></th><td>Eight health tables of the county statistical abstract, 2019 to 2023: community health promoters by ward, beds, cancer, HIV treatment, malaria cases and deaths, outpatient use</td><td>Facility list (KMHFR) not yet added</td></tr> : null}
              {m.pages.includes('economy') ? <tr><th scope="row"><Link href={`/counties/${slug}/economy/`}>Economy and markets</Link></th><td>Gross County Product, KNBS GCP 2025 and 2024 editions side by side; weights and measures and market sheds, 2019 to 2023</td><td>No share of national GDP and no annual real growth published</td></tr> : null}
              {m.pages.includes('governance') ? <tr><th scope="row"><Link href={`/counties/${slug}/governance/`}>Governance and public services</Link></th><td>Budget transparency survey (IBP Kenya CBTS 2021 and 2022); Huduma Centre customer flow by month, 2019 to 2023</td><td>No APRM county review published</td></tr> : null}
              {m.pages.includes('agriculture') ? <tr><th scope="row"><Link href={`/counties/${slug}/agriculture/`}>Agriculture and fisheries</Link></th><td>Dairy coolers, beehives, irrigation, fishing boats, aquaculture and agro-processing, 2019 to 2023</td><td>Crop and fish production on the indicators page</td></tr> : null}
              {m.pages.includes('environment') ? <tr><th scope="row"><Link href={`/counties/${slug}/environment/`}>Water and environment</Link></th><td>Rainfall, piped water connections, trees planted, forest cover and solid waste, 2019 to 2023</td><td>Station rainfall only; no county average</td></tr> : null}
              {m.pages.includes('social') ? <tr><th scope="row"><Link href={`/counties/${slug}/social/`}>Social protection and community services</Link></th><td>Safe homes, women and youth groups, cash transfers, libraries and social halls</td><td>Books borrowed 2023 not in the record set</td></tr> : null}
              {m.pages.includes('safety') ? <tr><th scope="row"><Link href={`/counties/${slug}/safety/`}>Road safety and communications</Link></th><td>Reported traffic accidents by category, media and courier operators, 2019 to 2023</td><td>Counts only; no rates</td></tr> : null}
              {m.pages.includes('departments') ? <tr><th scope="row"><Link href={`/counties/${slug}/departments/`}>Budget by department</Link></th><td>Budget, exchequer issues, spending and absorption by department, FY 2018/19 and 2020/21 to 2024/25, cell by cell</td><td>Department tables FY 2014/15-2017/18 and 2019/20 not yet read</td></tr> : null}
              {m.pages.includes('grants') ? <tr><th scope="row"><Link href={`/counties/${slug}/grants/`}>Grants and partners</Link></th><td>Conditional grants and development-partner loans and grants by year, as printed, funders named only where the table names them</td><td>Grant tables for FY 2014/15 to 2017/18, 2019/20 and 2020/21 not yet read</td></tr> : null}
              {m.pages.includes('projects') ? <tr><th scope="row"><Link href={`/counties/${slug}/projects/`}>Projects</Link></th><td>Projects with the highest spending each year (Controller of Budget) and the county plan&rsquo;s flagship projects, 2023 to 2027, as printed; no contractor named</td><td>Annual development plans and FY 2019/20 and 2020/21 project tables not yet read</td></tr> : null}
              {m.pages.includes('findings') ? <tr><th scope="row"><Link href={`/counties/${slug}/findings/`}>Audit findings</Link></th><td>Auditor-General findings, one per report paragraph, coded by topic, with amounts as printed</td><td>Reports not yet coded are listed, not estimated</td></tr> : null}
              {m.pages.includes('library') ? <tr><th scope="row"><Link href={`/counties/${slug}/library/`}>Research library</Link></th><td>Every document gathered, grouped by what it can support; media, claims and academic studies are listed but never cited as fact</td><td>Documents blocked to automated clients or not public are listed with their status</td></tr> : null}
              {m.pages.includes('analysis') ? <tr><th scope="row"><Link href={`/counties/${slug}/analysis/`}>Analysis</Link></th><td>Real spending per person, share of the budget spent, and the county beside Siaya and all 47 counties</td><td>No all-county spending per person (population bases differ)</td></tr> : null}
              {m.pages.includes('education') ? <tr><th scope="row"><Link href={`/counties/${slug}/education/`}>Education</Link></th><td>Thirteen education tables of the county statistical abstract, 2019 to 2023: ECDE centres, enrolment, teachers and facilities by ward (with a ward map); primary, secondary, adult and special needs by sub-county</td><td>Examination results and national school census not yet added</td></tr> : null}
              {ind ? <tr><th scope="row"><Link href={`/counties/${slug}/indicators/`}>Social and economic indicators</Link></th><td>{ind.domains.reduce((n, d) => n + d.rows.length, 0)} values: {ind.domains.map((d) => d.title.toLowerCase()).join(', ')}; {ind.conflicts.length} cases where publishers differ</td><td>{ind.gaps.length} listed</td></tr> : null}
              <tr><th scope="row"><Link href={`/counties/${slug}/sources/`}>Sources</Link></th><td>{cp.sources(slug).length} documents cited, with links and SHA-256 hashes where held</td><td>Documents not yet obtained are listed on the pages where they would be used</td></tr>
            </tbody>
          </table>
        </TableWrap>
      </section>

      {THEMES[slug] ? (
        <section className="card" aria-labelledby="hub-themes">
          <h2 id="hub-themes">{THEMES[slug].title}</h2>
          <p className="lead">Where the figures already published for these topics are held in full. There is no separate page for each yet: one will be added when new evidence for it is published.</p>
          <ul className="how">{THEMES[slug].lines.filter(([, links]) => links.every(([p]) => m.pages.includes(p))).map(([topic, links]) => <li key={topic}><b>{topic}:</b> {links.map(([p, text], i) => <span key={p + text}>{i ? '; ' : ''}<Link href={`/counties/${slug}/${p}/`}>{text}</Link></span>)}.</li>)}</ul>
          <p>Not yet held:</p>
          <ul className="how">{THEMES[slug].gaps.map((g) => <li key={g}>{g}</li>)}</ul>
        </section>
      ) : null}

      <section className="card" aria-labelledby="hub-not">
        <h2 id="hub-not">Not yet here</h2>
        <p className="lead">{ind ? 'Health facility lists, urban services, climate, projects and development-partner programmes' : 'Health, education, agriculture and fisheries, water and sanitation, urban services, climate, wards, projects and development-partner programmes'} are being researched for {m.name}. They will be added one domain at a time, each to the same standard. Until then nothing is estimated in their place.</p>
      </section>

      <section className="card" aria-labelledby="hub-loc">
        <h2 id="hub-loc">Where {m.name} is</h2>
        <KenyaMap focus={slug} ariaLabel={`Map of Kenya with ${m.name} County highlighted`} />
        {geo ? <><h3>{m.name}&rsquo;s constituencies</h3><WardMap geo={geo.consGeo} countyName={m.name} unit="constituency" mapId="hubmap" ariaLabel={`Outline of ${m.name} County and its ${geo.g.constituencies.length} IEBC constituencies`} /><p className="how">The {geo.g.wards.length} wards, the KNBS sub-counties and the figures for each are on the <Link href={`/counties/${slug}/wards/`}>wards and constituencies</Link> page.</p></> : null}
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={`/counties/${slug}/`} />
  </>);
}
