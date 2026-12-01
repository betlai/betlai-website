import { ContactForm } from "../components/ContactForm";
import { FacebookIcon, InstagramIcon, ThreadsIcon, XIcon, YouTubeIcon } from "../components/Contact";
import { Eyebrow, Icon, Img, PageHero, Reveal, Section, Tilt } from "../components/ui";
import { COMPANY, SITE, SOCIAL_LINKS } from "../config";

const GLYPH = { instagram: InstagramIcon, facebook: FacebookIcon, x: XIcon, youtube: YouTubeIcon, threads: ThreadsIcon } as const;

export default function Contact() {
  return (
    <>
      <PageHero
        bg="farm-sun"
        eyebrow="Contact us"
        title={<>Let’s grow <em>together.</em></>}
        lead="Business enquiries, distributor and wholesale partnerships, farmers and suppliers, and customers are all welcome."
        visual={
          <Tilt className="hero-photo" max={6}>
            <Img name="farm-tunnel" alt="A tunnel of betel vines in the light" eager sizes="(max-width: 900px) 70vw, 34vw" />
          </Tilt>
        }
      />

      <Section tone="cream" className="section--first" labelledBy="contact-h">
        <div className="container contact-page">
          <Reveal className="contact-page__info">
            <Eyebrow>Get in touch</Eyebrow>
            <h2 id="contact-h">We would love to hear from you.</h2>
            <ul className="contact-page__list">
              <li><Icon name="phone" /><span><small>Phone</small><a href={SITE.phoneHref} onClick={() => window.trackEvent?.("contact_click", { method: "phone", page: "contact" })}>{SITE.phone}</a></span></li>
              <li><Icon name="mail" /><span><small>Email</small><a href={`mailto:${SITE.email}`} onClick={() => window.trackEvent?.("contact_click", { method: "email", page: "contact" })}>{SITE.email}</a></span></li>
              <li><Icon name="globe" /><span><small>Website</small><a href={SITE.websiteHref} target="_blank" rel="noopener noreferrer">{SITE.website}</a></span></li>
              <li><Icon name="pin" /><span><small>Registered office</small>{COMPANY.address}</span></li>
              <li><Icon name="building" /><span><small>Corporate details</small>CIN: {COMPANY.cin}<br />GSTIN: {COMPANY.gstin}</span></li>
            </ul>
            <div className="contact-page__social">
              <p className="eyebrow">Follow BETLAI</p>
              <ul aria-label="Social media">
                {SOCIAL_LINKS.map((s) => {
                  const G = GLYPH[s.id];
                  return (
                    <li key={s.id}>
                      <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label} onClick={() => window.trackEvent?.("social_click", { platform: s.id, page: "contact" })}><G /></a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={120} className="contact-page__form">
            <ContactForm />
          </Reveal>
        </div>
      </Section>
    </>
  );
}
