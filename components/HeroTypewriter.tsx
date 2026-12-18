"use client";

import { useEffect, useRef, useState } from "react";
import { onHeroIntroDone } from "../lib/heroIntro";

/** Timing in milliseconds. */
const SPEED = {
  type: 35, // per character while typing (the 68-character caption takes ~2.4 s)
  start: 400, // delay once typing may begin
  hold: 2600, // the finished sentence stays on screen this long
  erase: 16, // per character while it is deleted
  gap: 550, // empty pause before it is typed again
};

/**
 * Types the hero caption, holds it, deletes it and types it again, continuously (the plan: it
 * never sits still). The whole sentence is always on the page once (untyped letters are
 * transparent), so the caption keeps its final size and line breaks from the first render, and
 * copies cleanly. The caret is a zero-width mark (CSS), so it never adds a line-break point
 * inside a word. Typing only toggles classes on the letters that change (no React render per
 * keystroke), and it pauses while the caption is off screen or the tab is hidden.
 * With reduced motion it shows the sentence and does not animate.
 * `waitForIntro`: with the mascot hero, typing waits until he has stopped (lib/heroIntro);
 * otherwise it starts shortly after mount. There is no other signal it waits for.
 */
export default function HeroTypewriter({ text, waitForIntro = false }: { text: string; waitForIntro?: boolean }) {
  const [animate, setAnimate] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const chars = charRefs.current;
    const length = Array.from(text).length;
    let timer: number | undefined;
    let shown = 0; // letters currently visible
    let phase: "type" | "hold" | "erase" | "gap" = "type";
    let visible = true;

    /** show exactly the first n letters, caret after them (touches only the letters that change) */
    const show = (n: number) => {
      const lo = Math.min(shown, n);
      const hi = Math.max(shown, n);
      for (let i = lo; i < hi; i += 1) chars[i]?.classList.toggle("typewriter__rest", i >= n);
      chars[shown]?.classList.remove("typewriter__at");
      if (shown === length) chars[length - 1]?.classList.remove("typewriter__end");
      shown = n;
      if (n < length) chars[n]?.classList.add("typewriter__at");
      else chars[length - 1]?.classList.add("typewriter__end");
    };

    const step = () => {
      if (!visible || document.hidden) {
        timer = window.setTimeout(step, 400);
        return;
      }
      if (phase === "type") {
        show(shown + 1);
        if (shown >= length) {
          phase = "hold";
          timer = window.setTimeout(step, SPEED.hold);
        } else timer = window.setTimeout(step, SPEED.type);
      } else if (phase === "hold") {
        phase = "erase";
        timer = window.setTimeout(step, SPEED.erase);
      } else if (phase === "erase") {
        show(shown - 1);
        if (shown <= 0) {
          phase = "gap";
          timer = window.setTimeout(step, SPEED.gap);
        } else timer = window.setTimeout(step, SPEED.erase);
      } else {
        phase = "type";
        timer = window.setTimeout(step, SPEED.type);
      }
    };

    const reset = () => {
      window.clearTimeout(timer);
      for (let i = 0; i < length; i += 1) {
        chars[i]?.classList.add("typewriter__rest");
        chars[i]?.classList.remove("typewriter__at", "typewriter__end");
      }
      shown = 0;
      phase = "type";
    };

    // The caption keeps its full space while empty. With the character hero, typing waits until
    // its intro is done (safety net: 22 s); otherwise it starts right after mount.
    let introDone = !waitForIntro;
    const start = () => {
      window.clearTimeout(timer);
      if (reduced.matches) {
        setAnimate(false);
        return;
      }
      setAnimate(true);
      if (introDone) {
        // wait for React to paint the hidden letters, then begin
        timer = window.setTimeout(() => {
          reset();
          show(0);
          timer = window.setTimeout(step, SPEED.start);
        }, 0);
      }
    };
    const onIntroDone = () => {
      if (introDone) return;
      introDone = true;
      window.clearTimeout(failsafe);
      start();
    };

    const observer =
      typeof IntersectionObserver === "undefined" || !rootRef.current
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
          });
    if (observer && rootRef.current) observer.observe(rootRef.current);

    const frame = window.requestAnimationFrame(start);
    const unsubscribe = waitForIntro
      ? onHeroIntroDone(() => window.requestAnimationFrame(onIntroDone))
      : () => undefined;
    const failsafe = waitForIntro ? window.setTimeout(onIntroDone, 22000) : 0;
    reduced.addEventListener("change", start);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.clearTimeout(failsafe);
      observer?.disconnect();
      unsubscribe();
      reduced.removeEventListener("change", start);
    };
  }, [text, waitForIntro]);

  // The sentence is laid out once, one span per character, and typing only changes colours: no
  // glyph ever moves, so typing causes no layout shift at all. While animating, the letters start
  // hidden (React sets that once; the loop above then toggles the classes directly).
  // Screen readers get the sentence once, as plain text.
  const chars = Array.from(text);
  return (
    <span className="typewriter" ref={rootRef}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((ch, i) => (
          <span
            key={i}
            ref={(el) => {
              charRefs.current[i] = el;
            }}
            className={animate ? "typewriter__rest" : undefined}
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
