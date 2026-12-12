/**
 * Cursor lean (mouse only): after the entrance he keeps reading his phone and leans a few degrees towards the
 * cursor, pivoting on his feet, with a soft spring. It is a transform on the live canvas, so there is no second
 * picture to swap to: no pose jump, no ghost, no change in height. It eases back to upright when the cursor
 * leaves his side or the pointer is gone.
 */
const OMEGA = 12; // critically damped spring: settles in about 0.2 s
const OMEGA_BACK = 5; // the way back upright is slower and softer
const HOLD_MS = 900; // the cursor rests this long: he gently returns to his position
const MAX_DEG = 3.6; // lean at the full distance
const MAX_SHIFT = 1.4; // sideways drift, percent of the frame width

export type Lean = {
  /** cursor relative to him: -1 (far left) .. 1 (far right) */
  pointer: (dx: number, now: number) => void;
  /** the cursor is away from his side: ease back upright */
  leave: () => void;
  tick: (now: number) => void;
  /** upright at once (fallback, reduced motion) */
  reset: () => void;
};

export function createLean(el: HTMLElement): Lean {
  let target = 0;
  let pos = 0;
  let vel = 0;
  let last = 0;
  let moved = 0;
  let applied = false;

  const apply = () => {
    if (Math.abs(pos) < 0.002 && Math.abs(vel) < 0.01 && target === 0) {
      if (applied) {
        el.style.transform = "";
        el.style.transformOrigin = "";
        applied = false;
      }
      pos = 0;
      vel = 0;
      return;
    }
    applied = true;
    el.style.transformOrigin = "52% 96%";
    el.style.transform = `translate3d(${(pos * MAX_SHIFT).toFixed(3)}%, 0, 0) rotate(${(pos * MAX_DEG).toFixed(3)}deg)`;
  };

  return {
    pointer: (dx, now) => {
      target = Math.max(-1, Math.min(1, dx));
      moved = now;
    },
    leave: () => {
      target = 0;
    },
    tick: (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (target !== 0 && now - moved > HOLD_MS) target = 0; // the cursor has stopped: back to his position
      if (target === 0 && pos === 0 && vel === 0) return;
      const w = target === 0 ? OMEGA_BACK : OMEGA;
      vel += (w * w * (target - pos) - 2 * w * vel) * dt;
      pos += vel * dt;
      apply();
    },
    reset: () => {
      target = 0;
      pos = 0;
      vel = 0;
      apply();
    },
  };
}
