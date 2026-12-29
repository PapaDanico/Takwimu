// Value-free static HTML fragment for the full Siaya Source Library list (no-JS fallback for /counties/siaya/sources/).
import { fragmentResponse } from '../../../../../lib/fragment';
import lib from '../../../../../data/source-library.json';
import { STATUS, COVERAGE } from '../../../../../lib/source-library';

export const dynamic = 'force-static';
export const dynamicParams = false;

export const generateStaticParams = () => [{ fragment: 'table-library.html' }];

function SiayaLibraryTable() {
  return (
    <table className="data">
      <caption>Siaya Source Library: all {lib.documents.length} documents</caption>
      <thead>
        <tr>
          <th scope="col">ID</th>
          <th scope="col">Title</th>
          <th scope="col">Publisher</th>
          <th scope="col">Period</th>
          <th scope="col">Status</th>
          <th scope="col">Coverage</th>
        </tr>
      </thead>
      <tbody>
        {lib.documents.map((d) => (
          <tr key={d.document_id} id={`doc-${d.document_id}`}>
            <td><code>{d.document_id}</code></td>
            <th scope="row"><a href={d.source_url} rel="noopener">{d.title}</a></th>
            <td>{d.publisher}</td>
            <td>{d.reference_period}</td>
            <td>{STATUS[d.retrieval_status]?.label || d.retrieval_status}</td>
            <td>{COVERAGE[d.geographic_coverage] || d.geographic_coverage}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export async function GET() {
  return fragmentResponse({
    title: `Siaya Source Library: all ${lib.documents.length} documents`,
    page: '/counties/siaya/sources/',
    id: 'siaya-library',
    explain: ['/learn/#own-source-revenue', 'own-source revenue explained'],
    values: false,
    body: <SiayaLibraryTable />,
  });
}
