import { useEffect, useState } from "react";
import { COMPANY, SITE, SOCIAL_LINKS, asset } from "../config";
import { ROUTES, routeIndex } from "../routes";
import { Link, useRouter } from "../router";
import { FacebookIcon, InstagramIcon, ThreadsIcon, XIcon, YouTubeIcon } from "./Contact";
import { Icon, Img, RegMark } from "./ui";

// ───────────────────────────────────────────────────────────── header
export function Header() {
  const { path } = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 36);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => { setOpen(false); }, [path]);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header" data-scrolled={scrolled ? "1" : undefined} data-open={open ? "1" : undefined}>
      <div className="site-header__bar">
        <Link to="/" className="brandmark" aria-label="BETLAI — home">
          <img className="brandmark__pill" src={asset("img/logo-pill-360.webp")} width="360" height={Math.round(360 * (416 / 1240))} alt="" />
          <img className="brandmark__plain" src={asset("img/logo-360.webp")} width="360" height={Math.round(360 * (511 / 1800))} alt="" />
          <RegMark className="brandmark__reg brandmark__reg--pill" />
          <RegMark className="brandmark__reg brandmark__reg--plain" />
        </Link>

        <nav className="nav" aria-label="Primary">
          <ul>
            {ROUTES.filter((r) => r.numbered !== false).map((r) => (
              <li key={r.path}>
                <Link to={r.path} aria-current={path === r.path ? "page" : undefined}>
                  <span>{r.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-header__end">
          <Link to="/contact" className="header-cta" aria-current={path === "/contact" ? "page" : undefined} onClick={() => window.trackEvent?.("cta_click", { location: "header" })}>
            <Icon name="mail" /><span>Contact us</span>
          </Link>
          <button
            className="burger"
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="mobile-menu" aria-hidden={!open} inert={!open ? true : undefined}>
        <div className="mobile-menu__inner">
          <ol>
            {ROUTES.filter((r) => r.numbered !== false).map((r, i) => (
              <li key={r.path} style={{ ["--i" as string]: i }}>
                <Link to={r.path} aria-current={path === r.path ? "page" : undefined}>
                  <span className="mobile-menu__n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mobile-menu__l">{r.label}</span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="mobile-menu__foot">
            <Link to="/contact" className="btn btn--primary" aria-current={path === "/contact" ? "page" : undefined} onClick={() => { setOpen(false); window.trackEvent?.("cta_click", { location: "mobile_menu" }); }}><span>Contact us</span></Link>
            <a href={SITE.phoneHref} onClick={() => window.trackEvent?.("contact_click", { method: "phone", location: "mobile_menu" })}>{SITE.phone}</a>
            <a href={`mailto:${SITE.email}`} onClick={() => window.trackEvent?.("contact_click", { method: "email", location: "mobile_menu" })}>{SITE.email}</a>
            <span>{SITE.locationShort}</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export function SkipLink() {
  return <a className="skip-link" href="#root" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('.layer:not([data-state="leaving"]) main')?.focus(); }}>Skip to content</a>;
}

export function LiveRegion() {
  const { announce } = useRouter();
  return <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announce}</div>;
}

// ───────────────────────────────────────────────────────────── footer
function MotionToggle() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => { setReduced(document.documentElement.dataset.motion === "reduced"); }, []);
  return (
    <button
      type="button"
      className="motion-toggle"
      aria-pressed={reduced}
      onClick={() => {
        const next = !reduced;
        setReduced(next);
        document.documentElement.dataset.motion = next ? "reduced" : "full";
        try { localStorage.setItem("betlai-motion", next ? "reduced" : "full"); } catch { /* storage unavailable */ }
      }}
    >
      <span className="motion-toggle__dot" aria-hidden="true" />
      Motion: {reduced ? "reduced" : "full"}
    </button>
  );
}

export function Footer() {
  return (
    <footer className="site-footer" aria-label="BETLAI PRIVATE LIMITED">
      <div className="container">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <span className="site-footer__logowrap">
              <Img name="logo-pill" alt="BETLAI" sizes="240px" className="site-footer__logo" />
              <RegMark className="site-footer__reg" />
            </span>
            <p className="site-footer__name">{SITE.legalName}</p>
            {SOCIAL_LINKS.length > 0 && (
              <ul className="site-footer__social" aria-label="Social media">
                {SOCIAL_LINKS.map((s) => (
                  <li key={s.href}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label} onClick={() => window.trackEvent?.("social_click", { platform: s.id, location: "footer" })}>
                      {s.id === "instagram" && <InstagramIcon />}
                      {s.id === "facebook" && <FacebookIcon />}
                      {s.id === "x" && <XIcon />}
                      {s.id === "youtube" && <YouTubeIcon />}
                      {s.id === "threads" && <ThreadsIcon />}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="Footer">
            <h2 className="site-footer__h">Chapters</h2>
            <ol className="site-footer__chapters">
              {ROUTES.filter((r) => r.numbered !== false).map((r, i) => (
                <li key={r.path}><Link to={r.path}><span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{r.label}</Link></li>
              ))}
            </ol>
          </nav>

          <div className="site-footer__col">
            <h2 className="site-footer__h">Get in touch</h2>
            <p className="site-footer__blurb">
              Have questions about our products, distribution, or partnerships? Reach out to our team.
            </p>
            <Link to="/contact" className="site-footer__cta" onClick={() => window.trackEvent?.("cta_click", { location: "footer" })}>
              <span>Send an enquiry</span>
            </Link>
            <p className="site-footer__loc">
              <Icon name="pin" />
              <span>{SITE.locationShort}</span>
            </p>
          </div>
        </div>

        <div className="site-footer__bottom">
          <p>
            © {new Date().getFullYear()} {SITE.legalName}. All rights reserved. · <Link to="/privacy" style={{ textDecoration: "underline" }}>Privacy Policy</Link>
          </p>
          <MotionToggle />
        </div>
      </div>
    </footer>
  );
}

// ───────────────────────────────────────────────────────────── "turn the page" band shown at the end of every chapter
export function ChapterNav({ path }: { path: string }) {
  if (path === "/privacy" || path === "/404" || path === "/contact") return null;
  const i = routeIndex(path);
  const prev = ROUTES[i - 1];
  const next = ROUTES[i + 1];
  if (!next && !prev) return null;
  return (
    <nav className="chapter-nav" aria-label="Chapters">
      <div className="container chapter-nav__grid">
        {prev ? (
          <Link to={prev.path} className="chapter-nav__link chapter-nav__link--prev" rel="prev">
            <span className="chapter-nav__k">Previous chapter · {String(i).padStart(2, "0")}</span>
            <span className="chapter-nav__t">{prev.label}</span>
          </Link>
        ) : <span />}
        {next ? (
          <Link to={next.path} className="chapter-nav__link chapter-nav__link--next" rel="next">
            <span className="chapter-nav__k">{next.numbered === false ? "Get in touch" : `Next chapter · ${String(i + 2).padStart(2, "0")}`}</span>
            <span className="chapter-nav__t">{next.label}<svg viewBox="0 0 28 20" width="34" height="24" aria-hidden="true"><path d="M2 10h22m-7-7 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          </Link>
        ) : <span />}
      </div>
    </nav>
  );
}
