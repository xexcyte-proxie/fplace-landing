import LegalPage from "../../components/LegalPage";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata(
  "Terms of Use",
  "The terms for using the fplaces website.",
  "/terms",
);

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="December 12, 2026"
      intro="By using this website you agree to these terms. If you do not agree, please do not use the site."
      sections={[
        {
          heading: "About this site",
          body: (
            <p>
              This website introduces fplaces and lets you contact us and sign up for updates. Details about the product,
              venues and features may change as we build and launch it.
            </p>
          ),
        },
        {
          heading: "Using the site",
          body: (
            <ul>
              <li>Use the site lawfully and do not try to disrupt it, probe it for weaknesses, or misuse its forms.</li>
              <li>Give accurate information when you contact us or sign up.</li>
              <li>Do not send spam, malware, or content that is unlawful or infringes anyone&apos;s rights.</li>
            </ul>
          ),
        },
        {
          heading: "Our content",
          body: (
            <p>
              The fplaces name, logo, mascot, text, images and design belong to fplaces or its licensors. You may view the
              site and share its pages, but you may not copy or reuse our content for other purposes without permission.
            </p>
          ),
        },
        {
          heading: "Information and availability",
          body: (
            <p>
              The site is provided as is. We try to keep it accurate and available, but we do not promise that it will be
              uninterrupted or error free, and example content on it (such as sample feed messages) is for illustration.
            </p>
          ),
        },
        {
          heading: "Limits of liability",
          body: (
            <p>
              To the extent the law allows, fplaces is not liable for indirect or consequential losses arising from your
              use of the site. Nothing here limits rights you have under the law that cannot be limited.
            </p>
          ),
        },
        {
          heading: "Privacy",
          body: (
            <p>
              How we handle information is described in our <a href="/privacy">Privacy Policy</a>.
            </p>
          ),
        },
        {
          heading: "Changes and contact",
          body: (
            <p>
              We may update these terms and will change the date above when we do. Questions? Reach us through the{" "}
              <a href="/venues#contact">contact form</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
