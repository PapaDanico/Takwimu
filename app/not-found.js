import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main id="main" className="wrap page">
      <section className="card nf">
        <p className="eyebrow">Error 404</p>
        <h1>That page is not here</h1>
        <p className="page-sub" style={{ marginInline: 'auto' }}>The link may be old or mistyped. Nothing is wrong with your device. Try one of these instead.</p>
        <p className="toolbar" style={{ justifyContent: 'center' }}>
          <Link className="btn-s" href="/">Home</Link>
          <Link className="btn-s ghost" href="/datasets/">Explore the data</Link>
          <Link className="btn-s ghost" href="/counties/">Find a county</Link>
        </p>
      </section>
    </main>
  );
}
