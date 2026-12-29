// @ts-check
// Shared number and date formatting (CommonJS so node scripts and pages use the same code).
// Every helper is a thin wrapper over toLocaleString('en-US'); the options are exactly the
// ones the pages used before they shared this file, so no printed value changes.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-20" -> "20 Nov 2026" without time zone surprises. @param {string} iso @returns {string} */
function shortDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return String(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Numbers as the reports print them: up to two decimals, no trailing zeros. @param {number | string} v @returns {string} */
const fmt = (v) => String(Number(Number(v).toFixed(2)));

/**
 * Thousands separators. dp = maximum decimals (toLocaleString's default of 3 when omitted);
 * minDp = minimum decimals (0 when omitted).
 * @param {number} v
 * @param {{ minDp?: number, dp?: number }} [opts]
 * @returns {string}
 */
function fmtNum(v, opts = {}) {
  /** @type {Intl.NumberFormatOptions} */
  const o = {};
  if (opts.minDp !== undefined) o.minimumFractionDigits = opts.minDp;
  if (opts.dp !== undefined) o.maximumFractionDigits = opts.dp;
  return v.toLocaleString('en-US', Object.keys(o).length ? o : undefined);
}
/** Exactly d decimals: 1,234.50 @param {number} v @param {number} d @returns {string} */
const fmtFixed = (v, d) => fmtNum(v, { minDp: d, dp: d });
/** Rounded to a whole number: 1,235 @param {number} v @returns {string} */
const fmtInt = (v) => fmtNum(Math.round(v));
/** "KSh 1,234.5" (at most dp decimals) @param {number} v @param {number} [dp] @returns {string} */
const fmtKsh = (v, dp = 2) => `KSh ${fmtNum(v, { dp })}`;
/** "12.3%" (at most dp decimals) @param {number} v @param {number} [dp] @returns {string} */
const fmtPct = (v, dp = 1) => `${fmtNum(v, { dp })}%`;
/** Numbers formatted, anything else (text, a dash) passed through. @param {unknown} v @param {{ minDp?: number, dp?: number }} [opts] */
const fmtMaybe = (v, opts) => (typeof v === 'number' ? fmtNum(v, opts) : v);

module.exports = { MONTHS, shortDate, fmt, fmtNum, fmtFixed, fmtInt, fmtKsh, fmtPct, fmtMaybe };
