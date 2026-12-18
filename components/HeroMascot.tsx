"use client";

import { useEffect, useRef } from "react";
import {
  centreAt,
  CLIP,
  ENTRANCE_RATE,
  FIRST_STRETCH_SHARE,
  FRAMING,
  MASCOT_MEDIA,
  PHASE,
  START,
} from "./heroMascotTiming";
import {
  ageLabel,
  COMMUNITY_UPDATES,
  HERO_DESTINATION,
  HUMOROUS_UPDATES,
  OWN_UPDATES,
  STATIC_BUBBLES,
  type CommunityUpdate,
} from "./heroScenes";
import { ENTRANCE_LEFT_PROFILE, ENTRANCE_PROFILE_STEP } from "./heroMascotProfile";
import { createLiveMascot, liveMascotSupported, type LiveMascot } from "./heroMascotLive";
import { createLean, type Lean } from "./heroMascotLean";
import { createTurnMascot, type TurnMascot } from "./heroMascotTurn";
import { CLAIMED, COPY_OPEN_ATTRIBUTE, INTRO_ATTRIBUTE, isWebKitOnly, markHeroIntroDone } from "../lib/heroIntro";

/**
 * Home hero stage: a layer as wide as the whole hero (under the navbar), independent of the copy,
 * holding the red panda, the AR route on the floor and the floating community updates. Only the
 * hero section clips; nothing inside it does.
 *
 * One controller drives everything, from one animation frame loop:
 *   ENTRANCE  mascot-entrance-v2.webm (VP9 alpha) at 1.25x: walks in from the left uncovering the
 *             desktop copy behind him, phone out, directions, AR route, the walk along it with the
 *             first updates floating by his phone, arrival (pin), fist pump ("You've arrived").
 *             One GSAP timeline in video seconds + per-frame updates.
 *   LIVE      after the entrance (heroMascotLive.ts, one canvas): he reads his phone (stacked-alpha
 *             H.264 + WebGL); from time to time a light-hearted update makes him like it (his finger
 *             taps the screen) and laugh, and he types and publishes an update of his own (typing
 *             indicator and teal post on his thumbs), then likes the latest update and laughs. Mouse only: the cursor leans him a few degrees towards it while
 *             he reads (heroMascotLean.ts); he eases back upright when the visitor leaves his side.
 *             The laugh is never interrupted.
 *             Updates arrive on a reading clock that only runs while he reads, so the character and
 *             the interface pause and resume together (off screen, hidden tab, while he looks at you).
 *   Exactly one mascot layer is visible; the next one takes over on its first presented frame.
 *
 * The server renders the composed scene (poster in place, three updates, pin), so the hero is
 * complete without JavaScript and with reduced motion. Modes, decided after mount:
 *   "static"     reduced motion: the composed scene, nothing moves.
 *   "repeat"     no entrance: back on the homepage by in-app navigation, or no VP9 alpha (Safari,
 *                iOS): the live mascot from the poster pose.
 *   "timer"      no WebGL / H.264, autoplay refused, a video failed, or the entrance did not start
 *                in time: the poster, updates keep arriving on a paced clock.
 *   "cinematic"  every full page load.
 * Future simulation effects (venue map, crowd, notifications) hook in where the program fires its
 * steps (see PROGRAM below) and read stage[data-activity]; nothing else needs to change.
 */

type Mode = "static" | "timer" | "repeat" | "cinematic";
type Layout = "wide" | "stacked" | "phone";
type Gsap = typeof import("gsap").gsap;

/** Read once per loaded document: a full refresh replays, in-app navigation does not. */
let pageIntroState: string | null | undefined;
let introPlayed = false;

const DEV = process.env.NODE_ENV === "development";
const START_TIMEOUT = DEV ? 6000 : 1500; // ms until the entrance must be playing
const STALL_TIMEOUT = 2500; // ms of buffering mid-entrance before falling back
const ARROW_COUNT = 7;
const EASE = "power3.out"; // shared with the CSS motion curve (cubic-bezier(0.22, 1, 0.36, 1))

/* ---- icons (Lucide, ISC licence), shared by the server-rendered and the live updates ------- */
const ICON_PATHS = {
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
};
const svgMarkup = (name: keyof typeof ICON_PATHS) =>
  `<svg class="hero-icon hero-icon--${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;

export default function HeroMascot() {
  const stageRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const entranceRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const turnRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const walker = walkerRef.current;
    const entrance = entranceRef.current;
    const canvas = canvasRef.current;
    const turnCanvas = turnRef.current;
    const hero = stage?.closest<HTMLElement>(".home-hero");
    if (!stage || !walker || !entrance || !canvas || !turnCanvas || !hero) return;

    const root = document.documentElement;
    if (pageIntroState === undefined) pageIntroState = root.getAttribute(INTRO_ATTRIBUTE);
    const introMark = pageIntroState;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const alphaVideo =
      !isWebKitOnly(navigator.userAgent) && entrance.canPlayType('video/webm; codecs="vp9"') !== "";
    const liveOk = liveMascotSupported();
    let mode: Mode = reduced.matches
      ? "static"
      : alphaVideo && !introPlayed && introMark
        ? "cinematic"
        : liveOk
          ? "repeat"
          : "timer";
    // the page has taken over: the pre-paint safety nets (copy release, mark removal) stand down;
    // from here this controller owns every fallback (start timeout, stall, error)
    if (mode === "cinematic") root.setAttribute(INTRO_ATTRIBUTE, CLAIMED);
    // no entrance after all: drop the download EARLY_ENTRANCE_SCRIPT may have started
    if (mode !== "cinematic" && entrance.getAttribute("src")) {
      entrance.removeAttribute("src");
      entrance.load();
    }
    const layoutOf = (): Layout => {
      const v = getComputedStyle(hero).getPropertyValue("--hero-layout").trim();
      return v === "phone" || v === "stacked" ? v : "wide";
    };

    let disposed = false;
    let finished = false;
    let timedOut = false;
    let entranceActive = false;
    let inView = true;
    let ctx: { revert: () => void } | undefined;
    const timers = new Set<number>();
    const cleanups: Array<() => void> = [];
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    };
    const cancel = (id: number | undefined) => {
      if (id === undefined) return;
      window.clearTimeout(id);
      timers.delete(id);
    };
    const on = <T extends EventTarget>(target: T, type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn, opts);
      cleanups.push(() => target.removeEventListener(type, fn, opts));
    };

    const q = (s: string) => stage.querySelector<HTMLElement>(s);
    const qa = (s: string) => Array.from(stage.querySelectorAll<HTMLElement>(s));
    const el = {
      poster: q(".hero-stage__poster"),
      shadow: q(".hero-stage__shadow"),
      chevrons: qa(".hero-stage__chevron"),
      pin: q(".hero-stage__pin"),
      ring: q(".hero-stage__ring"),
      ripple: q(".hero-stage__ripple"),
      arrived: q(".hero-stage__arrived"),
      area: q(".hero-stage__bubbles"),
      live: q(".hero-stage__bubbles-live"),
    };
    const caption = hero.querySelector<HTMLElement>(".home-hero__caption");
    const copyItems = Array.from(hero.querySelectorAll<HTMLElement>(".home-hero__reveal"));
    if (!el.area || !el.live) return;
    const area = el.area;
    const liveStack = el.live;

    /* ---- one visible mascot layer: poster, entrance video or the live canvas ------------------- */
    const layers: HTMLElement[] = [entrance, canvas];
    const setVisible = (which: HTMLElement | null) => {
      el.poster?.classList.toggle("is-visible", which === el.poster);
      layers.forEach((v) => v.classList.toggle("is-visible", v === which));
      stage.dataset.clip = which === el.poster ? "poster" : which === entrance ? "entrance" : which === canvas ? "live" : "";
    };

    /* ---- playback follows visibility --------------------------------------------------------- */
    let live: LiveMascot | null = null;
    let lean: Lean | null = null; // small lean when the cursor is over him or to his right (mouse only)
    let turn: TurnMascot | null = null; // whole-body follow when the cursor is to his left (mouse only)
    let programRunning = false;
    let rafId = 0;
    const active = () => inView && !document.hidden;
    const syncPlayback = () => {
      const run = active();
      if (entranceActive) {
        if (run) entrance.play().catch(() => undefined);
        else entrance.pause();
      }
      if (programRunning) live?.setActive(run);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(stage);
    on(document, "visibilitychange", syncPlayback);

    const release = () => {
      if (root.hasAttribute(INTRO_ATTRIBUTE)) root.removeAttribute(INTRO_ATTRIBUTE);
    };
    let captionStarted = false;
    const startCaption = () => {
      if (captionStarted) return;
      captionStarted = true;
      markHeroIntroDone();
    };
    const teardownBase = () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      cleanups.forEach((fn) => fn());
      observer.disconnect();
      ctx?.revert();
      live?.destroy();
      live = null;
      stage.classList.remove("is-interactive", "is-live");
      delete stage.dataset.activity;
      delete stage.dataset.tracking;
      liveStack.replaceChildren();
      entrance.pause();
    };

    if (mode === "static") {
      setVisible(el.poster);
      release();
      startCaption();
      finished = true;
      return () => {
        teardownBase();
        if (introMark) root.setAttribute(INTRO_ATTRIBUTE, introMark);
      };
    }

    let startTimer: number | undefined;
    let toTimer: (() => void) | undefined;
    if (mode === "cinematic") {
      // usually already downloading (EARLY_ENTRANCE_SCRIPT); restarting it would lose that head start
      if (entrance.getAttribute("src") !== MASCOT_MEDIA.entrance) {
        entrance.src = MASCOT_MEDIA.entrance;
        entrance.preload = "auto";
        entrance.load();
      }
      startTimer = later(() => {
        timedOut = true;
        // animation code still loading: show the copy now; the stage follows when it arrives
        if (!toTimer) root.setAttribute(COPY_OPEN_ATTRIBUTE, "open");
        toTimer?.();
      }, START_TIMEOUT);
    }

    void (async () => {
      const { gsap } = await import("gsap");
      if (disposed) return;
      const g: Gsap = gsap;
      const layout = layoutOf();
      const maxVisible = layout === "phone" ? 2 : 3;

      /* ================= community updates: one ordered stack, newest at the bottom ============ */
      type Kind = "incoming" | "own" | "typing";
      type Bubble = { id: string; el: HTMLElement; x: number; y: number; h: number; leaving: boolean; likes: number; kind: Kind; postedAt: number; label: string; liked: boolean; stagger: number };
      const STAGGER = [0, 18, 8]; // px: a fixed, gentle horizontal offset per update (not a rigid column)
      let created = 0;
      const stack: Bubble[] = [];
      let nextUpdate = 0;
      let nextFunny = 0;
      let nextOwn = 0;
      let lastAuthor = "";
      let follow: null | { x: number; lift: number } = null; // entrance: keep the stack by his phone
      let pointer = { x: 0, y: 0 };
      let lastLayout = performance.now();
      let lastAgeCheck = 0;

      const minutesOf = (b: Bubble, now: number) => Math.max(0, Math.floor((now - b.postedAt) / 60000));
      const setTime = (b: Bubble, now: number) => {
        const label = ageLabel(minutesOf(b, now));
        if (label === b.label) return;
        b.label = label;
        const t = b.el.querySelector<HTMLElement>(".hero-bubble__time");
        if (t) t.textContent = label;
      };
      const fill = (node: HTMLElement, kind: "incoming" | "own", name: string, text: string, likes: number) => {
        node.replaceChildren();
        const content = document.createElement("div");
        content.className = "hero-bubble__content";
        const meta = document.createElement("span");
        meta.className = "hero-bubble__meta";
        const who = document.createElement("span");
        who.className = "hero-bubble__name";
        who.textContent = name;
        const time = document.createElement("span");
        time.className = "hero-bubble__time";
        meta.append(who, time);
        const body = document.createElement("p");
        body.className = "hero-bubble__text";
        body.textContent = text;
        const actions = document.createElement("span");
        actions.className = "hero-bubble__actions";
        actions.innerHTML =
          `<span class="hero-bubble__action hero-bubble__like" aria-label="Like">${svgMarkup("heart")}<span class="hero-bubble__count"></span></span>` +
          `<span class="hero-bubble__action" aria-label="Share">${svgMarkup("share")}</span>` +
          `<span class="hero-bubble__action" aria-label="Flag">${svgMarkup("flag")}</span>`;
        content.append(meta, body, actions);
        node.append(content);
        node.classList.toggle("hero-bubble--own", kind === "own");
        node.classList.toggle("hero-bubble--incoming", kind === "incoming");
        actions.querySelector<HTMLElement>(".hero-bubble__count")!.dataset.count = String(likes);
      };

      const push = (kind: Kind, update?: { id: string; name: string; text: string; likes: number; minutes: number }, animate = true) => {
        const node = document.createElement("div");
        node.className = "hero-bubble";
        if (kind === "typing") {
          node.classList.add("hero-bubble--own", "hero-bubble--typing");
          node.innerHTML = '<span class="hero-bubble__dots"><span></span><span></span><span></span></span>';
        } else {
          fill(node, kind, update!.name, update!.text, update!.likes);
        }
        const now = performance.now();
        const b: Bubble = {
          id: update?.id ?? `own-${nextOwn}`,
          el: node,
          x: 0,
          y: 0,
          h: 0,
          leaving: false,
          likes: update?.likes ?? 0,
          kind,
          postedAt: now - (update?.minutes ?? 0) * 60000,
          label: "",
          liked: false,
          stagger: layout === "phone" ? 0 : STAGGER[created++ % STAGGER.length],
        };
        node.dataset.id = b.id;
        liveStack.append(node);
        b.h = node.offsetHeight;
        if (kind !== "typing") setTime(b, now);
        stack.push(b);
        const staying = stack.filter((s) => !s.leaving);
        if (staying.length > maxVisible) leave(staying[0]);
        fit();
        const target = targetOf(b);
        if (animate) {
          // from the phone's direction, once the stack above has moved up to make room
          b.x = target.x - 10;
          b.y = target.y + 12;
          g.fromTo(node, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.35, delay: 0.24, ease: EASE, transformOrigin: "0% 100%" });
        } else {
          b.x = target.x;
          b.y = target.y;
        }
        g.set(node, { x: b.x, y: b.y });
        if (kind === "incoming") lastAuthor = update!.name;
        return b;
      };
      /** the oldest update fades out in place (it keeps its slot until gone, so nothing slides
       *  into it), then is removed from the top, which moves nothing else */
      const leave = (b: Bubble) => {
        b.leaving = true;
        b.el.dataset.leaving = ""; // on its way out (it may scroll past the column top as it fades)
        g.to(b.el, {
          opacity: 0,
          scale: 0.98,
          duration: 0.22,
          ease: "power2.in",
          onComplete: () => {
            b.el.remove();
            const i = stack.indexOf(b);
            if (i >= 0) stack.splice(i, 1);
          },
        });
      };
      /** phones: the column beside him holds one or two updates, as many as fit its height */
      function fit() {
        if (layout !== "phone") return;
        const room = area.clientHeight;
        if (!room) return;
        let staying = stack.filter((s) => !s.leaving);
        while (staying.length > 1 && staying.reduce((sum, s) => sum + s.h, 0) + 12 * (staying.length - 1) > room) {
          leave(staying[0]);
          staying = staying.slice(1);
        }
      }
      const pick = (pool: CommunityUpdate[], index: number) => {
        // never the same person twice in a row
        let u = pool[index % pool.length];
        if (u.name === lastAuthor) u = pool[(index + 1) % pool.length];
        return u;
      };
      const incoming = () => {
        ambientMs = 0;
        const u = pick(COMMUNITY_UPDATES, nextUpdate);
        nextUpdate = COMMUNITY_UPDATES.indexOf(u) + 1;
        return push("incoming", u);
      };
      const funny = () => {
        const u = pick(HUMOROUS_UPDATES, nextFunny);
        nextFunny = HUMOROUS_UPDATES.indexOf(u) + 1;
        const b = push("incoming", u);
        b.el.classList.add("is-funny");
        return b;
      };
      const pop = (node: Element | null) => {
        if (node) g.fromTo(node, { scale: 1 }, { scale: 1.25, duration: 0.1, ease: "power2.out", yoyo: true, repeat: 1, transformOrigin: "50% 50%" });
      };
      const setCount = (b: Bubble) => {
        const c = b.el.querySelector<HTMLElement>(".hero-bubble__count");
        if (c) c.dataset.count = String(b.likes);
        return c;
      };
      /** he likes the update he is reading: idempotent (a liked bubble is never liked again) */
      const likeNewest = () => {
        // the light-hearted update he laughs at, even if newer updates have arrived since
        const open = [...stack].reverse().filter((s) => s.kind === "incoming" && !s.leaving);
        const b = open.find((s) => s.el.classList.contains("is-funny") && !s.liked) ?? open[0];
        if (!b || b.liked) return;
        b.liked = true;
        b.likes += 1;
        b.el.classList.add("is-liked");
        setCount(b);
        pop(b.el.querySelector(".hero-icon--heart"));
      };
      /** other people react to his latest update */
      const othersLikeOwn = () => {
        const b = [...stack].reverse().find((s) => s.kind === "own" && !s.leaving);
        if (!b) return;
        b.likes += 1;
        pop(setCount(b));
      };
      /** someone likes one of the updates on screen (never the typing indicator, never one on its way out) */
      const othersLikeAny = () => {
        const open = stack.filter((s) => s.kind !== "typing" && !s.leaving);
        if (!open.length) return;
        const b = open[Math.floor(Math.random() * open.length)];
        b.likes += 1;
        pop(setCount(b));
      };
      /** his thumbs start typing: the teal typing indicator (one at a time) */
      let typing: Bubble | null = null;
      const startTyping = () => {
        if (typing && !typing.leaving) return;
        typing = push("typing");
      };
      /** his thumbs stop: the indicator gives way to his published update ("You", "Just now"), which
       *  arrives like any update (the stack above moves up first, so nothing overlaps) */
      const publish = () => {
        const t = typing;
        typing = null;
        if (t && !t.leaving) {
          const i = stack.indexOf(t);
          if (i >= 0) stack.splice(i, 1);
          g.to(t.el, { opacity: 0, duration: 0.15, ease: "power2.in", onComplete: () => t.el.remove() });
        }
        const text = OWN_UPDATES[nextOwn % OWN_UPDATES.length];
        nextOwn += 1;
        const b = push("own", { id: `own-${nextOwn}`, name: "You", text, likes: 0, minutes: 0 });
        b.el.classList.add("is-posted");
      };

      function targetOf(b: Bubble) {
        let offset = 0;
        for (let i = stack.length - 1; i >= 0; i -= 1) {
          if (stack[i] === b) break;
          offset += stack[i].h + 12;
        }
        const idx = stack.filter((s) => !s.leaving).indexOf(b);
        const depth = 3 + 2 * (Math.max(0, idx) % 3);
        const fx = (follow ? follow.x : 0) + b.stagger;
        const lift = follow ? follow.lift : 0;
        return { x: fx + pointer.x * depth, y: -(offset + lift) + pointer.y * depth * 0.6 };
      }
      const layoutStack = (now: number) => {
        const dt = Math.min(0.1, Math.max(0, (now - lastLayout) / 1000));
        lastLayout = now;
        const k = 1 - Math.exp(-dt / 0.08); // ~250 ms to settle
        stack.forEach((b) => {
          const t = targetOf(b);
          b.x += (t.x - b.x) * k;
          b.y += (t.y - b.y) * k;
          g.set(b.el, { x: b.x, y: b.y });
        });
        if (now - lastAgeCheck > 1000) {
          lastAgeCheck = now;
          stack.forEach((b) => {
            if (b.kind !== "typing") setTime(b, now);
          });
        }
      };
      const remeasure = () => {
        stack.forEach((b) => (b.h = b.el.offsetHeight));
        fit();
      };

      /* ================= the autonomous program ==================================================
       * A reading clock runs only while he reads his phone (live: the engine says so; timer: while no
       * virtual laugh plays). Every READ_GAP of reading the next step fires, in a fixed cycle:
       *   funny   a light-hearted update arrives; he finishes the line he reads, likes it (his finger
       *           taps the screen: the like lands on that frame) and laughs; others like his post
       *   update  a new update arrives
       *   post    he types (the typing indicator appears as his thumbs start), publishes (his teal
       *           update replaces it as his thumbs stop), then likes the latest update and laughs;
       *           others like his post. Live only: the still poster (timer mode) never "types".
       * So no update arrives while he looks at the visitor, and none while he laughs. Each event
       * fires exactly once, from the frame on screen. PROGRAM is also where future simulation
       * effects (map pings, crowd, notifications) attach. */
      const PROGRAM = ["update", "post", "funny"] as const;
      const READ_GAP = CLIP.idle.duration * 1000; // ms of reading between steps
      const AMBIENT_GAP = 2200; // ms between updates arriving in the chat
      const LIKE_GAP = [1100, 2300] as const; // ms between other people liking something (random in range)
      const LAUGH = { like: CLIP.laugh.like * 1000, others: 7700, end: CLIP.laugh.duration * 1000 };
      let readMs = 0;
      let ambientMs = 0; // time since the last update arrived, whatever he is doing
      let likeMs = 0;
      let nextLikeAt = 1400;
      let nextRead = CLIP.idle.reads * 1000; // the first update arrives after 2 s of reading
      let progStep = 0;
      let virtualLaugh: number | null = null; // timer mode: ms into a laugh nobody sees (poster)
      let lastTick = performance.now();
      let frozen = false;
      const setActivity = (a: string) => {
        if (stage.dataset.activity !== a) stage.dataset.activity = a;
      };
      const runStep = () => {
        const s = PROGRAM[progStep % PROGRAM.length];
        progStep += 1;
        if (s === "update" || (s === "post" && !live)) {
          incoming();
          return;
        }
        if (s === "post") {
          live!.requestPost();
          return;
        }
        funny();
        if (live) live.requestLaugh();
        else virtualLaugh = 0;
      };
      const tickProgram = (now: number) => {
        const dt = Math.min(100, Math.max(0, now - lastTick));
        lastTick = now;
        if (frozen || reduced.matches) return;
        lean?.tick(now);
        turn?.tick(now);
        let reading: boolean;
        if (live) {
          live.tick(now);
          if (!live) return; // it failed during this tick (fallback already applied)
          const turned = turn?.engaged() ?? false;
          reading = live.isReading() || turned; // the updates keep arriving while he follows the cursor
          setActivity(turned ? "turning" : live.activity());
        } else {
          if (virtualLaugh !== null) {
            const was = virtualLaugh;
            virtualLaugh += dt;
            if (was < LAUGH.like && virtualLaugh >= LAUGH.like) likeNewest();
            if (was < LAUGH.others && virtualLaugh >= LAUGH.others) othersLikeOwn();
            if (virtualLaugh >= LAUGH.end) virtualLaugh = null;
          }
          reading = virtualLaugh === null;
          setActivity(reading ? "phone" : "laugh");
        }
        // the chat never goes quiet: a new update arrives every AMBIENT_GAP while the hero is on screen,
        // also while he types or laughs (the loop only runs while it is visible)
        ambientMs += dt;
        if (ambientMs >= AMBIENT_GAP) incoming();
        // other people keep liking what is on screen (his own update and the others): the counts tick up
        likeMs += dt;
        if (likeMs >= nextLikeAt) {
          likeMs = 0;
          nextLikeAt = LIKE_GAP[0] + Math.random() * (LIKE_GAP[1] - LIKE_GAP[0]);
          othersLikeAny();
        }
        if (!reading) return;
        readMs += dt;
        if (readMs >= nextRead) {
          if (turn?.engaged() && PROGRAM[progStep % PROGRAM.length] !== "update") {
            turn.returnNow(); // a gesture is due: he eases back to the phone first, then it plays
          } else {
            nextRead = readMs + READ_GAP;
            runStep();
          }
        }
      };
      const loop = (now: number) => {
        if (disposed) return;
        if (active()) {
          tickProgram(now);
          layoutStack(now);
        } else {
          lastTick = now;
          lastLayout = now;
        }
        rafId = window.requestAnimationFrame(loop);
      };

      /** the live mascot (canvas): created early so its videos buffer, ticked once the program runs */
      const fallBack = () => {
        // video, WebGL or autoplay failure: the poster (his pose when reading) and the paced clock
        live?.destroy();
        live = null;
        lean?.reset();
        turn?.reset();
        if (typing) publish(); // he was typing when the video failed: the update is still sent
        mode = "timer";
        delete stage.dataset.tracking;
        setVisible(el.poster);
      };
      const ensureLive = () => {
        if (live || disposed || mode === "timer" || mode === "static" || !liveOk || reduced.matches) return;
        const tracking = false; // no head sprites: the cursor leans him (heroMascotLean.ts)
        live = createLiveMascot({
          canvas,
          host: walker,
          tracking,
          onEvent: (e, detail) => {
            if (disposed) return;
            if (e === "first-frame") {
              setVisible(canvas);
              // the entrance is not needed again: free its decoder
              if (entrance.getAttribute("src")) {
                entrance.removeAttribute("src");
                entrance.load();
              }
            } else if (e === "typing-start") startTyping();
            else if (e === "publish") publish();
            else if (e === "like") likeNewest();
            else if (e === "others-like") othersLikeOwn();
            else if (e === "tracking-ready") stage.dataset.tracking = "ready";
            else if (e === "error") {
              stage.dataset.fallback = detail ?? "error";
              fallBack();
            }
          },
        });
        const ro2 = new ResizeObserver(() => live?.resize());
        ro2.observe(walker);
        cleanups.push(() => ro2.disconnect());
      };
      /** the program starts (its frames come from the caller's loop: the entrance tick, or loop) */
      const beginProgram = () => {
        programRunning = true;
        lastTick = performance.now();
        ensureLive();
        live?.setActive(active());
      };
      const startProgram = () => {
        beginProgram();
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(loop);
      };
      const freeze = () => {
        // reduced motion switched on: the composed scene, nothing moves
        frozen = true;
        live?.destroy();
        live = null;
        lean?.reset();
        turn?.reset();
        setVisible(el.poster);
      };
      const onReducedLater = () => {
        if (reduced.matches && finished) freeze();
      };
      reduced.addEventListener("change", onReducedLater);
      cleanups.push(() => reduced.removeEventListener("change", onReducedLater));

      /* ================= after the entrance: cursor lean, gentle parallax ======
       * Mouse only. While he reads, he leans a few degrees towards the cursor (heroMascotLean.ts, a
       * transform on the live canvas: no second picture, no swap). The updates drift a few pixels
       * with the pointer. */
      const startInteractions = () => {
        if (!finePointer.matches || reduced.matches || disposed) return;
        stage.classList.add("is-interactive");
        let frame = 0;
        let px = 0;
        let py = 0;
        let dwellSince = 0;
        let dissolveTimer = 0;
        cleanups.push(() => window.clearTimeout(dissolveTimer));
        const apply = () => {
          frame = 0;
          pointer = { x: px, y: py };
        };
        lean = createLean(canvas);
        cleanups.push(() => lean?.reset());
        turn = createTurnMascot({
          canvas: turnCanvas,
          onStatus: (st) => {
            stage.dataset.turn = st;
          },
          onShow: (on) => {
            // instant swap: exactly one of the two canvases is visible; the live clips rest while he follows the cursor
            turnCanvas.classList.toggle("is-visible", on);
            if (live) {
              canvas.classList.toggle("is-visible", !on);
              live.setActive(!on && active());
            }
          },
        });
        turn.load();
        cleanups.push(() => turn?.destroy());
        // on the window, so nothing that sits over the hero (a layer, a card) can swallow the movement
        on(window, "pointermove", ((e: PointerEvent) => {
          if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
          const w = walker.getBoundingClientRect();
          // only his side of the hero: him, about one and a quarter body widths to his left (the headline side), one to his right
          const feet = w.left + 0.6 * w.width;
          const onHisSide = w.width > 0 && e.clientX > feet - 1.25 * w.width && e.clientX < feet + w.width && e.clientY > w.top - 0.3 * w.height && e.clientY < w.bottom + 0.3 * w.height;
          if (live && onHisSide) {
            const d = (feet - e.clientX) / (1.1 * w.width); // 0 over him .. 1 as far left as he turns
            if (d > 0) {
              lean?.leave();
              turn?.pointer(d, e.timeStamp);
              // the whole body follows, from the phone (never during the laugh or the typing)
              if (turn && !turn.engaged() && turn.ready() && d > 0.15) {
                const act = live.activity();
                if (act === "phone" || act === "turning") turn.engage(e.timeStamp);
                else if (act === "typing" || act === "laugh") {
                  // mid typing or laugh: once the cursor has stayed on his side half a second, jump him to the
                  // reading pose and cross-dissolve to the turn canvas (CSS opacity only)
                  dwellSince = dwellSince || e.timeStamp;
                  if (e.timeStamp - dwellSince >= 500) {
                    dwellSince = 0;
                    live.calm();
                    stage.dataset.dissolve = "1";
                    window.clearTimeout(dissolveTimer);
                    dissolveTimer = window.setTimeout(() => delete stage.dataset.dissolve, 400);
                    turn.engage(e.timeStamp);
                  }
                } else stage.dataset.turnWhy = `activity:${act}`;
              } else if (d <= 0.15) dwellSince = 0;
            } else {
              turn?.pointer(0, e.timeStamp);
              lean?.pointer(-d, e.timeStamp); // a small lean towards a cursor on his right
            }
          } else {
            dwellSince = 0;
            lean?.leave();
            turn?.leave(e.timeStamp);
          }
          const r = hero.getBoundingClientRect();
          px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
          py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
          if (!frame) frame = window.requestAnimationFrame(apply);
        }) as EventListener);
        on(hero, "pointerleave", () => {
          lean?.leave();
          turn?.leave(performance.now());
          px = 0;
          py = 0;
          if (!frame) frame = window.requestAnimationFrame(apply);
        });
        cleanups.push(() => window.cancelAnimationFrame(frame));
      };

      /** the composed scene as live updates (repeat and timer modes start from it) */
      const seedStatic = () => {
        STATIC_BUBBLES.incoming.forEach((u) => push("incoming", u, false));
        const own = push("own", { id: "own-seed", name: "You", text: STATIC_BUBBLES.own.text, likes: STATIC_BUBBLES.own.likes, minutes: 0 }, false);
        own.el.classList.add("is-posted");
        nextUpdate = 2;
        nextOwn = 1;
      };
      const goLive = () => {
        stage.classList.add("is-live");
        const ro = new ResizeObserver(remeasure);
        ro.observe(area);
        cleanups.push(() => ro.disconnect());
      };

      if (mode === "repeat") {
        release();
        startCaption();
        goLive();
        seedStatic();
        finished = true;
        introPlayed = true;
        setVisible(el.poster);
        startInteractions();
        startProgram();
        return;
      }

      /* -- no entrance after all (slow start, stall, error): the poster, then the live mascot if it
            can run, otherwise the paced clock -- */
      const runTimer = () => {
        if (disposed || finished) return;
        mode = liveOk ? "repeat" : "timer";
        entranceActive = false;
        cancel(startTimer);
        window.cancelAnimationFrame(rafId);
        entrance.pause();
        ctx?.revert();
        liveStack.replaceChildren();
        stack.length = 0;
        follow = null;
        setVisible(el.poster);
        release();
        goLive();
        seedStatic();
        finished = true;
        introPlayed = true;
        startCaption();
        startInteractions();
        startProgram();
      };
      toTimer = runTimer;
      if (mode === "timer" || timedOut) {
        runTimer();
        return;
      }
      if (finished) return;

      /* ================= cinematic entrance ====================================================== */
      goLive();
      const wide = layout === "wide";
      // desktop copy is uncovered behind him only if he starts in time; otherwise it is shown at once
      // (the pre-paint script releases the copy 3 s after navigation if the page has not taken over:
      // then it is already visible and he starts to the right of it instead of crossing it)
      const copyLed = wide && !root.hasAttribute(COPY_OPEN_ATTRIBUTE);
      if (wide && !copyLed) root.setAttribute(COPY_OPEN_ATTRIBUTE, "open");
      const measure = () => {
        const W = stage.offsetWidth;
        const fw = walker.offsetWidth;
        const fh = walker.offsetHeight;
        const Lf = walker.offsetLeft;
        const Tf = walker.offsetTop;
        const Cend = Lf + centreAt(PHASE.arrival) * fw; // he arrives on his final spot
        const stageRect = stage.getBoundingClientRect();
        // desktop: he starts at the left of the hero, over the (still hidden) copy, and walks across
        // it; each copy line is measured so it can be uncovered where his body has passed it
        const copy = copyItems.map((item) => {
          const r = item.getBoundingClientRect();
          const lh = parseFloat(getComputedStyle(item).lineHeight);
          // text lines in this item (headline lines, eyebrow, CTA: 1; the paragraph: 3)
          const lines = Math.max(1, Math.round(r.height / (lh > 0 ? lh : r.height)));
          return { left: r.left - stageRect.left, width: r.width, top: r.top - stageRect.top, bottom: r.bottom - stageRect.top, lines };
        });
        // copy already visible (late start): begin just right of it, so he never crosses text
        const copyRight = Math.max(0, ...copy.map((c) => c.left + c.width));
        const startLeft = !wide
          ? START.narrowFrameLeft * fw
          : copyLed
            ? START.desktopTail * W - FRAMING.silhouette.minX * fw
            : Math.min(Cend - centreAt(0) * fw, copyRight + 16 - FRAMING.silhouette.minX * fw);
        let Cstart = startLeft + centreAt(0) * fw;
        const fullyInside = START.edgeMargin - FRAMING.silhouette.minX * fw + centreAt(PHASE.walk1End) * fw;
        // desktop: he stops where the first stretch ends, but starts further left (walking in from
        // the screen edge) so the first walk covers a natural distance for the footage's stride
        // (measured: the planted foot moves back 0.35 frame widths per video second; no sliding)
        let C1 = Cstart + (Cend - Cstart) * FIRST_STRETCH_SHARE;
        if (wide && copyLed) {
          // he stops (to read directions) far enough right that the eyebrow, the headline and Get
          // started are clear of his whole silhouette for the entire stand; the paragraph may wait
          // for the route walk. He keeps at least 0.2 frame widths to walk the route.
          const P = ENTRANCE_LEFT_PROFILE;
          const n = P[0].length;
          const band = fh / n;
          const r0 = Math.round(PHASE.walk1End / ENTRANCE_PROFILE_STEP);
          const r1 = Math.round(PHASE.standEnd / ENTRANCE_PROFILE_STEP);
          const clearance = Math.max(18, 0.05 * fw);
          let need = -Infinity;
          copy.forEach((c, i) => {
            if (copyItems[i].classList.contains("home-hero__text")) return;
            const lineH = (c.bottom - c.top) / c.lines;
            for (let L = 0; L < c.lines; L += 1) {
              const a = Math.max(0, Math.floor((c.top + L * lineH + 2 - Tf) / band));
              const b = Math.min(n - 1, Math.floor((c.top + (L + 1) * lineH - 2 - Tf) / band));
              let e = Infinity;
              for (let r = r0; r <= r1; r += 1) for (let j = a; j <= b; j += 1) e = Math.min(e, P[r][j]);
              if (e === Infinity) continue;
              // centre so that frameLeft + e * fw - clearance >= the line's right end
              need = Math.max(need, c.left + c.width + clearance - e * fw + centreAt(PHASE.walk1End) * fw);
            }
          });
          C1 = Math.max(C1, Math.min(need, Cend - 0.2 * fw));
          Cstart = Math.min(Cstart, C1 - START.desktopWalk1 * fw);
        }
        if (!wide) C1 = Math.min(Cend, Math.max(C1, fullyInside));
        const share = Cend === Cstart ? 1 : (C1 - Cstart) / (Cend - Cstart);
        const pinX = el.pin ? el.pin.offsetLeft + el.pin.offsetWidth / 2 : Lf + fw;
        return { W, fw, fh, Lf, Tf, Cend, Cstart, share, areaLeft: area.offsetLeft, areaBottom: area.offsetTop + area.offsetHeight, pinX, copy };
      };
      let geo = measure();
      const ro = new ResizeObserver(() => {
        geo = measure();
      });
      ro.observe(hero);
      cleanups.push(() => ro.disconnect());

      const walk = { p: 0 };
      const tl = g.timeline({ paused: true });
      const arrowAlpha = el.chevrons.map(() => 0);
      const arrowGone = el.chevrons.map(() => false);
      let arrowsUsed = 0; // the route uses as many arrows as its length allows (3-7)
      let journeyBubbles = 0;
      let arranged = false;

      ctx = g.context(() => {
        g.set(walker, { opacity: 0 });
        g.set([area, el.pin, el.ring, el.arrived, el.ripple].filter(Boolean), { opacity: 0 });
        g.set(el.chevrons, { opacity: 0 });
        if (caption) g.set(caption, { opacity: 0 });
        // desktop copy: fully clipped, then uncovered behind him (see revealCopy)
        if (copyLed) g.set(copyItems, { opacity: 1, clipPath: "polygon(-0.6em -0.4em, 0px -0.4em, 0px calc(100% + 0.4em), -0.6em calc(100% + 0.4em))" });

        tl.to(walker, { opacity: 1, duration: 0.3, ease: "power1.out" }, 0);
        // he moves only while his legs move: 0-3.25 (easing into the stop), 5.31-8.54
        const s = () => geo.share;
        tl.to(walk, { p: () => s() * 0.92, duration: PHASE.walk1Slow, ease: "none" }, 0);
        tl.to(walk, { p: () => s(), duration: PHASE.walk1End - PHASE.walk1Slow, ease: "power2.out" }, PHASE.walk1Slow);
        tl.to(walk, { p: () => s() + (1 - s()) * 0.92, duration: PHASE.slowDown - PHASE.standEnd, ease: "none" }, PHASE.standEnd);
        tl.to(walk, { p: 1, duration: PHASE.arrival - PHASE.slowDown, ease: "power2.out" }, PHASE.slowDown);

        tl.set(area, { opacity: 1 }, PHASE.journeyUpdates[0] - 0.05);
        // arrival: the destination pin lands as his feet come together
        if (el.pin) tl.fromTo(el.pin, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.4, ease: EASE, immediateRender: false }, PHASE.arrival - 0.15);
        if (el.ring) tl.to(el.ring, { opacity: 1, duration: 0.35 }, PHASE.arrival);
        if (el.ripple) tl.fromTo(el.ripple, { opacity: 0.7, scale: 0.6 }, { opacity: 0, scale: 1.7, duration: 0.9, ease: "power2.out", immediateRender: false }, PHASE.arrival);
        // the confirmation lands with his fist pump (once)
        if (el.arrived) {
          tl.fromTo(el.arrived, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: EASE, immediateRender: false }, PHASE.fistPump);
          tl.to(el.arrived, { opacity: 0, y: -4, duration: 0.3, ease: "power2.in" }, PHASE.arrivedHide);
        }
        if (caption) tl.to(caption, { opacity: 1, duration: 0.4, ease: "power1.out" }, PHASE.caption);
        tl.set({}, {}, PHASE.end);
      }, stage);

      const update = (t: number, now: number) => {
        const { fw, fh, Lf, Tf, Cend, Cstart, pinX } = geo;
        const C = Cstart + (Cend - Cstart) * walk.p;
        const x = t >= PHASE.arrival ? 0 : C - centreAt(t) * fw - Lf;
        g.set(walker, { x });
        if (el.shadow) g.set(el.shadow, { x: t >= PHASE.arrival ? 0 : (centreAt(t) - FRAMING.finalCentre) * fw });
        const foot = C + (FRAMING.frontFoot - FRAMING.finalCentre) * fw; // his front foot, world x

        // AR route: laid on the floor from his foot to the destination when he reads directions;
        // nearest arrow first; a wave of light runs towards the destination while he walks; each
        // arrow fades once his foot has passed it
        if (t >= PHASE.arrows && !arrowsUsed && el.chevrons.length) {
          const start = foot + 0.04 * fw;
          const end = pinX - 0.05 * fw;
          const spacing = Math.max(1, el.chevrons[0].getBoundingClientRect().width * 1.5);
          arrowsUsed = Math.max(3, Math.min(ARROW_COUNT, Math.floor((end - start) / spacing) + 1));
          el.chevrons.forEach((c, i) => {
            const ax = arrowsUsed > 1 ? start + ((end - start) * i) / (arrowsUsed - 1) : start;
            c.dataset.x = String(ax);
            g.set(c, { x: ax - c.getBoundingClientRect().width / 2 });
          });
        }
        if (arrowsUsed) {
          el.chevrons.forEach((c, i) => {
            if (i >= arrowsUsed) return;
            const ax = Number(c.dataset.x);
            const appearAt = PHASE.arrows + i * PHASE.arrowsStagger;
            const shown = t >= appearAt ? Math.min(1, (t - appearAt) / 0.3) : 0;
            if (!arrowGone[i] && (foot > ax - 0.02 * fw || t >= PHASE.arrival)) arrowGone[i] = true;
            arrowAlpha[i] += ((arrowGone[i] ? 0 : shown) - arrowAlpha[i]) * 0.2;
            const wave = 0.5 + 0.5 * Math.cos(((now / 1000) * 2 - i * 0.5) * Math.PI);
            const lit = t >= PHASE.standEnd ? 0.55 + 0.45 * wave : 0.9;
            g.set(c, { opacity: arrowAlpha[i] * lit });
          });
        }

        // community updates arrive while he walks and texts, floating by his phone
        while (journeyBubbles < PHASE.journeyUpdates.length && t >= PHASE.journeyUpdates[journeyBubbles]) {
          journeyBubbles += 1;
          incoming();
        }
        if (layout !== "phone" && t < PHASE.arrange) {
          const anchorX = Lf + x + FRAMING.silhouette.maxX * fw + 14;
          follow = { x: anchorX - geo.areaLeft, lift: geo.areaBottom - (Tf + 0.62 * fh) };
        } else if (!arranged) {
          arranged = true;
          follow = null; // they settle beside him in the same order: nothing crosses
        }
        layoutStack(now);
        if (copyLed) revealCopy(t, Lf + x);
        if (t >= PHASE.caption) startCaption();
      };

      /**
       * Desktop: the copy is uncovered only where he has already passed. Each item (eyebrow, each
       * headline line, paragraph, CTA) gets a clip-path polygon with one vertical edge per line of
       * text: the line is visible up to his measured trailing edge at that height (the alpha
       * silhouette for the current video time, in 20 bands, not the video rectangle) minus a
       * clearance margin. So a paragraph line above his tail can appear while the line beside the
       * tail waits, and no edge ever cuts through the letters horizontally.
       * No timer opens text early: what is still covered when he reaches his final spot (clear of
       * the copy) opens then. He is drawn in front of the copy (CSS), so nothing is ever drawn across
       * him. Keyboard focus in the copy opens everything at once.
       */
      const revealed = copyItems.map(() => false);
      let allOpen = false;
      const openFully = (i: number) => {
        if (revealed[i]) return;
        revealed[i] = true;
        // opacity stays inline until complete(): the CSS keeps the copy hidden while the intro runs
        g.set(copyItems[i], { clearProps: "clipPath" });
      };
      const openAll = () => {
        allOpen = true;
        copyItems.forEach((_, i) => openFully(i));
      };
      const copyRoot = hero.querySelector(".home-hero__copy");
      if (copyLed && copyRoot) on(copyRoot, "focusin", openAll);
      const revealCopy = (t: number, frameLeft: number) => {
        if (allOpen) return;
        if (t >= PHASE.arrival) {
          openAll();
          return;
        }
        const { fw, fh, Tf, copy } = geo;
        // his silhouette edge per band (each profile row already spans +-0.2 s), at the timeline time
        // and at the frame actually on screen, in case the decoder lags the clock
        const P = ENTRANCE_LEFT_PROFILE;
        const rowOf = (time: number) => Math.min(P.length - 1, Math.max(0, Math.round(time / ENTRANCE_PROFILE_STEP)));
        const r0 = Math.min(rowOf(t), rowOf(entrance.currentTime));
        const r1 = Math.max(rowOf(t), rowOf(entrance.currentTime));
        const row = P[r0].map((_, k) => {
          let m = 1;
          for (let r = r0; r <= r1; r += 1) m = Math.min(m, P[r][k]);
          return m;
        });
        const n = row.length;
        const band = fh / n;
        // behind his trailing edge: 5% of the frame width (also absorbs the clock-to-frame skew)
        const clearance = Math.max(18, 0.05 * fw);
        copy.forEach((c, i) => {
          if (revealed[i]) return;
          const pts = ["-0.6em -0.4em"];
          let full = true;
          const lineH = (c.bottom - c.top) / c.lines;
          // one vertical edge per line of text (never a step through the letters): his trailing edge
          // over every band (1/60 of his frame) the line touches; 2 px of half-leading are ignored
          for (let L = 0; L < c.lines; L += 1) {
            const a = Math.floor((c.top + L * lineH + 2 - Tf) / band);
            const b = Math.floor((c.top + (L + 1) * lineH - 2 - Tf) / band);
            let e = Infinity;
            for (let j = a; j <= b; j += 1) if (j >= 0 && j < n) e = Math.min(e, row[j]);
            const edge = e === Infinity ? Infinity : frameLeft + e * fw - clearance;
            const vis = Math.max(0, Math.min(c.width, edge - c.left));
            if (vis < c.width - 0.5) full = false;
            // nothing yet: the edge sits left of the box, so not even the first letter's edge shows
            const x = vis >= c.width - 0.5 ? "calc(100% + 0.6em)" : vis <= 0.5 ? "-0.6em" : `${vis.toFixed(1)}px`;
            const y0 = L === 0 ? "-0.4em" : `${(L * lineH).toFixed(1)}px`;
            const y1 = L === c.lines - 1 ? "calc(100% + 0.4em)" : `${((L + 1) * lineH).toFixed(1)}px`;
            pts.push(`${x} ${y0}`, `${x} ${y1}`);
          }
          if (full) {
            openFully(i);
            return;
          }
          pts.push("-0.6em calc(100% + 0.4em)");
          g.set(copyItems[i], { clipPath: `polygon(${pts.join(", ")})` });
        });
      };

      /* the entrance clock: the video drives the timeline; extrapolate between presented frames */
      const useFrameCallback = typeof entrance.requestVideoFrameCallback === "function";
      let anchorMedia = 0;
      let anchorNow = performance.now();
      let stalled = false;
      let lastT = 0;
      let stallTimer: number | undefined;
      let completing = false;
      const onVideoFrame: VideoFrameRequestCallback = (now, meta) => {
        anchorMedia = meta.mediaTime;
        anchorNow = now;
        if (!disposed && !completing) entrance.requestVideoFrameCallback(onVideoFrame);
      };

      /** entrance over: he is on the shared idle pose, so the program's first clip follows cleanly */
      const complete = () => {
        if (completing || finished) return;
        completing = true;
        entranceActive = false;
        cancel(stallTimer);
        tl.progress(1);
        release();
        g.set([caption, el.pin, el.ring, area, ...copyItems].filter(Boolean) as HTMLElement[], { clearProps: "opacity,transform,clipPath" });
        g.set(el.chevrons, { opacity: 0 });
        startCaption();
        finished = true;
        introPlayed = true;
        follow = null;
        // his last entrance frame stays on screen until the live canvas presents its first frame
        // (the same pose: P95), which then frees the entrance decoder; without the live mascot the
        // poster (the same pose again) takes over
        if (!liveOk) {
          mode = "timer";
          setVisible(el.poster);
        }
        beginProgram(); // the entrance tick keeps running and now ticks the program
        startInteractions();
      };

      const tick = (now: number) => {
        if (disposed) return;
        if (!completing) {
          let t: number;
          if (entrance.ended) t = PHASE.end;
          else if (useFrameCallback && !entrance.paused && !stalled && anchorMedia > 0)
            t = Math.min(anchorMedia + ((now - anchorNow) / 1000) * entrance.playbackRate, anchorMedia + 0.12);
          else t = entrance.currentTime;
          t = Math.min(PHASE.end, Math.max(t, lastT));
          lastT = t;
          tl.time(t);
          update(t, now);
          // the live mascot's phone videos buffer once he has arrived (the entrance is buffered by
          // then); its canvas stays hidden and unticked until the entrance completes
          if (t > PHASE.arrival) ensureLive();
          if (t >= PHASE.end - 0.03) complete();
        } else if (active()) {
          tickProgram(now);
          layoutStack(now);
        } else {
          lastTick = now;
          lastLayout = now;
        }
        rafId = window.requestAnimationFrame(tick);
      };

      const bail = () => {
        if (completing || finished) return;
        ro.disconnect();
        runTimer();
      };
      toTimer = bail;

      on(entrance, "waiting", () => {
        if (!entranceActive) return;
        stalled = true;
        cancel(stallTimer);
        stallTimer = later(bail, STALL_TIMEOUT);
      });
      on(entrance, "playing", () => {
        stalled = false;
        cancel(stallTimer);
      });
      on(entrance, "error", bail);
      on(entrance, "ended", () => {
        if (!completing) complete();
      });
      const onReducedChange = () => {
        if (reduced.matches) bail();
      };
      reduced.addEventListener("change", onReducedChange);
      cleanups.push(() => reduced.removeEventListener("change", onReducedChange));

      let started = false;
      const begin = () => {
        if (started || disposed || finished) return;
        started = true;
        tl.time(0);
        update(0, performance.now());
        setVisible(entrance);
        root.setAttribute(INTRO_ATTRIBUTE, "running");
        entranceActive = true;
        entrance.defaultPlaybackRate = ENTRANCE_RATE;
        entrance.playbackRate = ENTRANCE_RATE;
        entrance
          .play()
          .then(() => {
            if (disposed || finished || mode === "timer") return;
            cancel(startTimer);
            if (useFrameCallback) entrance.requestVideoFrameCallback(onVideoFrame);
            window.cancelAnimationFrame(rafId);
            rafId = window.requestAnimationFrame(tick);
            if (!active()) entrance.pause();
          })
          .catch(bail);
      };
      if (entrance.readyState >= 2) begin();
      else on(entrance, "loadeddata", begin, { once: true });
    })().catch(() => {
      // the animation code could not load (offline, blocked chunk): the composed scene, copy shown
      if (disposed) return;
      root.setAttribute(COPY_OPEN_ATTRIBUTE, "open");
      release();
      setVisible(el.poster);
      startCaption();
      finished = true;
    });

    return () => {
      teardownBase();
      entrance.removeAttribute("src");
      entrance.load();
      if (!finished && introMark) root.setAttribute(INTRO_ATTRIBUTE, introMark);
    };
  }, []);

  const videoProps = { className: "hero-stage__video", muted: true, playsInline: true, preload: "none", disablePictureInPicture: true, disableRemotePlayback: true, tabIndex: -1 } as const;

  return (
    <div className="hero-stage" ref={stageRef} aria-hidden="true">
      {/* the floor: AR route, destination pin and arrival chip (live elements, not video) */}
      <div className="hero-stage__ground">
        <div className="hero-stage__arrows">
          {Array.from({ length: ARROW_COUNT }, (_, i) => (
            <svg key={i} className="hero-stage__chevron" viewBox="0 0 24 24" fill="none">
              <path d="m7 4 8 8-8 8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ))}
        </div>
        <span className="hero-stage__ring" />
        <span className="hero-stage__ripple" />
        <span className="hero-stage__pin">
          <svg className="hero-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        </span>
        <span className="hero-stage__arrived">
          <svg className="hero-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          {HERO_DESTINATION.arrived}
        </span>
      </div>

      {/* the mascot: poster and the clips; exactly one is visible */}
      <div className="hero-stage__walker" ref={walkerRef}>
        <span className="hero-stage__shadow" />
        {/* eslint-disable-next-line @next/next/no-img-element -- preloaded transparent still in a fixed box */}
        <img className="hero-stage__poster is-visible" src={MASCOT_MEDIA.poster} alt="" width={600} height={720} fetchPriority="high" decoding="async" />
        {/* src may be set before hydration by EARLY_ENTRANCE_SCRIPT (HomeHero) */}
        <video ref={entranceRef} {...videoProps} data-entrance="" suppressHydrationWarning />
        {/* after the entrance: reading, liking, laughing and head tracking (heroMascotLive.ts) */}
        <canvas ref={canvasRef} className="hero-stage__video hero-stage__canvas" width={600} height={720} />
        {/* the cursor makes his whole body follow it (heroMascotTurn.ts): same walker, same size as the idle */}
        <canvas ref={turnRef} className="hero-stage__turn" width={600} height={683} aria-hidden="true" />
      </div>

      {/* community updates: separate floating bubbles, text only. The composed scene is server
          rendered; the live stack (built by the controller) replaces it once motion starts. */}
      <div className="hero-stage__bubbles">
        <div className="hero-stage__bubbles-static">
          {STATIC_BUBBLES.incoming.map((u) => (
            <StaticBubble key={u.id} kind="incoming" name={u.name} time={ageLabel(u.minutes)} text={u.text} likes={u.likes} />
          ))}
          <StaticBubble kind="own" name="You" time={ageLabel(0)} text={STATIC_BUBBLES.own.text} likes={STATIC_BUBBLES.own.likes} />
        </div>
        <div className="hero-stage__bubbles-live" />
      </div>
    </div>
  );
}

/** Same markup as the live bubbles the controller builds (fill). */
function StaticBubble({ kind, name, time, text, likes }: { kind: "incoming" | "own"; name: string; time: string; text: string; likes: number }) {
  return (
    <div className={`hero-bubble hero-bubble--${kind}`}>
      <div className="hero-bubble__content">
        <span className="hero-bubble__meta">
          <span className="hero-bubble__name">{name}</span>
          <span className="hero-bubble__time">{time}</span>
        </span>
        <p className="hero-bubble__text">{text}</p>
        <span className="hero-bubble__actions">
          <span className="hero-bubble__action hero-bubble__like" aria-label="Like">
            <span dangerouslySetInnerHTML={{ __html: svgMarkup("heart") }} />
            <span className="hero-bubble__count" data-count={likes} />
          </span>
          <span className="hero-bubble__action" aria-label="Share" dangerouslySetInnerHTML={{ __html: svgMarkup("share") }} />
          <span className="hero-bubble__action" aria-label="Flag" dangerouslySetInnerHTML={{ __html: svgMarkup("flag") }} />
        </span>
      </div>
    </div>
  );
}
