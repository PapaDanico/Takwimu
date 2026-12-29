#!/usr/bin/env node
// Duplication guard (owner directive, 18 Dec 2026: "eliminate all duplicates, redundancies and repetitive elements,
// info and concepts in the whole platform"). Every fact or concept has one canonical home; other pages link to it.
// Run after `next build` on the built site: node scripts/check-duplication.js dist [--report]
//
// Over the indexable pages (those in dist/sitemap.xml), the text inside <main> is split into blocks at block-level
// tags. The build fails when
//   1. a block of 60 characters or more appears on 3 or more pages, unless it is whitelisted below, or
//   2. two pages share 40 per cent or more of their content blocks (of 30 characters or more, headings and table
//      headers left out; pages with fewer than 8 such blocks are too small to compare).
// Only prose is compared. Not counted: headings, table headers and captions (a template's labels, such as an audited
// body's name or a measure's label, repeat by design); navigation and the footer (outside <main>); and elements marked
// data-dup="cite" (a source title, which the owner's rule puts beside every figure that uses it) or data-dup="ui"
// (instructions for an interactive map), and the report shell's footer (data-dup="shell", like the site footer).
// The whitelist holds the other text that must repeat: the provisional label and
// review line, the DRAFT mark on report editions, and the share bar.
// --report prints the findings without failing (for audits).
const fs = require('fs');
const path = require('path');

const MIN_BLOCK = 60;
const MIN_PAGES = 3;
const PAIR_BLOCK = 30;
const PAIR_MIN_BLOCKS = 8;
const PAIR_SHARE = 0.4;

const WHITELIST = [
  /^Provisional: awaiting editorial review/i,
  /^Review counts are on the county hub/i,
  /^DRAFT\b/,
  /^Share\b/,
];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', divide: '÷', times: '×', middot: '·' };
const decode = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (m, n) => (ENT[n.toLowerCase()] !== undefined ? ENT[n.toLowerCase()] : m));
const BLOCK_TAGS = 'p|li|h[1-6]|td|th|dt|dd|caption|summary|figcaption|blockquote|div|section|header|nav|table|tr|ul|ol|dl|details|aside|figure|small|br';

function blocksOf(html, { labels = true } = {}) {
  const main = (html.match(/<main[\s\S]*<\/main>/) || [''])[0]
    .replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    // Hidden text for screen readers repeats visible text by design (captions, table labels); it is not counted.
    .replace(/<(caption|span|p|div)[^>]*class="[^"]*sr-only[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    // For page overlap, headings and table headers are the template's labels, not content: two county pages built
    // from one template share them by design. They still count for the repeated-block rule.
    .replace(/<(\w+)\b[^>]*\bdata-dup="(?:cite|ui|shell)"[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(labels ? /$^/ : /<(h[1-6]|th|caption)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  return main.split(new RegExp(`</?(?:${BLOCK_TAGS})\\b[^>]*>`, 'i'))
    .map((t) => decode(t.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function cleanText(s) {
  return decode(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function pagesOf(root) {
  const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  return [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).map((u) => {
    const f = path.join(root, u, 'index.html');
    const html = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    const main = (html.match(/<main[\s\S]*<\/main>/) || [''])[0];
    const eyebrow = cleanText((main.match(/<p[^>]*class="[^"]*\beyebrow\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i) || [])[1]);
    const h1 = cleanText((main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]);
    return { u, eyebrow, h1, blocks: blocksOf(html), content: blocksOf(html, { labels: false }) };
  });
}

function findings(root) {
  const pages = pagesOf(root);
  const where = new Map();
  for (const p of pages) for (const b of new Set(p.content)) {
    if (b.length < MIN_BLOCK || WHITELIST.some((w) => w.test(b))) continue;
    if (!where.has(b)) where.set(b, []);
    where.get(b).push(p.u);
  }
  const repeated = [...where].filter(([, us]) => us.length >= MIN_PAGES).map(([b, us]) => ({ block: b, pages: us }))
    .sort((a, b) => b.pages.length - a.pages.length);
  const sets = pages.map((p) => ({ u: p.u, s: new Set(p.content.filter((b) => b.length >= PAIR_BLOCK && !WHITELIST.some((w) => w.test(b)))) }))
    .filter((p) => p.s.size >= PAIR_MIN_BLOCKS);
  const pairs = [];
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
    const [a, b] = [sets[i], sets[j]];
    let n = 0; for (const x of a.s) if (b.s.has(x)) n++;
    const share = n / Math.min(a.s.size, b.s.size);
    if (share >= PAIR_SHARE) pairs.push({ a: a.u, b: b.u, shared: n, share });
  }
  pairs.sort((x, y) => y.share - x.share);
  const eyebrowDupes = pages
    .filter((p) => p.eyebrow && p.h1 && p.eyebrow.toLowerCase() === p.h1.toLowerCase())
    .map((p) => ({ page: p.u, text: p.h1 }));
  return { pages: pages.length, repeated, pairs, eyebrowDupes };
}

module.exports = { blocksOf, findings, WHITELIST };

if (require.main === module) {
  const root = process.argv[2] || 'dist';
  const report = process.argv.includes('--report');
  const f = findings(root);
  const show = (n) => (report ? Infinity : n);
  if (f.repeated.length) {
    console.log(`check-duplication: ${f.repeated.length} blocks of ${MIN_BLOCK}+ characters appear on ${MIN_PAGES} or more indexable pages:`);
    f.repeated.slice(0, show(25)).forEach((r) => console.log(`- (${r.pages.length}) "${r.block.slice(0, 110)}${r.block.length > 110 ? '…' : ''}"\n    ${r.pages.slice(0, 6).join(' ')}${r.pages.length > 6 ? ' …' : ''}`));
  }
  if (f.pairs.length) {
    console.log(`check-duplication: ${f.pairs.length} page pairs share ${PAIR_SHARE * 100}% or more of their blocks:`);
    f.pairs.slice(0, show(25)).forEach((p) => console.log(`- ${Math.round(p.share * 100)}% (${p.shared} blocks) ${p.a} ~ ${p.b}`));
  }
  if (f.eyebrowDupes.length) {
    console.log(`check-duplication: ${f.eyebrowDupes.length} pages repeat their H1 verbatim in their eyebrow:`);
    f.eyebrowDupes.forEach((e) => console.log(`- ${e.page}: "${e.text}"`));
  }
  if (!f.repeated.length && !f.pairs.length && !f.eyebrowDupes.length) {
    console.log(`check-duplication: ${f.pages} indexable pages; no block of ${MIN_BLOCK}+ characters on ${MIN_PAGES}+ pages, no page pair sharing ${PAIR_SHARE * 100}%+ of blocks, no eyebrow duplicating H1`);
  }
  if (!report && (f.repeated.length || f.pairs.length || f.eyebrowDupes.length)) process.exit(1);
}
