'use client';
// @ts-check
// Downloads of exactly what a view shows, built in the browser from the rows on screen (no server).
import { useState } from 'react';
import { toCSV } from '../lib/csv';

/** @param {string} name @param {string} type @param {string} text */
function save(name, type, text) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * rows: array of plain objects; rowsUrl: optional JSON URL to fetch rows lazily on click (with rowCount for display);
 * columns: optional column order; meta: title, source and notes for the JSON file.
 * @param {{ rows?: Record<string, unknown>[], rowsUrl?: string, rowCount?: number, columns?: string[], name: string, meta?: Record<string, unknown>, label?: string }} props
 */
export default function DownloadView({ rows, rowsUrl, rowCount, columns, name, meta, label = 'Download what is shown' }) {
  /** @type {[Record<string, unknown>[] | null, Function]} */
  const [loaded, setLoaded] = useState(null);
  const [busy, setBusy] = useState(false);
  const count = rows ? rows.length : (loaded ? loaded.length : (rowCount || 0));
  const empty = !rowsUrl && count === 0;
  const viewUrl = () => (typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname}${window.location.search}`);
  /** @param {'csv' | 'json'} fmt */
  const run = async (fmt) => {
    let data = rows || loaded;
    if (!data && rowsUrl) {
      setBusy(true);
      try {
        const res = await fetch(rowsUrl);
        if (!res.ok) return;
        const parsed = await res.json();
        data = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.rows) ? parsed.rows : []);
        setLoaded(data);
      } finally {
        setBusy(false);
      }
    }
    if (!data || data.length === 0) return;
    if (fmt === 'csv') save(`${name}.csv`, 'text/csv;charset=utf-8', toCSV(data, columns));
    else save(`${name}.json`, 'application/json', JSON.stringify({ ...meta, view: viewUrl(), rows: data }, null, 1));
  };
  return (
    <div className="dlview" role="group" aria-label={label}>
      <span className="dlview-l">{label}</span>
      <button type="button" className="btn-s" disabled={empty || busy} onClick={() => run('csv')}>CSV</button>
      <button type="button" className="btn-s" disabled={empty || busy} onClick={() => run('json')}>JSON</button>
      <span className="dlview-n">{empty ? 'Nothing to download in this view.' : `${count} row${count === 1 ? '' : 's'}`}</span>
    </div>
  );
}
