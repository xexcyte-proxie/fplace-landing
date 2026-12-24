"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import CtaBanner from "../components/CtaBanner";
import HomeHero from "../components/HomeHero";
import NavigateVenues from "../components/NavigateVenues";
import HomeSectionsMotion from "../components/HomeSectionsMotion";
import PhoneFeed from "../components/PhoneFeed";
import SiteFooter from "../components/SiteFooter";
import ScrollReveal from "../components/ScrollReveal";
import { trackEvent } from "../lib/analytics";

const venueChallenges = [
  {
    title: "Where do I go?",
    description:
      "Big venues give you a map, but finding one exact place can still take some figuring out.",
  },
  {
    title: "See what is happening",
    description:
      "It shows you where things are, but not what is happening there right now.",
  },
  {
    title: "See the bigger picture",
    description:
      "Thousands of people share the same space, all seeing different things, with no way to pool what they know.",
  },
];

const approachSteps = [
  {
    title: "Start in seconds.",
    description:
      "Open fplaces and you are straight in, ready to find your way and see what's happening around you.",
  },
  {
    title: "Follow the arrows",
    description:
      "Point your camera and follow real-time AR directional arrows to your seat, gate, or destination.",
  },
  {
    title: "See what the crowd's saying",
    description:
      "Post live updates and read a real-time feed of what is happening in the venue.",
  },
];

export default function Home() {
  const storyRef = useRef<HTMLElement>(null);

    /* ---- SCROLL STORY: GSAP ScrollTrigger (moments 1 and 2) --------------- */
  // GSAP is loaded only here, inside an effect, so the server render and the
  // first client render are identical (no motion decision during render).
    useEffect(() => {
        let ctx: gsap.Context | undefined;
    let mm: gsap.MatchMedia | undefined;
    let cancelled = false;

    const run = async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      if (cancelled) return;

      const scope = storyRef.current;
      if (!scope) return;

      ctx = gsap.context(() => {
        mm = gsap.matchMedia();

        const refresh = () => ScrollTrigger.refresh();
        document.fonts?.ready.then(refresh).catch(() => {});
        if (document.readyState === "complete") {
          refresh();
        } else {
          window.addEventListener("load", refresh, { once: true });
        }

        /* Moment 1 — expanding image window. */
        mm.add("(min-width: 1025px) and (prefers-reduced-motion: no-preference)", () => {
          const clip = scope.querySelector<HTMLElement>("[data-sc-expand-clip]");
          const image = clip?.querySelector<HTMLImageElement>(".community-image");
          if (!clip || !image) return;

          const radius = Number.parseFloat(getComputedStyle(image).borderTopLeftRadius) || 0;
          gsap
            .timeline({
              scrollTrigger: {
                trigger: clip,
                start: "top 85%",
                end: "top 15%",
                scrub: 0.3,
              },
            })
            .fromTo(
              clip,
              { clipPath: `inset(14% 22% 14% 22% round ${radius}px)` },
              { clipPath: `inset(0% 0% 0% 0% round ${radius}px)`, ease: "none" },
              0,
            )
            .fromTo(image, { scale: 1.25 }, { scale: 1, ease: "none" }, 0);
        });

        mm.add("(max-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
          const clip = scope.querySelector<HTMLElement>("[data-sc-expand-clip]");
          const image = clip?.querySelector<HTMLImageElement>(".community-image");
          if (!clip || !image) return;

          const radius = Number.parseFloat(getComputedStyle(image).borderTopLeftRadius) || 0;
          gsap.fromTo(
            clip,
            { clipPath: `inset(6% 0% 6% 0% round ${radius}px)` },
            {
              clipPath: `inset(0% 0% 0% 0% round ${radius}px)`,
              ease: "none",
              scrollTrigger: {
                trigger: clip,
                start: "top 85%",
                end: "top 15%",
                scrub: 0.3,
              },
            },
          );
        });

        /* Moment 2 — the phone story (desktop only). */
        mm.add("(min-width: 1025px) and (prefers-reduced-motion: no-preference)", () => {
          const phone = scope.querySelector<HTMLElement>("[data-sc-phone]");
          if (!phone) return;

          gsap.fromTo(
            phone,
            { scale: 0.9, rotation: 3, y: 60 },
            {
              scale: 1,
              rotation: 0,
              y: 0,
              ease: "none",
              scrollTrigger: {
                trigger: phone,
                start: "top 85%",
                end: "center 50%",
                scrub: 0.3,
              },
            },
          );
        });

        mm.add("(prefers-reduced-motion: reduce)", () => {
          // Final state only, no triggers.
          const clip = scope.querySelector<HTMLElement>("[data-sc-expand-clip]");
          if (clip) gsap.set(clip, { clipPath: "none" });
          const phone = scope.querySelector<HTMLElement>("[data-sc-phone]");
          if (phone) gsap.set(phone, { clearProps: "transform" });
        });
      }, scope);
    };

    run().catch(() => {});

    return () => {
      cancelled = true;
      mm?.revert();
      ctx?.revert();
    };
  }, []);

  return (
    <main className="landing" ref={storyRef}>
      <HomeHero />

            <section className="community-section" aria-label="Explore venues together">
        {/* Moment 1: expanding image window (GSAP ScrollTrigger, desktop scrub). */}
        <div className="sc-story-window" data-sc-expand-window>
          <div className="sc-story-clip" data-sc-expand-clip>
            <Image
              className="community-image reveal-image reveal-item"
              src="/img/body.webp"
              quality={90}
              alt="Friends following fplaces indoor navigation together at a stadium"
              width={1593}
              height={968}
              sizes="(max-width: 760px) 100vw, 80vw"
              data-reveal-item
            />
          </div>
        </div>
      </section>

      <NavigateVenues />
      <HomeSectionsMotion />

      <section
        className="venue-challenges-section"
        id="venue-challenges"
        aria-labelledby="venue-challenges-title"
        data-reveal-root
      >
        <div className="venue-section-inner">
          <header
            className="venue-challenges-intro reveal-item reveal-after-cards"
            data-reveal-item
          >
            <h2 id="venue-challenges-title">
              Big venues. Easier to navigate. Less lonely inside.
            </h2>
            <p>
              Stadiums, malls, and transport hubs move enormous crowds, yet
              inside, you still can&apos;t easily find your way or see what the
              crowd already knows.
            </p>
          </header>

          <div className="venue-challenges-grid">
            {venueChallenges.map((challenge) => (
              <article
                className="venue-challenge-card reveal-item"
                data-reveal-item
                key={challenge.title}
              >
                <span className="vc-glow" aria-hidden="true" />
                <div>
                  <h3>{challenge.title}</h3>
                  <p>{challenge.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="approach-section"
        id="our-approach"
        aria-labelledby="approach-title"
        data-reveal-root
      >
        <div className="approach-inner">
          <h2
            className="approach-heading reveal-item"
            id="approach-title"
            data-reveal-item
          >
            Our Approach
          </h2>
          <div className="approach-grid">
            {approachSteps.map((step) => (
              <article
                className="approach-card reveal-item"
                data-reveal-item
                key={step.title}
              >
                <span className="approach-bar" aria-hidden="true" />
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="real-time-section"
        id="real-time"
        aria-labelledby="real-time-title"
        data-reveal-root
      >
        <div className="real-time-inner">
          <div className="real-time-copy">
            <p className="real-time-eyebrow reveal-item" data-reveal-item>
              REAL TIME. REAL PEOPLE
            </p>
            <h2
              className="real-time-heading reveal-item"
              id="real-time-title"
              data-reveal-item
            >
              The crowd already knows.
              <br />
              Now so do you
            </h2>
            <p className="real-time-description reveal-item" data-reveal-item>
              From short lines to great food stops, live updates from the people
              around you make the most of every moment; before you even get
              there.
            </p>
            <ul className="real-time-benefits">
              <li className="real-time-benefit reveal-item" data-reveal-item>
                <Image
                  src="/icons/tabler-icon-pin.svg"
                  alt=""
                  width={24}
                  height={24}
                />
                <span>
                  Posts are scoped to your venue, only what matters where you
                  are
                </span>
              </li>
              <li className="real-time-benefit reveal-item" data-reveal-item>
                <Image
                  src="/icons/tabler-icon-user-x.svg"
                  alt=""
                  width={24}
                  height={24}
                />
                <span>
                  Everyone posts under a pseudo name, anonymous by design
                </span>
              </li>
              <li className="real-time-benefit reveal-item" data-reveal-item>
                <Image
                  src="/icons/tabler-icon-trash.svg"
                  alt=""
                  width={24}
                  height={24}
                />
                <span>
                  Posts auto delete after 2 hours, always fresh never cluttered
                </span>
              </li>
              <li className="real-time-benefit reveal-item" data-reveal-item>
                <Image
                  src="/icons/comment.svg"
                  alt=""
                  width={24}
                  height={24}
                />
                <span>
                  Get helpful tips from past visitors so you know what to expect
                  before you arrive.
                </span>
              </li>
            </ul>
          </div>

          {/* Phone mockup from Figma Desktop 5 (case + live feed screen). */}
          <div
            className="real-time-phone reveal-item sc-story-phone"
            data-reveal-item
            data-sc-phone
          >
            <span className="rt-radar" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <PhoneFeed />
          </div>
        </div>
      </section>
      
      {/* For Venues */}

      <section
        className="fv-section"
        id="for-venues"
        aria-labelledby="fv-title"
      >
        <div className="fv-container">
          <div className="fv-collage fv-collage--stack" aria-label="Venues in action">
            <figure className="fv-photo fv-photo-station fv-reveal">
              <Image
                className="fv-photo-image reveal-image"
                src="/img/for-venues-station.webp"
                quality={90}
                alt="Commuters walking through a busy train station"
                width={1050}
                height={730}
                sizes="(max-width: 1024px) calc(100vw - 40px), 525px"
                data-reveal-item
                data-reveal-image
              />
            </figure>
            <figure className="fv-photo fv-photo-arena fv-reveal">
              <Image
                className="fv-photo-image reveal-image"
                src="/img/for-venues-stadium.webp"
                quality={90}
                alt="Fans watching a match in a stadium"
                width={1058}
                height={826}
                sizes="(max-width: 1024px) calc(100vw - 40px), 529px"
                data-reveal-item
                data-reveal-image
              />
            </figure>
          </div>

          {/* For Venues */}

          <div className="fv-copy">
            <p className="fv-eyebrow fv-reveal">FOR VENUES</p>
            <h2 className="fv-title fv-reveal" id="fv-title">
              Give every visitor a smarter way{" "}
              <br />
              to move through your venue
            </h2>
            <p className="fv-description fv-reveal">
              fplaces adds a navigation and engagement layer to your venue, so
              your visitors find their way and stay in the loop on what&apos;s
              happening.
            </p>
            <ul className="fv-benefits">
              <li className="fv-benefit fv-reveal">
                <Image
                  className="fv-check"
                    src="/icons/checkmark.svg"
                  alt=""
                  width={31}
                  height={31}
                  aria-hidden="true"
                />
                <span>
                  Optional QR codes for your venue, ready to be placed wherever
                  you want them
                </span>
              </li>
              <li className="fv-benefit fv-reveal">
                <Image
                  className="fv-check"
                    src="/icons/checkmark.svg"
                  alt=""
                  width={31}
                  height={31}
                  aria-hidden="true"
                />
                <span>
                  Full control of your venue map, with updates that go live
                  quickly.
                </span>
              </li>
              <li className="fv-benefit fv-reveal">
                <Image
                  className="fv-check"
                    src="/icons/checkmark.svg"
                  alt=""
                  width={31}
                  height={31}
                  aria-hidden="true"
                />
                <span>
                  See how crowds move through your space and where they gather
                </span>
              </li>
              <li className="fv-benefit fv-reveal">
                <Image
                  className="fv-check"
                    src="/icons/checkmark.svg"
                  alt=""
                  width={31}
                  height={31}
                  aria-hidden="true"
                />
                <span>
                  Higher dwell time and engagement, without adding staff
                  workload
                </span>
              </li>
            </ul>
            <a
              className="fv-cta fv-reveal"
              href="/venues#contact"
              onClick={() =>
                trackEvent("cta_click", {
                  label: "Talk to our team",
                  page: "/",
                })
              }
            >
              Talk to our team
            </a>
          </div>
        </div>
      </section>

      <CtaBanner />
      <SiteFooter page="home" />
      {/* last in the page, so its effect runs after this page has hydrated */}
      <ScrollReveal />
    </main>
  );
}
