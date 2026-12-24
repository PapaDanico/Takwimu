// One evidence class of a county research library as a table: on the library page and, for the primary official
// documents, the static fragment table-library.html (Release 28.7, coordinator 24 Dec 2026;
// app/counties/[slug]/library/[fragment]/route.js). Documents are linked, not copied; contractor names are withheld.
import TableWrap from '../TableWrap';

const STATUS = { held: 'Held here', 'link-only': 'Linked, not held' };
export const LIBRARY_FRAGMENT_CLASS = 'primary official';
export const libraryFragmentHref = (slug) => `/counties/${slug}/library/table-library.html`;
// The most recent documents first: published dates are ISO (YYYY, YYYY-MM or YYYY-MM-DD) or "not stated".
export const latest = (docs, n) => docs.filter((d) => /^\d{4}/.test(d.published)).sort((a, b) => b.published.localeCompare(a.published) || a.id.localeCompare(b.id)).slice(0, n);

export default function LibraryTable({ m, g, docs = g.docs, label = g.evidence_class }) {
  return (
    <TableWrap label={`${m.name} library: ${label}`}>
      <table className="data">
        <caption className="sr-only">{m.name} research library, {g.evidence_class}: title, publisher, date, period, whether held, reuse terms{g.citable ? '' : ' and the primary document that would confirm it'}</caption>
        <thead><tr><th scope="col">Document</th><th scope="col">Publisher</th><th scope="col">Published</th><th scope="col">Held</th><th scope="col">Reuse</th>{g.citable ? null : <th scope="col">To confirm against</th>}</tr></thead>
        <tbody>
          {docs.map((d) => (
            <tr key={d.id} id={`doc-${d.id}`}>
              <th scope="row">{d.url ? <a href={d.url} rel="noopener nofollow">{d.title}</a> : d.title}{d.period && d.period !== d.published ? <><br /><small>Period: {d.period}</small></> : null}</th>
              <td data-dup="cite">{d.publisher}</td>
              <td>{d.published}</td>
              <td>{STATUS[d.status] || d.status}{d.sha256 ? <><br /><small className="mono" title={d.sha256}>SHA-256 {d.sha256.slice(0, 12)}&hellip;</small></> : null}</td>
              <td><small>{d.data_reuse}</small></td>
              {g.citable ? null : <td><small>{d.primary_backing || 'No primary document identified yet'}</small></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>  );
}
