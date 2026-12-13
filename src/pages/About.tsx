import { Button, Eyebrow, Icon, Img, PageHero, Reveal, Section, SectionHead, Tilt } from "../components/ui";
import { useContact } from "../components/Contact";
import { WaterReveal } from "../components/WaterReveal";
import { COMPANY, SITE } from "../config";
import { ABOUT_VALUES, FARM_TO_BRAND, MISSION, TEAM, VISION } from "../content";

export default function About() {
  const { open: openContact } = useContact();
  return (
    <>
      <PageHero
        chapter={3}
        bg="bg-leaf-a"
        className="hero--about"
        eyebrow="About us"
        title="A betel leaf company, built on heritage"
        lead="BETLAI turns a traditional Indian crop into modern, affordable products."
        actions={<><Button to="/products">Our products</Button><Button to="/story" variant="ghost">Our story</Button></>}
        visual={<WaterReveal name="hands-leaf" backdrop="bg-leaf-a" alt="Hands holding a freshly picked betel leaf" />}
      />

      {/* ───────────────── who we are */}
      <Section tone="cream" labelledBy="about-who" className="section--first">
        <div className="container story">
          <Reveal className="story__copy">
            <Eyebrow>Who we are</Eyebrow>
            <h2 id="about-who">{SITE.legalName}</h2>
            <p className="lead">A betel-leaf-based product company from Sivagangai, Tamil Nadu, rooted in agricultural heritage and traditional knowledge.</p>
            <p>Betel leaf farming is the family trade. From growing, harvesting, buying and trading leaf comes an understanding of both the value of the crop and the pressures on the people who grow it. BETLAI carries that knowledge forward so people can enjoy everyday products.</p>
            <p><Button to="/story" variant="dark">Read the founder’s story</Button></p>
          </Reveal>
          <Reveal delay={120} className="story__chain">
            <p className="eyebrow">From farm to brand</p>
            <ol className="chain">
              {FARM_TO_BRAND.map((s, i) => (
                <li key={s.label} className={i === FARM_TO_BRAND.length - 1 ? "is-final" : ""} style={{ ["--i" as string]: i }}>
                  <span className="chain__node"><Icon name={s.icon} /></span>
                  <span className="chain__label">{s.label}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── vision & mission */}
      <Section tone="forest" labelledBy="about-vm" className="vm">
        <div className="container">
          <SectionHead eyebrow="The purpose" title={<span id="about-vm">Our vision and mission</span>} className="on-dark" />
          <div className="vm__grid">
            <Reveal className="vm__card">
              <span className="vm__icon"><Icon name="target" /></span>
              <p className="eyebrow eyebrow--lime">Vision</p>
              <p className="vm__text">{VISION}</p>
            </Reveal>
            <Reveal className="vm__card" delay={120}>
              <span className="vm__icon"><Icon name="flag" /></span>
              <p className="eyebrow eyebrow--lime">Mission</p>
              <p className="vm__text">{MISSION}</p>
            </Reveal>
            <Reveal variant="left" className="vm__photo vm__photo--a"><Img name="farm-sun" alt="Sunlight through a betel vine garden" sizes="(max-width: 900px) 90vw, 36vw" /></Reveal>
            <Reveal variant="right" delay={100} className="vm__photo vm__photo--b"><Img name="farmer-white" alt="A farmer among the betel vines" sizes="(max-width: 900px) 90vw, 36vw" /></Reveal>
          </div>
        </div>
      </Section>

      {/* ───────────────── values */}
      <Section tone="white" labelledBy="about-values">
        <div className="container">
          <SectionHead eyebrow="What we stand for" title={<span id="about-values">Our values</span>} />
          <ul className="avalues">
            {ABOUT_VALUES.map((v, i) => (
              <Reveal as="li" key={v.title} delay={i * 90} className="avalues__item">
                <span className="pillar__icon"><Icon name={v.icon} /></span>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </Section>

      {/* ───────────────── business information */}
      <Section tone="sand" labelledBy="about-info" className="binfo">
        <div className="container binfo__grid">
          <Reveal className="binfo__copy">
            <Eyebrow>Business information</Eyebrow>
            <h2 id="about-info">The company at a glance</h2>
            <p className="lead">Trade partners, farmers and suppliers can reach the BETLAI team directly.</p>
            <button type="button" className="btn btn--dark" onClick={openContact} aria-haspopup="dialog"><span>Contact us</span></button>
          </Reveal>
          <Reveal delay={120} className="binfo__card">
            <dl>
              <div><dt>Company</dt><dd>{SITE.legalName}</dd></div>
              <div><dt>Brand</dt><dd>Betlai</dd></div>
              <div><dt>Products</dt><dd>Betel Candy · Betel Brew · Betel Mukwas</dd></div>
              <div><dt>Registered address</dt><dd>{COMPANY.address}</dd></div>
              <div><dt>Phone</dt><dd><a href={SITE.phoneHref}>{SITE.phone}</a></dd></div>
              <div><dt>Email</dt><dd><a href={`mailto:${SITE.email}`}>{SITE.email}</a></dd></div>
              <div><dt>CIN</dt><dd>{COMPANY.cin}</dd></div>
              <div><dt>GSTIN</dt><dd>{COMPANY.gstin}</dd></div>
            </dl>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── team */}
      <Section tone="cream" labelledBy="about-team">
        <div className="container">
          <SectionHead eyebrow="The team" title={<span id="about-team">Meet Team BETLAI</span>} lead="Rooted in the trade. Building for the future." align="center" />
          <div className="team">
            {TEAM.map((m, i) => (
              <Reveal as="article" key={m.name} delay={i * 110} className="member">
                <Tilt className="member__photo" max={8}>
                  <Img name={m.image} alt={`Portrait of ${m.name}`} sizes="260px" />
                </Tilt>
                <h3>{m.name}</h3>
                <p className="member__role">{m.role}</p>
                <p>{m.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}
