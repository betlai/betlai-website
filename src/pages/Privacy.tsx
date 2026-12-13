import { Eyebrow, PageHero, Reveal, Section } from "../components/ui";
import { COMPANY, SITE } from "../config";

export default function Privacy() {
  return (
    <>
      <PageHero
        bg="farm-sun"
        eyebrow="Privacy Policy"
        title={<>Your privacy, <em>respected.</em></>}
        lead="How BETLAI PRIVATE LIMITED handles information shared through this website."
      />

      <Section tone="cream" className="section--first" labelledBy="privacy-h">
        <div className="container prose">
          <Reveal>
            <Eyebrow>Information we collect</Eyebrow>
            <h2 id="privacy-h">Enquiry details only.</h2>
            <p>
              When you contact {SITE.legalName} through our enquiry form or by email, we collect only the details you choose to provide—such as your name, email address, phone number, organisation, and message.
            </p>
            <h3>How we use your information</h3>
            <p>
              We use your contact details solely to respond to your enquiry, discuss business or distributor partnerships, and provide customer support. We do not sell or rent your personal information to third parties.
            </p>
            <h3>Data retention &amp; contact</h3>
            <p>
              If you would like us to update or delete any enquiry correspondence we hold, please write to{" "}
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call{" "}
              <a href={SITE.phoneHref}>{SITE.phone}</a>.
            </p>
            <p>
              <strong>Registered office:</strong> {COMPANY.address}
            </p>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
