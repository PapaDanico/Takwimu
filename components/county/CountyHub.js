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

// Hub of a county from the registry (app/counties/[slug]/), in the order of the Siaya hub (owner review R27): where the
// county is, key figures and pending bills from every source side by side, the latest audit opinions, the years held, and
// what is not yet here. Shared by every registry county; nothing is estimated or filled.
const HEADLINE = ['budget_total', 'expenditure_total', 'osr_total_actual', 'pending_bills_close'];
const amount = (o) => (o.unit === 'KSh billion' ? `KSh ${fmtNum(o.value, { dp: 2 })} billion` : `KSh ${fmtNum(o.value, { dp: 2 })} million`);

// Kisumu topics with no page of their own (owner rule: one canonical home per table): one line each, linking the pages
// that hold the published figures, and the evidence not yet held. A page is added only when a new kind supports it.
const THEMES = {
  kisumu: {
    title: 'City, water, lake and transport',
    lines: [
      ['City of Kisumu', [['departments', 'the city\u2019s budget, spending and absorption, as a department of the county']]],
      ['Water (KIWASCO)', [['water', 'performance indicators year by year'], ['indicators', 'other regulator figures'], ['environment', 'piped water connections by sub-county'], ['audits', 'audit opinions on the county-owned water company']]],
      ['Lake Victoria', [['agriculture', 'beach management units, fishing boats, fish outlets and aquaculture'], ['indicators', 'cage fish farming']]],
      ['Transport', [['transport', 'roads by class and agency, Roads 2000, major road works and public service vehicles'], ['safety', 'reported road traffic accidents by category']]],
    ],
    gaps: [
      'Urban upgrading programme spending and results in the city (KISIP): not yet held.',
      'Lake Victoria fish landings for the county (KeFS annual statistics): the publisher\u2019s site certificate expired on 14 September 2026, so the file was not retrieved; the check is not bypassed.',
      'National road agencies\u2019 spending on roads in the county (KURA and KeNHA): not yet held.',
      'Kisumu International Airport traffic and Lake Victoria port and shipping: not yet held (listed on the roads and transport page).',
    ],
  },
};

function LatestTable({ id, label, caption, rows }) {
  return (
    <TableWrap label={label}>
      <table className="data" id={id}>
        <caption className="sr-only">{caption}</caption>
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
  );
}

function Opinion({ o }) {
  if (o.review && o.review.hide) return <span className="muted withheld" data-obs={o.review.key}>{o.review.label}</span>;
  return (
    <div className="lv" data-obs={o.review.key}>
      <b>{o.opinion}</b><ValueFlags label={o.state_label} needsCheck={o.needs_page_check} machine={o.machine} tier={o.tier} />
      <br /><CountyCite title={o.doc} url={o.url} published={o.report_date || 'not transcribed (see the audit page)'} period={o.period} unit="opinion (text)" confidence={o.confidence} pdf={o.page} read={o.read} />
    </div>
  );
}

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
  const key = rows.filter((r) => r.measure.key !== 'pending_bills_close');
  const pend = rows.filter((r) => r.measure.key === 'pending_bills_close' && r.values.length);
  // Latest opinion held for each audited body, in the registry's entity order.
  const latestOps = a.entities.map((e) => ({ e, o: a.opinions.filter((o) => o.entity === e.key).sort((x, y) => x.fy.localeCompare(y.fy)).pop() })).filter((x) => x.o);
  const years = l.completeness.filter((r) => HEADLINE.includes(r.key)).map((r) => ({ key: r.key, label: r.label, total: r.cells.length, held: r.cells.filter((c) => !c.missing).length, missing: r.cells.filter((c) => c.missing).map((c) => c.fy) }));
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
      <CountyProvisional counts={counts} datasets={cp.datasets(slug)} full />
      <PageToc items={[['hub-loc', `Where ${m.name} is`], ['hub-key', 'Key figures'], ...(pend.length ? [['hub-pend', 'Pending bills']] : []), ['hub-aud', 'Audit opinions'], ['hub-years', 'Years held'], ...(THEMES[slug] ? [['hub-themes', THEMES[slug].title]] : []), ['hub-not', 'Not yet here']]} />

      <section className="card" aria-labelledby="hub-loc">
        <h2 id="hub-loc">Where {m.name} is</h2>
        <KenyaMap focus={slug} ariaLabel={`Map of Kenya with ${m.name} County highlighted`} />
        {geo ? <><h3>{m.name}&rsquo;s constituencies</h3><WardMap geo={geo.consGeo} countyName={m.name} unit="constituency" mapId="hubmap" ariaLabel={`Outline of ${m.name} County and its ${geo.g.constituencies.length} IEBC constituencies`} /><p className="how">The {geo.g.wards.length} wards, the KNBS sub-counties and the figures for each are on the <Link href={`/counties/${slug}/wards/`}>wards and constituencies</Link> page.</p></> : null}
      </section>

      <section className="card" aria-labelledby="hub-key">
        <h2 id="hub-key">Key figures</h2>
        <p className="lead">For each core measure, the latest fiscal year for which any value is held, with every source&rsquo;s value side by side; none is averaged or preferred. Publishers count <Link href="/learn/#own-source-revenue">own-source revenue</Link> differently. Every year is on the <Link href={`/counties/${slug}/ledger/`}>fiscal reconciliation</Link> page.</p>
        <LatestTable id="hub-latest-table" label={`${m.name}: latest values of core fiscal measures`} caption="Latest fiscal year held for each core measure, every source&rsquo;s value as printed" rows={key} />
      </section>

      {pend.length ? (
        <section className="card" aria-labelledby="hub-pend">
          <h2 id="hub-pend">Pending bills</h2>
          <p className="lead">Bills the county owed at the end of the latest year held, as each source prints them. Different documents can give different stocks for the same date; both are shown. The series by year is on <Link href={`/counties/${slug}/analysis/`}>analysis</Link> and every source on the <Link href={`/counties/${slug}/ledger/`}>fiscal reconciliation</Link> page.</p>
          <LatestTable id="hub-pend-table" label={`${m.name}: pending bills, latest year held`} caption="Pending bills at the end of the latest fiscal year held, every source&rsquo;s value as printed" rows={pend} />
        </section>
      ) : null}

      <section className="card" aria-labelledby="hub-aud">
        <h2 id="hub-aud">Audit opinions</h2>
        <p className="lead">The latest Auditor-General opinion held for each body audited, as printed. An opinion is the auditor&rsquo;s finding about the financial statements, not a verdict on any person. Every year is on <Link href={`/counties/${slug}/audits/`}>audit opinions</Link>{m.pages.includes('findings') ? <>, and the matters raised on <Link href={`/counties/${slug}/findings/`}>audit findings</Link></> : null}.</p>
        <TableWrap label={`${m.name}: latest audit opinion by body`}>
          <table className="data" id="hub-aud-table">
            <caption className="sr-only">Latest Auditor-General opinion held for each audited body of {m.name} County, as printed</caption>
            <thead><tr><th scope="col">Body audited</th><th scope="col">Fiscal year</th><th scope="col">Opinion, as printed</th></tr></thead>
            <tbody>{latestOps.map(({ e, o }) => <tr key={e.key}><th scope="row">{e.label}</th><td>FY {o.fy}</td><td><Opinion o={o} /></td></tr>)}</tbody>
          </table>
        </TableWrap>
        <p className="how">{auditGaps} entity-years have no primary report held; each is listed on the audit opinions page.</p>
      </section>

      <section className="card" aria-labelledby="hub-years">
        <h2 id="hub-years">Years held</h2>
        <p className="lead">How far back each core measure goes for {m.name}: fiscal years with at least one value, out of FY {l.years[0]} to FY {l.years[l.years.length - 1]}. A year with no value is a gap with its reason on the ledger, never filled.</p>
        <TableWrap label={`${m.name}: years held by measure`}>
          <table className="data" id="hub-years-table">
            <caption className="sr-only">Fiscal years held for each core measure of {m.name} County, and the years with no value</caption>
            <thead><tr><th scope="col">Measure</th><th scope="col">Years with a value</th><th scope="col">Years with no value</th></tr></thead>
            <tbody>{years.map((y) => <tr key={y.key}><th scope="row">{y.label}</th><td>{y.held} of {y.total}</td><td>{y.missing.length ? y.missing.map((fy) => `FY ${fy}`).join(', ') : 'None'}</td></tr>)}</tbody>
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
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={`/counties/${slug}/`} />
  </>);
}
