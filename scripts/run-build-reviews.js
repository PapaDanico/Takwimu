#!/usr/bin/env node
// Runs scripts/test-reviews.js against dist/. Always runs --synthetic locally, on Netlify production (main),
// when REVIEW_FORCE_SYNTHETIC=1, or on PR deploy previews that touch review/masking/build-data files.
// Skips the redundant second Next.js build only on unrelated Netlify PR deploy previews (fail-closed if git diff fails).
const { execFileSync } = require('child_process');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const dist = process.argv[2] || 'dist';
const REVIEW_RE = /^(data\/reviews\.json|lib\/review-status\.js|lib\/county-review\.js|scripts\/test-reviews\.js|scripts\/build-data\.js)$/;

function shouldRunSynthetic() {
  if (process.env.REVIEW_FORCE_SYNTHETIC === '1') return { run: true, reason: 'REVIEW_FORCE_SYNTHETIC=1' };
  if (process.env.NETLIFY !== 'true') return { run: true, reason: 'local build' };
  if (process.env.CONTEXT === 'production') return { run: true, reason: 'production deploy' };
  try {
    const base = process.env.CACHED_COMMIT_REF || 'origin/main';
    const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().split('\n').map((s) => s.trim()).filter(Boolean);
    if (changed.some((f) => REVIEW_RE.test(f))) return { run: true, reason: 'PR touches review/masking files' };
    return { run: false, reason: `Netlify ${process.env.CONTEXT || 'preview'} with no review/masking changes` };
  } catch {
    return { run: true, reason: 'git diff unavailable (fail-closed)' };
  }
}

const decision = shouldRunSynthetic();
const args = ['scripts/test-reviews.js', dist, ...(decision.run ? ['--synthetic'] : [])];
console.log(`run-build-reviews: ${decision.run ? 'running --synthetic' : 'skipping --synthetic'} (${decision.reason})`);
execFileSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
