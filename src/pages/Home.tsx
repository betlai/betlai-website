import { Button, RegMark, Eyebrow, Icon, Img, LeafCluster, Reveal, Section, SectionHead, Tilt } from "../components/ui";
import { ProductCards } from "../components/ProductCard";
import { StoryScene } from "../components/StoryScene";
import { HERO, MISSION, PILLARS, VALUE_JOURNEY, VISION } from "../content";
import { useHeroFx } from "../hooks";
import { asset } from "../config";
import { CHAPTER_TOTAL } from "../routes";
import { useCmsPage } from "../cms";

export default function Home() {
  const fx = useHeroFx<HTMLElement>();
  const page = useCmsPage("home");

  const heroBg = (
    <>
      <div className="hero__bg" aria-hidden="true">
        <Img name="hero-leaves" alt="" eager sizes="100vw" fetchPriority="high" />
      </div>
      <div className="hero__veil" aria-hidden="true" />
    </>
  );

  const lead = (
    <header ref={fx.ref} className="hero hero--home" onPointerMove={fx.onPointerMove}>
      <LeafCluster />
      <div className="container hero__grid hero__grid--home">
        <div className="hero__copy">
          <p className="chapter-mark"><span>Chapter 01</span><span aria-hidden="true">/ {CHAPTER_TOTAL}</span></p>
          <div className="lockup">
            <img src={asset("img/logo-pill-720.webp")} srcSet={`${asset("img/logo-pill-360.webp")} 360w, ${asset("img/logo-pill-720.webp")} 720w, ${asset("img/logo-pill-1240.webp")} 1240w`} sizes="(max-width: 700px) 62vw, 380px" width="1240" height="416" alt="BETLAI" />
            <RegMark className="lockup__reg" />
            <p className="lockup__tag">{HERO.eyebrow}</p>
          </div>
          <h1 className="hero__title hero__title--home">
            {page?.heroHeading ? (
              <span className="line">{page.heroHeading}</span>
            ) : (
              <>
                <span className="line">{HERO.line1}</span>
                <span className="line">{HERO.line2}</span>
              </>
            )}
          </h1>
          <p className="hero__lead">{page?.heroText || HERO.lead}</p>
        </div>
      </div>
      <a className="scroll-cue" href="#story-scene" onClick={(e) => { e.preventDefault(); document.getElementById("story-scene")?.scrollIntoView({ behavior: "smooth" }); }} aria-label="Scroll to content">
        <span>Scroll</span><i aria-hidden="true" />
      </a>
    </header>
  );

  return (
    <>
      {/* ─────────────────────────── hero + storyboard film: ONE canvas.
          The film's stage is pinned from the top of the page; the hero's photo (heroBg) sits on it and dissolves through a soft moving edge as you scroll,
          while the hero's copy and floating leaves scroll in normal flow above it all, so leaves cross from one to the other whole. */}
      <StoryScene lead={lead} heroBg={heroBg} />

      {/* ─────────────────────────── integrated model */}
      <Section tone="cream" id="intro-home" labelledBy="home-model" className="section--first">
        <div className="container">
          <SectionHead
            eyebrow="An integrated betel leaf business"
            title={<span id="home-model">One leaf. A complete value chain.</span>}
            lead="Betlai is an agricultural innovation company transforming the potential of betel leaves into innovative consumer products through farming, research, processing and sustainable product development."
          />
          <ol className="pillars">
            {PILLARS.map((p, i) => (
              <Reveal as="li" key={p.title} delay={i * 90} className="pillar">
                <span className="pillar__n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <span className="pillar__icon"><Icon name={p.icon} /></span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </Section>

      {/* ─────────────────────────── vision */}
      <Section tone="forest" labelledBy="home-vision" className="vision-intro">
        <div className="vision-intro__bg" aria-hidden="true"><Img name="bg-leaf-c" alt="" sizes="100vw" /></div>
        <div className="container vision-intro__grid">
          <Reveal className="vision-intro__copy">
            <Eyebrow className="eyebrow--lime">Where we are heading</Eyebrow>
            <h2 id="home-vision">Our vision</h2>
            <blockquote className="statement">{VISION}</blockquote>
            <p className="vision-intro__mission"><strong>Our mission.</strong> {MISSION}</p>
            <div className="vision-intro__actions">
              <Button to="/story" variant="primary">Read our story</Button>
              <Button to="/vision" variant="ghost">Explore our vision</Button>
            </div>
          </Reveal>
          <Reveal variant="scale" delay={120} className="vision-intro__visual">
            <Tilt className="photo-tilt" max={7}>
              <Img name="farm-sun" alt="Sunlight breaking through a betel vine garden" sizes="(max-width: 900px) 90vw, 42vw" />
              <span className="photo-tilt__cap">Betel vine garden, Sivagangai</span>
            </Tilt>
          </Reveal>
        </div>
      </Section>

      {/* ─────────────────────────── products */}
      <Section tone="cream" labelledBy="home-products">
        <div className="container">
          <SectionHead
            eyebrow="The products"
            title={<span id="home-products">Our BETLAI Products</span>}
            lead="One raw material, a family of everyday products. Each BETLAI product reimagines a familiar habit with real betel leaf."
          />
          <ProductCards />
          <div className="center"><Button to="/products" variant="dark">See all products</Button></div>
        </div>
      </Section>

      {/* ─────────────────────────── value journey */}
      <Section tone="deep" labelledBy="home-journey" className="journey-band">
        <div className="journey-band__bg" aria-hidden="true"><Img name="bg-leaf-a" alt="" sizes="100vw" /></div>
        <div className="container">
          <SectionHead
            eyebrow="The value journey"
            title={<span id="home-journey">From traditional leaf to farmer value</span>}
            lead="We transform traditional betel leaf into modern, affordable products, creating demand that comes back to the farm."
            className="on-dark"
          />
          <ol className="journey">
            {VALUE_JOURNEY.map((s, i) => (
              <Reveal as="li" key={s.label} delay={i * 110} className="journey__step">
                <span className="journey__node"><Icon name={s.icon} /></span>
                <span className="journey__k">{s.label}</span>
                <span className="journey__t">{s.title}</span>
              </Reveal>
            ))}
          </ol>
        </div>
      </Section>
    </>
  );
}
