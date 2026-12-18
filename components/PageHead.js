import Link from 'next/link';
import ShareRow from './ShareRow';

// On a county page the heading names the county ("Kisumu: fiscal reconciliation"), so no two counties share an H1
// (owner directive 18 Dec 2026); a title that already names the county is kept as it is.
const withCounty = (title, county) => (county && typeof title === 'string' && !title.includes(county.name)
  ? `${county.name}: ${/^[A-Z][a-z]/.test(title) ? title[0].toLowerCase() + title.slice(1) : title}` : title);

export default function PageHead({ eyebrow, title, sub, path, shareText, county }) {
  return (
    <header>
      {county ? (
        <nav aria-label="Breadcrumb"><p className="eyebrow"><Link href="/counties/">Counties</Link> · <Link href={`/counties/${county.slug}/`}>{county.name}</Link> · {eyebrow}</p></nav>
      ) : <p className="eyebrow">{eyebrow}</p>}
      <h1>{withCounty(title, county)}</h1>
      {sub && <p className="page-sub">{sub}</p>}
      {path && <ShareRow path={path} text={shareText || title} />}
    </header>
  );
}
