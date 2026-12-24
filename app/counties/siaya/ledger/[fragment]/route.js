// Release 28.7: one static HTML fragment per ledger measure (/counties/siaya/ledger/measure-<key>.html). The page
// server-renders the default measure only; components/LedgerView.js loads another measure's fragment when it is
// chosen, and without JS lists plain links to these files. Fragments are noindex, not in the sitemap, and covered by
// the data-obs and leak scans (scripts/check-fragments.js, scripts/test-unpublished-counties.js).
import { fragmentResponse } from '../../../../../lib/fragment';
import { MeasureBlock } from '../../../../../components/LedgerTables';
import { ledger } from '../../../../../lib/ledger';
import { plainDeep } from '../../../../../lib/plain';

const OSR = ['/learn/#own-source-revenue', 'own-source revenue, FIF and A-i-A explained'];
export const dynamic = 'force-static';
export const dynamicParams = false;
const l = plainDeep(ledger());
export const generateStaticParams = () => l.measures.map((m) => ({ fragment: `measure-${m.key}.html` }));
export function GET(_req, { params }) {
  const m = l.measures.find((x) => `measure-${x.key}.html` === params.fragment);
  return fragmentResponse({ title: `Siaya: ${m.label}, every source by year and open cases`, page: '/counties/siaya/ledger/', id: m.key, explain: OSR, body: <MeasureBlock measure={m} l={l} /> });
}
