import { Button, Eyebrow, Reveal, Section } from "../components/ui";

export default function NotFound() {
  return (
    <>
      <header className="hero hero--page hero--forest hero--404" style={{ minHeight: "auto", paddingBottom: "3rem" }}>
        <div className="container hero__grid" style={{ gridTemplateColumns: "1fr" }}>
          <div className="hero__copy" style={{ maxWidth: "48rem" }}>
            <Eyebrow className="eyebrow--lime">404 Error</Eyebrow>
            <h1 className="hero__title">Page Not Found</h1>
            <p className="hero__lead">
              The page you are looking for does not exist, has been removed, or has changed address.
            </p>
          </div>
        </div>
      </header>

      <Section tone="cream" className="section--first">
        <div className="container" style={{ maxWidth: "48rem", marginInline: "auto", textAlign: "center", paddingBlock: "2rem" }}>
          <Reveal>
            <p className="lead" style={{ marginBottom: "2rem" }}>
              Explore the five chapters of BETLAI or reach out to our team directly.
            </p>
            <div className="center">
              <Button to="/" variant="primary">Return to Home</Button>
              <Button to="/products" variant="dark">Explore Products</Button>
              <Button to="/contact" variant="ghost">Contact Us</Button>
            </div>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
