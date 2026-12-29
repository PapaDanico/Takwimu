// Server-rendered tables for the ledger pages: one table per measure, every source's value by fiscal year with the
// page it was read from. Release 28.7: the page renders the initial measure only and hands it to
// components/LedgerView.js (client); every measure is also a static fragment rendered from MeasureTable, so each value
// is in static HTML once per file and the page payload no longer carries every table.
import TableWrap from './TableWrap';
import Reviewed from './Reviewed';
import SourceErrorFlag, { MachineTag } from './SourceErrorFlag';
import { fmtNum } from '../lib/format';
import CorrectionNote, { CorrectionMark } from './CorrectionNote';
import ClassBadge from './ClassBadge';

const num = (v) => fmtNum(v, { dp: 2 });
const amount = (o) => (o.unit === 'KSh billion' ? `KSh ${num(o.value)} billion` : `KSh ${num(o.value)} million`);
const pages = (o) => `PDF p. ${o.pdf_page}${o.printed_page ? ` (printed p. ${o.printed_page})` : ''}`;

// Labels each value carries on a county page from the registry (lib/county-pages.js): its review label once a record
// has moved it on (the page states the provisional label once),
// a disputed value's link to the side-by-side case, and a visible "needs page check". Siaya's values do not carry
// state_label, so its tables are unchanged.
export function CountyFlags({ o }) {
  return (
    <small className="county-flags">
      {o.state_label !== 'Provisional: awaiting editorial review' ? <> <span className="tag warn" data-review-label>{o.state_label}</span></> : null}
      {o.disputed ? <> <a className="tag warn" href={o.conflictHref} data-disputed>Disputed: both values shown</a></> : null}
      {o.needs_page_check ? <> <span className="tag warn" data-needs-page-check>Needs page check</span></> : null}
    </small>
  );
}

// One value. A value withheld after editorial review takes its correction footnote with it.
function Value({ o }) {
  return (
    <div className="lv">
      <Reviewed b={o.review}>{() => <><b>{amount(o)}</b><CorrectionMark notes={o.cor} /></>}</Reviewed>{o.machine ? <> <MachineTag m={o.machine} /></> : null}
      {o.state_label ? <CountyFlags o={o} /> : null}
      <small className="cite"> <a href={o.url} rel="noopener">{o.source}</a>, {pages(o)}{o.table ? `, ${o.table}` : ''}. {o.read}, confidence {o.confidence}.{o.state_label ? ` Published ${o.published}; period ${o.period}; unit ${o.unit}.` : ''}</small>
      {o.version ? <small> Budget version: {o.version}.</small> : null}
      {o.basis ? <small> Basis: {o.basis}.</small> : null}
      {o.as_at ? <small> Stock at {o.as_at}; scope {o.scope || 'not stated'}; accounting basis {o.accounting_basis}.</small> : null}
      <SourceErrorFlag e={o.source_error} id={o.id} refId={`${o.refDataset || 'siaya-fiscal-ledger'}:${o.id}`} />
      <CorrectionNote notes={o.cor} b={o.review} />
    </div>
  );
}

export const measureRows = (values, key) => values[key].filter((r) => r.byKind.some((k) => k.length));

export function MeasureTable({ measure, values, kinds }) {
  const rows = measureRows(values, measure.key);
  const used = kinds.map((k, i) => ({ ...k, i })).filter((k) => rows.some((r) => r.byKind[k.i].length));
  return (
    <TableWrap label={`${measure.label}: values by source and year`}>
      <table className="data">
        <caption className="sr-only">{measure.label}: every source&rsquo;s value by fiscal year, as printed, with the page it was read from</caption>
        <thead><tr><th scope="col">Fiscal year</th>{used.map((k) => <th key={k.key} scope="col">{k.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.fy}>
              <th scope="row">FY {r.fy}</th>
              {used.map((k) => <td key={k.key}>{r.byKind[k.i].length ? r.byKind[k.i].map((o) => <Value key={o.id} o={o} />) : <span className="muted">None held</span>}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}

const OPEN_STATUS = 'Open, not yet reviewed. Both values stand.';
const caseStatus = (c) => (c.cls === 'resolved by source' ? 'Settled by the printed source; not yet reviewed. Both values stand as printed.' : OPEN_STATUS);

// The open discrepancy cases of one measure. curatedBase: where the curated conflict register lives (Siaya:
// /datasets/#; another county: its own ledger page). unclassed: the county's cases have no class yet
// (data/ledger-classes.json covers Siaya only).
export function MeasureCases({ measure, cases, curatedBase = '/datasets/#', unclassed = false }) {
  const open = cases.filter((c) => c.measure === measure.key && c.status === 'open');
  const hasDefault = open.some((c) => c.cls !== 'resolved by source');
  const hasException = open.some((c) => c.cls === 'resolved by source');
  return (
    <>
      <h3 id="led-cases">Open discrepancy cases: {measure.label}</h3>
      {open.length ? (
        <>
          {hasDefault || unclassed ? (
            <p className="how">
              {hasDefault ? <>{hasException ? 'Every case below is open and not yet reviewed (both values stand) unless noted otherwise.' : `Every case below: ${OPEN_STATUS}`}</> : null}
              {hasDefault && unclassed ? ' ' : null}
              {unclassed ? <>Class: not yet classed (a specialist reads both pages before any class is given).</> : null}
            </p>
          ) : null}
          <ol className="ds-list" id="led-case-list">
            {open.map((c) => (
              <li key={c.id} className="ds" id={c.id}>
                <h4>{c.period}: {c.withheld ? 'amounts withheld' : <>{num(c.a_m)} against {num(c.b_m)} (KSh million)</>} <ClassBadge cls={c.cls} /></h4>
                <dl>
                  <dt>Claim A</dt><dd><Reviewed b={c.a.review}>{() => amount(c.a)}</Reviewed>, <a href={c.a.url} rel="noopener">{c.a.source}</a>, {pages(c.a)}{c.a.printed ? <> (printed: &ldquo;{c.a.printed}&rdquo;)</> : null}</dd>
                  <dt>Claim B</dt><dd><Reviewed b={c.b.review}>{() => amount(c.b)}</Reviewed>, <a href={c.b.url} rel="noopener">{c.b.source}</a>, {pages(c.b)}{c.b.printed ? <> (printed: &ldquo;{c.b.printed}&rdquo;)</> : null}</dd>
                  <dt>Difference</dt><dd>{c.withheld ? `Withheld: ${c.withheld.reason}` : <>KSh {num(c.diff)} million, {num(c.pct)} per cent of the smaller value</>}</dd>
                  <dt>Possible basis mismatch</dt><dd><ul className="plain">{c.basis.map((b) => <li key={b}>{b}</li>)}</ul></dd>
                  {unclassed ? null : <><dt>Class</dt><dd><ClassBadge cls={c.cls} /> {c.cls_reason} <small className="cite">Evidence: {c.cls_evidence.join('; ')}</small></dd></>}
                  {c.curated && c.curated.length ? <><dt>Curated register</dt><dd>Also explained as {c.curated.map((id, i) => <span key={id}>{i ? ', ' : ''}case <a href={`${curatedBase}${id}`}>{id}</a></span>)} in the conflict register.</dd></> : null}
                  {c.cls === 'resolved by source' ? <><dt>Status</dt><dd>{caseStatus(c)}</dd></> : null}
                </dl>
              </li>
            ))}
          </ol>
        </>
      ) : <p>No open case for this measure: where more than one source gives a value, they agree within the threshold.</p>}
    </>
  );
}

// One measure as the page and its fragment show it: the table of every source by year, then its open cases.
export function MeasureBlock({ measure, l, curatedBase, unclassed }) {
  return <><MeasureTable measure={measure} values={l.values} kinds={l.kinds} /><MeasureCases measure={measure} cases={l.cases} curatedBase={curatedBase} unclassed={unclassed} /></>;
}

// Props for components/LedgerView.js (Release 28.7): the initial measure's block, rendered on the server (every
// measure is also a static fragment, app/counties/.../ledger/[fragment]/route.js); the counts the client states for
// each measure; and which measure each case belongs to, so a link to one case can open its measure.
export function ledgerTables(l, initial, opts = {}) {
  const { measures, values, cases } = l;
  const table = <MeasureBlock measure={measures.find((x) => x.key === initial)} l={l} {...opts} />;
  const stats = Object.fromEntries(measures.map((m) => { const rows = measureRows(values, m.key); return [m.key, { values: rows.reduce((s, r) => s + r.byKind.flat().length, 0), years: rows.length, open: cases.filter((c) => c.measure === m.key && c.status === 'open').length }]; }));
  return { table, stats, caseIndex: Object.fromEntries(cases.map((c) => [c.id, c.measure])) };
}
