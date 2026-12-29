// Release 28.7: one static HTML fragment per ledger measure (/counties/siaya/ledger/measure-<key>.html). The page
// server-renders the default measure only; components/LedgerView.js loads another measure's fragment when it is
// chosen, and without JS lists plain links to these files. Fragments are noindex, not in the sitemap, and covered by
// the data-obs and leak scans (scripts/check-fragments.js, scripts/test-unpublished-counties.js).
import { fragmentResponse } from '../../../../../lib/fragment';
import { MeasureBlock } from '../../../../../components/LedgerTables';
import { ledger } from '../../../../../lib/ledger';
import { plainDeep } from '../../../../../lib/plain';
import { OsrB3Records } from '../../../../../components/siaya/Layers';

const OSR = ['/learn/#own-source-revenue', 'own-source revenue, FIF and A-i-A explained'];
export const dynamic = 'force-static';
export const dynamicParams = false;
const l = plainDeep(ledger());
// Also the records table behind the own-source revenue B3 charts (table-calc-b3.html; coordinator, 24 Dec 2026).
export const generateStaticParams = () => [...l.measures.map((m) => ({ fragment: `measure-${m.key}.html` })), { fragment: 'table-calc-b3.html' }];
export async function GET(_req, context) {
  const params = await context.params;
  if (params.fragment === 'table-calc-b3.html') return fragmentResponse({ title: 'Siaya: own-source revenue against target, real and per person, every record with inputs', page: '/counties/siaya/ledger/', id: 'calc-b3', explain: OSR, body: <OsrB3Records /> });
  const m = l.measures.find((x) => `measure-${x.key}.html` === params.fragment);
  return fragmentResponse({ title: `Siaya: ${m.label}, every source by year and open cases`, page: '/counties/siaya/ledger/', id: m.key, explain: OSR, body: <MeasureBlock measure={m} l={l} /> });
}
