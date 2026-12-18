"use client";

import { useEffect } from "react";

/**
 * Scroll story for "Navigate any venue with ease". Desktop (pinned, scrubbed by scroll, plays both ways):
 *  1. the four venue cards DROP in from the top edge of the section, one after another, and bounce;
 *  2. the Fplaces pin drops onto the first card, then hops card to card card to card; every card it
 *     touches lights up (glow, icon pop, ring);
 *  3. the pin hops to the heading, which reveals word by word, then the text and button.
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
      const dropY = (card: HTMLElement) => -(card.offsetTop + card.offsetHeight + 60);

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
        const T0 = (cards.length - 1) * GAP + 0.8; // the pin starts falling as the last card lands
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: () => (fits ? "center 55%" : "top 75%"), // starts as soon as the section is in view, pinned a little below centre
            end: () => (fits ? `+=${Math.round(window.innerHeight * 1.4)}` : "top 5%"),
            pin: fits,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        /* 1. the cards drop in */
        cards.forEach((card, i) => {
          const at = i * GAP;
          tl.fromTo(card, { y: () => dropY(card), rotation: tilt[i % 4] }, { y: 0, rotation: 0, duration: DROP, ease: "bounce.out" }, at);
          tl.fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, at);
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
        tl.fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: "power3.out", stagger: 0.12 }, tEnd + HOP * 0.7);
        tl.fromTo(rest, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", stagger: 0.18 }, tEnd + HOP + 0.3);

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
        const draw = (frame = state.f) => {
          const arr = set === 3 && bitmaps3.length ? bitmaps3 : set === 2 && bitmaps2.length ? bitmaps2 : bitmaps;
          const k = Math.max(0, Math.min(arr.length - 1, Math.round(frame)));
          const key = (arr === bitmaps3 ? 2000 : arr === bitmaps2 ? 1000 : 0) + k;
          if (!ctx2d || !cam || !arr[k] || key === shown) return;
          ctx2d.clearRect(0, 0, cam.width, cam.height);
          ctx2d.drawImage(arr[k], 0, 0, cam.width, cam.height);
          shown = key;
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

        /* 5. after the scroll scene he stays alive: he breathes and blinks, every few seconds looks up and points at the
           cards, and reacts to the cursor: hover a card and he points at it (the take and lean in AIM below); hover "Explore more venues" and he turns to face you. Time-driven, only while the scene is
           finished and he is on screen. */
        if (cam && ctx2d) {
          const button = section.querySelector<HTMLElement>(".navigate__button");
          const liveAt = () => (tEnd + HOP + 0.5 + 2.0) / tl.duration();
          const IDLE_MAX = 20; // frames 0-20: reading, he breathes (the take's last frame matches frame 0)
          const faceOf = () => (set === 3 ? 54 : 32); // take 3 frames 42-66: facing you, thumbs-up; else take 1 frame 32 (looking out, smiling)
          const POINT1 = 58; // take 1, frames 26-58: looks up, turns, points level at the cards
          const POINT2 = 56; // take 2, frames 42-72: points down and left, at the lower cards
          let wantSet: 1 | 2 = 1;
          let downRequested = false;
          const effSet = (): 1 | 2 => (wantSet === 2 && bitmaps2.length ? 2 : 1);
          const BACK_END = 95; // 58-95: lowers the paw and goes back to reading
          const FPS = 24;
          type Phase = "idle" | "out" | "hold" | "back" | "toface" | "face" | "rewind";
          let lf = 0;
          let dir = 1;
          let phase: Phase = "idle";
          let want: "none" | "card" | "button" = "none";
          let holdMs = 0;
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
          // which take aims him best at each card (measured from his raised hand to the card's centre): Stadiums and
          // Transport Hubs are about level (take 1 points level); Convention Centers (about 27 degrees below) and Malls
          // (about 55 degrees below) get take 2, which points about 40 degrees down. He is never tilted or bent.
          const AIM: Array<{ set: 1 | 2; lean: number }> = [
            { set: 1, lean: 0 },
            { set: 1, lean: 0 },
            { set: 2, lean: 0 },
            { set: 2, lean: 0 },
          ];
          let leaveTimer = 0;
          cards.forEach((c, i) => {
            on(c, "pointerenter", (e) => {
              if (!mouse(e) || !wasLive) return;
              window.clearTimeout(leaveTimer);
              want = "card";
              wantSet = AIM[i].set;
              gsap.to(cam, { rotation: AIM[i].lean, duration: 0.45, ease: "power2.out", overwrite: "auto", transformOrigin: "50% 100%" });
              gsap.fromTo(rings[i], { scale: 0.7, opacity: 0.55 }, { scale: 2.2, opacity: 0, duration: 0.6, ease: "power2.out", overwrite: "auto" });
            });
            on(c, "pointerleave", (e) => {
              if (!mouse(e)) return;
              // a short grace, so crossing the gap between two cards is one hover, not "none" then "card"
              window.clearTimeout(leaveTimer);
              leaveTimer = window.setTimeout(() => {
                if (want === "card") want = "none";
                gsap.to(cam, { rotation: 0, duration: 0.6, ease: "power2.out", overwrite: "auto" });
              }, 220);
            });
          });
          if (button) {
            on(button, "pointerenter", (e) => {
              if (!mouse(e) || !wasLive) return;
              window.clearTimeout(leaveTimer);
              want = "button";
              gsap.to(cam, { rotation: 0, duration: 0.4, ease: "power2.out", overwrite: "auto" });
            });
            on(button, "pointerleave", (e) => {
              if (mouse(e) && want === "button") want = "none";
            });
          }
          const tick = (_t: number, dtMs: number) => {
            if (!bitmaps.length || !visible || document.hidden) return;
            if (tl.progress() < liveAt()) {
              wasLive = false;
              return;
            }
            if (!wasLive) {
              wasLive = true;
              lf = 0;
              phase = "idle";
              nextGlance = 3500;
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
            if (want === "button" && (phase === "idle" || phase === "out" || phase === "hold" || phase === "back" || phase === "rewind")) {
              set = bitmaps3.length ? 3 : 1;
              phase = "toface";
            }
            const POINT = set === 2 ? POINT2 : POINT1;
            if (phase === "idle") {
              lf += dir * (dt / 1000) * 14;
              if (lf >= IDLE_MAX) dir = -1;
              else if (lf <= 0) dir = 1;
              nextGlance -= dt;
              if (want === "card" || nextGlance <= 0) {
                set = want === "card" ? effSet() : 1;
                phase = "out";
              }
            } else if (phase === "out") {
              lf = Math.min(POINT, lf + step * (want === "card" ? 2.4 : 1)); // a hover gets a quick answer
              if (want === "card" && effSet() !== set && lf > 40) phase = "back";
              else if (lf >= POINT) {
                phase = "hold";
                holdMs = 800;
              }
            } else if (phase === "hold") {
              holdMs -= dt;
              if ((want !== "card" && holdMs <= 0) || (want === "card" && effSet() !== set)) phase = "back";
              else lf = POINT + (Math.sin(performance.now() / 700) + 1) * 2; // a small nod while he points
            } else if (phase === "back") {
              lf = Math.min(BACK_END, lf + step * (want === "card" ? 2.2 : 1));
              if (want === "card" && lf < 66 && effSet() === set) phase = "out";
              else if (lf >= BACK_END) {
                lf = 0;
                dir = 1;
                phase = "idle";
                nextGlance = 6000 + Math.random() * 4000;
              }
            } else if (phase === "toface") {
              lf += Math.sign(faceOf() - lf) * Math.min(Math.abs(faceOf() - lf), step * 1.5);
              if (Math.abs(faceOf() - lf) < 0.5) phase = "face";
            } else if (phase === "face") {
              lf = faceOf() + (Math.sin(performance.now() / 600) + 1) * 1.2;
              if (want !== "button") phase = want === "card" ? "out" : "rewind";
            } else {
              lf = Math.max(0, lf - step * 1.5);
              if (want === "card") phase = "out";
              else if (lf <= 0) {
                dir = 1;
                phase = "idle";
                nextGlance = 6000 + Math.random() * 4000;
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
        cards.forEach((card, i) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 88%", once: true } });
          tl.fromTo(card, { y: -90, rotation: tilt[i % 4], opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1, ease: "bounce.out" });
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
