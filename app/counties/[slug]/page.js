import Link from 'next/link';
import PageHead from '../../../components/PageHead';
import { COUNTIES, bySlug } from '../../../lib/counties';
import KenyaMap from '../../../components/KenyaMap';
import { pageMeta } from '../../../lib/page-meta';
import CountyHub from '../../../components/county/CountyHub';
import { ON_PAGES } from '../../../lib/county-pages';

// Every county except Siaya (its own routes under app/counties/siaya/). A county published from the registry
// (lib/county-states.js, lib/county-registry.js) gets its hub; every other county the "in preparation" page.
export const dynamicParams = false;
export function generateStaticParams() {
  return COUNTIES.filter((c) => c.slug !== 'siaya' && (!c.published || ON_PAGES.includes(c.slug))).map((c) => ({ slug: c.slug }));
}
export async function generateMetadata(props) {
  const params = await props.params;
  const c = bySlug(params.slug);
  if (ON_PAGES.includes(params.slug)) return pageMeta(`/counties/${params.slug}/`, { title: `${c.name} County`, description: `${c.name} County public finance: budget, spending, own-source revenue, pending bills, audit opinions and population, every figure with its official source and page, conflicting sources side by side.` });
  // A county still in preparation shows the same status text as every other one, so it is kept out of search and out
  // of the sitemap until it is reviewable (owner directive 18 Dec 2026); the URL stays for the map and the finder.
  return pageMeta(`/counties/${params.slug}/`, { title: `${c ? c.name : 'County'} County`, description: `Status of ${c ? c.name : 'this county'} on Takwimu Kenya: what is published and what is still needed.`, robots: { index: false, follow: true } });
}

const NEEDED = [
  'Approved budget and actual spending for ten fiscal years, from the Controller of Budget annual county reports',
  'Revenue the county raises itself and its pending bills, with the definition each report uses',
  'Auditor-General opinions on the County Executive accounts for the same years',
  'Population and sub-county counts from the Kenya National Bureau of Statistics censuses',
  'County health and poverty indicators from the Demographic and Health Surveys and KNBS',
  'A checked boundary file for the county and its sub-counties',
];

export default async function CountyPending(props) {
  const params = await props.params;
  if (ON_PAGES.includes(params.slug)) return <CountyHub slug={params.slug} />;
  const c = bySlug(params.slug);
  return (
    <main id="main" className="wrap page">
      <PageHead county={{ slug: c.slug, name: c.name }} eyebrow={`County ${String(c.code).padStart(2, '0')}`} title={`${c.name} County: in preparation`} sub="This county page is being prepared. Until its figures meet the same evidence standard as every published county, we show no estimates or national averages in their place." path={`/counties/${c.slug}/`} shareText={`${c.name} County on Takwimu Kenya`} />
      <section className="card" aria-labelledby="loc-h">
        <h2 id="loc-h">Where {c.name} is</h2>
        <KenyaMap focus={c.slug} listHref="#need-h" ariaLabel={`Map of Kenya with ${c.name} County highlighted`} />
      </section>
      <section className="card" aria-labelledby="need-h">
        <h2 id="need-h">What a published county page needs</h2>
        <ul className="steps">{NEEDED.map((n) => <li key={n}>{n}</li>)}</ul>
        <p className="how">Each figure carries its source, retrieval date, confidence rating and any conflict between reports, exactly as for every published county. Gaps are listed, never filled. If you hold a primary document for this county, you can help: report it through the link in the footer.</p>
      </section>
      <section className="card" aria-labelledby="meanwhile-h">
        <h2 id="meanwhile-h">While you wait</h2>
        <ul className="steps">
          <li><Link href="/method/">How we check every figure</Link></li>
          <li><Link href="/counties/">Back to all 47 counties</Link></li>
        </ul>
      </section>
    </main>
  );
}
