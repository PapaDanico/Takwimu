#!/usr/bin/env node
// Runs the independent data/schema/reconciliation validation scripts in parallel with bounded concurrency.
// Prints each script's output in deterministic order and exits non-zero if any script fails.
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TASKS = [
  ['scripts/test-analytics.js'],
  ['scripts/validate-data.js'],
  ['scripts/test-reconciliation.js'],
  ['scripts/test-explore.js'],
  ['scripts/test-derived.js'],
  ['scripts/test-economy.js'],
  ['scripts/test-economy.js', 'data/counties/kisumu/gcp.json'],
  ['scripts/test-governance.js'],
  ['scripts/test-governance.js', 'data/counties/kisumu/governance.json'],
  ['scripts/test-audits.js'],
  ['scripts/test-audit-findings.js'],
  ['scripts/test-county-departments.js'],
  ['scripts/test-county-water.js'],
  ['scripts/test-county-transport.js'],
  ['scripts/test-county-ngcdf.js'],
  ['scripts/test-county-urban.js'],
  ['scripts/test-county-adp.js'],
  ['scripts/test-county-source-library.js'],
  ['scripts/test-county-grants.js'],
  ['scripts/test-county-projects.js'],
  ['scripts/test-fiscal-ledger.js'],
  ['scripts/build-county-ledger.js', '--county', 'kisumu', '--check'],
  ['scripts/test-county-reconciliation.js'],
  ['scripts/test-county-population.js'],
  ['scripts/test-county-geography.js'],
  ['scripts/test-county-analysis.js'],
  ['scripts/test-indicators.js'],
  ['scripts/test-unpublished-counties.js'],
  ['scripts/test-health.js'],
  ['scripts/test-education.js'],
  ['scripts/test-agriculture.js'],
  ['scripts/test-geography.js'],
  ['scripts/test-wards-geo.js'],
  ['scripts/test-climate.js'],
  ['scripts/test-budget-departments.js'],
  ['scripts/test-county-series.js'],
  ['scripts/test-analysis-layers.js'],
  ['scripts/test-siaya-analysis.js'],
  ['scripts/test-projects.js'],
  ['scripts/test-programmes.js'],
  ['scripts/test-research-deliverables.js'],
  ['scripts/test-reviews.js'],
  ['scripts/test-review-logic.js'],
  ['scripts/test-machine-checks.js'],
  ['scripts/test-corrections.js'],
  ['scripts/test-imf.js'],
  ['scripts/ops/test-ops.js'],
];

const CONCURRENCY = Math.max(1, Math.min(Number(process.env.VALIDATE_CONCURRENCY) || 6, os.cpus().length || 4));

function runOne(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', (code) => resolve({ args, code: code ?? 1, out, err }));
  });
}

(async () => {
  const results = new Array(TASKS.length);
  let next = 0;
  const worker = async () => {
    while (next < TASKS.length) {
      const idx = next++;
      results[idx] = await runOne(TASKS[idx]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, TASKS.length) }, worker));
  let failed = 0;
  for (const r of results) {
    if (r.out) process.stdout.write(r.out);
    if (r.err) process.stderr.write(r.err);
    if (r.code !== 0) {
      failed += 1;
      console.error(`run-validate: FAILED (${r.code}): node ${r.args.join(' ')}`);
    }
  }
  if (failed) process.exit(1);
})();
