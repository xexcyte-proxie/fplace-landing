"use client";

import { useEffect } from "react";

/**
 * Scroll motion for the rest of the home page (transform and opacity only, no reduced motion). Desktop is scrubbed by scroll;
 * tablets and phones play each effect once as it appears (no scrubbing, no pinning, no continuous work):
 *  - "Big venues..." : a soft spotlight follows the cursor inside each problem card;
 *  - "Our Approach"  : an orange bar fills across each step card as you reach it, one after another;
 *  - "Real time"     : live radar rings pulse out behind the phone (CSS only);
 *  - "For venues"    : the photo stack drifts slower than the copy (parallax);
 *  - the closing banner scales up into place while its photo settles.
 * It only touches elements that do not carry the reveal classes, so it never fights ScrollReveal.
 */
export default function HomeSectionsMotion() {
  useEffect(() => {
    let cancelled = false;
    let mm: { revert: () => void } | undefined;

    const run = async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      if (cancelled) return;

      const q = <T extends Element>(sel: string) => gsap.utils.toArray<T>(sel);
      const mmc = gsap.matchMedia();
      mm = mmc;

      mmc.add("(min-width: 1025px) and (prefers-reduced-motion: no-preference)", () => {
        const offs: Array<() => void> = [];
        /* the problem cards: a soft orange spotlight follows the cursor inside each card (mouse only) */
        if (window.matchMedia("(hover: hover)").matches) {
          q<HTMLElement>(".venue-challenge-card").forEach((card) => {
            const glow = card.querySelector<HTMLElement>(".vc-glow");
            if (!glow) return;
            const gx = gsap.quickTo(glow, "x", { duration: 0.4, ease: "power3.out" });
            const gy = gsap.quickTo(glow, "y", { duration: 0.4, ease: "power3.out" });
            const half = glow.offsetWidth / 2;
            const move = (e: PointerEvent) => {
              const r = card.getBoundingClientRect();
              gx(e.clientX - r.left - half);
              gy(e.clientY - r.top - half);
            };
            const enter = (e: PointerEvent) => {
              const r = card.getBoundingClientRect();
              gsap.set(glow, { x: e.clientX - r.left - half, y: e.clientY - r.top - half });
              gsap.to(glow, { opacity: 1, duration: 0.3, overwrite: "auto" });
            };
            const leave = () => gsap.to(glow, { opacity: 0, duration: 0.4, overwrite: "auto" });
            card.addEventListener("pointermove", move);
            card.addEventListener("pointerenter", enter);
            card.addEventListener("pointerleave", leave);
            offs.push(() => {
              card.removeEventListener("pointermove", move);
              card.removeEventListener("pointerenter", enter);
              card.removeEventListener("pointerleave", leave);
            });
          });
        }

        /* the approach: a bar fills across each step as you reach it */
        const bars = q<HTMLElement>(".approach-bar");
        if (bars.length) {
          const grid = bars[0].closest(".approach-grid") ?? bars[0];
          const tl = gsap.timeline({ scrollTrigger: { trigger: grid, start: "top 75%", end: "bottom 55%", scrub: 0.5 } });
          bars.forEach((bar, i) => {
            tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "none" }, i * 0.9);
          });
        }

        /* for venues: the photo stack drifts slower than the copy */
        const collage = document.querySelector<HTMLElement>(".fv-collage");
        if (collage) {
          gsap.fromTo(
            collage,
            { y: 40 },
            { y: -40, ease: "none", scrollTrigger: { trigger: collage, start: "top bottom", end: "bottom top", scrub: 0.5 } },
          );
        }

        /* the closing banner scales up into place, its photo settling */
        const banner = document.querySelector<HTMLElement>(".cta-banner");
        const bg = banner?.querySelector<HTMLElement>(".cta-background");
        if (banner) {
          const tl = gsap.timeline({ scrollTrigger: { trigger: banner, start: "top 95%", end: "top 35%", scrub: 0.4 } });
          tl.fromTo(banner, { scale: 0.92, y: 40 }, { scale: 1, y: 0, ease: "none" }, 0);
          if (bg) tl.fromTo(bg, { scale: 1.18 }, { scale: 1, ease: "none" }, 0);
        }
        return () => offs.forEach((f) => f());
      });

      /* tablets and phones: no scrubbing, no continuous work. Each effect plays ONCE as it comes into view. */
      mmc.add("(max-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        q<HTMLElement>(".approach-bar").forEach((bar) => {
          gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: bar, start: "top 88%", once: true } });
        });
        const banner = document.querySelector<HTMLElement>(".cta-banner");
        if (banner) gsap.fromTo(banner, { scale: 0.94, y: 24 }, { scale: 1, y: 0, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: banner, start: "top 92%", once: true } });
      });
    };

    run().catch(() => {});
    return () => {
      cancelled = true;
      mm?.revert();
    };
  }, []);

  return null;
}
