/**
 * Red panda mascot hero: media, measured framing and the ONE set of timing constants.
 * Every value was measured from the footage (alpha per frame, motion energy in legs / paws / face,
 * frame-difference matching against ordinary frame steps, contact sheets on the hero orange).
 * Originals are never overwritten; derivatives are named for what they are.
 *
 * VISUAL ACCEPTANCE (2026-12-06, final): every clip measured per frame against the sharpest neutral
 * frame (idle frame 0 = 100%: mean |Laplacian| inside his solid silhouette, body and head) and
 * inspected at displayed size on the hero orange. The browser shows the decoded frames faithfully
 * (1:1 capture vs ffmpeg decode inside the silhouette: detail ratio 0.997), so softness is in the
 * footage itself. Clips that play in the page:
 *   APPROVED  entrance-v2 (forward; walking motion blur only), idle-clean (forward, median 87%),
 *             scroll-laugh-v2-clean = "laugh" (forward, median ~80%; finger tap 1.0-1.17 s)
 *   REJECTED  (files kept, not played; tests still check the files)
 *     tap-clean     plays backwards from frame 109 (unnatural reversed movement), and his whole body,
 *                   tail and feet turn to face the camera for ~7 of 9 s (front / three-quarter flips)
 *     typing-clean  the softest footage (median ~67%, repeated dips to 52-57%); plays backwards from
 *                   3.33 s, so he visibly types again after publishing
 *     scroll-laugh-clean  phone and paws smear while he scrolls (frames 65-78, 44-58%), plus 27-35
 * Every clip opens on the pristine source still (100%) and settles to the footage's own level
 * within ~0.25 s; starting later is a pose jump (frame 2 already differs more than an ordinary
 * frame step), so fewer clip changes is the only clean way to show that less often.
 *
 * GHOSTING (2026-12-05): every source clip was joined to the shared idle pose with a baked
 * crossfade / morph. Where his tail sits differently in the two poses, both tails showed at once
 * (a pale doubled tail). Found per frame (half-transparent pixel count) and by eye on the hero
 * orange, then repaired in the "-clean" derivatives by replacing the blended frames with
 * motion-compensated in-betweens (ffmpeg minterpolate mci, colour and alpha interpolated
 * separately) between the clean frames on either side:
 *   idle 89-94 · scroll 69-74, 118-123 · tap 1-11, 182-188 · laugh-v2 150-156 · arrival 180-186
 *   typing 7-9, 148-154; typing 96-107 could not be repaired (the tail swings out from behind him,
 *   which interpolation cannot invent) and no clean cut exists (best 89 vs 8-15), so the clean
 *   typing clip plays 0-3.33 s forward and then backwards to its first frame (= the idle pose):
 *   no blend, no cut; reversed thumb typing still reads as typing.
 *
 * QUALITY PASS (2026-12-06), measured per frame and checked on the hero orange at 1:1:
 *   - DARK RIM: those in-betweens were written with premultiplied colour (ffmpeg's
 *     unpremultiply=inplace did nothing on packed rgba), so every soft edge was darkened by its
 *     alpha: edge brightness ~88 against 141-170 in real frames, a dark outline round the ears,
 *     head and tail at the start and end of every clip. Repaired: colour divided by alpha, plus a
 *     soft alpha floor (0.3) that removes the faint smudge of the old tail position.
 *   - GREEN SPILL: the source key left a yellow-green fringe on every frame (edge pixels R~G where
 *     the fur is R>>G). Every frame's edge band (4 px) now takes its hue from the solid pixels just
 *     inside and keeps its own brightness and alpha (fur wisps stay soft). Poster too.
 *   - TAP TURN-BACK: the source's own turn back to the side (frames ~168-180) smears and doubles
 *     the phone and paws. The tap clip now plays 0-109 (finger on the screen) and then its clean
 *     turn-in backwards to frame 0: tap, lift, lower, turn back. 219 frames, ends on idle frame 0.
 *   All other frames come from the original sources (same index); frame counts are unchanged.
 *
 * ENTRANCE = mascot-entrance-v2.webm (16.375 s, 393 frames, 3.3 MB):
 *   journey-edit 0.29-7.33 s (4 px left) + 9.42-10.83 s (12 px left) + mascot-arrival-clean.webm.
 *   - mid-walk cut (frame 169->170): 33.1, inside ordinary walking steps (22-46): invisible
 *   - walk -> arrival cut (frame 204->205): 57.5 vs 12-28 around it: a small settle of the feet and
 *     tail as he stops; the footage has no closer pose (best match 58). The one remaining edit.
 * Entrance seconds (it plays at 1.25x; on screen divide by 1.25):
 *   0.00-3.25  walks in from the left, looking around (crosses the copy)
 *   3.11-3.71  takes the phone out          3.71-5.31 checks directions (AR route at 4.0)
 *   5.31-8.11  walks the route, texting     8.11-8.54 slows to a stop
 *   8.54       arrival (pin)                9.84-11.44 looks up
 *   11.54-12.84 fist pump ("You've arrived") 13.04-13.79 back to the phone · 16.375 end = idle pose
 *
 * Social clips (each starts on idle frame 0; scroll / tap / laugh / idle end on idle's last frame,
 * typing on idle frame 0; every handoff measures 1.6-4.1, below an ordinary frame step of 10-15):
 *   scroll  5.21 s  smile 0.3-1.0, thumb swipe 1.13-1.5, scrolling 2.75-3.5
 *   typing  6.71 s  thumbs typing 0.4-2.75, a clear tap 2.88-3.13, reads, then back (reversed)
 *   tap     9.13 s  turns to the camera, finger lifts 4.08 and lands 4.40-4.54, then the same
 *                   motion backwards (finger lifts off, paw lowers, turns back); ends on idle frame 0
 *   laugh   6.58 s  (scroll-laugh-v2) browses 0-2.6, laughs 2.75-5.1, back by 5.25
 *   idle    4.00 s  reads, glances up
 * Scale and foot line match in every clip (soles 0.956-0.961, head 0.017-0.050 of the frame).
 */
/**
 * What the site ships (2026-12-07). After the entrance the mascot is the live canvas
 * (heroMascotLive.ts; its media: heroMascotHeadData.ts). The idle / laugh / scroll / typing / tap
 * WebM clips and the originals are no longer played and moved out of public/ to
 * the local backup (fplace-backups/release-cleanup-2026-12-07/repo/docs/mascot-reference/source-clips); the timings below still describe that footage,
 * which the live phone, laugh and typing videos are made from (same frames, same clock).
 * TYPING (2026-12-07, later): typing-clean is now played (mascot-typing-stacked.mp4), sharpened per
 * frame to the laugh clip's level (median 330 -> 460), because it is the only typing footage that
 * starts and ends on the reading pose (joins 1.19 / 0.55 / 1.30). Its reversed second half reads as
 * more typing; the update is published when his thumbs stop (6.25 s), not at the mid-clip tap.
 * Rejected for joins: typing.mp4 (his body turns away from 0.3 s and never returns) and
 * typing_and_scrolling.mp4 (front-facing; his upper body sways ~25 px from frame 6 and never
 * returns within 8 of any reading frame; best entry 3.2 at P24 vs 1.28 for the approved hand-off).
 */
export const MASCOT_MEDIA = {
  entrance: "/video/mascot/mascot-entrance-v2.webm", // 16.375 s, 3.8 MB
  poster: "/img/mascot/mascot-poster.webp", // transparent still = idle frame 0
} as const;

/** The entrance plays 25% faster: brisk, and the walk still reads naturally at this pace. */
export const ENTRANCE_RATE = 1.25;

/** Entrance timeline (entrance-video seconds; on screen they arrive 1.25x sooner). */
export const PHASE = {
  walk1Slow: 2.85, // the first walk eases into its stop
  walk1End: 3.25,
  phoneOut: 3.11,
  standEnd: 5.31, // he sets off along the route
  slowDown: 8.11,
  arrival: 8.54, // feet together: destination reached
  fistPump: 11.54, // arrival confirmation lands with the gesture
  arrivedHide: 13.9,
  end: 16.375,

  // navigation: the route appears while he reads directions on his phone, before he walks
  arrows: 4.0,
  arrowsStagger: 0.1,
  // community updates arrive while he walks and texts, and once he is back on his phone
  journeyUpdates: [6.0, 7.4, 14.1],
  arrange: 8.6, // the floating updates settle beside him as he stops
  caption: 8.7, // the typewriter starts as he arrives
} as const;

/**
 * Desktop copy safety net: if the page has not taken over by this time after navigation (slow or
 * failed JavaScript), the pre-paint script releases the copy; the mascot then starts to the right of
 * it. On a normal load the copy is uncovered only by his walk (spatial, no timer).
 */
export const COPY_BY_MS = 3000;

/** Social clip actions (clip seconds, played at normal speed). */
export const CLIP = {
  idle: { reads: 2.0, duration: 4.0 }, // looks up 0.5-1.75, back on the phone (reading) by 2.0
  scroll: { swipe: 1.25, scrolling: 3.1, duration: 5.21 },
  typing: { typingStart: 1.5, publish: 4.75, settled: 6.7, duration: 8.75 },
  tap: { tap: 4.45, duration: 9.125 },
  laugh: { like: 4.2, laugh: 4.75, duration: 8.75 }, // scrolls 1-3 s, finger on the screen ~4.1-4.3 s, laughs 4.75-6.9 s
} as const;

/** Where he is inside the 600x720 frame (fractions of frame width / height). */
export const FRAMING = {
  idleSoles: 0.961,
  idleHeight: 0.928, // visible body height (head 0.033 to soles 0.961)
  idleLeft: 0.16,
  phoneRight: 0.88, // nothing may cover him right of this (face, paws, phone)
  frontFoot: 0.83,
  finalCentre: 0.558,
  /**
   * Body centre per entrance time while he WALKS, smoothed (the raw centre wobbles with each stride
   * and tail swing, which must not move him); standing keeps the value he stopped with.
   */
  centre: [
    [0, 0.515],
    [3.25, 0.495],
    [5.31, 0.495],
    [6.5, 0.51],
    [7.5, 0.538],
    [8.54, 0.558],
    [16.375, 0.558],
  ] as ReadonlyArray<readonly [number, number]>,
  /** union bounding box over every entrance frame (alpha > 15%) */
  silhouette: { minX: 0.027, maxX: 0.927, minY: 0.017, maxY: 0.967 },
} as const;

/** Body centre inside the frame at entrance time t (linear between the samples). */
export function centreAt(t: number) {
  const pts = FRAMING.centre;
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i += 1) {
    const [t1, c1] = pts[i];
    const [t0, c0] = pts[i - 1];
    if (t <= t1) return c0 + ((c1 - c0) * (t - t0)) / (t1 - t0);
  }
  return pts[pts.length - 1][1];
}

/**
 * Entrance start. Desktop: his tail at 4% of the hero width, over the (still hidden) copy; he walks
 * across it and reveals it. Tablets and phones (copy above the stage, shown at once): he walks in
 * from the screen edge, mostly visible, and is fully inside by the time he stops.
 */
export const START = {
  desktopTail: 0.04, // fraction of the hero width (sets where the first walk ends, see desktopWalk1)
  /**
   * desktop first walk, in frame widths: the footage's natural ground speed is 0.35 frame widths per
   * video second (planted foot measured over 0-3.25 s and 5.31-8.11 s), so 3.25 s of walking with
   * the ease into the stop covers ~1.0; he starts partly beyond the left screen edge and walks in
   */
  desktopWalk1: 1.0,
  narrowFrameLeft: -0.35, // fraction of frame width
  edgeMargin: 8,
} as const;

/** Share of his travel covered in the first walk (3.25 s of the 6.05 s of walking). */
export const FIRST_STRETCH_SHARE = 0.56;
