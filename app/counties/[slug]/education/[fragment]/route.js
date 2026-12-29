// Release 28.7: static fragments for this page's large abstract tables (components/county/abstractFragments.js).
import { abstractFragment, abstractFragmentParams } from '../../../../../components/county/abstractFragments';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => abstractFragmentParams('education');
export async function GET(_req, context) {
  const params = await context.params;
  return abstractFragment('education', params);
}
