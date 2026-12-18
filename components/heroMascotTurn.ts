/**
 * Cursor follow (mouse only): after the entrance, while he reads, his WHOLE BODY follows the cursor when it is
 * to his left (the headline side): from his own idle pose, through the front, to a three-quarter left view,
 * with the phone in both paws the whole way (one continuous Flow take, keyed, aligned to the idle's height and
 * foot line, 45 transparent frames). Frame 10 (HOME) is his idle pose (the first frames blend into the take), so the
 * swap from the live canvas is a handover, not a jump. When the cursor stops, leaves or comes back over him,
 * he eases back to frame 0 and the live clips take over again. He is never mirrored.
 *
 * Its own canvas, a sibling of the live canvas: exactly one of the two is visible (instant swap, no fade).
 * The controller owns the clock (tick from its animation loop).
 */
const PACK = "/img/mascot/mascot-turn.pack";
const META = "/img/mascot/mascot-turn.json";

export const TURN_FRAMES = 45;
const LAST = TURN_FRAMES - 1;
const HOME = 10; // his exact idle pose in the pack (0 is the full right profile)
const OMEGA_FOLLOW = 16; // following the cursor: settles in about 0.15 s
const OMEGA_BACK = 7; // easing back to the phone: slower and softer
const STILL_RETURN = 1500; // cursor resting this long: back to the phone
const LEAVE_RETURN = 300; // cursor gone this long: back to the phone

type Meta = { frames: number; width: number; height: number; offsets: number[] };

export type TurnMascot = {
  /** start downloading and decoding (call once, after the entrance, mouse only) */
  load: () => void;
  ready: () => boolean;
  engaged: () => boolean;
  /** how far the cursor is to his left: 0 (over him or to his right) .. 1 (as far left as he turns) */
  pointer: (d: number, now: number) => void;
  /** the cursor is away from his side */
  leave: (now: number) => void;
  /** take over from the live canvas at his idle pose */
  engage: (now: number) => void;
  /** ease back to the phone now (a gesture is due) */
  returnNow: () => void;
  /** back to the live canvas at once (fallback, reduced motion) */
  reset: () => void;
  tick: (now: number) => void;
  destroy: () => void;
};

export function createTurnMascot(opts: {
  canvas: HTMLCanvasElement;
  /** the swap: true = show this canvas (and hide the live one), false = the reverse */
  onShow: (on: boolean) => void;
  /** load / interaction status for DevTools (data-turn on the stage) */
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
  let homing = false; // easing back to frame 0
  let pos = HOME;
  let vel = 0;
  let target = HOME;
  let shown = -1;
  let lastNow = 0;
  let lastMove = 0;
  let leftAt = 0;
  let inside = true;

  const draw = (k: number) => {
    const bm = bitmaps[k];
    if (!ctx || !bm || k === shown) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bm, 0, 0, canvas.width, canvas.height);
    shown = k;
  };
  const stop = () => {
    isEngaged = false;
    homing = false;
    target = HOME;
    vel = 0;
    onShow(false);
  };

  return {
    load: () => {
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
          if (meta.frames !== TURN_FRAMES || buf.byteLength < off[off.length - 1]) return onStatus?.("failed:pack and json do not match");
          canvas.width = meta.width;
          canvas.height = meta.height;
          for (let i = 0; i < meta.frames; i += 1) {
            const bm = await createImageBitmap(new Blob([buf.slice(off[i], off[i + 1])], { type: "image/webp" }));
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
    },
    ready: () => isReady,
    engaged: () => isEngaged,
    pointer: (d, now) => {
      inside = true;
      lastMove = now;
      target = HOME + Math.max(0, Math.min(1, d)) * (LAST - HOME);
      if (d > 0.02) homing = false;
    },
    leave: (now) => {
      if (inside) leftAt = now;
      inside = false;
    },
    engage: (now) => {
      if (!isReady || isEngaged || destroyed) return;
      isEngaged = true;
      homing = false;
      pos = HOME;
      vel = 0;
      shown = -1;
      lastNow = now;
      lastMove = now;
      draw(HOME);
      onShow(true);
    },
    returnNow: () => {
      if (isEngaged) homing = true;
    },
    reset: () => {
      if (isEngaged) stop();
    },
    tick: (now) => {
      if (!isEngaged || destroyed) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      if (!homing && ((!inside && now - leftAt > LEAVE_RETURN) || now - lastMove > STILL_RETURN)) homing = true;
      const goingHome = homing || target === HOME;
      const goal = homing ? HOME : target;
      const w = goingHome ? OMEGA_BACK : OMEGA_FOLLOW;
      vel += (w * w * (goal - pos) - 2 * w * vel) * dt;
      pos += vel * dt;
      draw(Math.round(Math.min(LAST, Math.max(0, pos))));
      // home again: the live canvas takes over at his idle pose
      if (goingHome && Math.abs(pos - HOME) < 0.45 && Math.abs(vel) < 2) stop();
    },
    destroy: () => {
      destroyed = true;
      abort.abort();
      bitmaps.forEach((b) => b.close());
      bitmaps.length = 0;
    },
  };
}
