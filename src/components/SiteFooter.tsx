import Link from "next/link";
import Wordmark from "./Wordmark";

export default function SiteFooter() {
  return (
    <footer className="site">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Wordmark size="lg" />
          <p className="footer-tagline">Stories that worked, collected from every sector and every century.</p>
          <div className="footer-actions">
            <a className="btn" href="https://x.com/_biggids" target="_blank" rel="noopener noreferrer">Join the community</a>
            <Link className="btn ghost" href="/submit">Submit a story</Link>
          </div>
          <p className="footer-soon">Community opening soon. Until then, say hello on X.</p>
        </div>
        <nav className="footer-cols" aria-label="Footer">
          <div>
            <h2>Browse</h2>
            <ul>
              <li><Link href="/#sectors">Sectors</Link></li>
              <li><Link href="/#eras">Eras</Link></li>
              <li><Link href="/steal">Steal templates</Link></li>
              <li><Link href="/browse">All stories</Link></li>
            </ul>
          </div>
          <div>
            <h2>Collectors</h2>
            <ul>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/submit">Submit a story</Link></li>
              <li><span className="soon">Community (soon)</span></li>
              <li><a href="https://x.com/_biggids" target="_blank" rel="noopener noreferrer">Contact via X</a></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="wrap footer-base">
        <p>© 2026 The Collectors. Made with ♥ by <a href="https://biggids.netlify.app" target="_blank" rel="noopener noreferrer">Big Gids</a></p>
        <p><a href="https://x.com/_biggids" target="_blank" rel="noopener noreferrer">@_biggids</a></p>
      </div>
    </footer>
  );
}
