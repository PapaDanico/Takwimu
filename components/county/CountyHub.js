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
  const rows = HEADLINE.filter((k) => l.values[k]).map((k) => {
    const measure = l.measures.find((x) => x.key === k);
    const latest = [...l.values[k]].reverse().find((r) => r.byKind.some((v) => v.length));
    return { measure, fy: latest ? latest.fy : null, values: latest ? latest.byKind.flat() : [] };
  });
  const gaps = l.completeness.reduce((s, r) => s + r.cells.filter((c) => c.missing).length, 0);
  const cells = l.completeness.reduce((s, r) => s + r.cells.length, 0);
  const auditGaps = a.gaps.filter((g) => g.status === 'missing').length;
  // Gaps on each published page (the page list itself is the themed menu above; owner review R26.1).
  const pageGaps = [
    ['Fiscal reconciliation', <>{gaps} of {cells} measure-year cells hold no value; each gap has its reason</>],
    ['Audit opinions', <>{auditGaps} entity-years with no primary report held, each listed on the page</>],
    ['Population', <>{p.gaps.length} gaps, each listed on the page with its reason</>],
    ...(geo ? [['Wards and constituencies', <>{m.pages.includes('health') ? 'One ward’s registered voters are not printed in the county statistical abstract' : 'No ward-level values yet'}</>]] : []),
    ...(m.pages.includes('health') ? [['Health', <>Facility list (KMHFR) not yet added</>]] : []),
    ...(m.pages.includes('economy') ? [['Economy and markets', <>No share of national GDP and no annual real growth published</>]] : []),
    ...(m.pages.includes('governance') ? [['Governance and public services', <>No APRM county review published</>]] : []),
    ...(m.pages.includes('agriculture') ? [['Agriculture and fisheries', <>Crop and fish production are not on this page; they are on the indicators page</>]] : []),
    ...(m.pages.includes('environment') ? [['Water and environment', <>Station rainfall only; no county average</>]] : []),
    ...(m.pages.includes('social') ? [['Social protection and community services', <>Books borrowed 2023 not in the record set</>]] : []),
    ...(m.pages.includes('safety') ? [['Road safety and communications', <>Counts only; no rates</>]] : []),
    ...(m.pages.includes('departments') ? [['Budget by department', <>Department tables FY 2014/15-2017/18 and 2019/20 not yet read</>]] : []),
    ...(m.pages.includes('grants') ? [['Grants and partners', <>Grant tables for FY 2014/15 to 2017/18, 2019/20 and 2020/21 not yet read</>]] : []),
    ...(m.pages.includes('projects') ? [['Projects', <>Annual development plans and FY 2019/20 and 2020/21 project tables not yet read</>]] : []),
    ...(m.pages.includes('findings') ? [['Audit findings', <>Reports not yet coded are listed, not estimated</>]] : []),
    ...(m.pages.includes('library') ? [['Research library', <>Documents blocked to automated clients or not public are listed with their status</>]] : []),
    ...(m.pages.includes('analysis') ? [['Analysis', <>No all-county spending per person (population bases differ)</>]] : []),
    ...(m.pages.includes('education') ? [['Education', <>Examination results and national school census not yet added</>]] : []),
    ...(ind ? [['Social and economic indicators', <>{ind.gaps.length} listed</>]] : []),
    ['Sources', <>Documents not yet obtained are listed on the pages where they would be used</>],
  ];
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow={`County ${m.code3}`} title={`${m.name} County`}
        sub={`${m.name} County's budget, spending, own-source revenue, pending bills, audit opinions, population${ind ? ' and social and economic indicators' : ''}, each figure as its official source printed it, with the page it was read from. Where sources differ, both values are shown side by side.`}
        path={`/counties/${slug}/`} shareText={`${m.name} County on Takwimu Kenya`} />

      <HubGroups name={m.name} groups={cp.navGroups(slug)} />
      {m.pages.includes('brief') ? <p className="asof"><a href={`/reports/${slug}-fiscal-brief.pdf`} download>Download the fiscal brief (PDF, three A4 pages)</a></p> : null}
      <PageToc items={[['hub-read', 'How to read these pages'], ['hub-latest', 'Latest year held'], ...(THEMES[slug] ? [['hub-themes', THEMES[slug].title]] : []), ['hub-not', 'Not yet here'], ['hub-loc', `Where ${m.name} is`]]} />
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
        <h3 id="hub-gaps">Gaps on the published pages</h3>
        <ul className="how">{pageGaps.map(([t, g]) => <li key={t}><b>{t}:</b> {g}</li>)}</ul>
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
