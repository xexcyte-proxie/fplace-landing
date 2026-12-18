"use client";

import { useEffect } from "react";

/**
 * Scroll story for "Navigate any venue with ease". Desktop (scrubbed by scroll from the moment the section comes
 * into view, then pinned; plays both ways):
 *  1. the four venue cards drop a short way into place, lowest first, fading in, and bounce;
 *  2. the Fplaces pin drops onto the first card, then hops card to card; every card it
 *     touches lights up (glow, icon pop, ring);
 *  3. the pin hops to the heading, which reveals word by word, then the text and button;
 *  4. the pin turns into the mascot, who points at whatever card or button the mouse is on.
 * The section is clipped with clip-path, not overflow (see globals.css, VENUES MOTION FIXES).
 * A faint floor-plan grid drifts behind. Shorter screens, tablets and phones: the cards drop once as they
 * come into view. Only transform, opacity and clip-path are animated. Reduced motion: static section.
 */
export default function NavigateVenuesMotion() {
  useEffect(() => {
    let cancelled = false;
    let mm: { revert: () => void } | undefined;

    const run = async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      if (cancelled) return;
      const section = document.getElementById("venues");
      const inner = section?.querySelector<HTMLElement>(".navigate__inner");
      if (!section || !inner) return;

      const cards = gsap.utils.toArray<HTMLElement>(".navigate__card", section);
      const icons = gsap.utils.toArray<HTMLElement>(".navigate__icon", section);
      const iconImgs = gsap.utils.toArray<HTMLElement>(".navigate__icon img", section);
      const rings = gsap.utils.toArray<HTMLElement>(".navigate__ring", section);
      const glows = gsap.utils.toArray<HTMLElement>(".navigate__glow", section);
      const words = gsap.utils.toArray<HTMLElement>(".navigate__w > span", section);
      const rest = gsap.utils.toArray<HTMLElement>(".navigate__intro-text p, .navigate__button", section);
      const pin = section.querySelector<HTMLElement>(".navigate__pin");
      const pinSvg = pin?.querySelector<SVGElement>("svg");
      const grid = section.querySelector<HTMLElement>(".navigate__grid");
      const cam = section.querySelector<HTMLCanvasElement>(".navigate__mascot");
      const h2 = section.querySelector<HTMLElement>("#navigate-title");
      const tilt = [-9, 7, 8, -7];
      const CAM_W = 207; // his box on the page (his frames are 353x460)
      const CAM_H = 270;

      // where the pin's tip goes: just above each icon's top centre, in the inner box's own coordinates
      const spot = (i: number) => ({
        x: cards[i].offsetLeft + icons[i].offsetLeft + icons[i].offsetWidth / 2,
        y: cards[i].offsetTop + icons[i].offsetTop - 4,
      });
      // the top of the heading, a little in from its left edge: the pin lands here and he stands up on it
      const headSpot = () => {
        const a = (h2 as HTMLElement).getBoundingClientRect();
        const b = inner.getBoundingClientRect();
        return { x: a.left - b.left + 120, y: a.top - b.top - 2 };
      };

      const mmc = gsap.matchMedia();
      mm = mmc;

      mmc.add("(min-width: 1025px) and (prefers-reduced-motion: no-preference)", () => {
        if (!pin || !pinSvg || !h2) return;
        const fits = section.offsetHeight <= window.innerHeight;
        const DROP = 1.3;
        const GAP = 0.45;
        const HOP = 0.55;
        const DROP_Y = 120; // how far above its place a card starts its fall, in px
        const T0 = (cards.length - 1) * GAP + 0.8; // the pin starts falling as the last card lands
        // The section is pinned a little below the centre of the screen for about 1.4 screens of scrolling. The story itself
        // starts EARLIER, as the section scrolls into view (so there is no empty stretch before the cards drop), and
        // finishes when the pin releases. Two triggers: the pin, and the scrubbed timeline that ends where the pin ends.
        const pinTrigger = fits
          ? ScrollTrigger.create({
              trigger: section,
              start: "center 55%",
              end: () => `+=${Math.round(window.innerHeight * 1.4)}`,
              pin: true,
              invalidateOnRefresh: true,
            })
          : null;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: () => (fits ? "top 85%" : "top 75%"),
            end: () => (pinTrigger ? pinTrigger.end : "top 5%"),
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        });

        /* 1. the cards drop in: a short fall from just above their place, fading in as they fall, lowest card first.
           Lowest first means a falling card never passes over one that has already landed, and the short fall keeps
           them inside the section, so no card is ever cut off at its top edge. */
        const dropOrder = cards.map((_, i) => i).sort((a, b) => cards[b].offsetTop - cards[a].offsetTop || a - b);
        dropOrder.forEach((i, n) => {
          const at = n * GAP;
          tl.fromTo(cards[i], { y: -DROP_Y, rotation: tilt[i % 4] }, { y: 0, rotation: 0, duration: DROP, ease: "bounce.out" }, at);
          tl.fromTo(cards[i], { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "none" }, at);
          tl.fromTo(iconImgs[i], { scale: 1 }, { scale: 1.3, duration: 0.16, ease: "power2.out" }, at + DROP * 0.36).to(iconImgs[i], { scale: 1, duration: 0.45, ease: "back.out(3)" }, at + DROP * 0.36 + 0.16);
        });

        /* the lit state of a card the pin touches */
        const touch = (i: number, at: number) => {
          tl.fromTo(glows[i], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out" }, at);
          tl.fromTo(rings[i], { scale: 0.7, opacity: 0.55 }, { scale: 2.2, opacity: 0, duration: 0.6, ease: "power2.out" }, at);
          tl.fromTo(iconImgs[i], { scale: 1 }, { scale: 1.2, duration: 0.14, ease: "power2.out" }, at).to(iconImgs[i], { scale: 1, duration: 0.4, ease: "back.out(3)" }, at + 0.14);
        };
        const squash = (at: number) => {
          tl.fromTo(pinSvg, { scaleY: 1, scaleX: 1, transformOrigin: "50% 100%" }, { scaleY: 0.72, scaleX: 1.12, duration: 0.1, ease: "power2.out" }, at);
          tl.to(pinSvg, { scaleY: 1, scaleX: 1, duration: 0.3, ease: "back.out(3)" }, at + 0.1);
        };

        /* 2. the pin drops onto the first card, then hops card to card */
        tl.fromTo(pin, { x: () => spot(0).x, y: () => -(inner.offsetTop + 100), opacity: 0 }, { y: () => spot(0).y, opacity: 1, duration: 0.8, ease: "power2.in" }, T0);
        squash(T0 + 0.8);
        touch(0, T0 + 0.8);

        const hops = [1, 2, 3];
        hops.forEach((k, n) => {
          const at = T0 + 0.8 + 0.3 + n * HOP;
          const from = () => spot(k - 1);
          const to = () => spot(k);
          const peak = () => Math.min(from().y, to().y) - 80;
          tl.fromTo(pin, { x: () => from().x }, { x: () => to().x, duration: HOP, ease: "power1.inOut" }, at);
          tl.fromTo(pin, { y: () => from().y }, { y: peak, duration: HOP * 0.45, ease: "power2.out" }, at);
          tl.fromTo(pin, { y: peak }, { y: () => to().y, duration: HOP * 0.55, ease: "power2.in" }, at + HOP * 0.45);
          squash(at + HOP);
          touch(k, at + HOP);
        });

        /* 3. the pin hops to the heading, which reveals */
        const tEnd = T0 + 0.8 + 0.3 + hops.length * HOP + 0.2;
        const last = () => spot(3);
        const head = () => headSpot();
        tl.fromTo(pin, { x: () => last().x }, { x: () => head().x, duration: HOP, ease: "power1.inOut" }, tEnd);
        tl.fromTo(pin, { y: () => last().y }, { y: () => Math.min(last().y, head().y) - 80, duration: HOP * 0.45, ease: "power2.out" }, tEnd);
        tl.fromTo(pin, { y: () => Math.min(last().y, head().y) - 80 }, { y: () => head().y, duration: HOP * 0.55, ease: "power2.in" }, tEnd + HOP * 0.45);
        squash(tEnd + HOP);
        // one tween per element, not one staggered tween: in this scrubbed timeline a staggered fromTo applied its
        // starting state to the first element only, so the other words and the button showed before their reveal
        words.forEach((w, n) => tl.fromTo(w, { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: "power3.out" }, tEnd + HOP * 0.7 + n * 0.12));
        rest.forEach((el, n) => tl.fromTo(el, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" }, tEnd + HOP + 0.3 + n * 0.18));

        /* 4. cameo: the mascot steps in above the heading and points back at the cards, frame by frame with the scroll */
        const bitmaps: ImageBitmap[] = [];
        const bitmaps2: ImageBitmap[] = []; // the second take: points DOWN and to the left (for the lower cards)
        const bitmaps3: ImageBitmap[] = []; // the third take: turns to face you and gives a thumbs-up (the button)
        let set: 1 | 2 | 3 = 1;
        let loadDown: (() => Promise<void>) | undefined;
        let loadThumbs: (() => Promise<void>) | undefined;
        const abort = new AbortController();
        const ctx2d = cam?.getContext("2d") ?? null;
        const state = { f: 0 };
        let liveCleanup: (() => void) | undefined;
        let shown = -1;
        let io: IntersectionObserver | undefined;
        // The three takes share his body but not his tail, so a straight cut from one take to another makes the tail
        // jump. A take change crossfades instead: for FADE_MS the old frame and the new one are added with weights
        // (1 - a) and a ("lighter" on a cleared canvas is an exact blend), so the body stays solid and only the tail
        // dissolves from one place to the other.
        const FADE_MS = 180;
        let lastBitmap: ImageBitmap | null = null;
        let fadeFrom: ImageBitmap | null = null;
        let fadeStart = 0;
        const swapTo = (t: 1 | 2 | 3) => {
          if (t === set) return;
          if (lastBitmap) {
            fadeFrom = lastBitmap;
            fadeStart = performance.now();
          }
          set = t;
        };
        const draw = (frame = state.f) => {
          const arr = set === 3 && bitmaps3.length ? bitmaps3 : set === 2 && bitmaps2.length ? bitmaps2 : bitmaps;
          const k = Math.max(0, Math.min(arr.length - 1, Math.round(frame)));
          const key = (arr === bitmaps3 ? 2000 : arr === bitmaps2 ? 1000 : 0) + k;
          const bm = arr[k];
          if (!ctx2d || !cam || !bm || (key === shown && !fadeFrom)) return;
          ctx2d.clearRect(0, 0, cam.width, cam.height);
          if (fadeFrom) {
            const a = Math.min(1, (performance.now() - fadeStart) / FADE_MS);
            ctx2d.globalCompositeOperation = "lighter";
            ctx2d.globalAlpha = 1 - a;
            ctx2d.drawImage(fadeFrom, 0, 0, cam.width, cam.height);
            ctx2d.globalAlpha = a;
            ctx2d.drawImage(bm, 0, 0, cam.width, cam.height);
            ctx2d.globalCompositeOperation = "source-over";
            ctx2d.globalAlpha = 1;
            if (a >= 1) fadeFrom = null;
          } else {
            ctx2d.drawImage(bm, 0, 0, cam.width, cam.height);
          }
          shown = key;
          lastBitmap = bm;
        };
        if (cam && ctx2d) {
          const load = async () => {
            try {
              const [mr, pr] = await Promise.all([
                fetch("/img/mascot/mascot-point.json", { signal: abort.signal }),
                fetch("/img/mascot/mascot-point.pack", { signal: abort.signal }),
              ]);
              if (!mr.ok || !pr.ok) return;
              const meta = (await mr.json()) as { frames: number; width: number; height: number; offsets: number[] };
              const buf = await pr.arrayBuffer();
              cam.width = meta.width;
              cam.height = meta.height;
              for (let i = 0; i < meta.frames; i += 1) {
                const bm = await createImageBitmap(new Blob([buf.slice(meta.offsets[i], meta.offsets[i + 1])], { type: "image/webp" }));
                if (abort.signal.aborted) return bm.close();
                bitmaps.push(bm);
              }
              draw();
            } catch {
              /* no cameo: the section works without him */
            }
          };
          loadDown = async () => {
            try {
              const [mr, pr] = await Promise.all([
                fetch("/img/mascot/mascot-point-down.json", { signal: abort.signal }),
                fetch("/img/mascot/mascot-point-down.pack", { signal: abort.signal }),
              ]);
              if (!mr.ok || !pr.ok) return;
              const meta = (await mr.json()) as { frames: number; offsets: number[] };
              const buf = await pr.arrayBuffer();
              for (let i = 0; i < meta.frames; i += 1) {
                const bm = await createImageBitmap(new Blob([buf.slice(meta.offsets[i], meta.offsets[i + 1])], { type: "image/webp" }));
                if (abort.signal.aborted) return bm.close();
                bitmaps2.push(bm);
              }
            } catch {
              /* the level point is used for every card */
            }
          };
          loadThumbs = async () => {
            try {
              const [mr, pr] = await Promise.all([
                fetch("/img/mascot/mascot-thumbs.json", { signal: abort.signal }),
                fetch("/img/mascot/mascot-thumbs.pack", { signal: abort.signal }),
              ]);
              if (!mr.ok || !pr.ok) return;
              const meta = (await mr.json()) as { frames: number; offsets: number[] };
              const buf = await pr.arrayBuffer();
              for (let i = 0; i < meta.frames; i += 1) {
                const bm = await createImageBitmap(new Blob([buf.slice(meta.offsets[i], meta.offsets[i + 1])], { type: "image/webp" }));
                if (abort.signal.aborted) return bm.close();
                bitmaps3.push(bm);
              }
            } catch {
              /* the first take's smile is used for the button */
            }
          };
          // download only when the section is about to be scrolled to
          io = new IntersectionObserver(
            (entries) => {
              if (entries.some((e) => e.isIntersecting)) {
                io?.disconnect();
                void load();
              }
            },
            { rootMargin: "900px 0px" },
          );
          io.observe(section);
          // the pin lands on the heading and turns into him: he pops up from that spot, then points back at the cards
          const CAM_AT = tEnd + HOP;
          const camX = () => head().x - CAM_W / 2;
          const camY = () => head().y - CAM_H;
          tl.to(pin, { scale: 0.2, opacity: 0, duration: 0.2, ease: "power2.in" }, CAM_AT + 0.1);
          tl.fromTo(
            cam,
            { x: camX, y: camY, opacity: 0, scaleX: 0.5, scaleY: 0.15, transformOrigin: "50% 100%" },
            { x: camX, y: camY, opacity: 1, scaleX: 1, scaleY: 1, duration: 0.5, ease: "back.out(2.2)" },
            CAM_AT + 0.1,
          );
          tl.fromTo(state, { f: 0 }, { f: 95, duration: 2.0, ease: "none", onUpdate: () => draw() }, CAM_AT + 0.5);
        }

        /* the floor-plan grid drifts behind, slower than the cards */
        if (grid) tl.fromTo(grid, { y: 50 }, { y: -50, duration: tEnd + HOP + 1.2, ease: "none" }, 0);
        tl.to({}, { duration: 0.4 }); // hold the finished scene for a beat before the pin releases

        /* 5. after the scroll scene he stays alive (time-driven, only while the scene is finished and he is on screen).
           ONE rule decides everything: "which take do I want now?" (null = none: he just breathes).
             - hovering "Explore more venues": the thumbs-up take (or the level take's smile if it is not loaded);
             - hovering a card: the take that aims best at that card (AIM below);
             - otherwise, every few seconds, a short glance with the level take.
           If the take on screen is not the wanted one, he first rewinds into the reading range (frames 0-18, where the
           takes differ only in the tail), crossfades to the wanted take there (swapTo), then plays on to its peak. */
        if (cam && ctx2d) {
          const button = section.querySelector<HTMLElement>(".navigate__button");
          const liveAt = () => (tEnd + HOP + 0.5 + 2.0) / tl.duration();
          const IDLE_MAX = 20; // frames 0-20 of any take: reading, he breathes
          const FPS = 24;
          const peakOf = (t: 1 | 2 | 3) => (t === 1 ? 58 : t === 2 ? 56 : 54); // point, point down, thumbs-up
          const FACE1 = 32; // the level take's frame where he looks out at you and smiles (fallback for the button)
          // which take aims him best at each card (measured from his raised hand to the card's centre): Stadiums and
          // Transport Hubs are about level (take 1); Convention Centers (about 27 degrees below) and Malls (about 55 degrees
          // below) get take 2, which points about 40 degrees down. He is never tilted or bent.
          const AIM: Array<1 | 2> = [1, 1, 2, 2];
          let downRequested = false;
          let lf = 0; // the frame on screen, in the take `set`
          let dir = 1;
          let hover: { kind: "none" | "card" | "button"; idx: number } = { kind: "none", idx: 0 };
          let glance = false;
          let glanceHold = 0;
          let nextGlance = 4500;
          let wasLive = false;
          let visible = false;
          const vio = new IntersectionObserver((e) => {
            visible = e.some((x) => x.isIntersecting);
          });
          vio.observe(section);
          const mouse = (e: Event) => !(e as PointerEvent).pointerType || (e as PointerEvent).pointerType === "mouse";
          const handlers: Array<[HTMLElement, string, (e: Event) => void]> = [];
          const on = (el: HTMLElement, type: string, fn: (e: Event) => void) => {
            el.addEventListener(type, fn);
            handlers.push([el, type, fn]);
          };
          let leaveTimer = 0;
          let token = 0; // bumped on every enter; a leave only clears the hover it belongs to
          // a short grace on leaving, so crossing the gap between two targets is one hover, not "none" in between
          const leave = () => {
            window.clearTimeout(leaveTimer);
            const mine = token;
            leaveTimer = window.setTimeout(() => {
              if (token === mine) hover = { kind: "none", idx: 0 };
            }, 220);
          };
          cards.forEach((c, i) => {
            on(c, "pointerenter", (e) => {
              if (!mouse(e) || !wasLive) return;
              window.clearTimeout(leaveTimer);
              token += 1;
              hover = { kind: "card", idx: i };
              glance = false;
              gsap.fromTo(rings[i], { scale: 0.7, opacity: 0.55 }, { scale: 2.2, opacity: 0, duration: 0.6, ease: "power2.out", overwrite: "auto" });
            });
            on(c, "pointerleave", (e) => {
              if (mouse(e)) leave();
            });
          });
          if (button) {
            on(button, "pointerenter", (e) => {
              if (!mouse(e) || !wasLive) return;
              window.clearTimeout(leaveTimer);
              token += 1;
              hover = { kind: "button", idx: 0 };
              glance = false;
            });
            on(button, "pointerleave", (e) => {
              if (mouse(e)) leave();
            });
          }
          // the take he should be in right now, or null
          const wanted = (): 1 | 2 | 3 | null => {
            if (hover.kind === "button") return bitmaps3.length ? 3 : 1;
            if (hover.kind === "card") return AIM[hover.idx] === 2 && bitmaps2.length ? 2 : 1;
            return glance ? 1 : null;
          };
          const tick = (_t: number, dtMs: number) => {
            if (!bitmaps.length || !visible || document.hidden) return;
            if (tl.progress() < liveAt()) {
              if (wasLive) {
                // scrolled back into the entrance: the scroll drives him again, and the entrance is the level take
                wasLive = false;
                hover = { kind: "none", idx: 0 };
                glance = false;
                swapTo(1);
                draw();
              }
              return;
            }
            if (!wasLive) {
              wasLive = true;
              lf = 0;
              dir = 1;
              glance = false;
              nextGlance = 3500;
              swapTo(1);
              if (!downRequested) {
                downRequested = true;
                // the two extra takes (about 2.7 MB, ~120 MB once decoded) are skipped only on weak machines and when the
                // visitor turned on data saving. NOT on "effectiveType": Chrome often reports 3g or 2g on a perfectly
                // good connection, which made the pointing fall back to the level take on the live site.
                const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
                const weak = (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4;
                const slow = nav.connection?.saveData === true;
                if (!weak && !slow) void loadDown?.().then(() => loadThumbs?.());
              }
            }
            const dt = Math.min(100, dtMs);
            const step = (dt / 1000) * FPS;
            const want = wanted();
            if (want !== null && want !== set) {
              // the wrong take is on screen: back to the reading range first, then crossfade to the wanted take
              lf = Math.max(0, lf - step * 4);
              if (lf <= IDLE_MAX - 2) swapTo(want);
            } else if (want !== null) {
              // the right take: on to its peak, and a small nod while he holds it
              const peak = set === 1 && hover.kind === "button" ? FACE1 : peakOf(set);
              if (lf < peak - 0.01) lf = Math.min(peak, lf + step * 3);
              else {
                lf = peak + (Math.sin(performance.now() / 700) + 1) * 1.5;
                if (glance) {
                  glanceHold += dt;
                  if (glanceHold > 900) {
                    glance = false;
                    nextGlance = 6000 + Math.random() * 4000;
                  }
                }
              }
            } else if (lf > IDLE_MAX) {
              lf = Math.max(IDLE_MAX, lf - step * 1.8); // nothing wanted: back down to the reading pose
            } else {
              // at rest: he breathes, and every few seconds glances
              lf += dir * (dt / 1000) * 14;
              if (lf >= IDLE_MAX) dir = -1;
              else if (lf <= 0) dir = 1;
              nextGlance -= dt;
              if (nextGlance <= 0) {
                glance = true;
                glanceHold = 0;
              }
            }
            draw(lf);
          };
          gsap.ticker.add(tick);
          liveCleanup = () => {
            gsap.ticker.remove(tick);
            vio.disconnect();
            handlers.forEach(([el, type, fn]) => el.removeEventListener(type, fn));
            window.clearTimeout(leaveTimer);
          };
        }

        return () => {
          abort.abort();
          liveCleanup?.();
          io?.disconnect();
          bitmaps.forEach((b) => b.close());
          bitmaps.length = 0;
          bitmaps2.forEach((b) => b.close());
          bitmaps2.length = 0;
          bitmaps3.forEach((b) => b.close());
          bitmaps3.length = 0;
        };
      });

      mmc.add("(max-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        // Here the cards land top to bottom, 20px apart, so the fall stays inside that gap and the tilt is small:
        // a falling card never covers the one above it.
        cards.forEach((card, i) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 88%", once: true } });
          tl.fromTo(card, { y: -18, rotation: tilt[i % 4] / 4, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1, ease: "bounce.out" });
          tl.fromTo(iconImgs[i], { scale: 1 }, { scale: 1.3, duration: 0.16 }, 0.36).to(iconImgs[i], { scale: 1, duration: 0.45, ease: "back.out(3)" }, 0.52);
        });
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
