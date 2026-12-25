#!/usr/bin/env node
// Release 28.6: abstract table bodies are emitted as one server-built HTML string (components/county/AbstractTables.js
// bodyHtml). This test checks the built pages still carry every public abstract record as a table cell the release
// guards can see: each record's review key appears in the static HTML as <td data-obs="dataset:id">, and every table
// body row keeps <th scope="row">. Release 28.7: large tables live in static fragments (table-<id>.html), read here
// as pages are. Run after the build: node scripts/test-abstract-html.js dist
const fs = require('fs');
const path = require('path');
const counties = require('../lib/county-registry');
const cr = require('../lib/county-review');

const dist = process.argv[2] || 'dist';
const errors = [];
let n = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'index.html' || /^table-[a-z0-9_.-]+\.html$/i.test(e.name) ? [path.join(d, e.name)] : []));
counties.ON_PAGES.filter((slug) => counties.isPublicKind(slug, 'abstract')).forEach((slug) => {
  const root = path.join(dist, 'counties', slug);
  const html = walk(root).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  // Static HTML only: the cell markup, not the RSC payload's copy of it.
  const cells = new Set([...html.matchAll(/<td data-obs="([^"]+)"/g)].map((m) => m[1]));
  const ds = cr.datasetName(slug, 'abstract');
  const recs = counties.load(slug, 'abstract').observations.filter((o) => counties.isPublicRecord(slug, 'abstract', o.id));
  recs.forEach((o) => { n += 1; if (!cells.has(`${ds}:${o.id}`)) errors.push(`${slug}: ${o.id} is public but no <td data-obs> on any page`); });
  const rowsNoScope = (html.match(/<tbody><tr><th(?! scope="row")/g) || []).length;
  n += 1; if (rowsNoScope) errors.push(`${slug}: ${rowsNoScope} table bodies start with a row header without scope="row"`);
});
if (errors.length) { console.error(errors.slice(0, 20).join('\n')); console.error(`test-abstract-html: ${errors.length} of ${n} checks failed`); process.exit(1); }
console.log(`test-abstract-html: ${n} checks passed (every public abstract record is a <td data-obs> cell in the static HTML)`);
