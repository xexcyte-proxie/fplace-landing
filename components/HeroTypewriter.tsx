"use client";

import { useEffect, useState } from "react";
import { onHeroIntroDone } from "../lib/heroIntro";

/** Timing in milliseconds. */
const SPEED = {
  type: 35, // per character while typing (the 68-character caption takes ~2.4 s)
  start: 400, // delay once typing may begin
};

/**
 * Types the hero caption once and keeps it (no erase / retype loop).
 * The whole sentence is always on the page once (untyped letters are
 * transparent), so the caption keeps its final size and line breaks from the
 * first render, and copies cleanly. The caret is a zero-width mark (CSS), so it
 * never adds a line-break point inside a word.
 * With reduced motion it shows the sentence and does not animate.
 * `waitForIntro`: with the mascot hero, typing waits until he has stopped (lib/heroIntro);
 * otherwise it starts shortly after mount. There is no other signal it waits for.
 */
export default function HeroTypewriter({ text, waitForIntro = false }: { text: string; waitForIntro?: boolean }) {
  const [count, setCount] = useState(0);
  const [animate, setAnimate] = useState(false);
  // the caret only appears once typing may begin (no lone cursor while the character walks)
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;

    const run = (length: number) => {
      setCount(length);
      if (length < text.length) timer = window.setTimeout(() => run(length + 1), SPEED.type);
    };

    // The caption keeps its full space while empty. With the character hero, typing waits until
    // its intro is done (safety net: 22 s); otherwise it starts right after mount.
    let introDone = !waitForIntro;
    const start = () => {
      window.clearTimeout(timer);
      if (reduced.matches) {
        setAnimate(false);
        setCount(text.length);
        return;
      }
      setAnimate(true);
      setCount(0);
      if (introDone) {
        setArmed(true);
        timer = window.setTimeout(() => run(1), SPEED.start);
      }
    };
    const onIntroDone = () => {
      if (introDone) return;
      introDone = true;
      window.clearTimeout(failsafe);
      setArmed(true);
      start();
    };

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
      unsubscribe();
      reduced.removeEventListener("change", start);
    };
  }, [text, waitForIntro]);

  // The sentence is laid out once, one span per character, and typing only changes colours: no
  // glyph ever moves, so typing causes no layout shift at all (with one text node for the typed
  // part and another for the rest, every keystroke moved the rest and registered as a shift).
  // The caret is drawn by the next character's ::before (or the last one's ::after), zero width.
  // Screen readers get the sentence once, as plain text.
  const chars = Array.from(text);
  const caretAt = animate && armed ? count : -1;
  return (
    <span className="typewriter">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((ch, i) => {
          let cls = animate && i >= count ? "typewriter__rest" : "";
          if (i === caretAt) cls += " typewriter__at";
          if (caretAt === chars.length && i === chars.length - 1) cls += " typewriter__end";
          return (
            <span key={i} className={cls.trim() || undefined}>
              {ch}
            </span>
          );
        })}
      </span>
    </span>
  );
}
