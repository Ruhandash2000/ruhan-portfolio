/* 3-column editorial footer: brand monogram, navigation links, work/resume links, and copyright */
import { navigation, SITE_LINKS } from '../data/portfolio.js';
import { ArrowIcon, BrandMark } from './Icons.jsx';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-col footer-col--brand">
          <a className="footer-brand" href="#home" aria-label="Ruhan, back to top">
            <BrandMark className="brand-mark--footer" />
          </a>
          <p className="footer-tagline">Backend Systems &amp; UI/UX Design.</p>
        </div>
        <nav className="footer-col" aria-label="Footer navigation">
          <span className="footer-col__title">Navigation</span>
          <ul className="footer-links">
            <li><a href="#home">Home</a></li>
            {navigation.map((item) => (
              <li key={item.href}><a href={item.href}>{item.label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="footer-col">
          <span className="footer-col__title">Work &amp; Links</span>
          <ul className="footer-links">
            <li><a href={SITE_LINKS.neoCashRepo} target="_blank" rel="noreferrer">Neo Cash AI <ArrowIcon diagonal /></a></li>
            <li><a href={SITE_LINKS.portfolioRepo} target="_blank" rel="noreferrer">Portfolio Source <ArrowIcon diagonal /></a></li>
            <li><a href={SITE_LINKS.githubProfile} target="_blank" rel="noreferrer">GitHub <ArrowIcon diagonal /></a></li>
            <li><a href={SITE_LINKS.resumePdf} download={SITE_LINKS.resumeDownloadName}>Resume (PDF) <span aria-hidden="true">↓</span></a></li>
            <li><a href={SITE_LINKS.email}>Email <ArrowIcon diagonal /></a></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <span className="footer-copyright">
          © <BrandMark className="brand-mark--copy" />
        </span>
        <span className="footer-credits">
          Audio: Kevin MacLeod (incompetech.com, CC BY 4.0) · Louie Zong
        </span>
        <a className="footer-top-link" href="#home">Back to top ↑</a>
      </div>
    </footer>
  );
}
