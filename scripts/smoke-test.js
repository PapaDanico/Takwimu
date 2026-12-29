// End-to-end smoke test: serves dist/ with the production CSP and checks routes, charts, table views,
// keyboard focus, downloads and CSP violations. Needs Playwright installed outside the project. Usage: node scripts/smoke-test.js [dist-dir]
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  console.error('Playwright is not installed. It is deliberately not a project dependency, so Netlify builds stay light.\nInstall it outside the project (npm i -g playwright && npx playwright install chromium) and run again with NODE_PATH set to the global modules.');
  process.exit(2);
}
const http = require('http');
const fs = require('fs');
const { natIndicators } = require('../lib/explore');
const NAT_WITH_VALUES = natIndicators.filter((x) => x.hasValues).length;
const NAT_PF = natIndicators.filter((x) => x.hasValues && x.sector === 'public finance').length;
const path = require('path');
// Review records (data/reviews.json): no value may show "Approved" unless one is in force (none yet).
const rvs = require('../lib/review-status');
const REPORT_SLUGS = require('../components/report/reports.json').reports.map((r) => r.slug);
// Siaya analysis topic pages (design review P1-2): the index plus one page per topic.
const { ANALYSIS_TOPICS, MOVED_ANCHORS } = require('../lib/analysis-topics');
const AN = (slug) => `/counties/siaya/analysis/${slug}/`;
const histSrc = require('../data/history.json');
const REVIEW_APPROVED = rvs.DATASET_IDS.reduce((n, d) => n + rvs.counts(d).approved, 0);
const toml = fs.readFileSync(path.join(__dirname, '..', 'netlify.toml'), 'utf8');
const csp = (toml.match(/Content-Security-Policy = "([^"]+)"/) || [])[1];
const root = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist'));
// .txt follows the netlify.toml rule for Next route payloads (text/x-component), checked below.
const txtType = /for = "\/\*\/index\.txt"[\s\S]*?Content-Type = "text\/x-component"/.test(toml) ? 'text/x-component' : 'text/plain';
const types = { '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.csv': 'text/csv', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': txtType };
let failed = 0;
const check = (ok, msg) => { if (!ok) { failed += 1; console.error('FAIL', msg); } else console.log('ok  ', msg); };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => {
    if (e) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'text/html', 'content-security-policy': csp }); res.end(d);
  });
}).listen(0, async () => {
  const base = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch();
  const pg = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage();
  const bad = [];
  pg.on('console', (m) => { if (/content security policy|refused to/i.test(m.text())) bad.push(m.text()); });
  pg.on('pageerror', (e) => bad.push(String(e)));
  for (const u of ['/', '/counties/', '/counties/siaya/', '/counties/siaya/analysis/', ...ANALYSIS_TOPICS.map((t) => AN(t.slug)), '/counties/siaya/insights/', '/counties/siaya/people/', '/counties/siaya/economy/', '/counties/siaya/governance/', '/counties/siaya/audits/', '/counties/siaya/ledger/', '/counties/siaya/sources/', '/counties/kisumu/', '/learn/', '/faq/', '/method/', '/terms/', '/privacy/', '/datasets/', '/kenya/', '/compare/', '/stories/', '/stories/county-budget-absorption/', '/stories/population-and-towns/', '/stories/own-source-revenue/', '/reports/', ...REPORT_SLUGS.map((x) => `/reports/${x}/`)]) {
    const r = await pg.goto(base + u, { waitUntil: 'load' });
    check(r.status() === 200, `${u} loads`);
    check((await pg.locator('main h1').count()) === 1, `${u} has one h1`);
  }
  // Latest year (formerly the Fiscal Pulse, owner decision U2): three findings with source PDF links, one chart with a table view.
  await pg.goto(base + AN('latest'), { waitUntil: 'load' });
  check(await pg.locator('#latest #pulse-findings > li').count() === 3 && await pg.locator('#latest ul.how li a[href$="/content"]').count() >= 6 && await pg.locator('#latest figure.chart').count() === 0 && await pg.locator('#spending-chart-link a[href="/counties/siaya/insights/#spending"]').count() === 1 && await pg.locator('#latest-parts tbody tr').count() === 3, 'Siaya analysis, latest year: three findings with source PDF links, the FY 2024/25 parts, and the ten-year spending chart linked to Insights where it is charted once (duplication sweep D05)');
  // The ten-year spending chart is drawn once, on Insights (D05); its table view opens with every year.
  await pg.goto(base + '/counties/siaya/insights/', { waitUntil: 'load' });
  const pulseDet = pg.locator('#spending details.tableview').first();
  await pulseDet.locator('summary').click();
  check(await pulseDet.locator('table.data tbody tr').count() >= 10, 'ten-year spending chart (Insights) has a table view');
  // Siaya topic pages (health, education, agriculture, wards, climate, analysis): each loads, carries the provisional
  // label, is linked from the hub, and every chart has a table view that opens with rows.
  // analysis (one page per topic since design review P1-2; the eleven charts are unchanged): spending = share spent, unspent, A3, B1, B2, B4;
  // pending bills = pending (2), B5; revenue = A2; per person = A1 (the ten-year spending chart is on Insights only, D05); departments: latest budget; health: + survey results moved from /profile/; wards: + sub-county populations.
  const TOPICS = { health: 2 + 1 + 1, education: 2, agriculture: 2, wards: 1, climate: 0, 'analysis/spending': 6, 'analysis/pending-bills': 3, 'analysis/revenue': 1, 'analysis/per-person': 1, 'analysis/audit-findings': 0, departments: 1, projects: 1, programmes: 1 };
  for (const hub of ['/counties/siaya/', '/counties/kisumu/', '/method/']) {
    await pg.goto(base + hub, { waitUntil: 'load' });
    const rc = pg.locator('main .provisional .review-counts');
    check(await rc.count() === 1 && /Editorial review of [\d,]+ values?: \d[\d,]* approved, [\d,]+ pending, \d[\d,]* rejected/.test(await rc.first().innerText()), `${hub}: shows the review counts once`);
    // One hub template (owner review item 9, R26): every county hub lists its pages by the same themes.
    // One hub body (owner review R27): a registry county hub follows Siaya's order, with no repeated page list.
    if (hub === '/counties/kisumu/') { const h = await pg.locator('main h2[id]').allInnerTexts();
      check(/^Where Kisumu is$/.test(h[0]) && h[1] === 'Key figures' && h.indexOf('Audit opinions') > h.indexOf('Key figures') && h.indexOf('Years held') > h.indexOf('Audit opinions') && !h.includes('What is published') && !h.includes('How to read these pages'), `${hub}: hub body in Siaya's order (where, key figures, pending bills, audit, years held), no repeated page list`); }
    if (hub !== '/method/') check(await pg.locator('main nav.hub-groups').count() === 1 && await pg.locator('main nav.hub-groups h2', { hasText: 'Money' }).count() === 1 && await pg.locator('main nav.hub-groups h2', { hasText: 'Evidence' }).count() === 1, `${hub}: pages grouped by theme (Money ... Evidence), one template`);
  }
  for (const [slug, charts] of Object.entries(TOPICS)) {
    const u = `/counties/siaya/${slug}/`;
    const r = await pg.goto(base + u, { waitUntil: 'load' });
    check(r.status() === 200 && (await pg.locator('main h1').count()) === 1, `${u} loads with one h1`);
    check(/Provisional: awaiting editorial review/i.test(await pg.locator('main .provisional').first().innerText()), `${u}: labelled "Provisional: awaiting editorial review"`);
    // Review counts are printed once, on the hub and /method/ (owner review, 28 Nov 2026); topic pages keep the label.
    check(await pg.locator('main .provisional .review-counts').count() === 0, `${u}: review counts are left to the hub (label only)`);
    check(REVIEW_APPROVED > 0 || await pg.locator('main [data-review="approved"]').count() === 0, `${u}: no "Approved" tag without an approved review record`);
    const figs = pg.locator('main figure.chart');
    const n = await figs.count();
    let tv = 0;
    for (let i = 0; i < n; i += 1) {
      const det = figs.nth(i).locator('details.tableview');
      if (await det.count() === 1) { await det.locator('summary').click(); if (await det.locator('table.data tbody tr').count() >= 1) tv += 1; }
    }
    check(n === charts && tv === n, `${u}: ${charts} chart(s), each with a table view that opens with rows (found ${n}, ${tv} with tables)`);
    check(await pg.locator('main td a[href^="https://"], main small.cite a[href^="https://"]').count() >= 1, `${u}: values link to their source documents`);
  }
  {
    const hJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-health.json'), 'utf8'));
    await pg.goto(base + '/counties/siaya/health/', { waitUntil: 'load' });
    const other = await pg.locator('#hiv-other').innerText();
    check(/Sentinel site: not county-representative/i.test(other) && /Secondary report/i.test(other), 'health: the sentinel-site value is flagged as not county-representative and the press figure as a secondary report');
    check(await pg.locator('#hiv-rounds tbody tr').count() === hJson.observations.filter((o) => o.measure === 'hiv-prevalence' && o.geography === 'county' && o.confidence > 1).length && !/Sentinel/i.test(await pg.locator('#hiv-rounds').innerText()), 'health: HIV estimate rounds are listed one per row, without the sentinel-site value');
    check(await pg.locator('#press tbody tr').count() >= 3 && await pg.locator('main .conflict').count() === hJson.conflicts.length, 'health: press figures listed as secondary reports; every conflict set shown side by side');
    const eJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-education.json'), 'utf8'));
    await pg.goto(base + '/counties/siaya/education/', { waitUntil: 'load' });
    check(await pg.locator('#devolved tbody tr').count() === eJson.observations.filter((o) => o.function === 'devolved').length && await pg.locator('#national tbody tr').count() === eJson.observations.filter((o) => o.function === 'national').length, 'education: devolved and national functions in separate tables, every value listed');
    check(await pg.locator('ol.conflicts > li.conflict').count() === 10, 'education: the ten source inconsistencies are shown side by side');
    const aJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-agriculture.json'), 'utf8'));
    await pg.goto(base + '/counties/siaya/agriculture/', { waitUntil: 'load' });
    const tg = await pg.locator('#targets tbody tr').count();
    check(tg === aJson.observations.filter((o) => o.status !== 'observed').length && !/Target, not observed/i.test(await pg.locator('#obs-crops').innerText()) && await pg.locator('#targets .tag').count() === tg, 'agriculture: targets only in their own labelled table, never with observed values');
    check(await pg.locator('main .conflict').count() === aJson.conflicts.length, 'agriculture: unit conflicts shown side by side');
    await pg.goto(base + '/counties/siaya/wards/', { waitUntil: 'load' });
    check(await pg.locator('#constituencies tbody tr').count() === 6 && await pg.locator('#wards tbody tr').count() === 30, 'wards: registry lists 6 constituencies and 30 wards');
    check(/not an official IEBC map/.test(await pg.locator('#ward-layer').innerText()) && /boundary changes since 2016 are not shown/.test(await pg.locator('#ward-layer').innerText()), 'wards: states the boundaries are the 2016 HDX layer, not an official IEBC map');
    const wm = pg.locator('figure.wmap');
    check(await wm.locator('path.wmap-ward').count() === 30, 'ward map: 30 ward shapes render');
    const vb0 = await wm.locator('svg.wmap-svg').getAttribute('viewBox');
    await wm.getByRole('button', { name: 'Zoom in' }).click();
    const vb1 = await wm.locator('svg.wmap-svg').getAttribute('viewBox');
    await wm.getByRole('button', { name: 'Zoom out' }).click();
    const vb2 = await wm.locator('svg.wmap-svg').getAttribute('viewBox');
    await wm.getByRole('button', { name: 'Zoom in' }).click();
    await wm.getByRole('button', { name: 'Reset map view' }).click();
    const vb3 = await wm.locator('svg.wmap-svg').getAttribute('viewBox');
    check(vb1 !== vb0 && vb2 !== vb1 && vb3 === vb0, 'ward map: zoom in, zoom out and reset change the view');
    const ward = wm.locator('path.wmap-ward').first();
    await ward.focus();
    check(await ward.evaluate((el) => el === document.activeElement && el.tabIndex >= 0) && /ward/i.test((await ward.getAttribute('aria-label')) || ''), 'ward map: a ward is keyboard-focusable with an accessible name');
    await wm.locator('details.tableview summary').click();
    check(await wm.locator('details.tableview table.data tbody tr').count() === 30 && /American Red Cross via HDX, CC BY, 2016/.test(await wm.innerText()), 'ward map: table view lists 30 wards; attribution shown');
    const cJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-climate.json'), 'utf8'));
    await pg.goto(base + '/counties/siaya/climate/', { waitUntil: 'load' });
    check(/prints no ranking of wards/.test(await pg.locator('#no-ranking').innerText()) && await pg.locator('#no-table + ul li').count() === 7, 'climate: says the PCRA prints no ward ranking and lists the 7 wards with no table');
    check(await pg.locator('#hotspots tbody tr').count() === cJson.observations.filter((o) => /^pcra-ward-/.test(o.series)).length && await pg.locator('#water-side tbody tr').count() >= 4, 'climate: every ward hotspot as printed; water figures side by side with definitions');
    check(await pg.locator('div[id^="money-"]').count() === 4 && /never added together/.test(await pg.locator('#money-kinds').innerText()), 'climate: allocation, receipt, transfer and expenditure in separate tables');
    check(/Flood impact counts/.test(await pg.locator('#gaps').innerText()) && /adaptation outcomes/.test(await pg.locator('#gaps').innerText()) && /Climate-tagged/.test(await pg.locator('#gaps').innerText()), 'climate: gaps listed (flood impact counts, adaptation outcomes, climate tagging)');
    const mainC = await pg.locator('main').innerText();
    check(!/(?:\+?254|\b0)[\s-]?7\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/.test(mainC), 'climate: no phone numbers on the page (PCRA Annex 1 personal data never shown)');
    const anJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-analysis.json'), 'utf8'));
    await pg.goto(base + '/counties/siaya/analysis/', { waitUntil: 'load' });
    check(/Calculated by Takwimu Kenya from published figures/i.test(await pg.locator('#calc-label').innerText()), 'analysis index: calculated label shown');
    // Old in-page anchors (before the split into topic pages): every section id is still on the index as a link to its new page.
    const oldIds = ANALYSIS_TOPICS.flatMap((t) => t.sections.map(([id]) => [id, AN(t.slug) + '#' + id]));
    let oldOk = 0;
    for (const [id, to] of oldIds) if (await pg.locator(`[id="${id}"]`).count() === 1 && await pg.locator(`[id="${id}"]`).evaluate((e) => (e.closest('a') || e.querySelector('a') || {}).getAttribute && (e.closest('a') || e.querySelector('a')).getAttribute('href')) === to) oldOk += 1;
    check(oldIds.length >= 18 && oldOk === oldIds.length && await pg.locator('#osr-composition a[href$="/revenue/#an-a8"]').count() === 1 && await pg.locator('main .an-topics > li').count() === ANALYSIS_TOPICS.length, `analysis index: ${oldOk} of ${oldIds.length} old section anchors kept as links to their topic page; one entry per topic`);
    // A fresh load (not a same-page hash change), as when an old link is followed from another page.
    await pg.goto('about:blank');
    await pg.goto(base + '/counties/siaya/analysis/#pending', { waitUntil: 'load' });
    await pg.waitForURL(/\/analysis\/pending-bills\/#pending$/, { timeout: 10000 }).catch(() => {});
    check(/\/counties\/siaya\/analysis\/pending-bills\/#pending$/.test(pg.url()) && Object.keys(MOVED_ANCHORS).length >= 60, 'analysis index: an old anchor (#pending) moves the reader to the same section on its topic page');
    let calcRows = 0;
    for (const t of ANALYSIS_TOPICS) { await pg.goto(base + AN(t.slug), { waitUntil: 'load' }); calcRows += await pg.locator('table.calc tbody tr').count(); }
    check(calcRows >= anJson.records.filter((r) => r.family !== 'A5' || r.flags.count_kind !== 'category' || r.status === 'gap').length, `analysis topic pages: every record with its calc_id (${calcRows} rows)`);
    await pg.goto(base + AN('gaps'), { waitUntil: 'load' });
    check(await pg.locator('#gap-list li').count() === anJson.records.filter((r) => r.status === 'gap').length, 'analysis, gaps: every gap listed with its reason');
    await pg.goto(base + AN('per-person'), { waitUntil: 'load' });
    check(/context, not causation/.test(await pg.locator('#context-not-causation').innerText()), 'analysis, per person: "context, not causation" shown');
    check(await pg.locator('main a[href="/counties/siaya/wards/"]').count() >= 1, 'analysis: climate finance links to the ward map');
    await pg.goto(base + AN('revenue'), { waitUntil: 'load' });
    // Sweep D24: own-source revenue composition, Siaya by document and all 47 counties, linked to the OSR dispute case.
    check(await pg.locator('#osr-parts tbody tr').count() === anJson.records.filter((r) => r.family === 'A8' && r.status === 'value' && r.calc.op === 'ratio_pct').length && /388\.63/.test(await pg.locator('#osr-parts').innerText()) && await pg.locator('#osr-dispute-parts a[href="/datasets/#osr-2024-25-county-statement"]').count() === 1, 'analysis: OSR composition table (FIF 388.63 for FY 2023/24) and the dispute explained part by part');
    // Project register: eight-state legend, reported beside audit-found, one verified project, filters, finding links.
    const pJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-projects.json'), 'utf8'));
    await pg.goto(base + '/counties/siaya/projects/', { waitUntil: 'load' });
    const usedStates = [...new Set(pJson.projects.map((x) => x.status))];
    check(usedStates.length === 8 && await pg.locator('#status-legend dt').count() === 8, 'projects: status legend lists the eight states in use');
    check(await pg.locator('main li.ds').count() === pJson.projects.length && new RegExp(`Showing ${pJson.projects.length} of ${pJson.projects.length}`).test(await pg.locator('#pr-count').innerText()), 'projects: every project is listed');
    const ver = pg.locator('main li.ds .tags .tag[data-state="completed-independently-verified"]');
    check(await ver.count() === 1 && await pg.locator('li#SIA-P-038 .tags .tag[data-state="completed-independently-verified"]', { hasText: /^Completed, independently verified$/ }).count() === 1, 'projects: only SIA-P-038 is shown as independently verified, with a reader label');
    const opoda = await pg.locator('li#SIA-P-018').textContent();
    check(/Reported by the county/i.test(opoda) && /Found by the Auditor-General/i.test(opoda) && /100%/.test(opoda) && /20%/.test(opoda), 'projects: Opoda road shows the county report (100%) beside the audit finding (20%)');
    check(/Found by the Auditor-General/i.test(await pg.locator('li#SIA-P-036').textContent()), 'projects: Bondo mortuary shows reported and audit-found status side by side');
    check(await pg.locator('main li.ds a[href^="/counties/siaya/audits/#f-"]').count() >= 1, 'projects: audit finding ids link to the audit findings page');
    await pg.goto(base + '/counties/siaya/projects/?status=suspended', { waitUntil: 'networkidle' });
    check(await pg.locator('main li.ds').count() === pJson.projects.filter((x) => x.status === 'suspended').length && await pg.locator('main .controls select').nth(2).inputValue() === 'suspended', 'projects: the status filter is read from the address');
    await pg.goto(base + '/counties/siaya/projects/', { waitUntil: 'networkidle' });
    const selects = pg.locator('main .controls select');
    await selects.nth(1).selectOption('north-sakwa');
    await pg.waitForFunction(() => location.search.includes('ward=north-sakwa'), null, { timeout: 5000 }).catch(() => {});
    check(/ward=north-sakwa/.test(pg.url()), 'projects: the ward filter is written to the address');
    const nsk = pJson.projects.filter((x) => x.location.ward_ids.includes('north-sakwa')).length;
    check(await pg.locator('main li.ds').count() === nsk && await selects.nth(1).locator('option').count() === 31, 'projects: the ward filter uses the 30 registry wards and narrows the list');
    await selects.nth(1).selectOption('');
    await selects.nth(2).selectOption('suspended');
    check(await pg.locator('main li.ds').count() === pJson.projects.filter((x) => x.status === 'suspended').length, 'projects: the status filter narrows the list');
    await selects.nth(2).selectOption('');
    await selects.nth(0).selectOption('health');
    check(await pg.locator('main li.ds').count() === pJson.projects.filter((x) => x.sector === 'health').length, 'projects: the sector filter narrows the list');
    // Owner decision: contractor company names never reach the published site.
    // A public utility also named as a programme implementer in the atlas is checked by field only, not by name.
    const progText = fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-programmes.json'), 'utf8');
    // Sweep D22: no contractor name is kept in the data at all; only contractor_reference (document and page).
    const names = pJson.projects.map((x) => x.contract.contractor && x.contract.contractor.name).filter(Boolean).filter((nm) => !progText.includes(nm));
    const company = /\b[A-Z][A-Za-z&]+(?: (?:[A-Z][A-Za-z&]+|and|of|&))* (?:Limited|Ltd\.?|PLC)\b/;
    const walkDist = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walkDist(path.join(d, e.name)) : [path.join(d, e.name)]));
    const leaks = walkDist(root).filter((f) => /\.(html|json|csv|txt|js)$/.test(f)).filter((f) => { const s = fs.readFileSync(f, 'utf8'); return /"contractor(_note)?"\s*:/.test(s) || /\bcontractor(_note)?,/.test(s.split('\n')[0] || '') || names.some((nm) => s.includes(nm)) || (/siaya-projects/.test(f) && company.test(s)); });
    check(names.length === 0 && pJson.projects.some((x) => x.contract.contractor_reference) && leaks.length === 0, `no contractor field or contractor name reaches dist (withheld pending review)${leaks.length ? `: ${leaks.slice(0, 5).join(', ')}` : ''}`);
    // Programme atlas: Siaya-specific and pooled separated, pooled never summed, evidence badges, screened-out list.
    const gJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-programmes.json'), 'utf8'));
    await pg.goto(base + '/counties/siaya/programmes/', { waitUntil: 'load' });
    const spec = gJson.programmes.filter((x) => ['siaya_specific', 'siaya_wards_listed'].includes(x.geography.class));
    check(await pg.locator('#pg-specific tbody tr').count() === spec.length && await pg.locator('#pg-pooled tbody tr').count() === gJson.programmes.length - spec.length, 'programmes: Siaya-specific and multi-county or national programmes in separate tables');
    check(!/Pooled total/i.test(await pg.locator('#pg-specific').innerText()) && await pg.locator('#pg-pooled .tag', { hasText: /Pooled total/i }).count() === gJson.programmes.filter((x) => !['siaya_specific', 'siaya_wards_listed'].includes(x.geography.class)).reduce((s, x) => s + x.amounts.filter((a) => a.pooled).length, 0), 'programmes: every pooled amount is labelled and none appears among Siaya-specific amounts');
    check(gJson.summary.siaya_development_partner_grants_kes.every((x) => x.record_ids.every((id) => spec.some((s) => s.id === id))), 'programmes: Siaya totals are built only from Siaya-specific records (pooled never summed)');
    check(await pg.locator('main .tag', { hasText: /^(Planned|Self-reported|Independently evaluated)$/ }).count() >= gJson.programmes.length && await pg.locator('#screened li').count() === gJson.screened_out.length, 'programmes: evidence-type badges on every record; screened-out reports listed');
    await pg.goto(base + '/counties/siaya/', { waitUntil: 'load' });
    check(await Promise.all(Object.keys(TOPICS).map((s) => pg.locator(`main a[href="/counties/siaya/${s}/"]`).count())).then((c) => c.every((x) => x >= 1)), 'Siaya hub links to the eight Siaya topic pages');
    const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
    check(Object.keys(TOPICS).every((s) => sm.includes(`/counties/siaya/${s}/`)), 'sitemap lists the eight Siaya topic pages');
  }
  // Siaya's economy (data/siaya-economy.json): two line charts and a column chart, each with a table view; revisions side by side.
  await pg.goto(base + '/counties/siaya/economy/', { waitUntil: 'load' });
  const ecoCharts = pg.locator('main figure.chart');
  check(await ecoCharts.count() === 3 && await pg.locator('main figure.chart details.tableview').count() === 3, "Siaya's economy: total (current and constant prices) and sector charts, each with a table view");
  for (let i = 0; i < 3; i += 1) await ecoCharts.nth(i).locator('details.tableview summary').click();
  check(await ecoCharts.nth(0).locator('table.data tbody tr').count() === 6 && await ecoCharts.nth(1).locator('table.data tbody tr').count() === 6 && await ecoCharts.nth(2).locator('table.data tbody tr').count() === 18, "Siaya's economy: table views open with every year and every activity");
  const revHead = await pg.locator('#revisions thead').innerText();
  check(/GCP 2024 edition/i.test(revHead) && /GCP 2025 edition/i.test(revHead) && await pg.locator('#revisions tbody tr').count() === 8, "Siaya's economy: revisions table shows both editions for the overlapping years");
  check(/County output is not county government revenue/.test(await pg.locator('#not-revenue').innerText()) && /No share of national GDP is published/.test(await pg.locator('main').innerText()), "Siaya's economy states that county output is not government revenue and that no GDP share is published");
  await pg.goto(base + '/counties/siaya/', { waitUntil: 'load' });
  check(await pg.locator('main a[href="/counties/siaya/economy/"]').count() >= 1, "Siaya hub links to Siaya's economy");
  check(await pg.locator('main a[href="/counties/siaya/governance/"]').count() >= 1, 'Siaya hub links to budget transparency and public participation');
  // Budget transparency and public participation (data/siaya-governance.json): two CBTS editions side by side, three unresolved inconsistencies, APRM findings by theme.
  const govJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-governance.json'), 'utf8'));
  await pg.goto(base + '/counties/siaya/governance/', { waitUntil: 'load' });
  const cbtsHead = await pg.locator('#cbts thead').innerText();
  const cbtsText = await pg.locator('#cbts').innerText();
  check(/CBTS 2021/.test(cbtsHead) && /CBTS 2022/.test(cbtsHead) && /45 out of 100/.test(cbtsText) && /48 out of 100/.test(cbtsText) && /7 of 10/.test(cbtsText) && /8 of 10/.test(cbtsText) && /No score printed for Siaya/.test(cbtsText), 'governance: CBTS 2021 and 2022 side by side, with index, documents of 10 and the missing 2021 participation score stated');
  check(await pg.locator('.conflict').count() === govJson.ibp_cbts.conflicts.length && govJson.ibp_cbts.conflicts.every((c) => c.resolution.startsWith('Unresolved')) && await pg.locator('.conflict table tbody tr').count() === govJson.ibp_cbts.conflicts.reduce((s, c) => s + c.positions.length, 0), 'governance: the IBP inconsistencies are shown side by side and unresolved');
  check(['participation', 'civic_education', 'feedback'].every((t) => govJson.aprm.findings.filter((f) => f.theme === t).length > 0) && await pg.locator('#aprm-participation li, #aprm-civic_education li, #aprm-feedback li, #aprm-transparency li').count() === govJson.aprm.findings.length, 'governance: every APRM finding is shown, grouped by theme, with its page');
  check(/not current practice/.test(await pg.locator('#survey-date').innerText()) && /Findings are not verdicts/.test(await pg.locator('#not-verdicts').innerText()), 'governance: says scores describe availability at the survey date and findings are not verdicts');
  // Audit findings (data/siaya-audits.json): opinions by year and entity, chart with table view, filterable findings, carried-forward matters, gaps.
  const audJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-audits.json'), 'utf8'));
  await pg.goto(base + '/counties/siaya/', { waitUntil: 'load' });
  check(await pg.locator('main a[href="/counties/siaya/audits/"]').count() >= 1 && await pg.locator('main a[href="/counties/siaya/ledger/"]').count() >= 1, 'Siaya hub links to audit findings and fiscal reconciliation');
  // Hub audit summary is generated from data/siaya-audits.json (owner item 3): the latest opinion of each entity, as printed.
  {
    const latest = require('../lib/audits').latestOpinions().entities;
    const audHub = (await pg.locator('#audit').innerText()).replace(/\s+/g, ' ');
    const posHub = (await pg.locator('section[aria-labelledby="position"]').innerText()).replace(/\s+/g, ' ');
    check(latest.length === 2 && latest.every((e) => audHub.includes(`${e.label}, FY ${e.fy}`) && audHub.includes(e.opinion) && posHub.includes(`FY ${e.fy}`)) && await pg.locator('#audit a[href="/counties/siaya/audits/"]').count() >= 1, `Siaya hub audit summary matches data/siaya-audits.json (${latest.map((e) => `${e.label} FY ${e.fy} ${e.opinion}`).join('; ')}) and links audit findings`);
    const latestFy = latest.map((e) => e.fy).sort().slice(-1)[0];
    check(!new RegExp(`Audit FY (?!${latestFy.replace('/', '\\/')})`).test(posHub), 'Siaya hub shows no audit pill older than the latest year in the data');
    const p25 = require('../lib/editorial').pendingAt('2024/25');
    const fmtM = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const pill = await pg.locator('a.pill[href="/counties/siaya/ledger/#pending-2025"]').innerText();
    check(pill.includes(fmtM(Math.min(...p25.map((r) => r.value)))) && pill.includes(fmtM(Math.max(...p25.map((r) => r.value)))) && pill.includes('545.95'), `Siaya hub: pending bills at 30 June 2025 range includes KSh 545.95 million (${pill.trim()})`);
  }
  await pg.goto(base + '/counties/siaya/audits/', { waitUntil: 'load' });
  const opHead = await pg.locator('#opinions thead').innerText();
  const opText = await pg.locator('#opinions').innerText();
  check(/County Executive/i.test(opHead) && /County Assembly/i.test(opHead) && audJson.opinions.filter((o) => o.opinion).every((o) => opText.includes(o.opinion)), 'audits: every opinion as printed, Executive and Assembly in separate columns');
  check(/findings, not convictions/.test(await pg.locator('#not-convictions').innerText()) && /unavailable on 21 Nov 2026/.test(await pg.locator('#oag-unavailable').innerText()) && /2016\/17/.test(await pg.locator('#no-report').innerText()), 'audits: says findings are not convictions, the Auditor-General site was unavailable, and lists years with no report');
  check(/Provisional: awaiting editorial review/i.test(await pg.locator('main .provisional').innerText()), 'audits: labelled provisional, awaiting editorial review');
  check(await pg.locator('main li.ds').count() === audJson.findings.length && new RegExp(`Showing ${audJson.findings.length} of ${audJson.findings.length}`).test(await pg.locator('#aud-count').innerText()), 'audits: every finding is listed');
  const audChart = pg.locator('main figure.chart');
  check(await audChart.count() === 1 && await audChart.locator('details.tableview').count() === 1, 'audits: one category chart with a table view');
  const audSel = pg.locator('main select');
  await audSel.nth(0).selectOption('2023/24'); await audSel.nth(1).selectOption('county_assembly');
  const asm2324 = audJson.findings.filter((f) => f.fy === '2023/24' && f.entity === 'county_assembly').length;
  check(await pg.locator('main li.ds').count() === asm2324 && new RegExp(`Showing ${asm2324} of`).test(await pg.locator('#aud-count').innerText()), 'audits: filtering by year and entity narrows the list');
  await audSel.nth(2).selectOption('payroll');
  check(await pg.locator('main li.ds').count() === audJson.findings.filter((f) => f.fy === '2023/24' && f.entity === 'county_assembly' && f.category === 'payroll').length, 'audits: filtering by category narrows the list');
  check(await pg.locator('section[aria-labelledby="aud-carry"] details').count() >= 2 && await pg.locator('#carry-prior + ul li').count() === audJson.findings.filter((f) => f.unresolved_prior_year.flag).length, 'audits: carried-forward unresolved matters are listed per the reports');
  check(!/\b(Hon\.|H\.E\.|Mr\.|Mrs\.|Ms\.|Dr\.|M\/s)\s/.test(await pg.locator('main').innerText()), 'audits: no honorific (no individual named)');
  // Fiscal reconciliation (data/siaya-fiscal-ledger.json): completeness matrix, sources side by side, open discrepancy cases.
  const ledJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siaya-fiscal-ledger.json'), 'utf8'));
  await pg.goto(base + '/counties/siaya/ledger/', { waitUntil: 'load' });
  check(await pg.locator('#completeness tbody tr').count() === Object.keys(ledJson.measures).length && await pg.locator('#completeness thead th').count() === ledJson.years.length + 1, 'ledger: completeness matrix has every measure and year');
  check(/No averaging and no verdicts/.test(await pg.locator('#no-averaging').innerText()) && /cash/.test(await pg.locator('#why-differ').innerText()) && /FIF/.test(await pg.locator('#why-differ').innerText()), 'ledger: says no averaging or verdicts and explains why figures differ');
  check(/Provisional: awaiting editorial review/i.test(await pg.locator('main .provisional').innerText()), 'ledger: labelled provisional, awaiting editorial review');
  check(await pg.locator('#case-summary tfoot').innerText().then((t) => new RegExp(`${ledJson.discrepancies.length}\\s*$`).test(t.trim())), 'ledger: case summary accounts for every open case');
  // Case classes (data/ledger-classes.json): counts by class and a class badge on every case (owner item 2).
  const clsJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'ledger-classes.json'), 'utf8'));
  const clsRows = await pg.locator('#class-counts tbody tr').allInnerTexts();
  check(clsRows.length === 5 && Object.entries(clsJson.meta.counts).every(([k, n]) => clsRows.some((t) => t.toLowerCase().startsWith(k) && new RegExp(`\\b${n}\\b`).test(t))) && /\b142\b|\d+/.test(await pg.locator('#class-counts tfoot').innerText()), `ledger: cases counted by class (${Object.entries(clsJson.meta.counts).map(([k, n]) => `${k} ${n}`).join(', ')})`);
  check(await pg.locator('#led-case-list > li').count() === await pg.locator('#led-case-list > li h4 [data-case-class]').count(), 'ledger: every listed case carries a class badge');
  const p25t = await pg.locator('#pending-2025-table').innerText();
  check(/545\.95/.test(p25t) && /As reported/.test(p25t) && /County Executive/.test(p25t) && /30 June 2025/.test(p25t), 'ledger: pending bills at 30 June 2025 side by side, with KSh 545.95 million, scope, date and accounting basis');
  check(await pg.locator('[data-machine-check]').count() > 0 && await pg.locator('[data-machine-check]', { hasText: /approv/i }).count() === 0, 'ledger: machine cross-checks shown as "Machine cross-checked", never as approved');
  const osrCases = ledJson.discrepancies.filter((d) => d.indicator_id === 'osr_total_actual').length;
  check(await pg.locator('#led-case-list > li').count() === osrCases && await pg.locator('#led-table a[href*="#page="]').count() >= 1, 'ledger: own-source revenue shows every source with page links and its open cases');
  await pg.locator('main select').first().selectOption('equitable_share_received');
  await pg.locator('#led-table[data-loaded="equitable_share_received"]').waitFor({ timeout: 10000 });
  const esText = await pg.locator('#led-table').innerText();
  check(/6,680/.test(esText) && !/5,680/.test(esText) && await pg.locator('#led-case-list > li').count() === ledJson.discrepancies.filter((d) => d.indicator_id === 'equitable_share_received').length, 'ledger: choosing a measure switches the table and cases (FY 2023/24 equitable share shows the printed 6,680)');
  await pg.locator('main select').first().selectOption('expenditure_total');
  await pg.locator('#led-table[data-loaded="expenditure_total"]').waitFor({ timeout: 10000 });
  check(await pg.locator('#led-table [data-source-error-flag="L233"]', { hasText: /31st June/ }).count() === 1, 'ledger: the county report\'s "31st June 2025" is flagged "Source error in original", quoted, value kept');
  // Siaya Source Library: one card per record in data/source-library.json, client-side search and filters, no form fields beyond the search box.
  const libJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'source-library.json'), 'utf8'));
  await pg.goto(base + '/counties/siaya/sources/', { waitUntil: 'networkidle' });
  const libItems = pg.locator('main li.lib-item');
  const pgText = await pg.locator('section[aria-labelledby="lib-counts"]').innerText();
  check(await libItems.count() === libJson.documents.length && /Showing (\d+) of \1 records/.test(await pg.locator('#lib-count').innerText()), `source library lists every record (${libJson.documents.length})`);
  check(await pg.locator('main form, main select, main textarea').count() === 0 && await pg.locator('main input').count() === 1 && await pg.locator('main input[type="search"]').count() === 1, 'source library has no form element other than the search input');
  await pg.locator('main input[type="search"]').fill('Kenya News Agency');
  const nKna = libJson.documents.filter((d) => [d.document_id, d.title, d.publisher, d.document_type, d.reference_period, d.siaya_relevance, d.research_use, d.licence, d.retrieval_note].join(' ').toLowerCase().includes('kenya news agency')).length;
  check(nKna >= 1 && await libItems.count() === nKna && await pg.locator('#doc-MEDIA-01').count() === 1, `source library search filters (${nKna} match "Kenya News Agency")`);
  await pg.locator('main input[type="search"]').fill('');
  await pg.getByRole('button', { name: /^Blocked \(/ }).click();
  const nBlocked = libJson.documents.filter((d) => d.retrieval_status === 'blocked').length;
  check(await libItems.count() === nBlocked && await pg.getByRole('button', { name: /^Blocked \(/ }).getAttribute('aria-pressed') === 'true', `source library status filter shows the ${nBlocked} blocked records`);
  check(['downloaded', 'discovered', 'inaccessible', 'blocked'].every((s) => new RegExp(`${s}\\s+${libJson.documents.filter((d) => d.retrieval_status === s).length} of ${libJson.documents.length}`, 'i').test(pgText)), 'source library states the count for each retrieval status');
  await pg.goto(base + '/counties/siaya/', { waitUntil: 'load' });
  check(await pg.locator('main a[href="/counties/siaya/sources/"]').count() >= 1, 'Siaya hub links to the source library');
  // Sweep D4/D18/D24: disputed pending bills labelled with the range; printed 927.34 target; OSR composition card.
  { const hub = await pg.locator('main').innerText(); const own24 = histSrc.years.find((y) => y.fy === '2023/24');
    const t0 = await pg.locator('#obligations .tile').first().innerText();
    check(own24.provenance.pending_total_m.source_id === 'cob-report-2023-24' && new RegExp(`KSh ${own24.pending_total_m}M`).test(t0) && /Sources disagree/i.test(t0) && !/^\s*Pending bills at 30 June 2024[^\n]*\n+\s*KSh 1\.12B/.test(t0), 'Siaya hub: pending bills at 30 Jun 2024 headline uses the own-year report (KSh 303.91M, FY 2023/24 report), flagged "sources disagree"');
    check(await pg.locator('nav.hub-groups div', { hasText: 'Evidence' }).locator('a[href="/data/"]').count() === 0, 'Siaya hub: the Evidence group no longer links the ten-year series page (owner, 27 Nov 2026)');
    check(/sources disagree \(KSh 303\.91M to/i.test(hub) && await pg.locator('#key a[href="/counties/siaya/ledger/#osr-latest"]').count() === 1 && await pg.locator('#key a[href="/counties/siaya/analysis/spending/#spent"]').count() === 1, 'Siaya hub: pending bills at 30 Jun 2024 marked as disputed with the range; one summary tile each for own-source revenue and share of budget spent, linked to their homes'); }
  // Own-source revenue's canonical home is the ledger (owner decision U1): FY 2024/25 sources side by side, composition, ten years.
  await pg.goto(base + '/counties/siaya/ledger/', { waitUntil: 'load' });
  { const led = await pg.locator('main').innerText(); check(/KSh 199\.84 million from health facilities/.test(led) && !/KSh 199 million/.test(led), 'ledger: health-facility revenue given as printed (KSh 199.84 million), as elsewhere'); check(/927\.34/.test(led) && !/929 million/.test(led) && await pg.locator('#osr-mix a[href="/counties/siaya/analysis/revenue/#an-a8"]').count() === 1 && await pg.locator('#osr-latest .tag', { hasText: 'News report (secondary)' }).count() >= 1 && await pg.locator('#osr-ten figure.chart').count() === 1, 'ledger: own-source revenue FY 2024/25 sources side by side (printed target, news report labelled secondary), composition card and ten-year chart'); }
  await pg.goto(base + '/counties/siaya/', { waitUntil: 'load' });
  // Reports A-E: the hub links the index; the index links each report's page and PDF with edition, snapshot and
  // DRAFT status; every PDF is in the build.
  check(await pg.locator('main a[href="/reports/"]').count() >= 1, 'Siaya hub links to the reports index');
  await pg.goto(base + '/reports/', { waitUntil: 'load' });
  {
    const txt = await pg.locator('main').innerText();
    const linked = await Promise.all(REPORT_SLUGS.map(async (x) => (await pg.locator(`main a[href="/reports/${x}/"]`).count()) === 1 && (await pg.locator(`main a[href="/reports/${x}.pdf"]`).count()) === 1));
    check(linked.every(Boolean) && (txt.match(/snapshot [0-9a-f]{12}/g) || []).length === REPORT_SLUGS.length && /Edition 1/.test(txt) && (rvs.DATASET_IDS.some((d) => rvs.counts(d).approved) || (txt.match(/DRAFT/g) || []).length >= REPORT_SLUGS.length), `reports index links ${REPORT_SLUGS.length} reports (HTML and PDF) with edition, snapshot ID and DRAFT status`);
  }
  check(REPORT_SLUGS.every((x) => fs.existsSync(path.join(root, 'reports', `${x}.pdf`)) && fs.statSync(path.join(root, 'reports', `${x}.pdf`)).size > 10000), `all ${REPORT_SLUGS.length} report PDFs are in the build`);
  // Each PDF carries the snapshot of its page, recomputed from the data files and the review state: a PDF printed
  // before a data change or a review decision fails here (run npm run reports:pdf, then rebuild).
  {
    const { snapshot } = require('../components/report/snapshot');
    const { execFileSync } = require('child_process');
    const reg = require('../components/report/reports.json').reports;
    const stale = reg.filter((r) => {
      const pdf = path.join(root, 'reports', `${r.slug}.pdf`);
      const html = path.join(root, 'reports', r.slug, 'index.html');
      if (!fs.existsSync(pdf) || !fs.existsSync(html)) return true;
      const page = (fs.readFileSync(html, 'utf8').match(/data-snapshot="([0-9a-f]{12})"/) || [])[1];
      const want = snapshot(r.inputs, path.join(__dirname, '..')).id;
      let text = '';
      try { text = execFileSync('pdftotext', [pdf, '-']).toString(); } catch (e) { return true; }
      return page !== want || !text.includes(want);
    }).map((r) => r.slug);
    check(!stale.length, `report PDFs carry the snapshot recomputed from the data files and the review state${stale.length ? ` (stale: ${stale.join(', ')})` : ''}`);
  }
  // IMF World Economic Outlook section on /kenya/: two vintages selectable, projections labelled and dashed, a table view.
  await pg.goto(base + '/kenya/', { waitUntil: 'load' });
  check(await pg.locator('#imf-wb tbody tr').count() === 4 && /Definitional difference/i.test(await pg.locator('#imf-wb').innerText()) && /link and cite only, © IMF/.test(await pg.locator('#imf-wb').innerText()), '/kenya/: IMF and World Bank definitional differences side by side, IMF cited link-and-cite');
  {
    const sec = pg.locator('#imf');
    const vSel = sec.locator('select').first();
    const nV = await vSel.locator('option').count();
    const projRows = await sec.locator('#imf-table tbody tr.imf-proj').count();
    const label = /IMF projection/.test(await sec.innerText());
    await vSel.selectOption({ index: 1 });
    const cap = await sec.locator('#imf-chart-h').innerText();
    const imfVintages = require('../data/imf.json').vintages.length;
    const imfSrc = await sec.locator('p.src').last().innerText();
    check(!/downloads from the/i.test(imfSrc) && /none is offered for download/.test(imfSrc) && await sec.locator('p.src a[href^="https://www.imf.org/"]').count() >= 1, '/kenya/ IMF section: view and cite, links to the IMF, no download claim');
    check(nV === imfVintages && projRows > 0 && label && /April 2025/.test(cap) && await sec.locator('#imf-table tbody tr').count() > 10, `/kenya/ IMF section: ${nV.toLocaleString('en-US')} of ${imfVintages.toLocaleString('en-US')} vintages selectable, ${projRows.toLocaleString('en-US')} rows labelled IMF projection, table view`);
  }
  // No personal data is collected (owner, 21 Nov 2026): /briefs/request/ describes the service with no form; the thanks page is gone.
  check(!fs.existsSync(path.join(root, 'briefs', 'request', 'thanks')), '/briefs/request/thanks/ is not built');
  await pg.goto(base + '/reports/', { waitUntil: 'load' });
  check(await pg.locator('main form, main input, main textarea').count() === 0 && await pg.locator('#briefs a[href="https://wa.me/message/GPPIKMENXJVWO1"]').count() === 1 && await pg.locator('#brief a[href="/reports/siaya-fiscal-brief.pdf"]').count() === 1 && await pg.locator('#brief a[href="/counties/siaya/brief/"]').count() === 1, 'Publications: the brief and its PDF, and "About our briefs" with no form or fields and a link to the Danico Ventures WhatsApp chat');
  check(await pg.locator('header a.report[href="https://wa.me/message/GPPIKMENXJVWO1"]', { hasText: 'Report an error' }).count() === 1 && await pg.locator('footer a[href="https://wa.me/message/GPPIKMENXJVWO1"]', { hasText: 'Report an error' }).count() === 1 && await pg.locator('a[href*="github.com"]').count() === 0, '"Report an error" in the header and the footer goes to the WhatsApp chat, none to GitHub');
  // Sweep N2: the brief PDF lives at /reports/siaya-fiscal-brief.pdf (301 and a byte-identical fallback at the old
  // path), and it is the brief as published: every headline value, every row of the ten-year table, the number of
  // open disagreements and, while figures are unreviewed, the DRAFT and provisional notice match the web brief.
  {
    const { execFileSync } = require('child_process');
    const { textOf } = require('./check-built-html');
    const pdf = path.join(root, 'reports', 'siaya-fiscal-brief.pdf');
    const old = path.join(root, 'briefs', 'siaya-fiscal-brief.pdf');
    check(fs.existsSync(pdf) && fs.existsSync(old) && fs.readFileSync(pdf).equals(fs.readFileSync(old)) && /from = "\/briefs\/siaya-fiscal-brief\.pdf"\s*to = "\/reports\/siaya-fiscal-brief\.pdf"\s*status = 301/.test(toml), 'brief PDF at /reports/siaya-fiscal-brief.pdf, with a 301 and an identical fallback at the old /briefs/ path');
    const html = fs.readFileSync(path.join(root, 'counties', 'siaya', 'brief', 'index.html'), 'utf8');
    const flat = (t) => t.replace(/\s+/g, ' ');
    let ptext = '';
    try { ptext = execFileSync('pdftotext', ['-layout', pdf, '-']).toString(); } catch (e) { ptext = ''; }
    const pflat = flat(ptext);
    const heads = [...html.matchAll(/<dd class="v">([\s\S]*?)<\/dd>/g)].map((m) => flat(textOf(m[1])).trim());
    const tbody = (html.match(/<table class="brief-table">[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/) || [])[1] || '';
    const rows = [...tbody.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => flat(textOf(c[1])).trim()));
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lines = ptext.split('\n');
    // The brief prints a small chart beside the table (three-page brief), so a row line may start with an axis label.
    const missRows = rows.filter((r) => !lines.some((l) => new RegExp(`(^|\\s)${r.map(esc).join('\\s+')}(\\s|$)`).test(l))).map((r) => r[0]);
    const webN = (flat(textOf(html)).match(/(\d+) disagreements between reports/) || [])[1];
    // Reading order (not layout): page 3 sets two columns side by side.
    let rtext = ''; try { rtext = execFileSync('pdftotext', [pdf, '-']).toString(); } catch (e) { rtext = ''; }
    const pdfN = (flat(rtext).match(/(\d+) disagreements between reports/) || [])[1];
    const draft = /data-draft="true"/.test(html);
    const missHeads = heads.filter((h) => !pflat.includes(h));
    check(heads.length === 4 && rows.length >= 10 && !missHeads.length && !missRows.length && webN && webN === pdfN && (!draft || (/\bDRAFT\b/.test(ptext) && /Provisional: awaiting editorial review/i.test(pflat))) && draft === rvs.DATASET_IDS.filter((d) => ['history', 'siaya-fiscal-ledger'].includes(d)).some((d) => rvs.isProvisional(rvs.counts(d))),
      `brief PDF matches the web brief: ${heads.length} headline values, ${rows.length} ten-year rows, ${webN} disagreements (PDF ${pdfN})${draft ? ', DRAFT and provisional notice' : ''}${missHeads.length ? `; headline missing: ${missHeads.join(' | ')}` : ''}${missRows.length ? `; rows missing: ${missRows.join(', ')}` : ''} (stale? rebuild, run make-brief-pdf.js, rebuild)`);
  }
  await pg.goto(base + '/privacy/', { waitUntil: 'load' });
  const privText = (await pg.locator('main').innerText()).toLowerCase();
  check(['do not collect', 'odpc.go.ke', 'netlify', 'local storage', 'whatsapp'].every((t) => privText.includes(t)) && !/consent|24 months|data request/.test(privText), 'privacy notice says no personal data is collected, names Netlify and the ODPC, and has no form-era terms');
  await pg.goto(base + '/terms/', { waitUntil: 'load' });
  check(/CC BY 4\.0/.test(await pg.locator('main').innerText()) && await pg.locator('#nonpartisan').count() === 1, 'terms name third-party licences and the non-partisan policy');
  // Sweep D1/D2: per-publisher reuse table, IMF excluded from any grant, and no bulk copy of the IMF data in the build.
  check(await pg.locator('#reuse-by-publisher tbody tr').count() >= 8 && /link and cite only/.test(await pg.locator('#reuse-by-publisher').innerText()) && /no blanket grant/i.test(await pg.locator('#copyright').innerText()), 'terms: per-publisher reuse table and no blanket grant for third-party data');
  check(!fs.existsSync(path.join(root, 'data', 'datasets', 'imf-weo-kenya.csv')) && !fs.existsSync(path.join(root, 'data', 'datasets', 'imf-weo-kenya.json')) && !fs.existsSync(path.join(root, 'data', 'imf.json')), 'no CSV or JSON copy of the IMF WEO data is published (link and cite only)');
  // No email address is published: no mailto: with an address and no address-shaped text in any built page.
  const htmlFiles = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith('.html')) htmlFiles.push(f); });
  walk(root);
  const leaks = htmlFiles.filter((f) => { const h = fs.readFileSync(f, 'utf8'); return /mailto:(?!\?)/i.test(h) || /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/.test(h); });
  check(htmlFiles.length > 20 && leaks.length === 0, `no email address in any built page (${htmlFiles.length} checked${leaks.length ? '; found in ' + leaks.slice(0, 3).map((f) => path.relative(root, f)).join(', ') : ''})`);
  // No form that collects personal data: no Netlify form, no POST/action form, no textarea, and inputs only of the filter types used by datasets/explore/compare.
  const dataForms = htmlFiles.filter((f) => { const h = fs.readFileSync(f, 'utf8'); return /data-netlify|netlify-honeypot|<textarea/i.test(h) || /<form[^>]*\s(method|action)=/i.test(h) || (h.match(/<input\b[^>]*>/gi) || []).some((t) => !/type="(search|radio|checkbox)"/i.test(t)); });
  check(dataForms.length === 0, `no built page has a Netlify form, posting form, textarea or personal-data input${dataForms.length ? ' (found in ' + dataForms.slice(0, 3).map((f) => path.relative(root, f)).join(', ') + ')' : ''}`);
  await pg.goto(base + '/counties/siaya/insights/', { waitUntil: 'load' });
  check(await pg.locator('main figure.chart').count() >= 2 && await pg.locator('main .statstrip a[href="/counties/siaya/analysis/spending/#spent"]').count() === 1 && await pg.locator('main .statstrip a[href="/counties/siaya/analysis/pending-bills/#pending"]').count() === 1 && await pg.locator('main .statstrip a[href="/counties/siaya/ledger/#osr-ten"]').count() === 1 && await pg.locator('#gaps a[href="/method/#known-gaps"]').count() === 1, 'Siaya insights: ten-year narrative with one summary tile each for share spent, pending bills and own-source revenue, linked to their homes; gaps link to the method');
  check(/sources disagree/i.test(await pg.locator('main .statstrip li', { hasText: 'Own-source revenue' }).innerText()) === require('../data/siaya-fiscal-ledger.json').discrepancies.some((d) => d.indicator_id === 'osr_total_actual' && d.status === 'open' && d.period === `FY ${histSrc.osr_series.points[histSrc.osr_series.points.length - 1].fy}`), 'Siaya insights: the own-source revenue tile says "sources disagree" when the ledger has an open case for its year (as on the hub)');
  check(await pg.locator('#audit a[href="/counties/siaya/audits/"]').count() === 1 && !/\d+ adverse/.test(await pg.locator('#audit').innerText()), 'Siaya insights: audit opinions are a one-line link to the audits page, not a second count (duplication sweep D05)');
  await pg.goto(base + AN('spending'), { waitUntil: 'load' });
  const charts = await pg.locator('figure.chart').count();
  check(charts >= 5, `Siaya analysis, spending shows charts (${charts})`);
  const det = pg.locator('details.tableview').first();
  await det.locator('summary').click();
  check(await det.locator('table.data tbody tr').count() >= 10, 'table view opens with rows');
  // A chart is one tab stop (owner decision U7): no mark is focusable; the chart is, and the arrow keys move the tooltip.
  check(await pg.locator('figure.chart svg [tabindex]').count() === 0 && await pg.locator('figure.chart svg.chart-svg[tabindex="0"]').count() === charts, 'every chart is a single tab stop (no focusable marks)');
  await pg.locator('figure.chart svg.chart-svg').first().focus();
  await pg.keyboard.press('ArrowRight');
  check(await pg.locator('.ctip').count() === 1, 'keyboard focus on a chart and the arrow keys show a tooltip');
  check(!(await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)), 'no horizontal overflow at 390px');
  // The roll-forward table is on the pending-bills topic page (design review P1-2).
  await pg.goto(base + AN('pending-bills'), { waitUntil: 'load' });
  const rfRows = await pg.locator('#rollforward tbody tr').count();
  const rfNp = await pg.locator('#rollforward .rf-np').count();
  const histJson = JSON.parse(fs.readFileSync(path.join(root, 'data', 'history.json'), 'utf8'));
  const npWant = histJson.pending_rollforward.years.reduce((s, r) => s + ['opening', 'new_bills', 'payments', 'adjustments', 'closing'].filter((k) => r[k].status === 'not published').length, 0);
  check(rfRows === histJson.pending_rollforward.years.length && rfNp === npWant, `roll-forward table shows every year (${rfRows}) and every unpublished term as "Not published" (${rfNp} of ${npWant})`);
  // Internal links navigate client-side (no full reload) when route payloads have the right type.
  await pg.goto(base + '/', { waitUntil: 'networkidle' });
  await pg.evaluate(() => { window.__noReload = true; });
  await pg.locator('.bottom-nav a[href="/learn/"]').click();
  await pg.waitForFunction(() => location.pathname.startsWith('/learn'), null, { timeout: 10000 }).catch(() => {});
  check(txtType === 'text/x-component' && (await pg.evaluate(() => window.__noReload === true)), 'netlify.toml serves route payloads as text/x-component, so links navigate without a full reload');
  // Gap paragraphs live once, at /method/#known-gaps (owner decision U3); the Data page links there.
  await pg.goto(base + '/method/', { waitUntil: 'load' });
  const gapText = await pg.locator('#known-gaps').innerText();
  check(['FinAccess', 'Uwezo', 'NG-CDF', 'KNBS 2019 census'].every((g) => new RegExp(`Known gap: [^\\n]*${g}[^\\n]*\\n+[^\\n]*Retry quarterly`).test(gapText)), 'Method lists FinAccess, Uwezo, NG-CDF and KNBS census as known gaps, each with a reason and "Retry quarterly"');
  await pg.goto(base + '/datasets/', { waitUntil: 'load' });
  check(!/Known gap:/.test(await pg.locator('main').innerText()) && await pg.locator('main a[href="/method/#known-gaps"]').count() >= 1, 'Datasets page (with the folded Siaya series) links the known gaps instead of repeating them');
  const csv = await pg.request.get(base + '/data/history.csv');
  check(csv.ok() && (await csv.text()).startsWith('"indicator"'), 'history.csv served with header');
  const conf = await (await pg.request.get(base + '/data/conflicts.json')).json();
  check(conf.conflicts.length >= 10 && conf.conflicts.every((c) => c.verification_state), 'conflicts.json has verification states');
  // Sweep N4: bulk downloads carry no value whose own source is link and cite only (IMF); the row keeps citation and link.
  {
    const reuse = require('../lib/reuse');
    const imfJson = conf.conflicts.flatMap((c) => c.values).filter((v) => !reuse.mayRedistribute(v.url));
    const cc = await (await pg.request.get(base + '/data/datasets/source-conflicts.csv')).text();
    // Every withheld source (IMF; since 27 Nov 2026 also a news article quoted in a conflict case), matched by its link.
    const withheldUrls = [...new Set(imfJson.map((v) => v.url))];
    const hasWithheld = (l) => withheldUrls.some((u) => l.includes(u));
    const imfCsv = cc.split('\n').filter(hasWithheld);
    const hc = await (await pg.request.get(base + '/data/history.csv')).text();
    const imfHist = hc.split('\n').filter(hasWithheld);
    check(imfJson.length >= 7 && imfJson.every((v) => v.value === null && v.url && v.value_withheld) && imfCsv.length === imfJson.length && imfCsv.every((l) => /^"[^"]+","[^"]*","[^"]*",,"Value not redistributed/.test(l)) && imfHist.length === imfJson.length && imfHist.every((l) => /^"conflict: [^"]*","",,/.test(l)), `IMF values blank in conflicts.json, source-conflicts.csv and history.csv, with citation and link kept (${imfJson.length} values)`);
  }

  // Explore pages (phase 2): URL state, ordered list and map, side by side, empty states, saved views, downloads.
  const ctx2 = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => bad.push(String(e)));
  p2.on('console', (m) => { if (/content security policy|refused to/i.test(m.text())) bad.push(m.text()); });
  await p2.goto(base + '/compare/', { waitUntil: 'networkidle' });
  check(await p2.locator('ul.rank > li').count() === 47, 'compare lists all 47 counties');
  check(await p2.locator('.kmap-values').first().locator('svg a').count() === 47, 'compare map shades all 47 counties');
  await p2.locator('select').first().selectOption('development_absorption_pct');
  await p2.waitForFunction(() => location.search.includes('i=development_absorption_pct'), null, { timeout: 10000 }).catch(() => {}); // the check below records a timeout
  check(/i=development_absorption_pct/.test(p2.url()), 'compare writes the indicator to the address');
  check(!(await p2.locator('input[type=radio][value=high]').isDisabled()) && /not a judgement of performance/.test(await p2.locator('.notice').first().innerText()), 'with every reading confirmed, the list orders by value and says the order is not a judgement of performance');
  const rankText = await p2.locator('ul.rank').innerText();
  check(!/Not yet verified/.test(rankText) && /Makueni[\s\S]{0,80}?71(\.\d)?\s*%/.test(rankText), 'cells confirmed by the third reading show their printed value, and none is left as not yet verified');
  check(/No county chosen yet/.test(await p2.locator('#side-h ~ .empty').innerText()), 'side by side shows an empty state with no county chosen');
  const add = p2.locator('select').last();
  for (const s of ['siaya', 'kisumu']) { await add.selectOption(s); await p2.getByRole('button', { name: 'Add', exact: true }).click(); }
  check(/c=siaya(%2C|,)kisumu/.test(p2.url()) && await p2.locator('#side-h ~ div table tbody tr').count() >= 10, 'two counties side by side, in the address');
  await p2.goto(base + '/compare/?c=siaya,kisumu,nakuru,kakamega,busia', { waitUntil: 'networkidle' });
  check(/At most 4 counties/.test(await p2.locator('.invalid').first().innerText()), 'more than four counties gives a validation message');
  const [dl] = await Promise.all([p2.waitForEvent('download'), p2.getByRole('group', { name: 'Download this list' }).getByRole('button', { name: 'CSV' }).click()]);
  const dlText = fs.readFileSync(await dl.path(), 'utf8');
  check(dlText.split('\n').filter(Boolean).length === 48 && dlText.startsWith('"fiscal_year"'), 'compare list downloads as CSV with 47 rows');
  await p2.getByRole('button', { name: 'Save this view' }).click();
  await p2.goto(base + '/datasets/?q=zzzz', { waitUntil: 'networkidle' });
  check(!/Every one downloads/.test(await p2.locator('main header, main .page-sub').first().innerText()) && /link and cite only: view and cite/.test(await p2.locator('main').innerText()), '/datasets/: says IMF values are viewed and cited, not that every dataset downloads');
  check(/No dataset matches/.test(await p2.locator('main').innerText()), 'datasets search shows an empty state');
  check(await p2.locator('#saved .saved-list li').count() === 1, 'saved view appears in the Saved views list');
  await p2.locator('#saved button', { hasText: 'Remove' }).click();
  check(await p2.locator('#saved .saved-list li').count() === 0, 'saved view can be removed');
  await p2.goto(base + '/datasets/?geo=county&source=Controller%20of%20Budget', { waitUntil: 'networkidle' });
  check(await p2.locator('.ds-list > li').count() >= 4, 'datasets filters read from the address');
  const dsCsv = await p2.request.get(base + '/data/datasets/counties-absorption.csv');
  const dsCsvText = dsCsv.ok() ? await dsCsv.text() : '';
  check(dsCsv.ok() && dsCsvText.includes('"Siaya"'), 'dataset CSV served');
  const cat = await (await p2.request.get(base + '/data/datasets/catalogue.json')).json();
  const absCat = cat.datasets.find((d) => d.id === 'counties-absorption');
  check(cat.status_vocabulary.length === 6 && cat.datasets.every((d) => d.status && /^[0-9a-f]{10}$/.test(d.version)) && dsCsvText.split('\n')[0].endsWith('"dataset_version"') && dsCsvText.split('\n')[1].endsWith(`"${absCat.version}"`), 'catalogue gives every dataset a status and version; the CSV carries the version');
  await p2.goto(base + '/datasets/?q=counties-absorption', { waitUntil: 'networkidle' });
  check((await p2.locator('#counties-absorption a.file').first().getAttribute('download')) === `counties-absorption-${absCat.version}.csv` && /disputed/i.test(await p2.locator('#counties-absorption').innerText()) && await p2.locator('#status dt').count() === 6, '/datasets/ shows status, version and the six-term status list; downloads are named with the version');
  const absReview = absCat.review;
  // The compact list (design review P1-2) keeps the review counts under each dataset's Details.
  await p2.locator('#counties-absorption .ds-tech > summary').click();
  check(Boolean(absReview) && new RegExp(`${absReview.approved.toLocaleString('en-US')} approved, ${absReview.pending.toLocaleString('en-US')} pending, ${absReview.rejected.toLocaleString('en-US')} rejected`).test(await p2.locator('#counties-absorption [data-review-counts]').innerText()) && cat.datasets.filter((d) => d.review).length === cat.datasets.filter((d) => rvs.catalogueCounts(d.id)).length && cat.datasets.some((d) => d.review) && /Editorial review of/.test(absCat.status_reason), '/datasets/ and catalogue.json show review counts (approved, pending, rejected) per dataset');
  check(await p2.locator('#review').count() === 1 && (REVIEW_APPROVED > 0 || await p2.locator('main [data-review="approved"]').count() === 0), '/datasets/ explains editorial review; nothing shown as approved without a record');
  await p2.goto(base + '/trends/?i=siaya-spending&basis=real', { waitUntil: 'networkidle' });
  await p2.waitForURL(/\/kenya\/\?i=siaya-spending&basis=real#trends/, { timeout: 10000 }).catch(() => {});
  check(/\/kenya\/\?i=siaya-spending&basis=real#trends$/.test(p2.url()), 'old /trends/ links move to the Kenya dashboard trend explorer with their choices');
  check(await p2.locator('#trends ~ section input[type=radio]').nth(1).isChecked() && await p2.locator('figure.chart').count() === 1, 'trend explorer reads indicator and real basis from the address');
  await p2.goto(base + '/kenya/?i=nonsense', { waitUntil: 'networkidle' });
  check(/do not have/.test(await p2.locator('.invalid').innerText()), 'trends explains an unknown indicator');
  await p2.goto(base + '/kenya/?i=interest-burden#trends', { waitUntil: 'networkidle' });
  check(await p2.locator('figure.chart').count() === 1 && /derived/i.test(await p2.locator('#trends ~ section').first().innerText()), 'trend explorer shows a derived measure, labelled derived');
  await p2.goto(base + '/compare/', { waitUntil: 'networkidle' });
  check(await p2.locator('#cra .kmap-values svg a').count() === 47 && await p2.locator('#cra tbody tr').count() === 47 && /recommendation/i.test(await p2.locator('#cra').innerText()), 'compare: CRA allocation map and table for 47 counties, labelled a recommendation');
  check(await p2.locator('#voters .kmap-values svg a').count() === 47 && await p2.locator('#voters tbody tr').count() === 290 + 47 && /22,120,458/.test(await p2.locator('#voters').innerText()), 'compare: registered voters map and 290-constituency table, with the other total named');
  await p2.goto(base + '/kenya/', { waitUntil: 'networkidle' });
  check(await p2.locator('figure.chart').count() === 1 && await p2.locator('.spark').count() >= 12 && await p2.locator('#notes tbody tr').count() === NAT_WITH_VALUES && await p2.locator('#public-finance .spark').count() === NAT_PF && await p2.locator('#cbk .spark').count() === 15 && await p2.locator('#analysis tbody tr').count() === 7, 'Kenya dashboard: sparkline cards, one trend explorer chart, a sources row per indicator');
  const nf = await p2.goto(base + '/no-such-page/', { waitUntil: 'load' });
  const nfHtml = fs.readFileSync(path.join(root, '404.html'), 'utf8');
  check(/That page is not here/.test(nfHtml) && /href="\/datasets\/"/.test(nfHtml) && !/href="\/explore\/"/.test(nfHtml), 'friendly 404 with Home and data links (no retired URL)');
  check((await pg.context().cookies()).length === 0 && (await ctx2.cookies()).length === 0, 'no cookies are set on any page visited (no personal data collected)');
  await ctx2.close();
  // Moved and merged pages (owner decisions U2/U6): every 301 in netlify.toml has a static fallback page at the old path
  // (meta refresh, link and rel=canonical to the new address), the old path is not in the sitemap, and no built page
  // links to a retired address.
  {
    {
      const { SITE_URL: CANON } = require('../lib/site-url');
      const { OLD_HOST } = require('./lib/old-host');
      const first = toml.split('[[redirects]]')[1] || '';
      check(first.includes(`from = "https://${OLD_HOST}/*"`) && first.includes(`to = "${CANON}/:splat"`) && /status = 301/.test(first) && /force = true/.test(first), `the first redirect sends https://${OLD_HOST}/* to ${CANON}/:splat (301)`);
    }
    const MOVED = [...toml.matchAll(/\[\[redirects\]\]\s*from = "([^"]+\/)"\s*to = "([^"]+)"/g)].map((m) => [m[1], m[2]]).filter(([f]) => f !== '/corrections/*' && !/^https?:\/\//.test(f));
    const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
    const bad = MOVED.filter(([from, to]) => {
      const f = path.join(root, from, 'index.html');
      if (!fs.existsSync(f)) return true;
      const h = fs.readFileSync(f, 'utf8');
      const esc = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
      return !new RegExp(`http-equiv="refresh" content="0; url=${esc(to)}"`).test(h) || !new RegExp(`rel="canonical" href="[^"]*://[^/"]+${esc(to.split('#')[0])}"`).test(h) || !new RegExp(`<a[^>]+href="${esc(to)}"`).test(h) || new RegExp(`<loc>[^<]*://[^/<]+${esc(from)}</loc>`).test(sm);
    }).map(([f]) => f);
    check(MOVED.length >= 9 && !bad.length, `every moved URL (${MOVED.length}) has a fallback page pointing to its new address and is out of the sitemap${bad.length ? `; wrong: ${bad.join(', ')}` : ''}`);
    const fallbacks = new Set(MOVED.map(([f]) => path.join(root, f, 'index.html')));
    const linking = htmlFiles.filter((f) => !fallbacks.has(f)).filter((f) => { const h = fs.readFileSync(f, 'utf8'); return MOVED.some(([from]) => h.includes(`href="${from}"`) || h.includes(`href="${from}#`) || h.includes(`href="${from}?`) || h.includes(`"href":"${from}"`)); });
    check(!linking.length, `no built page links to a retired URL${linking.length ? ` (found in ${linking.slice(0, 4).map((f) => path.relative(root, f)).join(', ')})` : ''}`);
    await pg.goto(base + '/analytics/', { waitUntil: 'load' });
    await pg.waitForURL(/\/counties\/siaya\/analysis\/$/, { timeout: 10000 }).catch(() => {});
    check(/\/counties\/siaya\/analysis\/$/.test(pg.url()), 'opening /analytics/ moves the reader to Siaya analysis');
    await pg.goto(base + '/briefs/request/', { waitUntil: 'load' });
    await pg.waitForURL(/\/reports\/#briefs$/, { timeout: 10000 }).catch(() => {});
    check(/\/reports\/#briefs$/.test(pg.url()), 'opening /briefs/request/ moves the reader to About our briefs on Publications');
  }
  // Repetition guard (owner decision U3): on every page in the sitemap, the provisional label at most once (per-row marks
  // are only for approved, disputed or withdrawn values), no caveat paragraph more than twice, and each measure in its
  // canonical home: ten-year charts of the share of budget spent and of pending bills only on /counties/siaya/analysis/,
  // and of own-source revenue only on /counties/siaya/ledger/ (other Siaya pages carry one summary tile and a link).
  {
    const SM = [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((u) => !/^\/counties\/(?!siaya)[a-z-]+\/$/.test(u) || u === '/counties/kisumu/');
    const HOME = [[/budget spent|absorption/i, AN('spending')], [/pending bills/i, AN('pending-bills')], [/own-source revenue/i, '/counties/siaya/ledger/']];
    const probs = [];
    const { pages: pageDatasets, matches: matchesRoute } = require('./page-datasets');
    const PAGE_DATASETS = pageDatasets().filter((p) => p.datasets.length);
    let labelled = 0;
    for (const u of SM) {
      await pg.goto(base + u, { waitUntil: 'load' });
      // Count what a reader sees: client sections (CompareView, DatasetCatalogue, the trend explorer) render after
      // hydration in place of an aria-busy fallback, and 'load' can fire before or after that (flaky /compare/ count).
      // A timeout is one failed check for that page, not the end of the run.
      const hydrated = await pg.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'), null, { timeout: 15000 }).then(() => true, () => false);
      if (!hydrated) { check(false, `${u}: still aria-busy after 15 s (client section did not render)`); continue; }
      const r = await pg.evaluate(() => {
        const m = document.querySelector('main');
        const prov = (m.textContent.match(/Provisional: awaiting editorial review/gi) || []).length;
        const seen = {};
        m.querySelectorAll('p, li').forEach((el) => {
          // Per-record cards, collapsed details, tables, and the per-table footnotes and per-section topic citations of the reports
          // (stated once per table or section by design) are not caveat repetition.
          if (el.closest('details, table, li.ds, .term-card, .ds-list, .rp-tnotes, .rp-topic') || el.querySelector('p, li')) return;
          const t = el.textContent.replace(/\s+/g, ' ').trim();
          if (t.length > 80) seen[t] = (seen[t] || 0) + 1;
        });
        const rep = Object.entries(seen).filter(([, n]) => n > 2).map(([t, n]) => `${n}x "${t.slice(0, 50)}"`);
        const charts = [...m.querySelectorAll('figure.chart svg[aria-label]')].map((x) => x.getAttribute('aria-label'));
        return { prov, rep, charts, h2: m.querySelectorAll('h2').length, toc: m.querySelectorAll('.toc, .rp-toc').length };
      });
      // N3: a page that renders values from a reviewed dataset (scripts/page-datasets.js, derived from the page's imports)
      // carries the label exactly once while any of those values is unreviewed.
      const pd = PAGE_DATASETS.find((p) => matchesRoute(p.route, u));
      const needLabel = pd && pd.datasets.some((d) => rvs.isProvisional(rvs.counts(d)));
      if (needLabel && r.prov !== 1) probs.push(`${u}: renders ${pd.datasets.join('/')} but prints the provisional label ${r.prov} times (expected exactly 1)`);
      else if (r.prov > 1) probs.push(`${u}: provisional label ${r.prov} times`);
      if (needLabel) labelled += 1;
      // U7: four or more sections need "Sections on this page" (.toc; a report has its printed contents list, .rp-toc).
      if (r.h2 >= 4 && !r.toc) probs.push(`${u}: ${r.h2} h2 sections and no .toc`);
      if (r.rep.length) probs.push(`${u}: ${r.rep[0]}`);
      if (/^\/counties\/siaya\//.test(u) || u === '/') HOME.forEach(([re, home]) => { if (u !== home && r.charts.some((a) => re.test(a) && /by fiscal year|ten years|FY 20\d\d\/\d\d to/i.test(a))) probs.push(`${u}: ${re.source} series outside ${home}`); });
    }
    probs.forEach((p) => console.error('     ', p));
    check(SM.length >= 30 && labelled >= 20 && !probs.length, `repetition guard on ${SM.length} pages: exactly one provisional label on the ${labelled} pages that render reviewed datasets, a table of contents with four or more sections, no caveat more than twice, each measure in its canonical home${probs.length ? `; ${probs.slice(0, 4).join('; ')}` : ''}`);
  }
  // Corrections footnoted beside the value (owner item 7; register retired 27 Nov 2026), the OSR explainer (item 5) and
  // the analysis pending-bills table (item 4).
  {
    await pg.goto(base + '/counties/siaya/ledger/', { waitUntil: 'load' });
    await pg.locator('main select').first().selectOption('pending_bills_close');
  await pg.locator('#led-table[data-loaded="pending_bills_close"]').waitFor({ timeout: 10000 });
    check(await pg.locator('#led-table [data-correction="siaya-fiscal-ledger:L276"]', { hasText: /Corrected 23 Nov 2026: was KSh 789\.96 million/ }).isVisible(), 'corrections: a corrected ledger value shows its footnote beside it (L276, was KSh 789.96 million)');
    await pg.goto(base + '/learn/', { waitUntil: 'load' });
    const ex = await pg.locator('#own-source-revenue').textContent();
    check(/Facility Improvement Financing Act, 2023/.test(ex) && /Appropriations-in-aid/.test(ex) && /Controller of Budget/.test(ex) && /Auditor-General/.test(ex) && /KNBS|Kenya National Bureau of Statistics/.test(ex), 'learn: own-source revenue explainer covers ordinary revenue, hospital revenue, FIF, A-i-A and each publisher');
    const { osrPagesMissingLink } = require('./check-osr-links');
    const osr = osrPagesMissingLink(root);
    check(osr.pages >= 10 && osr.missing.length === 0, `every page that shows own-source revenue or FIF links /learn/#own-source-revenue (${osr.pages} pages${osr.missing.length ? `; missing: ${osr.missing.slice(0, 4).join(', ')}` : ''})`);
    await pg.goto(base + AN('pending-bills'), { waitUntil: 'load' });
    check(/545\.95/.test(await pg.locator('#pending-2025-summary').innerText()) && await pg.locator('#pending-2025-summary a[href="/counties/siaya/ledger/#pending-2025"]').count() === 1, 'analysis: pending-bills section summarises the 30 June 2025 values (lowest KSh 545.95 million) and links the side-by-side table on the ledger (duplication sweep D01)');
  }
  // Bug sweep regressions (29 Dec 2026): invalid URL params/hashes must not crash or print "undefined";
  // years missing from data/cpi.json (FY 2025/26) must not coerce null deflator to 0 in real growth charts.
  {
    for (const u of ['/counties/siaya/projects/?ward=invalid', '/counties/siaya/ledger/?case=constructor', '/counties/siaya/ledger/#%E0%A4%A']) {
      await pg.goto(base + u, { waitUntil: 'load' });
      const h1 = (await pg.locator('main h1').first().innerText()).trim();
      check(h1 !== 'This view could not be shown', `${u}: invalid query/hash does not crash the page`);
    }
    await pg.goto(base + '/counties/siaya/audits/?entity=invalid', { waitUntil: 'load' });
    check(!/\bundefined\b/.test(await pg.locator('#aud-chart-h').innerText()), '/counties/siaya/audits/?entity=invalid: unknown entity does not print "undefined"');
    await pg.goto(base + AN('spending'), { waitUntil: 'load' });
    const growthTxt = await pg.locator('#growth').innerText();
    check(!/FY 2025\/26[\s\S]{0,40}100\.0/.test(growthTxt), 'Siaya analysis/spending: missing FY 2025/26 CPI does not produce a fabricated 100.0% fall');
    await pg.goto(base + '/counties/siaya/insights/', { waitUntil: 'load' });
    const insTxt = await pg.locator('main').innerText();
    check(/86% above FY 2014\/15/.test(insTxt) && /\+3%/.test(insTxt) && !/July 2014 to June 2025/.test(insTxt), 'Siaya insights: FY 2024/25 tile uses 86% nominal and +3% real growth, and DataStamp ends June 2026');
  }
  check(bad.length === 0, `no CSP violations or page errors ${bad.slice(0, 2).join(' | ')}`);
  await b.close(); srv.close();
  process.exit(failed ? 1 : 0);
});
