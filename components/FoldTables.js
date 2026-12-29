'use client';
// @ts-check
// Long tables sit in <details class="fold-table" open>: open on desktop (and without JavaScript), closed on narrower
// screens after load so a phone reader sees the headings and key figures first; every one is opened again for print.
import { useEffect } from 'react';
import { safeDecodeHash } from '../lib/url-state';

export default function FoldTables() {
  useEffect(() => {
    /** @returns {NodeListOf<HTMLDetailsElement>} */
    const all = () => document.querySelectorAll('details.fold-table');
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const id = safeDecodeHash();
      const target = id ? document.getElementById(id) : null;
      all().forEach((d) => { if (!(target && d.contains(target))) d.open = false; });
    }
    const openAll = () => all().forEach((d) => { d.open = true; });
    window.addEventListener('beforeprint', openAll);
    return () => window.removeEventListener('beforeprint', openAll);
  }, []);
  return null;
}
