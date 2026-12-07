"use client";

import { useEffect } from "react";

/*
 * Weighted smooth scrolling (Lenis) wired into GSAP ScrollTrigger, so the
 * scroll-scrubbed moments (expanding photo window, phone story) feel heavy and
 * premium. Desktop with a fine pointer only; touch devices and reduced-motion
 * users keep native scrolling.
 */
export default function SmoothScroll() {
  useEffect(() => {
    // A refresh always starts the page from the top, so the hero plays its
    // full entrance instead of the browser restoring a half-scrolled view.
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    if (!window.location.hash) window.scrollTo(0, 0);

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (calm.matches || !fine.matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        lerp: 0.1,
        wheelMultiplier: 1,
        anchors: true,
      });
      document.documentElement.classList.add("lenis-on");

      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      cleanup = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        document.documentElement.classList.remove("lenis-on");
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return null;
}
