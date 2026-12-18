import Image from "next/image";
import HeroMascot from "./HeroMascot";
import HeroTypewriter from "./HeroTypewriter";
import SiteNavbar from "./SiteNavbar";
import TrackedCtaLink from "./TrackedCtaLink";
import { MASCOT_MEDIA } from "./heroMascotTiming";
import { HERO_STAGE_SUMMARY } from "./heroScenes";
import { EARLY_ENTRANCE_SCRIPT, PRE_PAINT_SCRIPT } from "../lib/heroIntro";

/**
 * Home page hero: a full-viewport orange section (Figma Section 119 typography and colours,
 * composition from the approved mascot mockup). Navbar; then the body, where the copy column
 * (eyebrow, three-line headline, paragraph, Get started) and the hero-wide mascot stage
 * (HeroMascot) overlap as independent layers; then the typewriter caption centred across the
 * whole hero. Desktop: the copy (.home-hero__reveal) is uncovered behind the mascot as he walks in
 * from the left, and is complete ~3 s after navigation at the latest. Phones and tablets (copy
 * above the stage): it rises in during the first second. Styles: "HOME HERO" in globals.css.
 */
export default function HomeHero() {
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      {/* the poster is the final pose and the reduced-motion / Safari hero: fetch it early */}
      <link rel="preload" as="image" href={MASCOT_MEDIA.poster} fetchPriority="high" />

      <div className="home-hero__nav">
        <SiteNavbar page="home" />
      </div>

      <div className="home-hero__body">
        <div className="home-hero__copy">
          <p className="home-hero__eyebrow home-hero__reveal">NAVIGATE · DISCOVER · SHARE</p>

          <h1 className="home-hero__title" id="home-hero-title">
            <span className="home-hero__line home-hero__reveal">
              Find <em className="home-hero__word home-hero__word--teal">places</em>
              <span className="home-hero__dot home-hero__dot--teal home-hero__dot--thin">.</span>
            </span>{" "}
            <span className="home-hero__line home-hero__reveal">
              Find <em className="home-hero__word home-hero__word--mist">people</em>
              <span className="home-hero__dot home-hero__dot--mist">.</span>
            </span>{" "}
            <span className="home-hero__line home-hero__reveal">
              Find your <em className="home-hero__word home-hero__word--teal">way</em>
              <span className="home-hero__dot home-hero__dot--teal">.</span>
            </span>
          </h1>

          <p className="home-hero__text home-hero__reveal">
            Find your way through any venue, and see what the crowd is saying. Right from your browser.
          </p>

          <div className="home-hero__actions home-hero__reveal">
            <TrackedCtaLink className="home-hero__cta" href="https://demo.fplaces.com/" label="Get started" page="/" newTab>
              Get started
              <Image src="/icons/arrow-up-right.svg" alt="" width={24} height={24} />
            </TrackedCtaLink>
          </div>
        </div>

        <HeroMascot />
        {/* starts the entrance download during parsing, not after hydration */}
        <script dangerouslySetInnerHTML={{ __html: EARLY_ENTRANCE_SCRIPT }} />
        <p className="sr-only">{HERO_STAGE_SUMMARY}</p>
      </div>

      <p className="home-hero__caption">
        <HeroTypewriter text="Your real-time navigation and social companion for any large venue." waitForIntro />
      </p>
    </section>
  );
}
