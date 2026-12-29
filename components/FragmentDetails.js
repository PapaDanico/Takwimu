'use client';
// @ts-check
// Release 28.7: a large table that lives in a static fragment (lib/fragment.js). The page shows an inline summary and
// this <details> "Full table"; opening it loads the fragment and inserts its table. Without JS (or if loading fails)
// it holds a plain link to the same fragment, which opens as a standalone page. Nothing is stored or sent.
import { useState } from 'react';

/** @param {{ href: string, label: string, summary?: string }} props */
export default function FragmentDetails({ href, label, summary = 'Full table' }) {
  const [html, setHtml] = useState(/** @type {string | null} */ (null));
  const [state, setState] = useState('idle');
  /** @param {import('react').SyntheticEvent<HTMLDetailsElement>} e */
  const load = (e) => {
    if (!e.currentTarget.open || html || state === 'loading') return;
    setState('loading');
    fetch(href)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((t) => {
        const el = new DOMParser().parseFromString(t, 'text/html').querySelector('[data-fragment]');
        if (!el) throw new Error('no fragment');
        setHtml(el.innerHTML);
        setState('done');
      })
      .catch(() => setState('failed'));
  };
  return (
    <details className="frag" onToggle={load} data-fragment-src={href} data-loaded={html ? 'yes' : undefined}>
      <summary>{summary}: {label}</summary>
      {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : (
        <p>
          {state === 'loading' ? <span className="muted">Loading&hellip; </span> : null}
          {state === 'failed' ? 'The table could not be loaded. ' : null}
          <a href={href} data-fragment-href={href}>Open the full table: {label}</a>
        </p>
      )}
    </details>
  );
}
