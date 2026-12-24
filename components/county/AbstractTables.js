// Statistical abstract tables rebuilt as printed (lib/county-pages.js abstractTables()): one table per printed table,
// rows and columns in print order, each cell the value as printed. A cell not printed is shown as such, never as zero.
// Every cell carries data-obs for the release guard; "Needs page check" marks cells read from the text layer only.
import TableWrap from '../TableWrap';
import CountyCite from './Cite';
import FoldTables from '../FoldTables';
import FragmentDetails from '../FragmentDetails';

// Key figures (owner review item 10): for each table, the county total the abstract itself prints for the latest year,
// when it prints one (a row labelled exactly "Total" and a column that is the year or "<year>: Total"). Nothing is
// added up here; a table with no printed county total is not summarised. A withheld value is never shown.
const shortTitle = (t) => t.title.replace(/^Table [\d.]+:\s*/, '');
export function keyFigures(tables) {
  return tables.map((t) => {
    const r = t.rows.find((x) => /^\s*total\s*$/i.test(t.rowLabel[x]));
    const last = Math.max(...t.cols.map((x) => Number((x.match(/^\d{4}/) || [0])[0])));
    // Only the table's latest year: an earlier year is never presented as the latest figure.
    const c = t.cols.find((x) => new RegExp(`^${last}(\\s*:\\s*total)?$`, 'i').test(x.trim()));
    const v = r && c ? t.cell[`${r}\u0000${c}`] : null;
    if (!v || v.v == null || (v.review && v.review.hide)) return null;
    return { id: t.id, title: shortTitle(t), table: (t.title.match(/^Table [\d.]+/) || [''])[0], year: c.split(':')[0].trim(), v, unit: t.unit, pages: t.pages };
  }).filter(Boolean);
}
export function KeyFigures({ tables, name }) {
  const k = keyFigures(tables);
  if (!k.length) return null;
  return (
    <section className="card" aria-labelledby="key-figures">
      <h2 id="key-figures">Key figures</h2>
      <p className="lead">Latest-year county totals, as printed.</p>
      <TableWrap label={`${name}: key figures from the statistical abstract`}>
        <table className="data">
          <caption className="sr-only">{name} County totals printed in the statistical abstract, latest year of each table</caption>
          <thead><tr><th scope="col">Table</th><th scope="col">Year</th><th scope="col">Total, as printed</th><th scope="col">Unit and page</th></tr></thead>
          <tbody>{k.map((x) => (
            <tr key={x.id}><th scope="row"><a href={`#t-${x.id}`}>{x.title}</a>{x.table ? <><br /><small>{x.table}</small></> : null}</th><td>{x.year}</td><td data-obs={x.v.review.key}>{x.v.v}{x.v.needs_page_check ? <> <span className="tag warn" data-needs-page-check>Needs page check</span></> : null}</td><td><small>{x.unit || 'as printed'}; PDF p. {x.pages.join(', ')}</small></td></tr>
          ))}</tbody>
        </table>
      </TableWrap>
    </section>
  );
}

// Release 28.6: the table body is one server-built HTML string, not a React element tree, so the page's RSC payload
// carries each cell once as text (about half the bytes). Same markup as before: th scope="row", data-obs on every
// printed cell, "Not printed" and withheld labels; scripts/test-abstract-html.js checks it against the records.
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function bodyHtml(t) {
  return t.rows.map((r) => `<tr><th scope="row">${esc(t.rowLabel[r])}</th>${t.cols.map((c) => {
    const x = t.cell[`${r}\u0000${c}`];
    if (!x) return '<td><span class="muted">Not printed</span></td>';
    const obs = x.review && x.review.key ? ` data-obs="${esc(x.review.key)}"` : '';
    if (x.review && x.review.hide) return `<td${obs}><span class="muted withheld">${esc(x.review.label)}</span></td>`;
    const v = x.v == null ? '<span class="muted">Not printed</span>' : esc(x.v);
    return `<td${obs}>${v}${x.needs_page_check ? '<span class="sr-only" data-needs-page-check> (needs page check)</span>' : ''}</td>`;
  }).join('')}</tr>`).join('');
}

// Release 28.7: a table of more than FRAG_CELLS cells is shown on its page as an inline summary (size, years and the
// county total row as printed, when the abstract prints one) with a <details> "Full table" that loads the static
// fragment table-<id>.html from the page's folder (components/county/abstractFragments.js); without JS the details
// hold a plain link to it. Smaller tables stay inline.
export const FRAG_CELLS = 300;
export const isLarge = (t) => t.rows.length * t.cols.length > FRAG_CELLS;
export const tableFragmentHref = (base, t) => `${base}table-${t.id}.html`;
const span = (t) => (t.cols.length ? `${t.cols[0].split(':')[0]} to ${t.cols[t.cols.length - 1].split(':')[0]}` : 'as printed');
const head = (t) => <thead><tr><th scope="col">Row as printed</th>{t.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>;

export function FullTable({ t }) {
  return (
    <TableWrap label={t.title}>
      <table className="data">
        <caption className="sr-only">{t.title}, as printed</caption>
        {head(t)}
        <tbody dangerouslySetInnerHTML={{ __html: bodyHtml(t) }} />
      </table>
    </TableWrap>
  );
}

function TableSummary({ t, fragBase }) {
  const total = t.rows.find((r) => /^\s*total\s*$/i.test(t.rowLabel[r]));
  const label = t.title.replace(/^Table [\d.]+:\s*/, '');
  return (
    <>
      <p className="how" data-table-summary={t.id}>Summary: {t.rows.length} rows by {t.cols.length} columns, {span(t)}. {total ? 'The county total row, as printed:' : 'The abstract prints no county total row for this table; every row is in the full table.'}</p>
      {total ? (
        <TableWrap label={`${label}: county total as printed`}>
          <table className="data">
            <caption className="sr-only">{t.title}: county total row as printed</caption>
            {head(t)}
            <tbody dangerouslySetInnerHTML={{ __html: bodyHtml({ ...t, rows: [total] }) }} />
          </table>
        </TableWrap>
      ) : null}
      <FragmentDetails href={tableFragmentHref(fragBase, t)} label={`${t.rows.length} rows by ${t.cols.length} columns`} />
    </>
  );
}

export default function AbstractTables({ tables, headingLevel = 'h2', fragBase = null }) {
  const H = headingLevel;
  // A note printed under more than one table is said once, after the tables (smoke-test repetition guard).
  const seen = {};
  tables.forEach((t) => t.notes.forEach((n) => { seen[n] = (seen[n] || 0) + 1; }));
  const shared = Object.keys(seen).filter((n) => seen[n] > 1);
  return [<FoldTables key="fold" />, ...tables.map((t) => {
    const npc = Object.values(t.cell).filter((c) => c.needs_page_check).length;
    return (
      <section key={t.id} className="card" aria-labelledby={`t-${t.id}`}>
        <H id={`t-${t.id}`}>{t.title.replace(/^Table [\d.]+:\s*/, '')}</H>
        <p className="lead">{t.title.match(/^Table [\d.]+/) ? `${t.title.match(/^Table [\d.]+/)[0]} of the abstract, as printed. ` : ''}{t.n} values; {t.kind}.{npc && npc < t.n ? ` ${npc} of them are marked "Needs page check".` : ''}</p>
        {fragBase && isLarge(t) ? <TableSummary t={t} fragBase={fragBase} /> : (
          <details className="fold-table" open>
            <summary>Table: {t.rows.length} rows by {t.cols.length} {t.cols.length === 1 ? 'column' : 'columns'}</summary>
            <FullTable t={t} />
          </details>
        )}
        <p className="how"><CountyCite title={t.src_title} url={t.src_url} published={t.published} period={t.cols.length ? `${t.cols[0].split(':')[0]} to ${t.cols[t.cols.length - 1].split(':')[0]}` : 'as printed'} unit={t.unit} confidence={t.confidence} pdf={t.pages.join(', ')} printed={t.printed.join(', ') || null} table={t.title.match(/^Table [\d.]+/) ? t.title.match(/^Table [\d.]+/)[0] : null} read={t.read} />{npc ? <> <span className="tag warn">Needs page check</span></> : null}</p>
        {t.notes.filter((n) => !shared.includes(n)).length ? <ul className="how">{t.notes.filter((n) => !shared.includes(n)).map((n) => <li key={n}><small>{n}</small></li>)}</ul> : null}
      </section>
    );
  }), shared.length ? (
    <section key="shared-notes" className="card" aria-labelledby="abstract-notes">
      <H id="abstract-notes">Notes that apply to several tables above</H>
      <ul className="how">{shared.map((n) => <li key={n}><small>{n}</small> <small className="muted">({seen[n]} tables)</small></li>)}</ul>
    </section>
  ) : null];
}
