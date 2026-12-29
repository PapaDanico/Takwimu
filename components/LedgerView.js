'use client';
// Fiscal reconciliation on the ledger pages: for the chosen measure, every source's value by year side by side (with a
// link to the page it was read from), then the open discrepancy cases for that measure. Nothing is averaged or
// chosen. The choice is held in memory only: nothing is stored or sent.
// Release 28.7: table is the initial measure's block (table and cases), rendered on the server
// (components/LedgerTables.js ledgerTables()). Every measure, the initial one included, is also a static fragment
// (fragBase + measure-<key>.html, app/counties/.../ledger/[fragment]/route.js). Choosing another measure loads its
// fragment; without JS the list of plain links opens each one. stats: values, years and open cases per measure;
// caseIndex: the measure of each case, so a link to one case opens its measure.
import { useEffect, useId, useRef, useState } from 'react';
import ClassBadge from './ClassBadge';
import { safeDecodeHash } from '../lib/url-state';

export { ClassBadge };
export const fragmentHref = (base, key) => `${base}measure-${key}.html`;

export default function LedgerView({ measures, table, stats, caseIndex, initial, fragBase }) {
  const uid = useId();
  const [m, setM] = useState(initial);
  const [loaded, setLoaded] = useState({});
  const [failed, setFailed] = useState(null);
  const pendingCase = useRef(null);
  const measure = measures.find((x) => x.key === m);
  const shown = m === initial || loaded[m] ? m : null;

  // A link to one case (/counties/siaya/ledger/?case=D-L…#led-cases, e.g. from the conflict register, or #D-L…)
  // opens its measure and scrolls to it once its block is in place.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('case') || safeDecodeHash();
    if (!id || !Object.prototype.hasOwnProperty.call(caseIndex, id)) return;
    pendingCase.current = id;
    setM(caseIndex[id]);
  }, [caseIndex]);
  useEffect(() => {
    if (!shown || !pendingCase.current) return;
    const id = pendingCase.current;
    pendingCase.current = null;
    window.requestAnimationFrame(() => { const el = document.getElementById(id); if (el) el.scrollIntoView(); });
  }, [shown]);

  useEffect(() => {
    if (m === initial || loaded[m]) return undefined;
    let live = true;
    setFailed(null);
    fetch(fragmentHref(fragBase, m))
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((t) => {
        const el = new DOMParser().parseFromString(t, 'text/html').querySelector('[data-fragment]');
        if (!el) throw new Error('no fragment');
        if (live) setLoaded((x) => ({ ...x, [m]: el.innerHTML }));
      })
      .catch(() => { if (live) setFailed(m); });
    return () => { live = false; };
  }, [m, initial, loaded, fragBase]);

  return (
    <section className="card" aria-labelledby="led-side">
      <h2 id="led-side">Every source side by side</h2>
      <div className="controls">
        <div className="field">
          <label htmlFor={`${uid}-m`}>Measure</label>
          <select id={`${uid}-m`} value={m} onChange={(e) => setM(e.target.value)} aria-describedby={`${uid}-def`}>
            {measures.map((x) => <option key={x.key} value={x.key}>{x.label} ({x.n} values)</option>)}
          </select>
          <p id={`${uid}-def`} className="hint">{measure.definition}</p>
        </div>
      </div>
      <p className="count" role="status" aria-live="polite" id="led-count">{measure.label}: {stats[m].values} values in {stats[m].years} years; {stats[m].open} open discrepancy cases</p>
      <p className="hint" id={`${uid}-plain`}>Every measure as a plain table with its open cases (opens without JavaScript):</p>
      <ul className="plain fraglinks" aria-labelledby={`${uid}-plain`}>
        {measures.map((x) => <li key={x.key}><a href={fragmentHref(fragBase, x.key)} data-fragment-href={fragmentHref(fragBase, x.key)}>{x.label}</a></li>)}
      </ul>
      {/* The chosen measure's table and cases are #led-table; data-loaded names the measure once it is in place.
          Every value, correction footnote and source-error flag is in the static HTML of the page or of a fragment
          (scripts/check-fragments.js, scripts/test-corrections.js). */}
      <div id="led-table" data-measure={m} data-loaded={shown || undefined} aria-busy={shown ? undefined : true}>
        {m === initial ? table : loaded[m] ? <div dangerouslySetInnerHTML={{ __html: loaded[m] }} />
          : failed === m ? <p>The table could not be loaded. <a href={fragmentHref(fragBase, m)}>Open {measure.label} as a plain table</a>.</p>
            : <p className="muted">Loading {measure.label}&hellip;</p>}
      </div>
    </section>
  );
}
