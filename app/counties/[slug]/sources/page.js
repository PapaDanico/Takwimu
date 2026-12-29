import Link from 'next/link';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import { paramsFor } from '../../../../components/county/params';
import * as cp from '../../../../lib/county-pages';
import { hoistNotes } from '../../../../lib/format';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('sources');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/sources/`, { title: `${m.name}: sources`, description: `Every document cited on the ${m.name} County pages: publisher, publication date, period, link, licence and SHA-256 hash where held.` });
}

// Page keys a source is used on (lib/county-pages.js sources): the label is the page title, the route its key.
const USED = { ...cp.PAGE_TITLES, people: 'Population', wards: 'Wards and constituencies' };

export default async function CountySources(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const list = cp.sources(slug);
  const licText = (s) => s.licence || 'Licence not stated: cite and link.';
  const licH = hoistNotes(list.map(licText));
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Sources" title="Sources"
        sub={`Every document cited on the ${m.name} County pages, with its publisher, date, link, licence and, where the file is held, its SHA-256 hash so that anyone can check they have the same copy.`}
        path={`/counties/${slug}/sources/`} shareText={`${m.name}: sources`} />
      {m.pages.some((x) => ['health', 'education', 'economy', 'governance', 'agriculture', 'environment', 'social', 'safety'].includes(x)) ? (
        <section className="card" aria-labelledby="abstract-tables">
          <h2 id="abstract-tables">How the statistical abstract tables are read</h2>
          <ul className="how">
            <li>Every table on the sector pages is reproduced row by row as printed in the {m.name} County Statistical Abstract 2024, published by KNBS with the County Government. The source line under each table names the county department that supplied it; most figures are administrative records, not surveys.</li>
            <li>Rows are KNBS sub-counties (including Kadibo, which has no IEBC constituency), wards, categories or groups, as printed. A sub-county total is never shared out to wards.</li>
            <li>A cell the abstract does not print is shown as not printed, never as zero. Totals are the abstract&rsquo;s own; nothing is added up on this site.</li>
            <li>Each value carries its PDF and printed page, how it was read and its confidence, and is labelled provisional until a reviewer approves it.</li>
            <li>Most abstract tables were machine-parsed from the PDF text layer (every data line parsed, one cell per column); each table&rsquo;s citation names how it was read.</li>
            <li>&ldquo;Needs page check&rdquo; marks a value read from the PDF text layer and not yet compared with the page image. Most abstract tables were read this way, so most of their values carry the mark.</li>
          </ul>
        </section>
      ) : null}

      <section className="card" aria-labelledby="src-list">
        <h2 id="src-list">{list.length} documents</h2>
        <p className="lead">The documents are linked, not copied: most publishers do not license redistribution. A hash identifies the exact file read; &ldquo;not held&rdquo; means the figure was read from a copy whose hash was not recorded.</p>
        <TableWrap label={`${m.name}: documents cited`}>
          <table className="data" id="sources">
            <caption className="sr-only">Documents cited on the {m.name} County pages, with publisher, publication date, period, pages that use them, licence and hash</caption>
            <thead><tr><th scope="col">Document</th><th scope="col">Publisher</th><th scope="col">Published</th><th scope="col">Used on</th><th scope="col">Licence and hash</th></tr></thead>
            <tbody>
              {list.map((s) => {
                const lic = licText(s);
                const lIdx = licH.indexOf(lic);
                return (
                  <tr key={s.id} id={`src-${s.id}`}>
                    <th scope="row">{s.url ? <a href={s.url} rel="noopener">{s.title}</a> : s.title}{s.period ? <><br /><small>{s.period}</small></> : null}</th>
                    <td data-dup="cite">{s.publisher || 'Not stated'}</td>
                    <td>{s.published || 'Not stated'}</td>
                    <td>{s.used_on.map((u, i) => <span key={u}>{i ? ', ' : ''}<Link href={`/counties/${slug}/${u}/`}>{USED[u] || u}</Link></span>)}</td>
                    <td><small>{licH.all ? 'Shared licence (below).' : lIdx ? `See licence ${lIdx}.` : lic}</small><br /><small className="hash">SHA-256: {s.sha256 ? <code>{s.sha256}</code> : 'not held'}</small></td>
                  </tr>
                );
              })}
            </tbody>
            {licH.all ? <tfoot><tr><td colSpan={5}><small className="cite">Licence (every document above): {licH.all}</small></td></tr></tfoot> : null}
          </table>
        </TableWrap>
        {licH.notes.length ? (
          <>
            <h3 id="shared-licences">Licences shared by several documents</h3>
            <ol className="how" aria-label="Shared licences">{licH.notes.map((l) => <li key={l}><small>{l}</small></li>)}</ol>
          </>
        ) : null}
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={`/counties/${slug}/sources/`} />
  </>);
}
