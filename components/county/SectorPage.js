import Link from 'next/link';
import PageHead from '../PageHead';
import PageToc from '../PageToc';
import CountyNav from './CountyNav';
import CountyProvisional from './CountyProvisional';
import AbstractTables, { KeyFigures, keyFigures } from './AbstractTables';
import * as cp from '../../lib/county-pages';

// A sector page built only from the county statistical abstract tables the registry makes public for that sector
// (lib/county-registry.js public_tables). Each table is shown as printed; `extra` adds sector-specific notes, `also`
// links pages where related figures are already shown.
const short = (t) => t.title.replace(/^Table [\d.]+:\s*/, '').replace(/ by Sub County.*$/, '').replace(/,? \d{4}(-\d{4}| and \d{4})?$/, '');

export default function SectorPage({ slug, page, sector, title, sub, notes = [], also = [], exclude = [], before = null, beforeToc = [], tableHead = null }) {
  const m = cp.meta(slug);
  const tables = cp.abstractTables(slug, cp.sectorTables(slug, sector).filter((t) => !exclude.includes(t)));
  const base = `/counties/${slug}/${page}/`;
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow={title} title={title} sub={sub} path={base} shareText={`${m.name}: ${title.toLowerCase()}`} />
      <PageToc items={[...(keyFigures(tables).length ? [['key-figures', 'Key figures']] : []), ...beforeToc, ...tables.map((t) => [`t-${t.id}`, short(t)])]} />
      <section className="card gold" aria-labelledby="s-read">
        <h2 id="s-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={cp.datasets(slug)} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Tables are from the {cp.meta(slug).name} County Statistical Abstract 2024 (KNBS with the County Government), reproduced row by row as printed: <Link href={`/counties/${slug}/sources/#abstract-tables`}>how these tables are read</Link>.</li>
          {notes.map((n) => <li key={n}>{n}</li>)}
          {also.length ? <li>Related figures: {also.map(([h, t], i) => <span key={h}>{i ? '; ' : ''}<Link href={h}>{t}</Link></span>)}.</li> : null}
        </ul>
      </section>
      <KeyFigures tables={tables} name={m.name} />
      {before}
      {before && tableHead ? <h2 className="section-head" id="abstract-tables">{tableHead}</h2> : null}
      <AbstractTables tables={tables} />
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
