// Release 28.7: static fragments for the large statistical abstract tables of a county kind page
// (/counties/<slug>/<kind>/table-<id>.html). Used by app/counties/[slug]/{education,health}/[fragment]/route.js; the
// page shows each one's summary and a "Full table" that loads it (components/county/AbstractTables.js).
import * as cp from '../../lib/county-pages';
import { paramsFor } from './params';
import { FullTable, isLarge } from './AbstractTables';
import { fragmentResponse } from '../../lib/fragment';

const large = (slug, kind) => cp.abstractTables(slug, cp.sectorTables(slug, kind)).filter(isLarge);
export const abstractFragmentParams = (kind) => paramsFor(kind).flatMap(({ slug }) => large(slug, kind).map((t) => ({ slug, fragment: `table-${t.id}.html` })));
export function abstractFragment(kind, params) {
  const t = large(params.slug, kind).find((x) => `table-${x.id}.html` === params.fragment);
  return fragmentResponse({ title: `${cp.meta(params.slug).name}: ${t.title}`, page: `/counties/${params.slug}/${kind}/`, id: t.id, body: <FullTable t={t} /> });
}
