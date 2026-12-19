import TableWrap from '../TableWrap';
import Reviewed from '../Reviewed';
import { fmtNum } from '../../lib/format';

// Budget transparency for a registry county (kind "governance"): the IBP Kenya County Budget Transparency Survey,
// one table per edition with every item as printed and its page; the survey's own disagreements side by side; the
// APRM county review listed as a gap when none is published. `g` is lib/county-pages.js cbts(slug).
export const CBTS_TOC = [['gov-cbts', 'Budget transparency survey'], ['gov-cbts-conflicts', 'Where editions differ'], ['gov-aprm', 'Peer review (APRM)']];

const list = (xs) => (xs && xs.length ? xs.join('; ') : 'none listed');
function AsPrinted({ i }) {
  if (i.value !== undefined) return i.value === null ? <span className="muted">Not printed{i.reason ? `: ${i.reason}` : ''}</span> : <b>{fmtNum(i.value)} {i.unit === 'rank' ? `of 47` : i.unit}</b>;
  if (i.published || i.not_published) return <>Published: {list(i.published)}. Not published: {list(i.not_published)}.</>;
  if (i.scores) return <>{i.scores.map((x) => `${x.document}: ${x.value}`).join('; ')} ({i.unit}).</>;
  if (i.series) return <>{i.series.map((x) => `${x.survey}: ${x.value}`).join('; ')} ({i.unit}).</>;
  if (i.rounds) return <>{i.rounds.map((x) => `${x.survey}: ${x.published_count} published (${list(x.published)})`).join('; ')}.</>;
  if (i.quote) return <q>{i.quote}</q>;
  return <span className="muted">See the source page</span>;
}

export default function CbtsSections({ g, name }) {
  return (<>
    <section className="card" aria-labelledby="gov-cbts">
      <h2 id="gov-cbts">Budget transparency survey (IBP Kenya)</h2>
      <p className="lead">{g.method}</p>
      {g.editions.map((e) => (
        <div key={e.edition}>
          <h3 id={`cbts-${e.year}`}>{e.edition}: {e.src.period_assessed || `budget documents assessed in ${e.year}`}</h3>
          <p className="how"><a href={e.src.url} rel="noopener">{e.src.title}</a>, {e.src.publisher}{e.src.cover_date ? `, ${e.src.cover_date}` : ''}.</p>
          <TableWrap label={`${name}: ${e.edition} items`}>
            <table className="data">
              <caption className="sr-only">{name} County, {e.edition}: each survey item as printed, with its page and the survey&rsquo;s own wording where quoted</caption>
              <thead><tr><th scope="col">Item</th><th scope="col">As printed</th><th scope="col">Page</th></tr></thead>
              <tbody>{e.items.map((i) => (
                <tr key={i.id} data-obs={i.review.key}>
                  <th scope="row">{i.measure}</th>
                  <td><Reviewed b={i.review.key ? i.review : null}>{() => <AsPrinted i={i} />}</Reviewed>{i.note ? <><br /><small>{i.note}</small></> : null}{i.quote && i.value !== undefined ? <><br /><small>&ldquo;{i.quote}&rdquo;</small></> : null}</td>
                  <td>PDF p. {i.page_pdf}{i.confidence ? <><br /><small>confidence: {i.confidence}</small></> : null}</td>
                </tr>
              ))}</tbody>
            </table>
          </TableWrap>
        </div>
      ))}
      {g.caveats.length ? <ul className="how">{g.caveats.map((c) => <li key={c}>{c}</li>)}</ul> : null}
    </section>

    <section className="card" aria-labelledby="gov-cbts-conflicts">
      <h2 id="gov-cbts-conflicts">Where the editions differ</h2>
      {g.conflicts.length ? g.conflicts.map((c) => (
        <div key={c.id}>
          <h3>{c.topic}</h3>
          <ul className="how">{c.positions.map((p) => <li key={p.source_id + p.page_pdf}><b>{p.edition}</b> (<a href={p.src.url} rel="noopener">{p.src.title}</a>, PDF p. {p.page_pdf}): {p.says}</li>)}</ul>
          <p className="how">{c.resolution || 'Not resolved: both are shown, neither is chosen.'}</p>
        </div>
      )) : <p>None recorded.</p>}
    </section>

    <section className="card" aria-labelledby="gov-aprm">
      <h2 id="gov-aprm">Peer review (APRM)</h2>
      {g.aprm ? <p>See the source.</p> : <p>No African Peer Review Mechanism county review report for {name} is published, so none is shown.</p>}
      {g.gaps.length ? <ul className="how">{g.gaps.map((x) => <li key={x.topic}><b>{x.topic}:</b> {x.reason}</li>)}</ul> : null}
    </section>
  </>);
}
