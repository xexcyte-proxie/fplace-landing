/**
 * Home hero intro state, shared by the mascot choreography and the typewriter.
 *
 * - An inline script in HomeHero marks `<html data-hero-intro>` before first paint when the
 *   cinematic intro will run, so CSS can hide what waits for it without a flash. It removes the
 *   mark by itself after a few seconds if the page never takes over (slow or failed JS).
 * - The intro replays on every full page load (refresh, hard refresh, dev-server restart, a
 *   fresh visit). It does not replay on client-side navigation back to the homepage: the inline
 *   script only runs on full loads, and HeroMascot remembers in memory that it has played.
 * - `markHeroIntroDone()` is called once the mascot has stopped (or straight away when the
 *   intro is skipped). The typewriter caption waits for it.
 */

import { COPY_BY_MS, MASCOT_MEDIA } from "../components/heroMascotTiming";

export const INTRO_ATTRIBUTE = "data-hero-intro";
/**
 * Mark value set by HeroMascot as soon as it mounts and will play the entrance: the page has taken
 * over, so the pre-paint safety nets below (copy release, mark removal) stand down and the
 * controller's own fallbacks (start timeout, stall, error) apply. Root cause of the entrance
 * regression seen on localhost:3000 (2026-12-07): those safety nets counted from navigation start
 * and only stood down once the entrance video was already PLAYING, so whenever the server render,
 * hydration, the GSAP chunk or the first video frame together took more than 3 s (routine in
 * `next dev`: measured 4.1-9.2 s under load), the copy was released early and he started to the
 * right of it: no walk across the headline, no reveal behind him.
 */
export const CLAIMED = "claimed";

type Listener = () => void;
let done = false;
const listeners = new Set<Listener>();

export function markHeroIntroDone() {
  if (done) return;
  done = true;
  listeners.forEach((listener) => listener());
  listeners.clear();
}

/** Calls `listener` once the intro is done (at once if it already is). Returns an unsubscribe. */
export function onHeroIntroDone(listener: Listener) {
  if (done) {
    listener();
    return () => undefined;
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** WebKit-only engines (Safari and every iOS browser) cannot draw VP9 alpha. */
export function isWebKitOnly(userAgent: string) {
  return /AppleWebKit/.test(userAgent) && !/(Chrome|Chromium|Edg|OPR)\//.test(userAgent);
}

/**
 * How long the pre-paint mark may wait for the page to take over. Production: 6 s, so a slow or
 * failed script never leaves visitors on an empty hero (the hero itself gives the video 1.5 s to
 * start). Development: 20 s, because the first load after (re)starting `next dev` compiles.
 */
// 6 s: it only holds back the stage (never the copy), and slower devices hydrate late; with 3 s a
// 4x-throttled CPU lost the entrance because the mark had already expired (measured)
const PRE_PAINT_LIMIT_MS = process.env.NODE_ENV === "development" ? 20000 : 6000;
/** development compiles chunks on demand: give the page longer to take over before the copy opens */
const COPY_LIMIT_MS = process.env.NODE_ENV === "development" ? 10000 : COPY_BY_MS;

/** Set on <html> when the desktop copy must show whatever the mascot is doing (see below). */
export const COPY_OPEN_ATTRIBUTE = "data-hero-copy";

/**
 * Inline pre-paint script (runs before React, so plain ES5 that never throws).
 * On a fresh full load with motion allowed and VP9 alpha available, it marks <html> with
 * data-hero-intro="pending": CSS then holds back the stage (mascot, updates, pin) and the caption
 * until the mascot controller takes over. On desktop the copy is held back too, because the
 * mascot uncovers it as he walks; if the page has still not taken over 3 s after the HTML arrived
 * (slow or failed JS) the copy is released on its own (data-hero-copy="open"). Phones and
 * tablets: the copy rises in during the first second. Without JavaScript nothing is hidden. If the
 * page has not taken over in time the mark is removed. No storage is read: every full load replays.
 */
export const PRE_PAINT_SCRIPT = `(function(){try{
var d=document.documentElement,w=window,ua=navigator.userAgent;
if(w.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
if(/AppleWebKit/.test(ua)&&!/(Chrome|Chromium|Edg|OPR)\\//.test(ua))return;
d.setAttribute("${INTRO_ATTRIBUTE}","pending");
w.setTimeout(function(){if(d.getAttribute("${INTRO_ATTRIBUTE}")==="pending")d.setAttribute("${COPY_OPEN_ATTRIBUTE}","open");},${COPY_LIMIT_MS});
w.setTimeout(function(){if(d.getAttribute("${INTRO_ATTRIBUTE}")==="pending")d.removeAttribute("${INTRO_ATTRIBUTE}");},${PRE_PAINT_LIMIT_MS});
}catch(e){}})();`;

/**
 * Inline script placed right after the mascot stage in the server HTML: on a pending cinematic
 * load it starts downloading the entrance clip at once, instead of after hydration (measured:
 * hydration ends 1.2-2.9 s after navigation, which delayed his first step by as much). The
 * controller keeps this download, or drops it if it decides not to play the entrance.
 */
export const EARLY_ENTRANCE_SCRIPT = `(function(){try{
if(document.documentElement.getAttribute("${INTRO_ATTRIBUTE}")!=="pending")return;
var v=document.querySelector(".hero-stage__walker video[data-entrance]");
if(!v||v.getAttribute("src")||!v.canPlayType('video/webm; codecs="vp9"'))return;
v.preload="auto";v.src="${MASCOT_MEDIA.entrance}";
}catch(e){}})();`;