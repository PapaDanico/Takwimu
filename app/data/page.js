import Moved, { movedMetadata } from '../../components/Moved';

// The Siaya ten-year series page (files, where each figure was read, the conflict register, open questions) was folded
// into /datasets/ (owner directive 18 Dec 2026: one data page). Netlify redirects /data/ there with a 301; this static
// page does the same where the redirect rules do not run. Anchors (#conflicts, #page-references) are kept.
export const metadata = movedMetadata('Data', '/datasets/');

export default function DataMoved() {
  return <Moved title="The Siaya ten-year series, its sources and the conflict register" to="/datasets/" label="Datasets" />;
}
