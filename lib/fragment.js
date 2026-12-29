// Release 28.7: static HTML fragments for large tables. A fragment is a small standalone document (noindex, no
// scripts) that holds one table; the page fetches it and inserts the element marked data-fragment, and without JS
// the page links to it directly. Fragments are never in the sitemap (app/sitemap.js lists pages only).
// react-dom/server may not be imported into the app's server layer (Next 14), so it is loaded at build time from
// node_modules, outside the bundle. The tables rendered here are pure server components (no hooks).
import { SITE_URL } from './site-url';

const server = () => import(/* webpackIgnore: true */ 'react-dom/server');

export const escHtml = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Shared own-source revenue explanation link for standalone fragments (checked by scripts/check-osr-links.js).
export const OSR_EXPLAIN = ['/learn/#own-source-revenue', 'own-source revenue, FIF and A-i-A explained'];

// explain: optional [href, text] link for a reader who opens the fragment on its own (e.g. the own-source revenue note).
// values: false for a fragment that lists documents, not values (no provisional label, marked data-no-values).
export async function fragmentHtml({ title, page, id, body, explain, values = true }) {
  const inner = typeof body === 'string' ? body : (await server()).renderToStaticMarkup(body);
  const canon = page.startsWith('http') ? page : `${SITE_URL}${page}`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escHtml(title)}</title><link rel="canonical" href="${escHtml(canon)}"></head><body><p><a href="${escHtml(page)}">Back to the page</a>.${values ? ' Every value: Provisional: awaiting editorial review.' : ''}${explain ? ` See <a href="${escHtml(explain[0])}">${escHtml(explain[1])}</a>.` : ''}</p><div data-fragment="${escHtml(id)}"${values ? '' : ' data-no-values'}>${inner}</div></body></html>`;
}

export async function fragmentResponse(args) {
  return new Response(await fragmentHtml(args), { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
