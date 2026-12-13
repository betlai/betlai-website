import { Button, Eyebrow, Icon, Img, PageHero, Reveal, Section, SectionHead, Tilt } from "../components/ui";
import { ECOSYSTEM, VISION, VISION_FOCUS, VISION_PAGE as V } from "../content";

/** CSS-3D ring: the ecosystem chips orbit the BETLAI mark, always facing the viewer. */
function Orbit() {
  const n = ECOSYSTEM.length;
  return (
    <div className="orbit" role="list" aria-label="The BETLAI ecosystem">
      <div className="orbit__core"><Img name="logo" alt="BETLAI" sizes="140px" /></div>
      <div className="orbit__ring">
        <div className="orbit__spin">
          {ECOSYSTEM.map((e, i) => (
            <div key={e.label} role="listitem" className="orbit__slot" style={{ ["--a" as string]: `${(360 / n) * i}deg` }}>
              <div className="orbit__un">
                <span className="orbit__chip"><Icon name={e.icon} />{e.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Vision() {
  return (
    <>
      {/* ───────────────── hero banner */}
      <PageHero
        chapter={5}
        bg="leaf-glow"
        eyebrow="Our vision"
        title={<>Growing a legacy <em>for generations</em></>}
        lead="A long-term commitment to the farmers, the land and the leaf, and to building an integrated betel leaf business."
        className="hero--vision"
        actions={<><Button to="/story">Read our story</Button><Button to="/products" variant="ghost">Our products</Button></>}
      />

      {/* ───────────────── 1 · purpose */}
      <Section tone="cream" labelledBy="vision-purpose" className="section--first vpurpose">
        <div className="container vpurpose__grid">
          <Reveal className="vpurpose__copy">
            <Eyebrow>Our purpose</Eyebrow>
            <h2 id="vision-purpose">{V.purpose.title}</h2>
            <p className="lead">{V.purpose.text}</p>
            <Button to="/about" variant="dark">About BETLAI</Button>
          </Reveal>
          <Reveal variant="scale" delay={120} className="vpurpose__visual">
            <Tilt className="photo-tilt" max={6}>
              <Img name="leaf-warm" alt="A betel leaf glowing in warm light" sizes="(max-width: 900px) 90vw, 44vw" />
              <span className="photo-tilt__cap">A betel leaf in warm light</span>
            </Tilt>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── 3 · our vision */}
      <Section tone="forest" labelledBy="vision-statement" className="vvision">
        <div className="vvision__bg" aria-hidden="true"><Img name="farm-tunnel" alt="" sizes="100vw" /></div>
        <div className="container vvision__inner">
          <Reveal>
            <Eyebrow className="eyebrow--lime">Where we are heading</Eyebrow>
            <h2 id="vision-statement" className="vvision__label">Our vision</h2>
            <blockquote className="vvision__quote">{VISION}</blockquote>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── 5 · long-term direction */}
      <Section tone="white" labelledBy="vision-direction" className="vdir">
        <div className="container vdir__grid">
          <Reveal className="vdir__copy">
            <Eyebrow>The company’s long-term direction</Eyebrow>
            <h2 id="vision-direction">{V.direction.title}</h2>
            <p className="lead">{V.direction.lead}</p>
            <ol className="vdir__points">
              {V.direction.points.map((p) => (
                <li key={p.title}><strong>{p.title}</strong><span>{p.text}</span></li>
              ))}
            </ol>
          </Reveal>
          <Reveal variant="scale" delay={120} className="vdir__visual">
            <Tilt className="photo-tilt photo-tilt--tall" max={6}>
              <Img name="farmer-man" alt="A farmer tending betel vines" sizes="(max-width: 900px) 80vw, 40vw" />
            </Tilt>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── 8 · future outlook */}
      <Section tone="deep" labelledBy="vision-outlook" className="vout">
        <div className="vout__bg" aria-hidden="true"><Img name="farm-tunnel-2" alt="" sizes="100vw" /></div>
        <div className="container">
          <SectionHead eyebrow="Future outlook" title={<span id="vision-outlook">{V.outlook.title}</span>} lead={V.outlook.lead} className="on-dark" />
          <ol className="vout__steps">
            {V.outlook.steps.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 110} className="vout__step">
                <span className="vout__node"><Icon name={s.icon} /></span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </Section>

      {/* ───────────────── 9 · where BETLAI aims to grow */}
      <Section tone="cream" labelledBy="vision-grow" className="vgrow">
        <div className="container">
          <SectionHead eyebrow="Where BETLAI aims to grow" title={<span id="vision-grow">{V.growth.title}</span>} lead={V.growth.lead} />
          <Reveal variant="clip" className="vgrow__band">
            <Img name="facility" alt="The BETLAI manufacturing floor" sizes="(max-width: 1240px) 94vw, 1180px" />
          </Reveal>
          <ul className="vgrow__grid">
            {V.growth.items.map((g, i) => (
              <Reveal as="li" key={g.title} delay={(i % 4) * 80} className="vgrow__item">
                <span className="vgrow__icon"><Icon name={g.icon} /></span>
                <h3>{g.title}</h3>
                <p>{g.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </Section>

      {/* ───────────────── ecosystem */}
      <Section tone="forest" labelledBy="vision-eco" className="eco eco--green">
        <div className="container eco__grid">
          <Reveal className="eco__copy">
            <Eyebrow>A shared future</Eyebrow>
            <h2 id="vision-eco">Growing together with the whole ecosystem</h2>
            <p className="lead">From farmers and suppliers to manufacturing partners, distributors, retailers and customers, BETLAI grows only as fast as the farming behind it.</p>
          </Reveal>
          <Reveal variant="scale" delay={120}><Orbit /></Reveal>
        </div>
      </Section>

      {/* ───────────────── 10 · brand philosophy */}
      <Section tone="cream" labelledBy="vision-brand" className="vbrand">
        <div className="container vbrand__grid">
          <Reveal className="vbrand__copy">
            <Eyebrow>Brand philosophy</Eyebrow>
            <h2 id="vision-brand">{V.brand.title}</h2>
            <p className="lead">{V.brand.lead}</p>
          </Reveal>
          <Reveal variant="scale" delay={120} className="vbrand__leaf">
            <div className="vbrand__stage" aria-hidden="true">
              <span className="vbrand__glow" />
              <Img name="leaf-hero" alt="" sizes="(max-width: 900px) 60vw, 30vw" className="vbrand__leafimg" />
            </div>
          </Reveal>
        </div>
        <div className="container">
          <ul className="vbrand__values">
            {V.brand.values.map((v, i) => (
              <Reveal as="li" key={v.title} delay={i * 80} className="vbrand__value">
                <span className="vbrand__icon"><Icon name={v.icon} /></span>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </Reveal>
            ))}
          </ul>
          <Reveal className="vbrand__stand">
            <p className="vbrand__standlabel">{V.brand.commitmentsTitle}</p>
            <ul className="vbrand__chips">
              {VISION_FOCUS.map((f) => <li key={f.title}><Icon name={f.icon} />{f.title}</li>)}
            </ul>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── 11 · closing statement */}
      <Section tone="deep" labelledBy="vision-close" className="vend">
        <div className="vend__bg" aria-hidden="true"><Img name="hero-leaves" alt="" sizes="100vw" /></div>
        <div className="container vend__inner">
          <Reveal>
            <Eyebrow className="eyebrow--lime">Our vision</Eyebrow>
            <h2 id="vision-close">{V.closing.title}</h2>
            <p className="lead">{V.closing.text}</p>
            <div className="vend__actions">
              <Button to="/story" variant="primary">Read our story</Button>
              <Button to="/products" variant="ghost">Explore our products</Button>
            </div>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
