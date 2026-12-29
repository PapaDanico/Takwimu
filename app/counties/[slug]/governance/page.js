import SectorPage from '../../../../components/county/SectorPage';
import CbtsSections, { CBTS_TOC } from '../../../../components/county/CbtsSections';
import { paramsFor } from '../../../../components/county/params';
import { pageMeta } from '../../../../lib/page-meta';
import * as cp from '../../../../lib/county-pages';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('governance');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/governance/`, { title: `${m.name}: governance and public services`, description: `${m.name} County budget transparency (IBP Kenya CBTS 2021 and 2022, each item as printed) and governance statistics from the KNBS County Statistical Abstract 2024: Huduma Centre customer flow by month, 2019-2023, as printed; registered voters by ward are on the wards page.` });
}

export default async function CountyGovernance(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const g = cp.isPublic(slug, 'governance') ? cp.cbts(slug) : null;
  return <SectorPage slug={slug} page="governance" sector="governance" title="Governance and public services" exclude={['csa24-1.7.1']}
    before={g ? <CbtsSections g={g} name={m.name} /> : null} beforeToc={g ? CBTS_TOC : []} tableHead={g ? 'Huduma Centre customer flow (county statistical abstract)' : null}
    sub={`How open ${m.name} County's budget process is, as the IBP Kenya budget transparency survey scores it in two editions, and use of the Huduma Centre month by month, 2019 to 2023, as the county statistical abstract prints it.`}
    notes={['Customer flow counts visits to the Huduma Centre, not distinct people. Audit opinions on the county accounts are on the audit page; registered voters by ward (abstract Table 1.7.1) are on the wards page.']}
    also={[[`/counties/${slug}/audits/`, 'audit opinions'], [`/counties/${slug}/wards/`, 'registered voters by ward']]} />;
}
