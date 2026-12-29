import Link from 'next/link';
import PageToc from '../../../../components/PageToc';
import PageHead from '../../../../components/PageHead';
import CountyNav from '../../../../components/county/CountyNav';
import TableWrap from '../../../../components/TableWrap';
import CountyProvisional from '../../../../components/county/CountyProvisional';
import CountyCite from '../../../../components/county/Cite';
import { paramsFor } from '../../../../components/county/params';
import { fmtFixed, fmtNum } from '../../../../lib/format';
import * as cp from '../../../../lib/county-pages';
import { pageMeta } from '../../../../lib/page-meta';

export const dynamicParams = false;
export const generateStaticParams = () => paramsFor('departments');
export async function generateMetadata(props) {
  const params = await props.params;
  const m = cp.meta(params.slug);
  return pageMeta(`/counties/${params.slug}/departments/`, { title: `${m.name}: budget by department`, description: `${m.name} County budget, exchequer issues, spending and absorption by department, FY 2014/15 to 2024/25, from the Controller of Budget's annual reports, cell by cell as printed with page references and the report's own inconsistencies footnoted.` });
}

const SHORT = { budget_rec: 'Budget, recurrent', budget_dev: 'Budget, development', exchequer_rec: 'Exchequer, recurrent', exchequer_dev: 'Exchequer, development', expenditure_rec: 'Spent, recurrent', expenditure_dev: 'Spent, development', exp_to_exchequer_rec_pct: 'Spent / exchequer, recurrent %', exp_to_exchequer_dev_pct: 'Spent / exchequer, development %', absorption_rec_pct: 'Absorption, recurrent %', absorption_dev_pct: 'Absorption, development %' };

function Cell({ k, c, mark }) {
  if (c.status === 'dash') return <td data-obs-dash="true"><span className="muted" title="Printed as a dash">&ndash;</span></td>;
  const sup = mark ? <sup><a href={`#n-${mark.id}`} aria-label={`Note ${mark.n}`}>{mark.n}</a></sup> : null;
  // A figure printed but impossible as it stands (e.g. a lost decimal point the report's own ratios expose): no value,
  // the note quotes the printed text and what the printed ratios imply.
  if (c.status === 'doubtful') return <td data-obs-doubtful="true"><span className="muted" title="Printed figure doubtful: see note">Doubtful as printed</span>{sup}</td>;
  if (c.value == null) return <td><span className="muted">Not printed</span>{sup}</td>;
  if (c.review && c.review.hide) return <td><span className="muted withheld">{c.review.label}</span></td>;
  return <td data-obs={c.key}>{/_pct$/.test(k) ? fmtNum(c.value) : fmtFixed(c.value, 2)}{mark ? <sup><a href={`#n-${mark.id}`} aria-label={`Note ${mark.n}`}>{mark.n}</a></sup> : null}</td>;
}

export default async function CountyDepartments(props) {
  const params = await props.params;
  const { slug } = params;
  const m = cp.meta(slug);
  const d = cp.departments(slug);
  const base = `/counties/${slug}/departments/`;
  let n = 0;
  const marks = {};
  d.tables.forEach((t) => t.notes.forEach((x) => { n += 1; marks[x.id] = { id: x.id.replace(/[^a-z0-9]+/gi, '-'), n, ...x }; }));
  const disagree = d.tables.flatMap((t) => t.checks.filter((c) => !c.agrees));
  const checks = d.tables.reduce((a, t) => a + t.checks.length, 0);
  const cmpOff = d.tables.flatMap((t) => t.comparisons.filter((c) => !c.agrees));
  const cmps = d.tables.reduce((a, t) => a + t.comparisons.length, 0);
  return (<>
    <main id="main" className="wrap page">
      <PageHead county={{ slug, name: m.name }} eyebrow="Budget by department" title="Budget by department"
        sub={`How ${m.name} County's budget was split between departments, how much the National Treasury released (exchequer issues), how much each department spent and the share of its budget it spent, FY ${d.tables[0].fy} to ${d.tables[d.tables.length - 1].fy}, as the Controller of Budget prints it.`}
        path={base} shareText={`${m.name}: budget by department`} />
      <PageToc items={[...d.tables.map((t) => [`fy-${t.fy.replace('/', '-')}`, `FY ${t.fy}`]), ['dep-checks', 'Checks'], ['dep-gaps', 'Gaps']]} />

      <section className="card gold" aria-labelledby="dep-read">
        <h2 id="dep-read">How to read this page</h2>
        <CountyProvisional counts={cp.counts(slug)} datasets={[d.dataset]} hubHref={`/counties/${slug}/`} />
        <ul className="how">
          <li>Each table is one year&rsquo;s department table from the Controller of Budget&rsquo;s annual county budget implementation review, cell by cell as printed (KSh million; percentages as printed). Every cell was read from the page image.</li>
          <li>Department names and groupings change between years and are kept as printed; a department is not followed across years, because a renamed or merged department may not cover the same work.</li>
          <li>A dash printed in the report is shown as a dash, never as zero. Absorption is spending as a share of the budget; &ldquo;spent / exchequer&rdquo; is spending as a share of the money actually released, and can be above 100% because spending can exceed the year&rsquo;s exchequer issues. Percentages are as printed (one decimal place until FY 2023/24).</li>
          <li>Where the report&rsquo;s own figures do not agree, the printed figure is shown and the difference is footnoted, never corrected. County totals by year are on the <Link href={`/counties/${slug}/ledger/`}>fiscal reconciliation</Link> and <Link href={`/counties/${slug}/analysis/`}>analysis</Link> pages.</li>
        </ul>
      </section>

      {d.tables.map((t) => (
        <section className="card" key={t.fy} aria-labelledby={`fy-${t.fy.replace('/', '-')}`}>
          <h2 id={`fy-${t.fy.replace('/', '-')}`}>FY {t.fy}</h2>
          <p className="how"><CountyCite title={t.src_title} url={t.src_url ? `${t.src_url}#page=${t.pdf_page}` : null} published={t.published} period={`FY ${t.fy}`} unit="KSh million; percentages as printed" confidence={t.confidence} pdf={t.pdf_page} printed={t.printed_page} table={t.table} read="page image" />{t.headers.budget ? <small> Column headings as printed: &ldquo;{t.headers.budget}&rdquo;, &ldquo;{t.headers.exchequer}&rdquo;.</small> : null}</p>
          <TableWrap label={`${m.name}: budget by department, FY ${t.fy}`}>
            <table className="data">
              <caption className="sr-only">{m.name} County budget, exchequer issues, spending and absorption by department, FY {t.fy}, KSh million and per cent as printed by the Controller of Budget</caption>
              <thead><tr><th scope="col">Department</th>{d.cols.map((k) => <th scope="col" key={k}>{SHORT[k]}</th>)}</tr></thead>
              <tbody>
                {t.rows.map((r) => (
                  <tr key={r.id} className={r.is_total ? 'total' : undefined}>
                    <th scope="row">{r.is_total ? <b>{r.department}</b> : r.department}</th>
                    {d.cols.map((k) => <Cell key={k} k={k} c={r.cells[k]} mark={marks[`${r.id}:${k}`]} />)}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          {t.notes.length ? <ul className="how" aria-label={`Notes on the FY ${t.fy} table`}>{t.notes.map((x) => <li key={x.id} id={`n-${marks[x.id].id}`}><b>Note {marks[x.id].n}: {x.department}, {x.column}.</b> {x.note}</li>)}</ul> : null}
          {t.fy >= '2024/25' ? <p className="how">This year&rsquo;s report prints percentages as whole numbers and heads its columns &ldquo;Revised Budget Allocation&rdquo; and &ldquo;Exchequer Received&rdquo;.</p> : null}
        </section>
      ))}

      <section className="card" aria-labelledby="dep-checks">
        <h2 id="dep-checks">Checks</h2>
        <p>Takwimu recomputed {checks} sums and ratios from the printed amounts: {checks - disagree.length} agree to within rounding{disagree.length ? `, and ${disagree.length} does not` : ''}.</p>
        {disagree.length ? <ul className="how">{disagree.map((c) => <li key={c.check}>FY {c.fy}, {c.check.replace(/: (\w+)$/, (s, k) => `: ${SHORT[k] || k}`)}: printed {c.printed}, the printed amounts give {c.computed}. Shown as printed.</li>)}</ul> : null}
        <p>The department table totals were compared with the same report&rsquo;s all-county table ({cmps} comparisons): {cmps - cmpOff.length} agree{cmpOff.length ? `; ${cmpOff.length} differ (${cmpOff.map((c) => `FY ${c.fy} ${c.measure}`).join(', ')})` : ''}.</p>
      </section>

      <section className="card" aria-labelledby="dep-gaps">
        <h2 id="dep-gaps">Gaps</h2>
        <ul className="how">{d.gaps.map((g) => <li key={g.item}><b>{g.item}</b> ({g.status}): {g.reason}</li>)}</ul>
      </section>
    </main>
    <CountyNav name={m.name} links={cp.nav(slug)} current={base} />
  </>);
}
