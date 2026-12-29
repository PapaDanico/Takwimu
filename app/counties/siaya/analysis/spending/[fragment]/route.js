// Static HTML fragments for the large calculation record tables on /counties/siaya/analysis/spending/
// (same Release 28.7 pattern as table-calc-b3.html on /counties/siaya/ledger/).
import { fragmentResponse } from '../../../../../../lib/fragment';
import { WageBillRecords, DevShareRecords } from '../../../../../../components/siaya/Layers';
import { PrintedRecalculatedRecords } from '../../../../../../components/siaya/AnalysisCalc';

export const dynamic = 'force-static';
export const dynamicParams = false;

const OSR = ['/learn/#own-source-revenue', 'own-source revenue explained'];
const PAGE = '/counties/siaya/analysis/spending/';

export const generateStaticParams = () => [
  { fragment: 'table-calc-b1.html' },
  { fragment: 'table-calc-b2.html' },
  { fragment: 'table-calc-a3.html' },
];

export async function GET(_req, context) {
  const { fragment } = await context.params;
  if (fragment === 'table-calc-b1.html') {
    return fragmentResponse({ title: 'Siaya: wage bill as a share of total revenue, every record with inputs', page: PAGE, id: 'calc-b1', explain: OSR, body: <WageBillRecords /> });
  }
  if (fragment === 'table-calc-b2.html') {
    return fragmentResponse({ title: 'Siaya: development share of budget and spending, every record with inputs', page: PAGE, id: 'calc-b2', explain: OSR, body: <DevShareRecords /> });
  }
  return fragmentResponse({ title: 'Siaya: share of budget spent (printed and recalculated), every record with inputs', page: PAGE, id: 'calc-a3', explain: OSR, body: <PrintedRecalculatedRecords /> });
}
