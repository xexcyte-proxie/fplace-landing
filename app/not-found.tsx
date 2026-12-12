import Image from "next/image";
import Link from "next/link";
import SiteFooter from "../components/SiteFooter";
import SiteNavbar from "../components/SiteNavbar";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="faq-page np-page">
      <div className="vn-nav-band">
        <SiteNavbar page="faq" />
      </div>
      <section className="np-section" aria-labelledby="np-title">
        <Image className="np-mascot" src="/img/mascot/mascot-poster.webp" alt="" width={600} height={720} priority sizes="200px" aria-hidden="true" />
        <div className="np-copy">
          <p className="np-code">404</p>
          <h1 id="np-title">Looks like you took a wrong turn</h1>
          <p>That page doesn&apos;t exist, but we&apos;ll get you back on track.</p>
          <Link className="np-button" href="/">
            Back to home
          </Link>
        </div>
      </section>
      <SiteFooter page="faq" />
    </main>
  );
}
