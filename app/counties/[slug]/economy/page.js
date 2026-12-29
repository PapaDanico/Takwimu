import SectorPage from '../../../../components/county/SectorPage';
import GcpSections, { GCP_TOC } from '../../../../components/county/GcpSections';
import { paramsFor } from '../../../../components/county/params';
import { pageMeta } from '../../../../lib/page-meta';
import * as cp from '../../../../lib/county-pages';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('economy');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/economy/`, { title: `${m.name}: economy and markets`, description: `${m.name} County Gross County Product from the KNBS GCP 2025 and GCP 2024 editions side by side (current and constant prices, by activity, revisions), and trade statistics from the County Statistical Abstract 2024, as printed with page references.` });
}

export default async function CountyEconomy(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const e = cp.isPublic(slug, 'gcp') ? cp.gcp(slug) : null;
  return <SectorPage slug={slug} page="economy" sector="economy" title="Economy and markets"
    before={e ? <GcpSections e={e} name={m.name} /> : null} beforeToc={e ? GCP_TOC : []} tableHead={e ? 'Trade and markets (county statistical abstract)' : null}
    sub={`${m.name} County's economy: Gross County Product from the two latest KNBS editions, side by side, and the county's weights and measures and market sheds, 2019 to 2023, as the statistical abstract prints them.`}
    notes={['The trade tables are counts of county trade services, not measures of the size of the economy; Gross County Product, above, is that measure.']}
    also={[[`/counties/${slug}/indicators/`, 'indicators (poverty, crops)'], [`/counties/${slug}/ledger/`, 'own-source revenue in the fiscal ledger'], ['/learn/#own-source-revenue', 'own-source revenue explained']]} />;
}
