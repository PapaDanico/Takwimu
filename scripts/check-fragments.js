#!/usr/bin/env node
// Release 28.7: static table fragments (lib/fragment.js). A fragment is a file named measure-<key>.html or
// table-<id>.html in a page's route folder. Each one must:
//   - be a standalone document marked noindex, with no script, holding one element marked data-fragment;
//   - be linked from its page (the plain link that works without JS), and every fragment a page links must exist;
//   - stay out of the sitemap;
//   - carry data-obs on its values (the leak, review and correction scans read fragments as they read pages), unless
//     it lists documents and is marked data-no-values.
// Run: node scripts/check-fragments.js dist
const fs = require('fs');
const path = require('path');
const dist = path.resolve(process.argv[2] || 'dist');
let fails = 0;
const ok = (c, m) => { if (!c) { fails += 1; console.error(`check-fragments: ${m}`); } };
const NAME = /^(measure|table)-[a-z0-9_.-]+\.html$/i;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const all = walk(dist);
const frags = all.filter((f) => NAME.test(path.basename(f)));
const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
const url = (f) => `/${path.relative(dist, f).split(path.sep).join('/')}`;

frags.forEach((f) => {
  const u = url(f);
  const h = fs.readFileSync(f, 'utf8');
  ok(/^<!DOCTYPE html>/.test(h), `${u}: not a standalone HTML document`);
  ok(/<meta name="robots" content="noindex, nofollow">/.test(h), `${u}: not marked noindex`);
  ok(!/<script\b/i.test(h), `${u}: holds a script`);
  ok((h.match(/ data-fragment="/g) || []).length === 1, `${u}: must hold exactly one data-fragment element`);
  // A fragment of values carries data-obs and the provisional label; a document list (data-no-values) carries neither.
  const values = !/ data-no-values/.test(h);
  if (values) ok(/ data-obs="[^"]+"/.test(h), `${u}: no value carries data-obs`);
  if (values) ok(/Provisional: awaiting editorial review/.test(h), `${u}: no provisional label`);
  else ok(!/ data-obs="/.test(h), `${u}: marked as holding no values but carries data-obs`);
  ok(!sitemap.includes(u), `${u}: listed in the sitemap`);
  const page = path.join(path.dirname(f), 'index.html');
  ok(fs.existsSync(page), `${u}: no page in its route folder`);
  if (fs.existsSync(page)) ok(fs.readFileSync(page, 'utf8').includes(`href="${u}"`), `${u}: its page has no plain link to it`);
});

// Every fragment a page links exists.
all.filter((f) => path.basename(f) === 'index.html').forEach((p) => {
  const h = fs.readFileSync(p, 'utf8');
  for (const m of h.matchAll(/ data-fragment-href="([^"]+)"/g)) ok(fs.existsSync(path.join(dist, m[1])), `${url(p)}: links missing fragment ${m[1]}`);
});

ok(frags.length > 0, 'no fragments found in dist/');
if (fails) process.exit(1);
console.log(`check-fragments: ${frags.length} fragments are noindex, linked from their page, out of the sitemap and carry data-obs`);
