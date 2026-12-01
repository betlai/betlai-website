import { Button, Eyebrow, Reveal, Section } from "../components/ui";
import { COMPANY, SITE } from "../config";

export default function Privacy() {
  return (
    <>
      <header className="hero hero--page hero--forest hero--privacy" style={{ minHeight: "auto", paddingBottom: "3rem" }}>
        <div className="container hero__grid" style={{ gridTemplateColumns: "1fr" }}>
          <div className="hero__copy" style={{ maxWidth: "52rem" }}>
            <Eyebrow className="eyebrow--lime">Legal & Compliance</Eyebrow>
            <h1 className="hero__title">Privacy Policy</h1>
            <p className="hero__lead">
              Commitment to data privacy, protection, and transparent processing at {SITE.legalName}.
            </p>
            <p className="fine fine--light" style={{ marginTop: "1rem" }}>
              Last updated: November 2026 · In compliance with the Digital Personal Data Protection Act, 2023 (DPDP Act)
            </p>
          </div>
        </div>
      </header>

      <Section tone="cream" className="section--first" labelledBy="privacy-content">
        <div className="container" style={{ maxWidth: "54rem", marginInline: "auto" }}>
          <article className="prose" id="privacy-content" style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
            <Reveal>
              <h2>1. Introduction & Scope</h2>
              <p>
                <strong>{SITE.legalName}</strong> (&ldquo;BETLAI&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) respects your privacy and is committed to protecting your personal data. This Privacy Policy informs you about how we handle, collect, use, and safeguard personal information when you visit our website (<code>{SITE.website}</code>), submit enquiries through our contact forms, or interact with our representatives.
              </p>
              <p>
                BETLAI operates in accordance with the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> of India and applicable data privacy regulations worldwide.
              </p>
            </Reveal>

            <Reveal>
              <h2>2. Information We Collect</h2>
              <p>We only collect personal information that you voluntarily provide to us when making an enquiry or reaching out for trade or partnership:</p>
              <ul style={{ paddingLeft: "1.5rem", listStyle: "disc", display: "flex", flexDirection: "column", gap: "0.5rem", marginBlock: "0.8rem" }}>
                <li><strong>Contact details:</strong> Full name, email address, telephone/WhatsApp number.</li>
                <li><strong>Business details:</strong> Organisation/company name, territory/district/state covered, business type (distributor, retailer, supplier, investor).</li>
                <li><strong>Communication details:</strong> Content of your messages, enquiries, topic selection, and correspondence history.</li>
              </ul>
              <p>We do not collect sensitive personal financial data, payment card numbers, or biometric information on this website.</p>
            </Reveal>

            <Reveal>
              <h2>3. Purpose and Legal Basis for Processing</h2>
              <p>We process your personal information strictly for legitimate business purposes based on your explicit consent:</p>
              <ul style={{ paddingLeft: "1.5rem", listStyle: "disc", display: "flex", flexDirection: "column", gap: "0.5rem", marginBlock: "0.8rem" }}>
                <li>To evaluate, respond to, and fulfill your enquiries and business partnership requests.</li>
                <li>To establish communication regarding distribution, wholesale supply, or leaf procurement.</li>
                <li>To comply with statutory legal and regulatory obligations under Indian law.</li>
                <li>To protect our website against malicious bot submissions, fraud, and cyber security threats.</li>
              </ul>
            </Reveal>

            <Reveal>
              <h2>4. Data Retention & Security</h2>
              <p>
                We retain personal data only for as long as necessary to fulfill the purposes for which it was collected, or as required by applicable tax, corporate, and accounting regulations.
              </p>
              <p>
                We employ appropriate administrative, technical, and physical safeguards designed to protect personal information against accidental, unlawful, or unauthorized destruction, loss, alteration, access, disclosure, or use.
              </p>
            </Reveal>

            <Reveal>
              <h2>5. Sharing of Personal Data</h2>
              <p>
                <strong>We do not sell, rent, or trade your personal data.</strong> Your information is never disclosed to third parties except:
              </p>
              <ul style={{ paddingLeft: "1.5rem", listStyle: "disc", display: "flex", flexDirection: "column", gap: "0.5rem", marginBlock: "0.8rem" }}>
                <li>To verified cloud infrastructure and email service providers acting on our behalf under strict confidentiality agreements.</li>
                <li>When required by law, subpoena, court order, or governmental authorities.</li>
              </ul>
            </Reveal>

            <Reveal>
              <h2>6. Your Rights (DPDP Act & Applicable Privacy Laws)</h2>
              <p>Under applicable law, you have the right to:</p>
              <ul style={{ paddingLeft: "1.5rem", listStyle: "disc", display: "flex", flexDirection: "column", gap: "0.5rem", marginBlock: "0.8rem" }}>
                <li>Request access to the personal data we hold about you.</li>
                <li>Request correction or updating of inaccurate or incomplete information.</li>
                <li>Withdraw consent to data processing at any time.</li>
                <li>Request deletion or erasure of your personal data when no longer needed for business or legal purposes.</li>
                <li>Nominate an individual to exercise rights on your behalf in the event of incapacity.</li>
              </ul>
            </Reveal>

            <Reveal>
              <h2>7. Data Protection & Grievance Redressal Officer</h2>
              <p>
                If you have questions, concerns, or requests regarding this Privacy Policy or wish to exercise your data protection rights, please contact our designated Grievance Officer:
              </p>
              <div style={{ background: "var(--sand)", padding: "1.5rem", borderRadius: "var(--radius)", marginTop: "1rem" }}>
                <p><strong>Grievance & Privacy Officer:</strong> Shanthakumar Nagendran</p>
                <p><strong>Company:</strong> {COMPANY.cin} · {SITE.legalName}</p>
                <p><strong>Registered Address:</strong> {COMPANY.address}</p>
                <p><strong>Email:</strong> <a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
                <p><strong>Phone:</strong> <a href={SITE.phoneHref}>{SITE.phone}</a></p>
              </div>
            </Reveal>

            <div style={{ marginTop: "1.5rem" }}>
              <Button to="/" variant="primary">Return to Home</Button>
            </div>
          </article>
        </div>
      </Section>
    </>
  );
}
