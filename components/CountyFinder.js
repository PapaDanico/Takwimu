'use client';

// Text filter over all 47 county names. Without JavaScript the full list shows; with it, typing narrows the list.
// Enter goes to the first match (owner decision U7).
// compact: no list until the reader types (at most eight matches), plus a link to the full list on /counties/.
// The full 47-county grid lives on /counties/ only.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { COUNTIES } from '../lib/counties';

export default function CountyFinder({ label = 'Find a county', compact = false }) {
  const [q, setQ] = useState('');
  const [onlyLive, setOnlyLive] = useState(false);
  const router = useRouter();
  const id = useId();
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
  const t = q.trim();
  const liveCount = COUNTIES.filter((c) => c.published).length;
  const shown = COUNTIES.filter((c) => (!onlyLive || c.published) && (!t || (norm(t) ? norm(c.name).includes(norm(t)) : String(c.code) === t.replace(/^0+/, ''))));
  return (
    <div className="finder">
      <label htmlFor={`${id}-q`} className="finder-label">{label}</label>
      <input id={`${id}-q`} className="finder-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && t && shown.length) { e.preventDefault(); router.push(`/counties/${shown[0].slug}/`); } }} placeholder="Type a county name or code" autoComplete="off" aria-describedby={`${id}-n`} />
      {!compact ? (
        <div className="filter-row" role="group" aria-label="Filter counties by status" style={{ marginTop: 10 }}>
          <button type="button" className="btn-s ghost" aria-pressed={!onlyLive} onClick={() => setOnlyLive(false)}>All ({COUNTIES.length})</button>
          <button type="button" className="btn-s ghost" aria-pressed={onlyLive} onClick={() => setOnlyLive(true)}>Published ({liveCount})</button>
        </div>
      ) : null}
      <p id={`${id}-n`} className="finder-count" aria-live="polite">{t || onlyLive ? `${shown.length} of ${COUNTIES.length} counties match${compact && shown.length > 8 ? '; the first 8 are shown' : ''}` : compact ? 'Type a county name or code to see matches.' : `All ${COUNTIES.length} counties (${liveCount} published)`}</p>
      <ul className="county-grid">
        {(compact ? (t ? shown.slice(0, 8) : []) : shown).map((c) => (
          <li key={c.slug}><Link href={`/counties/${c.slug}/`} className={`county-card${c.published ? ' live' : ''}`}><span className="county-code">{String(c.code).padStart(2, '0')}</span><b>{c.name}</b><small>{c.published ? 'Published' : 'In preparation'}</small></Link></li>
        ))}
      </ul>
    </div>
  );
}
