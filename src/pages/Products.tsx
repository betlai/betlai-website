import { BrewStage } from "../components/Flavours";
import { ProductCards } from "../components/ProductCard";
import { Button, Eyebrow, Icon, Img, PageHero, Reveal, SectionHead, Section, Tag, Tilt } from "../components/ui";
import { CONSUMER_REASONS, LEAF_TO_VALUE, MORE_COMING } from "../content";
import { useCmsProducts, type DisplayProduct } from "../cms";

/** The first design's product stage: a sand disc, a slowly turning ring and the packs floating forward, tilting with the pointer. */
function PackStage({ p }: { p: DisplayProduct }) {
  return (
    <Tilt className="stage3d" max={9} style={{ ["--accent" as string]: p.accent }}>
      <span className="stage3d__disc" aria-hidden="true" />
      <span className="stage3d__ring" aria-hidden="true" />
      <span className="stage3d__shadow" aria-hidden="true" />
      <div className={`stage3d__packs stage3d__packs--${p.remoteImage ? 1 : p.images.length}`}>
        {p.remoteImage ? (
          <img src={p.remoteImage} alt={p.name} className="stage3d__pack stage3d__pack--0" loading="lazy" decoding="async" />
        ) : (
          p.images.map((im, i) => (
            <Img key={im.name} name={im.name} alt={im.alt} sizes="(max-width: 700px) 60vw, 320px" className={`stage3d__pack stage3d__pack--${i}`} />
          ))
        )}
      </div>
    </Tilt>
  );
}

function Showcase({ p, i }: { p: DisplayProduct; i: number }) {
  const flip = i % 2 === 1;
  return (
    <section id={p.id} className={`showcase showcase--${p.id} ${flip ? "is-flip" : ""}`} aria-labelledby={`${p.id}-h`}>
      <div className="container showcase__grid">
        <div className="showcase__stage">
          {p.id === "betel-brew" ? <BrewStage /> : <PackStage p={p} />}
        </div>
        <Reveal className="showcase__copy" variant={flip ? "left" : "right"}>
          <p className="showcase__index" aria-hidden="true">{String(i + 1).padStart(2, "0")}</p>
          <Tag>{p.category}</Tag>
          <h2 id={`${p.id}-h`}>{p.name}</h2>
          <p className="showcase__tag">{p.tagline}</p>
          <p className="lead">{p.description}</p>
          <ul className="features">
            {p.features.map((f) => (
              <li key={f.title}>
                <span className="features__icon"><Icon name={f.icon} /></span>
                <span><strong>{f.title}</strong>{f.text}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

export default function Products() {
  const products = useCmsProducts();
  return (
    <>
      <PageHero
        chapter={4}
        bg="bg-leaf-b"
        leaves
        eyebrow="The products"
        title={<>Our BETLAI <em>Products</em></>}
        lead="Betel Candy, Betel Brew and Betel Mukwas: three products, one brand, each made with real betel leaf."
        actions={<><Button to="/contact">Trade enquiries</Button></>}
        visual={
          <Tilt className="hero-packs" max={7}>
            <Img name="pack-candy-pouch" alt="Paan Mithai pouch" sizes="(max-width: 900px) 30vw, 14vw" className="hero-packs__a" eager />
            <Img name="brew-assorted" alt="Betlai Betel Brew Assorted Spice Blend pack" sizes="(max-width: 900px) 34vw, 16vw" className="hero-packs__b" eager />
            <Img name="pack-mukwas" alt="Betlai Betel Mukwas pack" sizes="(max-width: 900px) 30vw, 14vw" className="hero-packs__c" eager />
          </Tilt>
        }
      />

      <Section tone="cream" className="section--first" labelledBy="products-intro">
        <div className="container">
          <SectionHead
            eyebrow="Our BETLAI Products"
            title={<span id="products-intro">One leaf, many ways to enjoy.</span>}
            lead="Each BETLAI product reimagines a familiar habit with real betel leaf: a sweet, a cup and a refresher."
          />
          <ProductCards anchor />
        </div>
      </Section>

      {products.map((p, i) => <Showcase key={p.id} p={p} i={i} />)}

      <Section tone="deep" labelledBy="products-why" className="why">
        <div className="container">
          <SectionHead eyebrow="Why consumers choose BETLAI" title={<span id="products-why">Familiar roots. Modern everyday products.</span>} align="center" className="on-dark" />
          <ul className="why__list">
            {CONSUMER_REASONS.map((r, i) => (
              <Reveal as="li" key={r.title} delay={(i % 3) * 90} className="why__item">
                <span className="why__icon"><Icon name={r.icon} /></span>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </Section>

      <Section tone="cream" labelledBy="products-value" className="l2v">
        <div className="container">
          <SectionHead eyebrow="From Leaf to Value" title={<span id="products-value">From Leaf to Value</span>} lead="One raw material becomes multiple products, and every pack brings value back to the people who grow the leaf." align="center" />
          <ol className="l2v__flow">
            <Reveal as="li" className="l2v__node l2v__node--leaf">
              <span className="l2v__img"><Img name="leaf-hero" alt="A betel leaf" sizes="160px" /></span>
              <strong>{LEAF_TO_VALUE[0].title}</strong>
              <small>{LEAF_TO_VALUE[0].text}</small>
            </Reveal>
            {products.map((p, i) => (
              <Reveal as="li" key={p.id} delay={(i + 1) * 140} className="l2v__node">
                <span className="l2v__img l2v__img--pack"><Img name={p.images[0].name} alt={p.images[0].alt} sizes="(max-width: 700px) 40vw, 200px" /></span>
                <strong>{p.name}</strong>
                <small>{p.category}</small>
              </Reveal>
            ))}
          </ol>
          <Reveal className="l2v__more" delay={200}><Eyebrow>What’s next</Eyebrow><p>{MORE_COMING}</p></Reveal>
        </div>
      </Section>
    </>
  );
}
