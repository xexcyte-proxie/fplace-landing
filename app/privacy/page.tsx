import LegalPage from "../../components/LegalPage";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata(
  "Privacy Policy",
  "What fplaces collects when you visit the site, why, and the choices you have.",
  "/privacy",
);

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 12, 2026"
      intro="This policy explains what information fplaces collects on this website, how we use it, and the choices you have. We keep it to what we actually do."
      sections={[
        {
          heading: "What we collect",
          body: (
            <ul>
              <li>
                <strong>Messages you send us.</strong> If you use the contact form, we receive your name, email address,
                venue name and type, and your message.
              </li>
              <li>
                <strong>Updates sign-up.</strong> If you subscribe, we receive your email address.
              </li>
              <li>
                <strong>Usage information, only if you agree.</strong> With your consent we use analytics tools that record
                how the site is used (pages viewed, clicks, device and browser type, approximate location from your IP
                address). Nothing of this kind loads before you choose.
              </li>
            </ul>
          ),
        },
        {
          heading: "How we use it",
          body: (
            <ul>
              <li>To reply to your message and talk to you about bringing fplaces to your venue.</li>
              <li>To send you updates about fplaces if you subscribed. You can unsubscribe at any time.</li>
              <li>To understand which parts of the site work and to improve them.</li>
            </ul>
          ),
        },
        {
          heading: "Cookies and analytics",
          body: (
            <p>
              We use Mixpanel and Microsoft Clarity for analytics. They are switched off until you accept analytics in the
              cookie banner. You can change your choice at any time with &ldquo;Cookie settings&rdquo; in the footer. If you
              decline, the site works the same and no analytics run.
            </p>
          ),
        },
        {
          heading: "Who we share it with",
          body: (
            <p>
              We do not sell your information. We use service providers to run the site and send email (our hosting
              provider, our email provider, and the analytics tools above, if you accepted them). They may only use your
              information to provide their service to us.
            </p>
          ),
        },
        {
          heading: "How long we keep it",
          body: (
            <p>
              We keep messages and sign-ups for as long as needed to answer you and to keep you updated, then delete them.
              Analytics data is kept for the period set in the analytics tools.
            </p>
          ),
        },
        {
          heading: "Your choices",
          body: (
            <p>
              You can ask us to see, correct or delete the information we hold about you, or to unsubscribe, by writing to
              us through the <a href="/venues#contact">contact form</a>. Depending on where you live, you may have
              additional rights under local privacy law, and we will respect them.
            </p>
          ),
        },
        {
          heading: "The fplaces app",
          body: (
            <p>
              This policy covers this website. When the fplaces app launches, it will have its own details, including how
              camera and location features are handled, and they will be added here before launch.
            </p>
          ),
        },
        {
          heading: "Children",
          body: <p>This site is not directed to children under 13, and we do not knowingly collect their information.</p>,
        },
        {
          heading: "Changes",
          body: <p>If we change this policy we will update the date at the top of this page.</p>,
        },
      ]}
    />
  );
}
