import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import { paramsFor } from '../../../../components/county/params';
import LibraryTable, { LIBRARY_FRAGMENT_CLASS, latest, libraryFragmentHref } from '../../../../components/county/LibraryTable';
import FragmentDetails from '../../../../components/FragmentDetails';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('library');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/library/`, { title: `${m.name}: research library`, description: `Every document gathered on ${m.name} County, grouped by what it can support: official reports and statistics that carry figures, and secondary copies, official claims, media reports and academic studies that are listed for context and never cited as fact.` });
}

const CLASS_NOTE = {
  'primary official': 'Reports and documents of the body responsible (county, Controller of Budget, Auditor-General, national agencies). They carry the figures used on this site.',
  'official statistics': 'Statistics published by KNBS and other official statisticians.',
  'official secondary': 'Official publications that summarise or analyse other bodies’ figures (for example a research institute’s policy brief). Labelled secondary where they are used.',
  'official mirror (secondary copy)': 'A copy of an official document republished by someone else (for example an audit report reprinted in a company’s annual report). Secondary: the original is the source.',
  'official claim (to reconcile)': 'A statement by the body concerned about itself (a press release, a utility’s self-report). It is the claimant’s statement, to be checked against a primary document.',
  'civil-society secondary': 'Summaries by civil-society organisations of official documents. Secondary: the official document is the source.',
  'media claim (to verify)': 'News reports. Each is a claim to verify, never cited as fact here: link and cite only, with the primary document that would confirm it where one is known.',
  'academic (contextual only)': 'Academic studies, for context only; never a primary source for a fiscal or official figure.',
};
const anchor = (k) => `lib-${k.replace(/[^a-z]+/g, '-').replace(/-+$/, '')}`;

export default async function CountyLibrary(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const L = cp.library(slug);
  const base = `/counties/${slug}/library/`;
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Research library" title="Research library"
        sub={`${L.total} documents gathered on ${m.name} County, grouped by what each can support. Only official reports and statistics carry figures on this site; everything else is listed for context and never cited as fact.`}
        path={base} shareText={`${m.name}: research library`} />
      <PageToc items={[['lib-read', 'How to read this page'], ...L.groups.map((g) => [anchor(g.evidence_class), `${g.evidence_class[0].toUpperCase()}${g.evidence_class.slice(1)} (${g.docs.length})`])]} />

      <section className="card gold" aria-labelledby="lib-read">
        <h2 id="lib-read">How to read this page</h2>
        <p>Register status: {L.meta.status}. The register records documents, not values; the documents actually cited beside a figure are on the <Link href={`/counties/${slug}/sources/`}>sources</Link> page.</p>
        <ul className="how">
          <li>Documents are linked, not copied: no document is redistributed. {L.held} are held here as a copy that was read, identified by its SHA-256 hash; the rest are linked only. {L.duplicates ? `${L.duplicates} duplicate records are listed once.` : ''}</li>
          <li>Licence and reuse are as recorded for each document; where no licence is stated, reuse is not assumed.</li>
          <li>Media reports, official claims, secondary copies and academic studies are marked <span className="tag warn">Secondary: not cited as fact</span>. They point to what to check, not to what is true.</li>
          <li>People are named by role only; contractor names are withheld.</li>
          <li>Many document titles name own-source revenue (money the county raises itself, including hospital revenue): <Link href="/learn/#own-source-revenue">own-source revenue explained</Link>.</li>
        </ul>
        <TableWrap label={`${m.name}: library documents by evidence class`}>
          <table className="data">
            <caption className="sr-only">Number of documents in the {m.name} research library by evidence class, and whether that class may be cited as fact</caption>
            <thead><tr><th scope="col">Evidence class</th><th scope="col">Documents</th><th scope="col">Cited as fact on this site</th></tr></thead>
            <tbody>{L.groups.map((g) => <tr key={g.evidence_class}><th scope="row"><a href={`#${anchor(g.evidence_class)}`}>{g.evidence_class}</a></th><td>{g.docs.length}</td><td>{g.citable ? 'Yes, with source and page' : 'No: link and cite only'}</td></tr>)}</tbody>
          </table>
        </TableWrap>
      </section>

      {L.groups.map((g) => (
        <section className="card" key={g.evidence_class} aria-labelledby={anchor(g.evidence_class)}>
          <h2 id={anchor(g.evidence_class)}>{g.evidence_class[0].toUpperCase()}{g.evidence_class.slice(1)}</h2>
          <p className="how">{CLASS_NOTE[g.evidence_class] || ''}{g.citable ? null : <> <span className="tag warn">Secondary: not cited as fact</span></>}</p>
          {g.evidence_class === LIBRARY_FRAGMENT_CLASS ? (() => {
            const years = {}; g.docs.forEach((d) => { const y = (d.published.match(/^\d{4}/) || ['not stated'])[0]; years[y] = (years[y] || 0) + 1; });
            const pubs = {}; g.docs.forEach((d) => { pubs[d.publisher] = (pubs[d.publisher] || 0) + 1; });
            const top = Object.entries(pubs).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
            const dated = Object.keys(years).filter((y) => y !== 'not stated').sort();
            return (
              <>
                <p className="how" data-table-summary="library">Summary: {g.docs.length} documents, published {dated[0]} to {dated[dated.length - 1]}{years['not stated'] ? ` (${years['not stated']} with no date stated)` : ''}. By publisher: {top.slice(0, 6).map(([p, n]) => `${p} ${n}`).join('; ')}{top.length > 6 ? `; ${top.slice(6).reduce((a, [, n]) => a + n, 0)} from ${top.length - 6} others` : ''}. The ten most recent:</p>
                <LibraryTable m={m} g={g} docs={latest(g.docs, 10)} label={`${g.evidence_class}, ten most recent`} />
                <FragmentDetails href={libraryFragmentHref(slug)} summary="Full list" label={`all ${g.docs.length} ${g.evidence_class} documents`} />
              </>
            );
          })() : <LibraryTable m={m} g={g} />}
        </section>
      ))}
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
