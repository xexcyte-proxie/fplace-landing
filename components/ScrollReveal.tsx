"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Everything that fades and rises in as it enters the viewport (one system for every page). */
const REVEAL_SELECTOR = "[data-reveal-item], .vn-reveal, .fv-reveal";

/**
 * Scroll reveals for the whole site: each target fades in and rises (CSS "MOTION" block) the
 * first time it enters the viewport, then is left alone. Siblings in the same grid get
 * --reveal-index so cards stagger. Reduced motion or no IntersectionObserver: everything is
 * shown at once. Re-runs on client-side navigation; cleans up its observer.
 */
export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const items = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
    const show = (el: Element) => el.classList.add("is-visible", "fv-is-visible");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") {
      items.forEach(show);
      return;
    }

    // stagger: position among sibling reveal targets (cards in a grid, lines in a heading block)
    items.forEach((el) => {
      const siblings = el.parentElement
        ? Array.from(el.parentElement.children).filter((c) => c.matches(REVEAL_SELECTOR))
        : [el];
      el.style.setProperty("--reveal-index", String(Math.min(siblings.indexOf(el), 5)));
    });

    root.classList.add("has-scroll-reveal");
    document.querySelectorAll(".fv-section").forEach((s) => s.classList.add("fv-motion-ready"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          show(entry.target);
          observer.unobserve(entry.target);
        });
      },
      // a small threshold and no bottom margin, so even the last element on the page (which
      // can never scroll far into view) still reveals
      { threshold: 0.05, rootMargin: "0px" },
    );
    items.forEach((el) => {
      // an element without a box of its own (display: contents, used by the footer on phones)
      // can never intersect: show it straight away
      if (getComputedStyle(el).display === "contents") show(el);
      else observer.observe(el);
    });

    return () => {
      observer.disconnect();
      root.classList.remove("has-scroll-reveal");
    };
  }, [pathname]);

  return null;
}
