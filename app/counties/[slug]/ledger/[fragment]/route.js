// Release 28.7: one static HTML fragment per ledger measure (/counties/<slug>/ledger/measure-<key>.html) for the
// counties published from the registry. See app/counties/siaya/ledger/[fragment]/route.js.
import { fragmentResponse } from '../../../../../lib/fragment';
import { MeasureBlock } from '../../../../../components/LedgerTables';
import { paramsFor } from '../../../../../components/county/params';
import * as cp from '../../../../../lib/county-pages';

const OSR = ['/learn/#own-source-revenue', 'own-source revenue, FIF and A-i-A explained'];
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('ledger').flatMap(({ slug }) => cp.ledger(slug).measures.map((m) => ({ slug, fragment: `measure-${m.key}.html` })));
export async function GET(_req, context) {
  const params = await context.params;
  const l = cp.ledger(params.slug);
  const m = l.measures.find((x) => `measure-${x.key}.html` === params.fragment);
  return fragmentResponse({ title: `${cp.meta(params.slug).name}: ${m.label}, every source by year and open cases`, page: `/counties/${params.slug}/ledger/`, id: m.key, explain: OSR, body: <MeasureBlock measure={m} l={l} curatedBase={`/counties/${params.slug}/ledger/#`} unclassed /> });
}
