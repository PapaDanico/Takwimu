// Release 28.7 (coordinator, 24 Dec 2026): the full list of primary official documents of a county research library
// as a static fragment (/counties/<slug>/library/table-library.html); the page shows a summary, the ten most recent and
// a "Full list" that loads it.
import { fragmentResponse } from '../../../../../lib/fragment';
import LibraryTable, { LIBRARY_FRAGMENT_CLASS } from '../../../../../components/county/LibraryTable';
import { paramsFor } from '../../../../../components/county/params';
import * as cp from '../../../../../lib/county-pages';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('library').filter(({ slug }) => cp.library(slug).groups.some((g) => g.evidence_class === LIBRARY_FRAGMENT_CLASS)).map(({ slug }) => ({ slug, fragment: 'table-library.html' }));
export async function GET(_req, context) {
  const params = await context.params;
  const m = cp.meta(params.slug);
  const g = cp.library(params.slug).groups.find((x) => x.evidence_class === LIBRARY_FRAGMENT_CLASS);
  return fragmentResponse({ title: `${m.name} research library: ${g.evidence_class}, all ${g.docs.length} documents`, page: `/counties/${params.slug}/library/`, id: 'library', explain: ['/learn/#own-source-revenue', 'own-source revenue explained'], values: false, body: <LibraryTable m={m} g={g} /> });
}
