import Link from 'next/link';
import PageHead from '../../components/PageHead';
import { pageMeta } from '../../lib/page-meta';

export const metadata = pageMeta('/faq/', {
  title: 'Frequently asked questions',
  description: 'Answers to common questions about where Takwimu numbers come from, how current they are and how to use them.',
});

// Each answer is one line and a link to the page that explains it (owner directive 18 Dec 2026: one home per concept).
// Method, Learn, Terms and Privacy hold the full text; who runs Takwimu is stated on the Terms page only.
const L = (href, text) => <Link href={href}>{text}</Link>;
const FAQS = [
  { q: 'Where do the numbers come from?', a: <>Official public documents, chiefly the Controller of Budget and Auditor-General reports, county plans and the census: {L('/method/#sources', 'Method, sources')}.</> },
  { q: 'Why do some figures have two values?', a: <>Official reports sometimes disagree; both values are shown, never averaged: {L('/method/#conflicts', 'Method, when sources disagree')}.</> },
  { q: 'What does the confidence score mean?', a: <>A grade from 1 to 5 of how a figure was read and checked: {L('/method/#confidence', 'Method, confidence')}.</> },
  { q: 'How far back does the data go, and why are some years missing?', a: <>At least ten years where the documents exist; a missing year is a gap with its reason, never estimated: {L('/method/#known-gaps', 'Method, known gaps')}.</> },
  { q: 'Are the shilling amounts adjusted for inflation?', a: <>Only where a chart says so; otherwise amounts are nominal: {L('/learn/#nominal-real', 'Learn, nominal and real')} and {L('/method/#prices', 'Method, prices')}.</> },
  { q: 'Does Takwimu say whether the county is doing well or badly?', a: <>No. We report what the documents say and do not score or rank named officials: {L('/method/#people', 'Method, named people')}.</> },
  { q: 'What is the difference between budget, release and spending?', a: <>The plan, the money the county may withdraw, and what was paid out: {L('/learn/#money-out', 'Learn, money out')} and {L('/learn/#pending-bills', 'pending bills')}.</> },
  { q: 'Why does a high audit opinion not always mean good money management?', a: <>An opinion covers the accounts, not whether projects were wise or finished: {L('/learn/#audit-opinion', 'Learn, audit opinion')}.</> },
  { q: 'Who runs Takwimu, and who pays for it?', a: <>See the {L('/terms/', 'Terms of use')}. The site is free and carries no advertising.</> },
  { q: 'Which counties are published, and when will others be added?', a: <>Siaya and Kisumu; the others are added when their figures meet the same rules: {L('/counties/', 'all 47 counties')}.</> },
  { q: 'How often is the data updated?', a: 'When new official reports are published and we have read and checked them; the newest fiscal year is always the slowest to appear. Each page shows when its data was last checked.' },
  { q: 'Can I reuse the charts, text and data, for example in a classroom or a news story?', a: <>Yes, with credit: {L('/terms/#reuse', 'Terms, reuse')}. Downloads are on {L('/datasets/', 'Datasets')}.</> },
  { q: 'Do you collect my personal data or use cookies?', a: <>No: no forms, accounts, analytics or cookies. {L('/privacy/', 'Privacy notice')}.</> },
  { q: 'What does "read from a scanned page" mean for accuracy?', a: <>Text recognition can misread digits, so such figures get extra checks and a lower score: {L('/method/#checks', 'Method, checks')}.</> },
  { q: 'Is the site accessible, and can I print it?', a: 'We build to WCAG 2.2 level AA as far as we can test. Every chart has a table view, and pages print without menus. If you meet a barrier, tell us with the Report an error link.' },
  { q: 'How do I report a mistake, contact you or complain?', a: <>Use the Report an error link at the top of every page (WhatsApp). How a correction is shown: {L('/method/#corrections', 'Method, corrections')}.</> },
];

export default function Faq() {
  return (
    <main id="main" className="wrap page">
      <PageHead eyebrow="Help" title="Frequently asked questions" sub="How to read, trust and reuse the numbers on this site." path="/faq/" shareText="Takwimu Kenya: frequently asked questions" />
      <section className="card faq" aria-label="Questions and answers">
        {FAQS.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p className="ans">{f.a}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
