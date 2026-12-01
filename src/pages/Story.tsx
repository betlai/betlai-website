import type { ReactNode } from "react";
import { Button, Eyebrow, Icon, Img, PageHero, Reveal, Section, Tilt } from "../components/ui";
import { FOUNDER } from "../config";
import { STORY } from "../content";
import { useScrollVar } from "../hooks";

/** A full-screen photographic scene: the photo drifts with the scroll (--p), copy rises over a dark veil. */
function Scene({ image, alt, align = "left", id, labelledBy, children, tone = "dark" }: { image: string; alt: string; align?: "left" | "right" | "center"; id?: string; labelledBy: string; children: ReactNode; tone?: "dark" | "soft" }) {
  const ref = useScrollVar<HTMLElement>();
  return (
    <section ref={ref} id={id} className={`scene scene--${align} scene--${tone}`} aria-labelledby={labelledBy}>
      <div className="scene__bg" aria-hidden="true"><Img name={image} alt={alt} sizes="100vw" /></div>
      <div className="scene__veil" aria-hidden="true" />
      <div className="container scene__inner">
        <div className="scene__copy">{children}</div>
      </div>
    </section>
  );
}

function BigQuote({ children, image, alt }: { children: ReactNode; image: string; alt: string }) {
  const ref = useScrollVar<HTMLElement>();
  return (
    <section ref={ref} className="bigquote" aria-label="Quote from the founder">
      <div className="bigquote__bg" aria-hidden="true"><Img name={image} alt={alt} sizes="100vw" /></div>
      <div className="bigquote__veil" aria-hidden="true" />
      <div className="container">
        <Reveal as="figure" variant="clip" className="bigquote__fig">
          <span className="bigquote__mark" aria-hidden="true">“</span>
          <blockquote>{children}</blockquote>
        </Reveal>
      </div>
    </section>
  );
}

export default function Story() {
  return (
    <>
      <PageHero
        chapter={2}
        bg="farm-sun"
        className="hero--story"
        eyebrow="Our Story"
        title={STORY.title}
        lead={<em className="story-tagline">{STORY.tagline}</em>}
      />

      {/* ───────────────── seven generations */}
      <Section tone="cream" className="section--first story-intro" labelledBy="story-intro-h">
        <div className="container story-intro__grid">
          <Reveal className="story-intro__copy">
            <Eyebrow>A letter from the founder</Eyebrow>
            <h2 id="story-intro-h" className="statement-big">{STORY.intro[0]}</h2>
            <p className="lead">{STORY.intro[1]}</p>
          </Reveal>
          <Reveal variant="scale" delay={120} className="story-intro__photo">
            <Tilt className="photo-tilt photo-tilt--tall" max={6}>
              <Img name="farm-path" alt="A narrow path between rows of betel vines" sizes="(max-width: 900px) 90vw, 38vw" />
              <span className="photo-tilt__cap">The family garden path</span>
            </Tilt>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── a heritage at risk */}
      <Scene image="farm-soil" alt="Betel vines above bare, leaf-strewn soil" align="right" labelledBy="story-risk">
        <Reveal><Eyebrow className="eyebrow--lime">The risk</Eyebrow></Reveal>
        <Reveal variant="clip" delay={80}><h2 id="story-risk">{STORY.risk.heading}</h2></Reveal>
        {STORY.risk.text.map((t, i) => <Reveal as="p" key={i} delay={160 + i * 120} className="scene__p">{t}</Reveal>)}
      </Scene>

      {/* ───────────────── returning to my roots */}
      <Scene image="farmer-man" alt="A farmer tending betel vines" align="left" labelledBy="story-return">
        <Reveal><Eyebrow className="eyebrow--lime">The return</Eyebrow></Reveal>
        <Reveal variant="clip" delay={80}><h2 id="story-return">{STORY.returning.heading}</h2></Reveal>
        {STORY.returning.text.map((t, i) => <Reveal as="p" key={i} delay={160 + i * 120} className="scene__p">{t}</Reveal>)}
      </Scene>
      <BigQuote image="leaf-dark" alt="A single betel leaf in the shade">{STORY.returning.quote}</BigQuote>

      {/* ───────────────── where heritage meets innovation */}
      <Section tone="forest" labelledBy="story-innovation" className="story-innov">
        <div className="story-innov__bg" aria-hidden="true"><Img name="farm-rows" alt="" sizes="100vw" /></div>
        <div className="container story-innov__grid">
          <div className="story-innov__copy">
            <Reveal><Eyebrow className="eyebrow--lime">The idea</Eyebrow></Reveal>
            <Reveal variant="clip" delay={80}><h2 id="story-innovation">{STORY.innovation.heading}</h2></Reveal>
            {STORY.innovation.text.map((t, i) => <Reveal as="p" key={i} delay={160 + i * 120} className="scene__p">{t}</Reveal>)}
            <Reveal delay={360}><Button to="/products" variant="primary">See what we make</Button></Reveal>
          </div>
          <Reveal variant="scale" delay={140} className="story-innov__packs">
            <Tilt className="story-packs" max={8} glare={false}>
              <Img name="brew-clove" alt="" sizes="(max-width: 900px) 30vw, 14vw" className="story-packs__a" />
              <Img name="pack-candy-pouch" alt="" sizes="(max-width: 900px) 34vw, 16vw" className="story-packs__b" />
              <Img name="brew-raw" alt="" sizes="(max-width: 900px) 30vw, 14vw" className="story-packs__c" />
            </Tilt>
          </Reveal>
        </div>
      </Section>
      <BigQuote image="leaf-sunlit" alt="Betel leaves in sunlight">{STORY.innovation.quote}</BigQuote>

      {/* ───────────────── commitment */}
      <Section tone="cream" labelledBy="story-commit" className="commit">
        <div className="container">
          <Reveal className="commit__head">
            <Eyebrow>The promise</Eyebrow>
            <h2 id="story-commit">{STORY.commitment.heading}</h2>
            <p className="lead">{STORY.commitment.lead}</p>
          </Reveal>
          <ol className="commit__list">
            {STORY.commitment.items.map((c, i) => (
              <Reveal as="li" key={c.title} delay={i * 90} className="commit__item">
                <Tilt className="commit__card" max={8}>
                  <span className="commit__n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span className="commit__icon"><Icon name={c.icon} /></span>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </Tilt>
              </Reveal>
            ))}
          </ol>
          <Reveal className="commit__personal" delay={120}>
            <div className="commit__photo"><Img name="farmer-hands" alt="Hands holding a freshly picked betel leaf" sizes="(max-width: 900px) 90vw, 40vw" /></div>
            <div className="commit__personal-copy">
              <Eyebrow className="eyebrow--lime">A personal commitment</Eyebrow>
              <p>{STORY.commitment.personal}</p>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* ───────────────── vision */}
      <Scene image="farm-tunnel" alt="A long tunnel of betel vines in the light" align="center" labelledBy="story-vision">
        <Reveal><Eyebrow className="eyebrow--lime">The vision</Eyebrow></Reveal>
        <Reveal variant="clip" delay={80}><h2 id="story-vision">{STORY.vision.heading}</h2></Reveal>
        {STORY.vision.text.map((t, i) => <Reveal as="p" key={i} delay={160} className="scene__p">{t}</Reveal>)}
      </Scene>

      {/* ───────────────── sign-off */}
      <Section tone="sand" labelledBy="story-sign" className="signoff">
        <div className="container signoff__grid">
          <Reveal variant="scale" className="signoff__portrait">
            <Tilt className="member__photo" max={8}>
              <Img name="team-shanthakumar" alt={`Portrait of ${FOUNDER.name}`} sizes="260px" />
            </Tilt>
          </Reveal>
          <Reveal delay={120} className="signoff__copy">
            <Eyebrow>With gratitude</Eyebrow>
            <p id="story-sign" className="signoff__name">{FOUNDER.name}</p>
            <p className="signoff__role">{FOUNDER.role}</p>
            <p className="signoff__co">{FOUNDER.company}</p>
            <p className="signoff__close">{STORY.signoff.closing}</p>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
