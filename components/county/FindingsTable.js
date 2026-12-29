// Auditor-General findings on one audited body for one year: the table on the findings page and, for a body with
// more than FRAG_FINDINGS findings, the static fragment table-<group>.html (Release 28.7,
// app/counties/[slug]/findings/[fragment]/route.js). Offices only; no personal or firm names.
import TableWrap from '../TableWrap';
import { ValueFlags } from './Cite';
import { fmtNum, hoistNotes } from '../../lib/format';

export const CAT = { payroll: 'Payroll and staff costs', unsupported_expenditure: 'Spending without supporting documents', transfers: 'Transfers', cash_and_bank: 'Cash and bank', budget_control: 'Budget control', governance: 'Governance and oversight', projects: 'Projects', financial_reporting: 'Financial reporting', procurement: 'Procurement', ict: 'ICT systems', pending_bills: 'Pending bills', imprest: 'Imprest (staff advances)', assets: 'Assets', other: 'Other' };
export const SECTION = { financial_statements: 'Basis for opinion (financial statements)', emphasis_of_matter: 'Emphasis of matter', other_matter: 'Other matter', lawfulness: 'Lawfulness and use of public resources', internal_controls: 'Internal controls, risk management and governance' };
const ksh = (v) => `KSh ${fmtNum(v)}`;
export const FRAG_FINDINGS = 10;
export const groupId = (g) => `f-${g.entity}-${g.fy.replace('/', '-')}`;

export default function FindingsTable({ g }) {
  const noteH = hoistNotes(g.list.map((x) => x.note));
  return (
    <TableWrap label={`${g.entityLabel}: audit findings, FY ${g.fy}`}>
      <table className="data">
        <caption className="sr-only">Auditor-General findings on the {g.entityLabel}, FY {g.fy}: summary, topic, amounts as printed, report section and page</caption>
        <thead><tr><th scope="col">Finding</th><th scope="col">Topic</th><th scope="col">Amounts as printed</th><th scope="col">Where in the report</th></tr></thead>
        <tbody>
          {g.list.map((x) => {
            const nIdx = noteH.indexOf(x.note);
            return (
              <tr key={x.id} data-obs={x.review.key}>
                <th scope="row">
                  {x.review.hide ? <span className="muted withheld">{x.review.label}</span> : <>{x.title}{x.report_heading && x.report_heading.text ? <><br /><small>Report heading: &ldquo;{x.report_heading.text}&rdquo;</small></> : null}</>}
                  <ValueFlags label={x.state_label} needsCheck={x.needs_page_check} />
                  {x.unresolved_prior_year && x.unresolved_prior_year.flag ? <><br /><small className="tag warn">Also raised in an earlier year</small> <small>{x.unresolved_prior_year.basis}</small></> : null}
                </th>
                <td>{CAT[x.category] || x.category}</td>
                <td>{x.review.hide ? null : (x.amounts.length ? <ul className="plain">{x.amounts.map((a) => <li key={a.label}>{a.unit === 'KSh' ? ksh(a.value) : `${fmtNum(a.value)} ${a.unit}`}: {a.label}</li>)}</ul> : <span className="muted">No amount printed</span>)}</td>
                <td>{SECTION[x.section] || x.section}, paragraph {x.paragraph}; {x.doc_url ? <a href={x.doc_url} rel="noopener">PDF p. {x.page}</a> : `PDF p. ${x.page}`}{x.note && !noteH.all ? <><br /><small>{nIdx ? `See note ${nIdx}.` : x.note}</small></> : null}</td>
              </tr>
            );
          })}
        </tbody>
        {noteH.all || noteH.notes.length ? (
          <tfoot><tr><td colSpan={4}>
            {noteH.all ? <small className="cite">Every finding above: {noteH.all}</small> : null}
            {noteH.notes.length ? <ol className="how" aria-label="Shared finding notes">{noteH.notes.map((t) => <li key={t}><small>{t}</small></li>)}</ol> : null}
          </td></tr></tfoot>
        ) : null}
      </table>
    </TableWrap>
  );
}
