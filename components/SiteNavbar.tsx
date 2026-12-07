"use client";

import Image from "next/image";
import { trackEvent } from "../lib/analytics";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getNavigationLinks, type SitePage } from "./siteNavigation";

/**
 * "See it in action" is on hold on every page and screen size (requested by the boss).
 * Set this to true to bring the working link back everywhere at once (navbar and phone menu,
 * on Home, Venue, Features and FAQ).
 */
const SEE_IT_IN_ACTION_ENABLED = false;

/**
 * The one place "See it in action" is rendered. Inactive: a <span> with the same classes and a
 * visibly disabled look, announced as a disabled link (role="link" + aria-disabled), with no link
 * target, no click or key handler, out of the tab order, and no hover/active/focus effects
 * (`.is-inactive` in globals.css).
 */
function SeeItInAction({ onClick, tabIndex }: { onClick?: () => void; tabIndex?: number }) {
  if (!SEE_IT_IN_ACTION_ENABLED) {
    return (
      <span className="header-button header-button-dark is-inactive" role="link" aria-disabled="true" tabIndex={-1}>
        See it in action
      </span>
    );
  }
  return (
    <Link className="header-button header-button-dark" href="/#real-time" onClick={onClick} tabIndex={tabIndex}>
      See it in action
    </Link>
  );
}

export default function SiteNavbar({ page }: { page: SitePage }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuOpenRef = useRef(false);

  /*
   * Phones (<=768px): the navbar is fixed at the top (CSS). It slides away while
   * scrolling down and comes back on any upward scroll, at the top of the page,
   * and whenever the menu is open. Works with native and Lenis scrolling, which
   * both move the window. Toggles a class only, so React never re-renders on scroll.
   */
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const phone = window.matchMedia("(max-width: 768px)");
    const THRESHOLD = 6;
    let lastY = window.scrollY;
    let frame = 0;
    const setHidden = (hidden: boolean) => header.classList.toggle("is-scrolled-away", hidden);
    const update = () => {
      // soft shadow under the (fixed, phone) bar once the page has scrolled (CSS fades it in)
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      if (!phone.matches || menuOpenRef.current || y <= header.offsetHeight) setHidden(false);
      else if (delta > THRESHOLD) setHidden(true);
      else if (delta < -THRESHOLD) setHidden(false);
      if (Math.abs(delta) > THRESHOLD || y <= header.offsetHeight) lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const onFocus = () => setHidden(false); // keyboard focus inside the bar always reveals it
    window.addEventListener("scroll", onScroll, { passive: true });
    phone.addEventListener("change", onScroll);
    header.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      phone.removeEventListener("change", onScroll);
      header.removeEventListener("focusin", onFocus);
      window.cancelAnimationFrame(frame);
      setHidden(false);
      header.classList.remove("is-scrolled");
    };
  }, []);

  useEffect(() => {
    menuOpenRef.current = isMobileMenuOpen;
    if (isMobileMenuOpen) headerRef.current?.classList.remove("is-scrolled-away");
  }, [isMobileMenuOpen]);
  const navigationLinks = getNavigationLinks(page);
  const isVenuePage = page === "venues";
  const isFaqPage = page === "faq";
  const isFeaturesPage = page === "features";
  const brandImage =
    isVenuePage || isFaqPage || isFeaturesPage
      ? "/img/fplaces%202.png"
      : "/img/fplace.png";
  const navbarClass =
    isVenuePage || isFaqPage || isFeaturesPage
      ? ` vn-navbar${isFeaturesPage ? " fe-navbar" : ""}`
      : "";

  return (
    <header className={`site-header${navbarClass}`} ref={headerRef}>
      <Link className="brand" href="/" aria-label="fplaces home">
        <Image
          src={brandImage}
          alt="fplaces"
          width={196}
          height={50}
          sizes="(max-width: 820px) 102px, 130px"
          // above the fold on every page: fetched with the HTML, never lazily (it was missing for a
          // moment on a fresh load while the hero entrance played)
          preload
        />
      </Link>

      <nav className="navigation" aria-label="Main navigation">
        {navigationLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            aria-current={
              (isVenuePage && link.label === "For venues") ||
              (isFaqPage && link.label === "FAQ") ||
              (isFeaturesPage && link.label === "Features")
                ? "page"
                : undefined
            }
          >
            {link.label}
          </a>
        ))}
      </nav>

      <div className="header-actions">
        <Link
          className="header-button header-button-light"
          href="/venues#contact"
          onClick={() =>
            trackEvent("cta_click", {
              label: "Partner with us",
              page: window.location.pathname,
            })
          }
        >
          Partner with us
        </Link>
        <SeeItInAction
          onClick={() =>
            trackEvent("cta_click", {
              label: "See it in action",
              page: window.location.pathname,
            })
          }
        />
        <button
          className={`menu-toggle${isMobileMenuOpen ? " is-open" : ""}`}
          type="button"
          aria-label={isMobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <nav
        className={`mobile-navigation${isMobileMenuOpen ? " is-open" : ""}`}
        id="mobile-navigation"
        aria-label="Mobile navigation"
        aria-hidden={!isMobileMenuOpen}
        inert={!isMobileMenuOpen}
        data-lenis-prevent
      >
        {navigationLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            aria-current={
              (isVenuePage && link.label === "For venues") ||
              (isFaqPage && link.label === "FAQ") ||
              (isFeaturesPage && link.label === "Features")
                ? "page"
                : undefined
            }
            onClick={() => setIsMobileMenuOpen(false)}
            tabIndex={isMobileMenuOpen ? 0 : -1}
          >
            {link.label}
          </a>
        ))}
        <div className="mobile-navigation-actions">
          <Link
            className="header-button header-button-light"
            href="/venues#contact"
            onClick={() => setIsMobileMenuOpen(false)}
            tabIndex={isMobileMenuOpen ? 0 : -1}
          >
            Partner with us
          </Link>
          <SeeItInAction
            onClick={() => setIsMobileMenuOpen(false)}
            tabIndex={isMobileMenuOpen ? 0 : -1}
          />
        </div>
      </nav>
    </header>
  );
}
