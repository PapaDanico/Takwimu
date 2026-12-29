'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { COUNTIES } from '../lib/counties';
import { ISSUES_URL } from '../lib/site';

const Svg = ({ children, ...p }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>{children}</svg>;
const Home = (p) => <Svg {...p}><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></Svg>;
const Flag = (p) => <Svg {...p}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" x2="4" y1="22" y2="15" /></Svg>;
const Columns2 = (p) => <Svg {...p}><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M12 3v18" /></Svg>;
const Map = (p) => <Svg {...p}><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" /><path d="M15 5.764v15" /><path d="M9 3.236v15" /></Svg>;
const BookOpen = (p) => <Svg {...p}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></Svg>;
const Database = (p) => <Svg {...p}><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" /></Svg>;

// Sections that cover more than one route (header: Home, Kenya, Compare, Counties, Learn, Data; owner decision U6).
const COUNTY_PAGES = ['/counties', '/reports'];
const SECTION = { '/kenya': ['/kenya', '/trends'], '/datasets': ['/datasets', '/data', '/method', '/stories'] };

const NAV = [
  { href: '/', label: 'Home', short: 'Home', Icon: Home },
  { href: '/kenya/', label: 'Kenya', short: 'Kenya', Icon: Flag },
  { href: '/compare/', label: 'Compare', short: 'Compare', Icon: Columns2 },
  { href: '/counties/', label: 'Counties', short: 'Counties', Icon: Map },
  { href: '/learn/', label: 'Learn', short: 'Learn', Icon: BookOpen },
  { href: '/datasets/', label: 'Data', short: 'Data', Icon: Database },
];

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  // Hash links belong to the home page, so only real routes can be "current".
  const menu = useRef(null);
  const p = pathname.replace(/\/$/, '') || '/';
  const isCurrent = (href) => {
    const h = href.replace(/\/$/, '') || '/';
    if (h === '/') return p === '/';
    if (h === '/counties') return COUNTY_PAGES.some((x) => p.startsWith(x));
    if (SECTION[h]) return SECTION[h].some((x) => p.startsWith(x));
    return p.startsWith(h);
  };
  // Close the county menu after navigating, on Escape, and on a click outside it.
  useEffect(() => { if (menu.current) menu.current.open = false; }, [pathname]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && menu.current && menu.current.open) { menu.current.open = false; menu.current.querySelector('summary').focus(); } };
    const onClick = (e) => { if (menu.current && menu.current.open && !menu.current.contains(e.target)) menu.current.open = false; };
    document.addEventListener('keydown', onKey); document.addEventListener('click', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, []);

  return (
    <>
      <header className="site-header">
        <div className="wrap row">
          {/* Owner's horizontal lockup from 768 px; below that its KENYA line is too small to read, so the symbol plus the name.
              Only one of the two is displayed, so the link's accessible name is "Takwimu Kenya" exactly once at every width. */}
          <Link href="/" className="brand">
            <span className="brand-lockup"><img src="/brand/takwimu-horizontal-96.png" srcSet="/brand/takwimu-horizontal-96.png 323w, /brand/takwimu-horizontal-192.png 646w" sizes="162px" alt="Takwimu Kenya" width="162" height="48" /></span>
            <span className="brand-compact"><span className="brand-symbol"><img src="/logo.png" alt="" width="34" height="34" /></span><span className="brand-name">Takwimu Kenya</span></span>
          </Link>
          <nav className="nav" aria-label="Primary">
            {/* The logo links home, so the desktop header has no separate Home link (owner, 28 Nov 2026); the mobile bottom bar keeps it. */}
            {NAV.filter(({ href }) => href !== '/').map(({ href, label }) => (
              <Link key={href} href={href} aria-current={isCurrent(href) ? 'page' : undefined}>{label}</Link>
            ))}
          </nav>
          <details className="county-menu" ref={menu}>
            <summary>Find a county</summary>
            <ul>{COUNTIES.map((c) => <li key={c.slug}><Link href={`/counties/${c.slug}/`}>{c.name}</Link></li>)}</ul>
          </details>
          <div className="header-right">
            <a className="report" href={ISSUES_URL} target="_blank" rel="noopener noreferrer">Report an error</a>
          </div>
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Primary mobile">
        {NAV.map(({ href, short, Icon }) => (
          <Link key={href} href={href} aria-current={isCurrent(href) ? 'page' : undefined}>
            <Icon aria-hidden="true" />
            {short}
          </Link>
        ))}
      </nav>
    </>
  );
}
