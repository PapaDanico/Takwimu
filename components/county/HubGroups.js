import Link from 'next/link';

// A county hub's page list by theme (Money, People and services, Places, Accountability, Evidence): the same markup on
// Siaya's hub (lib/siaya-nav.js) and on every registry county hub (lib/county-pages.js navGroups).
export default function HubGroups({ name, groups }) {
  return (
    <nav aria-label={`${name} County pages`} className="hub-groups">
      {groups.map((g) => (
        <div key={g.label}>
          <h2 className="mini">{g.label}</h2>
          <ul>{g.links.map(([h, t]) => <li key={h}><Link href={h}>{t}</Link></li>)}</ul>
        </div>
      ))}
    </nav>
  );
}
