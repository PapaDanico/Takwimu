import Moved, { movedMetadata } from '../../../components/Moved';

// How to read the reports (marks, review states, confidence scales, bibliography, snapshot, licence) was folded into
// the method page (owner directive 18 Dec 2026: one method page). Netlify redirects /reports/method/ there with a 301;
// this static page does the same where the redirect rules do not run.
export const metadata = movedMetadata('How to read these reports', '/method/');

export default function ReportsMethodMoved() {
  return <Moved title="How to read these reports" to="/method/#reports" label="the method page, reading the evidence reports" />;
}
