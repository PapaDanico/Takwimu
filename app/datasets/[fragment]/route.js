// Static HTML fragments for /datasets/:
// - table-provenance.html: "Where each figure was read" page reference tables (values with data-obs).
// - table-catalogue.html: no-JS static table of all datasets (value-free document index).
import { fragmentResponse } from '../../../lib/fragment';
import { ProvenanceTables } from '../../../components/SeriesProvenance';
import { catalogue } from '../../../lib/explore';

export const dynamic = 'force-static';
export const dynamicParams = false;

const OSR = ['/learn/#own-source-revenue', 'own-source revenue explained'];

export const generateStaticParams = () => [
  { fragment: 'table-provenance.html' },
  { fragment: 'table-catalogue.html' },
];

function CatalogueTable() {
  const datasets = catalogue();
  return (
    <table className="data">
      <caption>Takwimu Kenya dataset catalogue: all {datasets.length} datasets</caption>
      <thead>
        <tr>
          <th scope="col">Dataset</th>
          <th scope="col">Sector</th>
          <th scope="col">Period</th>
          <th scope="col">Status</th>
          <th scope="col">Source</th>
          <th scope="col">Downloads</th>
        </tr>
      </thead>
      <tbody>
        {datasets.map((d) => (
          <tr key={d.id} id={d.id}>
            <th scope="row">{d.title}</th>
            <td>{d.sectorLabel}</td>
            <td>{d.period.from} to {d.period.to}</td>
            <td>{d.status}</td>
            <td><a href={d.source_url} rel="noopener">{d.source}</a></td>
            <td>{d.files.csv ? <><a href={d.files.csv}>CSV</a> / <a href={d.files.json}>JSON</a></> : 'Link and cite only'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export async function GET(_req, context) {
  const { fragment } = await context.params;
  if (fragment === 'table-catalogue.html') {
    return fragmentResponse({
      title: 'Datasets catalogue: all datasets',
      page: '/datasets/',
      id: 'catalogue',
      explain: OSR,
      values: false,
      body: <CatalogueTable />,
    });
  }
  return fragmentResponse({
    title: 'Siaya ten-year series: where each figure was read',
    page: '/datasets/',
    id: 'provenance',
    explain: OSR,
    body: <ProvenanceTables />,
  });
}
