import type { ReactNode } from "react";
import ScrollReveal from "./ScrollReveal";
import SiteFooter from "./SiteFooter";
import SiteNavbar from "./SiteNavbar";

export type LegalSection = { heading: string; body: ReactNode };

/** Privacy Policy and Terms share this layout: teal nav band, readable column, the normal footer. */
export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <main className="faq-page lg-page">
      <div className="vn-nav-band">
        <SiteNavbar page="faq" />
      </div>
      <article className="lg-article">
        <h1 className="lg-title">{title}</h1>
        <p className="lg-updated">Last updated {updated}</p>
        <p className="lg-intro">{intro}</p>
        {sections.map((section) => (
          <section className="lg-section" key={section.heading}>
            <h2>{section.heading}</h2>
            {section.body}
          </section>
        ))}
      </article>
      <SiteFooter page="faq" />
      <ScrollReveal />
    </main>
  );
}
