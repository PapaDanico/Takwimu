'use client';
// @ts-check
// Opens any closed <details> that holds the element named in the address (#id), on load and when the hash changes, so
// a link to a row or block inside a collapsed section lands on it. Nothing is rendered; the content is already static.
import { useEffect } from 'react';
import { safeDecodeHash } from '../lib/url-state';

export default function OpenTarget() {
  useEffect(() => {
    const open = () => {
      const id = safeDecodeHash();
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      /** @type {HTMLDetailsElement | null} */
      let d = el.closest('details');
      let opened = false;
      while (d) { if (!d.open) { d.open = true; opened = true; } d = d.parentElement ? d.parentElement.closest('details') : null; }
      if (opened) el.scrollIntoView();
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);
  return null;
}
