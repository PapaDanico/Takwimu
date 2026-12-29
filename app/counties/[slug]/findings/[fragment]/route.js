// Release 28.7: static fragments for the findings of each audited body and year with more than FRAG_FINDINGS
// findings (/counties/<slug>/findings/table-<group>.html); the page shows a summary and a "Full table" that loads it.
import { fragmentResponse } from '../../../../../lib/fragment';
import FindingsTable, { FRAG_FINDINGS, groupId } from '../../../../../components/county/FindingsTable';
import { paramsFor } from '../../../../../components/county/params';
import * as cp from '../../../../../lib/county-pages';

export const dynamic = 'force-static';
export const dynamicParams = false;
const large = (slug) => cp.findings(slug).groups.filter((g) => g.list.length > FRAG_FINDINGS);
export const generateStaticParams = () => paramsFor('findings').flatMap(({ slug }) => large(slug).map((g) => ({ slug, fragment: `table-${groupId(g)}.html` })));
export async function GET(_req, context) {
  const params = await context.params;
  const g = large(params.slug).find((x) => `table-${groupId(x)}.html` === params.fragment);
  return fragmentResponse({ title: `${cp.meta(params.slug).name}: audit findings, ${g.entityLabel}, FY ${g.fy}`, page: `/counties/${params.slug}/findings/`, id: groupId(g), explain: ['/learn/#own-source-revenue', 'own-source revenue, FIF and A-i-A explained'], body: <FindingsTable g={g} /> });
}
