/**
 * Cursor body turn (mouse only): after the entrance, while he reads, the cursor turns his WHOLE BODY
 * from a full right profile, through the front, to a full left profile (docs/mascot-reference/
 * TURN-SCRUB-SPEC.md). One continuous take (Flow), 45 transparent frames, keyed, despilled and aligned to
 * the idle's foot line and size. Frame 0 = facing screen-right, 22 = front, 44 = facing screen-left.
 * He is never mirrored.
 *
 * Its own canvas, a sibling of the live canvas: exactly one of the two is visible (instant swap, never a
 * fade). The controller owns the clock (tick from its animation loop). This module decodes the frames,
 * follows the cursor with a critically damped spring and draws the nearest frame.
 */
const PACK = "/img/mascot/mascot-turn.pack";
const META = "/img/mascot/mascot-turn.json";

export const TURN_FRAMES = 45;
export const TURN_FRONT = 22;
const ENGAGE_FRAME = 10;
const OMEGA = 22; // spring: settles in about 0.12 s
const STILL_RELEASE = 6000; // cursor resting this long: back to the phone
const LEAVE_RELEASE = 350; // cursor gone this long: back to the phone
const OMEGA_BACK = 9; // the way back to the phone is slower and softer than following the cursor

type Meta = {
  frames: number;
  width: number;
  height: number;
  offsets: number[];
  scaleToMatchIdle: number;
};

export type TurnMascot = {
  /** start downloading and decoding (call once, after the entrance, mouse only) */
  load: () => void;
  ready: () => boolean;
  engaged: () => boolean;
  /** cursor position relative to him: -1 (far left of him) .. 1 (far right), in his frame widths */
  pointer: (dx: number, now: number) => void;
  pointerLeave: (now: number) => void;
  /** show the front frame and start following the cursor */
  engage: (now: number) => void;
  release: () => void;
  tick: (now: number) => void;
  destroy: () => void;
};

export function createTurnMascot(opts: {
  canvas: HTMLCanvasElement;
  /** the swap: true = show this canvas (and hide the live one), false = the reverse */
  onShow: (on: boolean) => void;
  /** where the load stands: loading | ready | failed:<why> (shown as data-turn on the stage, for checking in DevTools) */
  onStatus?: (s: string) => void;
}): TurnMascot {
  const { canvas, onShow, onStatus } = opts;
  const ctx = canvas.getContext("2d");
  const bitmaps: ImageBitmap[] = [];
  const abort = new AbortController();
  let destroyed = false;
  let started = false;
  let isReady = false;
  let isEngaged = false;
  let pos = TURN_FRONT;
  let vel = 0;
  let target = TURN_FRONT;
  let shown = -1;
  let lastNow = 0;
  let lastMove = 0;
  let leftAt = 0;
  let inside = true;
  let returning = false; // easing back to the phone pose, then the live clip takes over

  const draw = (k: number) => {
    const bm = bitmaps[k];
    if (!ctx || !bm || k === shown) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bm, 0, 0, canvas.width, canvas.height);
    shown = k;
  };

  const load = () => {
    if (started || destroyed || !ctx) return;
    started = true;
    onStatus?.("loading");
    (async () => {
      try {
        const [mr, pr] = await Promise.all([
          fetch(META, { signal: abort.signal, cache: "no-cache" }),
          fetch(PACK, { signal: abort.signal, cache: "no-cache" }),
        ]);
        if (!mr.ok || !pr.ok) return onStatus?.(`failed:http ${mr.status}/${pr.status}`);
        const meta = (await mr.json()) as Meta;
        const buf = await pr.arrayBuffer();
        const off = meta.offsets;
        if (meta.frames !== TURN_FRAMES || buf.byteLength !== off[off.length - 1]) return onStatus?.("failed:pack and json do not match");
        // the canvas is the frame at the size it is drawn on the stage (idle height): sharp, no re-scaling per frame
        const w = Math.round(meta.width * meta.scaleToMatchIdle);
        const h = Math.round(meta.height * meta.scaleToMatchIdle);
        canvas.width = w;
        canvas.height = h;
        for (let i = 0; i < meta.frames; i += 1) {
          const bm = await createImageBitmap(new Blob([buf.slice(off[i], off[i + 1])], { type: "image/webp" }), {
            resizeWidth: w,
            resizeHeight: h,
            resizeQuality: "high",
          });
          if (destroyed) return bm.close();
          bitmaps.push(bm);
        }
        isReady = true;
        onStatus?.("ready");
      } catch (e) {
        /* no turn: the live mascot simply keeps reading */
        onStatus?.(`failed:${e instanceof Error ? e.message : "error"}`);
      }
    })();
  };

  const clampDx = (dx: number) => Math.max(-1, Math.min(1, dx));
  return {
    load,
    ready: () => isReady,
    engaged: () => isEngaged,
    pointer: (dx, now) => {
      inside = true;
      returning = false;
      lastMove = now;
      // cursor right of him: facing right (frame 0); left of him: facing left (frame 44)
      target = TURN_FRONT - clampDx(dx) * TURN_FRONT;
    },
    pointerLeave: (now) => {
      if (inside) leftAt = now;
      inside = false;
    },
    engage: (now) => {
      if (!isReady || isEngaged || destroyed) return;
      isEngaged = true;
      returning = false;
      pos = ENGAGE_FRAME; // starts near his idle pose (three-quarters to the right), then follows the cursor
      vel = 0;
      shown = -1;
      lastNow = now;
      lastMove = now;
      draw(ENGAGE_FRAME);
      onShow(true);
    },
    release: () => {
      if (!isEngaged) return;
      isEngaged = false;
      returning = false;
      target = TURN_FRONT;
      onShow(false);
    },
    tick: (now) => {
      if (!isEngaged || destroyed) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      if (!returning && ((!inside && now - leftAt > LEAVE_RELEASE) || now - lastMove > STILL_RELEASE)) returning = true;
      const w = returning ? OMEGA_BACK : OMEGA;
      if (returning) target = ENGAGE_FRAME;
      const a = w * w * (target - pos) - 2 * w * vel;
      vel += a * dt;
      pos += vel * dt;
      draw(Math.round(Math.min(TURN_FRAMES - 1, Math.max(0, pos))));
      // arrived back at the phone pose (the frame closest to his idle): the live clip takes over
      if (returning && Math.abs(pos - ENGAGE_FRAME) < 0.6 && Math.abs(vel) < 2) {
        isEngaged = false;
        returning = false;
        onShow(false);
      }
    },
    destroy: () => {
      destroyed = true;
      abort.abort();
      bitmaps.forEach((b) => b.close());
      bitmaps.length = 0;
    },
  };
}
