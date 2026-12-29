import Link from 'next/link';
import PageHead from '../../../../components/PageHead';
import PageToc from '../../../../components/PageToc';
import CountyNav from '../../../../components/county/CountyNav';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import AbstractTables, { KeyFigures, keyFigures } from '../../../../components/county/AbstractTables';
import { paramsFor } from '../../../../components/county/params';
import { pageMeta } from '../../../../lib/page-meta';
import * as cp from '../../../../lib/county-pages';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('health');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/health/`, { title: `${m.name}: health`, description: `${m.name} County health statistics from the KNBS County Statistical Abstract 2024: health facilities by type and ownership, beds and cots, and facilities against the norm by sub-county, community health promoters by ward, bed capacity, cancer cases and screening, HIV clients on treatment, malaria cases and deaths and outpatient use by sub-county, 2019-2023, each table as printed with its page.` });
}

export default async function CountyHealth(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const tables = cp.abstractTables(slug, cp.sectorTables(slug, 'health'));
  const base = `/counties/${slug}/health/`;
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Health" title="Health"
        sub={`Health services and disease in ${m.name} County, 2019 to 2023, from the county statistical abstract: each table as KNBS and the county printed it, with its page.`}
        path={base} shareText={`${m.name}: health statistics`} />
      <PageToc items={[...(keyFigures(tables).length ? [['key-figures', 'Key figures']] : []), ...tables.map((t) => [`t-${t.id}`, t.title.replace(/^Table [\d.]+:\s*/, '').replace(/ by Sub County.*| \d{4}-\d{4}$/, '')])]} />
      <section className="card gold" aria-labelledby="h-read">
        <h2 id="h-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={cp.datasets(slug)} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li><Link href={`/counties/${slug}/sources/#abstract-tables`}>How the statistical abstract tables are read</Link></li>
          <li>Two tables print each sub-county twice, once per age group (HIV clients on treatment; malaria cases): the age group is part of the row label. In the HIV table, 2023 shows more males than females in every row, the reverse of 2020-2022; the columns may be swapped in print. The values are kept as printed, at confidence 2 of 5.</li>
          <li>Health facilities, beds and cots, and facilities against the norm are printed by KNBS sub-county (eight, including Kadibo). They are not joined to IEBC constituencies or wards, which follow different boundaries, and not split across wards. Facility lists by ward (the national Kenya Master Health Facility List) are a gap: the registry site could not be reached when the data were collected.</li>
          <li>Household-survey health indicators (KDHS 2022) are on the <Link href={`/counties/${slug}/indicators/`}>indicators</Link> page.</li>
        </ul>
      </section>
      <KeyFigures tables={tables} name={m.name} />
      <AbstractTables tables={tables} fragBase={base} />
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
