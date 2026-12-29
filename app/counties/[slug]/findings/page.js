import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import FindingsTable, { CAT, FRAG_FINDINGS, groupId } from '../../../../components/county/FindingsTable';
import FragmentDetails from '../../../../components/FragmentDetails';
import { paramsFor } from '../../../../components/county/params';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('findings');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/findings/`, { title: `${m.name}: audit findings`, description: `What the Auditor-General reported on the County Executive of ${m.name}: each numbered finding coded by topic, with the amounts the report prints and a link to the report page. Offices only; no personal or firm names.` });
}


export default async function CountyFindings(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const f = cp.findings(slug);
  const base = `/counties/${slug}/findings/`;
  const cov = (() => {
    const fys = [...new Set([...f.groups.map((g) => g.fy), ...f.gaps.map((g) => g.fy)])].sort();
    const ents = [...new Set([...f.groups.map((g) => g.entity), ...f.gaps.map((g) => g.entity)])];
    const rows = ents.map((e) => ({ entity: e, label: (f.groups.find((g) => g.entity === e) || f.gaps.find((g) => g.entity === e)).entityLabel,
      cells: Object.fromEntries(fys.map((fy) => { const g = f.groups.find((x) => x.entity === e && x.fy === fy); const gap = f.gaps.find((x) => x.entity === e && x.fy === fy); return [fy, g ? { coded: true, n: g.list.length } : gap ? { coded: false } : null]; })) }));
    return { fys, rows };
  })();
  const gid = groupId;
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Audit findings" title="Audit findings"
        sub={`What the Auditor-General reported, paragraph by paragraph, on the accounts of ${m.name} County bodies: ${f.total} findings coded by topic, with the amounts the reports print. Offices and entities only; no person or firm is named.`}
        path={base} shareText={`${m.name}: audit findings`} />
      <PageToc items={[['fi-cov', 'Which reports are coded'], ['fi-topics', 'Findings by topic'], ...f.groups.map((g) => [gid(g), `${g.entityLabel}, FY ${g.fy}`]), ['fi-gaps', 'Reports not yet coded']]} />

      <section className="card gold" aria-labelledby="fi-read">
        <h2 id="fi-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[f.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>A finding is the auditor&rsquo;s observation on the financial statements, on lawfulness or on internal controls. It is not a legal conclusion and not a verdict on any person. The audit opinion for each year is on the <Link href={`/counties/${slug}/audits/`}>audit opinions</Link> page.</li>
          <li>Titles are neutral summaries written by Takwimu; the report&rsquo;s own heading is shown beneath each one, and every finding links to its page in the report. Amounts are as printed, in shillings, with what each amount is.</li>
          <li>Topics are Takwimu&rsquo;s coding, so that years can be compared; one paragraph has one topic. A count of findings is not a measure of how serious they are.</li>
          <li>Some findings concern own-source revenue (money the county raises itself, including hospital revenue): <Link href="/learn/#own-source-revenue">own-source revenue explained</Link>.</li>
          <li>Most reports were read from a machine text layer (OCR) of the Parliament library copy, so findings are marked &ldquo;Needs page check&rdquo; until a person compares them with the page image.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="fi-cov">
        <h2 id="fi-cov">Which reports are coded</h2>
        <p className="how">Findings are shown only for reports that have been coded. A report that is held but not yet coded is not a clean report: its findings are simply not on this page yet.</p>
        <TableWrap label={`${m.name}: audit reports coded, by entity and year`}>
          <table className="data">
            <caption className="sr-only">Auditor-General reports on {m.name} County bodies by entity and fiscal year: coded (with the number of findings) or held but not yet coded</caption>
            <thead><tr><th scope="col">Audited body</th>{cov.fys.map((fy) => <th scope="col" key={fy}>FY {fy}</th>)}</tr></thead>
            <tbody>{cov.rows.map((r) => <tr key={r.entity}><th scope="row">{r.label}</th>{cov.fys.map((fy) => <td key={fy}>{r.cells[fy] ? (r.cells[fy].coded ? <b>{r.cells[fy].n} findings</b> : <span className="muted">Held, not yet coded</span>) : <span className="muted">&mdash;</span>}</td>)}</tr>)}</tbody>
          </table>
        </TableWrap>
        <p className="how">&mdash; means no report for that body and year is held here; the full list of reports, with their hashes, is on the <Link href={`/counties/${slug}/audits/`}>audit opinions</Link> page.</p>
      </section>

      <section className="card" aria-labelledby="fi-topics">
        <h2 id="fi-topics">Findings by topic</h2>
        <TableWrap label={`${m.name}: audit findings by topic and year`}>
          <table className="data">
            <caption className="sr-only">Number of coded Auditor-General findings on {m.name} County bodies by topic and fiscal year</caption>
            <thead><tr><th scope="col">Topic</th>{f.fys.map((fy) => <th scope="col" key={fy}>FY {fy}</th>)}</tr></thead>
            <tbody>
              {f.byCat.map((c) => <tr key={c.category}><th scope="row">{CAT[c.category] || c.category}</th>{f.fys.map((fy) => <td key={fy}>{c.counts[fy]}</td>)}</tr>)}
              <tr className="total"><th scope="row"><b>All findings</b></th>{f.fys.map((fy) => <td key={fy}><b>{f.byCat.reduce((a, c) => a + c.counts[fy], 0)}</b></td>)}</tr>
            </tbody>
          </table>
        </TableWrap>
        <p className="how">Amounts are never added up here: the same figure often appears in several findings, and a finding lists its total beside its sub-items. The reports differ in how finely they split paragraphs into sub-items, so a change in a count can reflect the report&rsquo;s layout as well as the accounts.</p>
      </section>

      {f.groups.map((g) => (
        <section className="card" key={gid(g)} aria-labelledby={gid(g)}>
          <h2 id={gid(g)}>{g.entityLabel}, FY {g.fy}</h2>
          <p className="how">{g.doc_url ? <a href={g.doc_url} rel="noopener">{g.doc_title}</a> : g.doc_title}. Published {g.published}; period FY {g.fy}; {g.list.length} findings.</p>
          {g.list.length > FRAG_FINDINGS ? (
            <>
              <p className="how" data-table-summary={gid(g)}>Summary: {g.list.length} findings{(() => { const by = {}; g.list.forEach((x) => { by[x.category] = (by[x.category] || 0) + 1; }); return `, by topic: ${Object.entries(by).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, n]) => `${CAT[k] || k} ${n}`).join('; ')}`; })()}. {g.list.filter((x) => x.unresolved_prior_year && x.unresolved_prior_year.flag).length} also raised in an earlier year.</p>
              <FragmentDetails href={`${base}table-${gid(g)}.html`} label={`${g.list.length} findings, ${g.entityLabel}, FY ${g.fy}`} />
            </>
          ) : <FindingsTable g={g} />}
        </section>
      ))}

      <section className="card" aria-labelledby="fi-gaps">
        <h2 id="fi-gaps">Reports not yet coded</h2>
        <p className="how">These reports are held (their hashes are on the <Link href={`/counties/${slug}/audits/`}>audit opinions</Link> page) but their findings have not yet been coded. They are listed, not estimated.</p>
        <ul className="how">{f.gaps.map((g) => <li key={`${g.entity}${g.fy}`}>{g.entityLabel}, FY {g.fy}: {g.reason}</li>)}</ul>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
