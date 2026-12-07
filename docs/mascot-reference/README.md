# Fplaces red panda mascot: production notes

Last updated 2026-12-07. Timings: `components/heroMascotTiming.ts`; live mascot media:
`components/heroMascotHeadData.ts`. The mascot faces RIGHT (never mirror: the F logo and bag
side would flip).

> **Release cleanup (2026-12-07):** the local working material this file refers to (`analysis/`,
> `prototype/`, `source-clips/`, `poses/`, the reference PNGs and MP4s) was moved out of the repo to
> the local backup `fplace-backups/release-cleanup-2026-12-07/repo/docs/mascot-reference/` (same
> layout). The site never loaded any of it. Paths below such as `analysis/...` are relative to that
> backup.

## What the site ships (2026-12-07, final integration)

| File | Use | Size |
|---|---|---:|
| `public/video/mascot/mascot-entrance-v2.webm` | the entrance (VP9 alpha, 16.38 s at 1.25x; Chrome, Edge, Firefox) | 3.7 MB |
| `public/video/mascot/mascot-phone.mp4` / `-reverse.mp4` | live: reading (stacked-alpha H.264, P24-P95, forward / reversed) | 0.9 + 1.0 MB |
| `public/video/mascot/mascot-laugh-stacked.mp4` | live: likes (finger tap, 1.08 s) and laughs; loaded at the first laugh | 2.0 MB |
| `public/video/mascot/mascot-typing-stacked.mp4` | live: types and publishes (typing-clean, sharpened); loaded at the first post | 1.6 MB |
| `public/img/mascot/mascot-turn.{pack,json}` | live, mouse only: 45-frame whole-body turn (right profile, front, left profile) scrubbed by cursor x; see `TURN-SCRUB-SPEC.md` | 1.6 MB |
| `public/img/mascot/mascot-poster.webp` | the composed scene, reduced motion, every fallback | 43 KB |

Everything else (the idle / laugh / scroll / typing / tap WebM clips, originals, arrival, journey)
is no longer played and lives in `docs/mascot-reference/source-clips/` (git-ignored, local only;
backup in `fplace-backups/mascot-2026-12-07/cleanup`). The approved Mode E prototype (where the live
media was made) stays in `docs/mascot-reference/prototype/` (its frames are git-ignored).

### After the entrance: the live mascot (components/heroMascotLive.ts)
One canvas. Reading and laughing are stacked-alpha H.264 (colour on top, alpha below) composited by
WebGL; the cursor (mouse only) turns only his HEAD left / front / right (horizontal, hysteresis
0.32/0.22 of his frame width, 80 ms debounce) on the still, breathing idle body, with natural blinks
while he holds a look; back to the phone 1.5 s after the cursor leaves, or 9 s after it stops.
Head and video meet on the real frame P24 (no seam); the entrance's last frame equals P95, where the
live mascot starts. The laugh is never interrupted. Updates arrive on a reading clock (every 4 s
of reading, in a cycle: update; post = he types (teal typing indicator as his thumbs start),
publishes (his teal update as they stop), then straight into the laugh, liking the latest update
while others like his post; light-hearted update + like + laugh). Phones show the updates in a
compact column beside him (one or two, as many as fit), in the first screen. Touch screens never track and
never download the head packs.
Safeguards: the first composited frame (and the first after every clip switch) is checked for his
pixels before it is shown; direct texture upload, then a 2D staging canvas, then the poster. The
hidden helper videos sit in his frame box at full height with the stacked frame's proportions
(WebKit hands out no frames for a 2 px video, and letterboxed frames for another shape).
The reason of any fallback is on the stage as `data-fallback`.

### Entrance regression on localhost:3000 (fixed 2026-12-07)
Cause: the pre-paint safety nets (release the copy after 3 s, drop the mark after 6 s) counted
from navigation start and only stood down once the entrance video was already playing. Whenever
server render + hydration + GSAP chunk + first video frame took longer than 3 s (routine in
`next dev`, measured up to 9 s), the copy opened early and he started to the right of it: no walk
across the headline, no reveal behind him. Fix (lib/heroIntro.ts, HeroMascot.tsx): the controller
marks `data-hero-intro="claimed"` as soon as it mounts, so the safety nets stand down and its own
fallbacks apply; the copy limit counts from the HTML, 10 s in development.

### Refinements evaluated (2026-12-07, later; evidence in analysis/refinements-2026-12-07/)
- **Typing: typing-clean (sharpened) ships.** It starts on the idle frame that ends a reading pass
  (1.19 vs P95), and its last frame is the laugh's first frame (0.55), so typing -> publish -> laugh
  needs no cut. Sharpened per frame (unsharp, sigma 0.8) to the approved laugh clip's level (median
  Laplacian 330 -> 460; P frames ~590), first/last frames untouched. Encoded CRF 19 (39.1 dB vs
  CRF 16, 1.6 MB).
- **typing.mp4: not used.** The body matches the reading pose only for frames 0-7 (0.3 s; the
  thumbs do not type there); from frame 8 he rotates, walks and faces away, and the cheerful ending
  is still 28% off the pose (phone in one raised paw, strap moved).
- **typing_and_scrolling.mp4: not used.** Stable stance and good thumb typing (6-92), a swipe/scroll
  (96-110), one-finger reading with smiles and a blink (110-167), no single tap and no laugh. But it is
  front-facing: its first frames meet only P24 (3.2, vs 1.28 for the approved entrance hand-off and
  0.6 for a P step), and from frame 6 his upper body sways ~25 px over planted feet (shoes move
  <= 2.3 px) and never comes back within 8 of any reading frame: no clean exit without reversing or a
  crossfade.
- **turn-centre-left-v3.mp4: not used.** A stronger turn and a long natural hold, but the face is
  drawn differently from the hub head every arm starts from (smaller eyes, rounder head, wider
  muzzle): fitted difference 17.8 at the joint vs 6.0 for the shipped left arm, no mid-turn frame
  meets v2 (best 16.4), and the turned head leaves a gap at the right shoulder. The v2 left arm stays.

### Cursor regression fixed (2026-12-07, final; heroMascotLive.ts)
- Cause: the "cursor still for 9 s -> back to the phone" timer ran while he was busy typing or
  laughing, so a cursor resting on the headline had already timed out when he became free; he could
  go 30+ s without turning left. Now the timer counts only from the moment he is actually facing the
  cursor (`facingSince`).
- After typing, a waiting visitor wins over the laugh (he turns instead of laughing first), and a
  turn request mid-typing jumps to the mirrored frame of the palindromic typing clip (same pose,
  no cut) so he finishes sooner.
- Measured with a visible cursor at 1440x900, dev and production identical: left 1.3 s, centre
  0.8-0.9 s, right 0.5 s, left again 2.1 s; during typing ~1.7 s; during the laugh ~7.9 s (the laugh
  is never interrupted, by design). Head packs load (200), no errors. Recording:
  analysis/prod/cursor-prod/cursor-prod.mp4.
- Laugh wait shortened: a visitor who arrives mid-laugh used to wait up to ~10 s (whole laugh, then
  the return). The laugh still cannot be cut (no frame in it matches a reading pose), but while a
  visitor waits its browsing part plays at 2x, the laugh at 1.25x and the settle at 2.5x (the
  existing return rate). Worst case measured on dev: 5.2 s (was 10.3 s); events fire on the same
  frames.
- Cookie banner (desktop >= 1024 px): bottom-right, above the caption, never over the headline,
  copy, CTA or his face; 24vw wide from 1440 px so it also clears the pin.

### YES_YES_MORE_OF_THIS_8be08557.mp4 (evaluated 2026-12-07, release): not used
192 frames, 24 fps, 1280x720 green screen. Keyed and aligned with the same pipeline as v3: the body
is very steady (1.5-1.65% mismatch against the production reference pose in every frame, v3 3.5%),
and the face is drawn like the hub head. Source frames:
- 0-18 front, looking at the viewer (joins the hub head at 8.7; shipped left arm 6.05)
- 24 squint · 30-132 turned to screen-right and held (squint ~66-78)
- 134-142 blink while the head comes back · 144 centre
- 146-160 turn to screen-left · 160-191 left hold to the end (no blink in the hold)
Rejected for the left turn: the footage reaches the left only via the right turn and a different
centre pose. Every possible entry into the left section (136-148) is 30-41 from the hub head the
turn must start from (shipped arm 6.05; v3 was rejected at 17.8), a visible jump of the whole head.
The right turn (0 -> 30-48) is also no better than the shipped right arm at the joint (8.7). The
shipped arms stay. Evidence: analysis/yes-yes/ (compare-left.png, heads-a.png) in the backup.

### Mascot_head_turns_left_90e19c5d.mp4 (evaluated 2026-12-07, release): not used
96 frames, 24 fps, 1280x720 green screen; was placed in public/video/mascot (would have shipped),
moved to the backup's poses/ folder. Source frames: 0-18 front (joins the hub at 7.5) · 21-24 blink
as the turn to screen-right starts · 27-42 right (his body sinks and shifts: body mismatch up to 16%
at 42) · 45 blink · 48 neutral centre crossing · 51-60 turn to screen-left · 63-95 left hold.
The centre-to-left part (48-63) would be the left arm, but the centre crossing is 31-41 from the
hub head every turn starts from (44-52 measured; shipped left arm 6.05): the head is tilted and
lower because the body has not recovered from the right turn. Sharpness of the left hold 9.2-9.5
vs shipped 8.9-9.0 (mean |Laplacian| in the head, ~4%, not visible). Same verdict as YES_YES: a
clean centre-to-left needs a hub -> centre -> left path (new architecture). The shipped arm stays.
Evidence: analysis/head-turns-left/ (compare-3.png, heads-every3.png) in the backup.

## History: the earlier clip-based program (2026-12-06)

| File | Use | Length | Size |
|---|---|---:|---:|
| `mascot-entrance-v2.webm` | **APPROVED** the entrance (derivative, see below) | 16.38 s | 3.8 MB |
| `mascot-idle-clean.webm` | was the reading clip and the cursor glance (replaced by the live mascot) | 4.00 s | 0.8 MB |
| `mascot-scroll-laugh-v2-clean.webm` | was the "laugh" clip (its frames are now mascot-laugh-stacked.mp4) | 6.58 s | 1.2 MB |
| `mascot-scroll-laugh-clean.webm` | REJECTED, not played: phone and paws smear while scrolling | 5.21 s | 1.0 MB |
| `mascot-typing-clean.webm` | REJECTED, not played: softest footage; plays backwards (re-types after publishing) | 6.71 s | 1.3 MB |
| `mascot-tap-clean.webm` | REJECTED, not played: plays backwards; whole body turns front for ~7 s | 9.13 s | 1.7 MB |
| `mascot-arrival-clean.webm` | source of the entrance's arrival (not loaded by the site) | 7.83 s | 1.2 MB |
| originals: `mascot-idle/-typing/-tap/-scroll-laugh/-scroll-laugh-v2/-arrival.webm`, `mascot-journey.webm`, `mascot-journey-edit.webm`, `mascot-entrance.webm` (v1) | kept untouched, not loaded | | |

The sections below describe that footage and the entrance, which is unchanged.

## Final visual acceptance (2026-12-06)
Complaint: during autonomous playback he alternates between sharp and soft; paws, phone, face,
hoodie and tail look inconsistent. Diagnosis, measured (review folder
`fplace-review-2026-12-06-final/`):
- **Not the browser.** Paused frames captured 1:1 in Chrome match the ffmpeg decode of the same
  frame inside his silhouette (detail ratio 0.997, mean luma difference 1.25/255); pixel snapping
  changes nothing; no CSS filter, zoom or scaling transform; Chrome's own decode (canvas) equals
  ffmpeg's. Production (:3202) and dev (:3000) serve byte-identical files to the disk.
- **Mostly the source footage.** Detail per frame (mean |Laplacian| inside the silhouette) against
  the sharpest neutral frame (idle frame 0 = 100%): every clip opens on that pristine still, drops
  to 51-68% within 0.25 s, then runs at ~65-90% with dips during fast moves. Our processing costs
  3-4% (typing 6%).
- Standard applied: no sustained run below ~60%, no malformed paws / phone / face at displayed size,
  forward playback only, no pose flips. Result in the asset table above. Behaviours kept: reading,
  smiling, looking at the visitor (idle), browsing, liking with a real finger tap, laughing
  (laugh). Removed: typing and publishing (no approved footage shows them).
- Not fixable without new art: the brief sharp-to-soft settle at each clip start (starting later
  is a pose jump), and walking motion blur in the entrance.

## Directional cursor tracking: decision
Not achievable cleanly with the current assets. The footage contains only two head directions at
rest (down at the phone, three-quarter; front at the camera), each with its own body pose, so no
clip can supply left / right / up / down with a still body. A layered head would need image areas
the flattened video never shows (neck and hood behind the head, eye whites behind the irises), so
they would have to be invented; a 2D warp of the face distorts it. The glance at the visitor
remains the fallback. Needed for genuine tracking (one of):
1. **2D rig (recommended): Rive** (or Spine / Live2D) built from a layered illustration of this
   character in the idle pose, >= 1200x1440, transparent, same lighting and style: separate layers
   for tail, legs and shoes, trousers, torso/hoodie with the neck and collar fully painted under
   the head, bag and strap, each arm and paw (front thumb separate), phone, head base, each ear,
   muzzle, nose, mouth shapes (smile, open smile, laugh), eye whites, irises with pupils (larger
   than the opening), highlights, upper and lower lids, brows, whiskers. Rig: neck pivot under the
   chin, head turn X -30..+30 deg and Y -20..+20 deg keyforms, eye-look parameter, blink, breathing.
   Runtime ~150 KB (new dependency: needs approval).
2. 3D: a rigged GLB (head, neck and eye bones, smile blend shapes) with three.js; heavier, and the
   fur look is hard to match to the existing footage.

## Ghosting: root cause and repair
Every source clip was joined to the shared idle pose with a baked 7-8 frame crossfade/morph. Where
his tail sits differently in the two poses, both tails show at once (a pale doubled tail). Found per
frame (count of half-transparent pixels) and by eye on the hero orange. The "-clean" derivatives
replace the blended frames with motion-compensated in-betweens (ffmpeg minterpolate mci, colour and
alpha interpolated separately, then recombined): idle 89-94 · scroll 69-74, 118-123 · tap 1-11,
182-188 · laugh-v2 150-156 · arrival 180-186 · typing 7-9, 148-154. Ghost peaks fell from ~835 to
~600-636 half-transparent pixels (the clean-frame level); every handoff measures 1.6-4.1 against an
ordinary frame step of 10-15. Typing 96-107 could not be repaired (the tail swings out from behind
him) and has no clean cut (best 89 vs 8-15), so `mascot-typing-clean.webm` plays 0-3.33 s forward
then backwards to its first frame (= the idle pose): no blend, no cut. The front end never
crossfades: exactly one layer is visible, swapped on the next clip's first presented frame.

## Quality pass (2026-12-06): dark rim, green spill, tap turn-back
Found by measuring every decoded frame (mean brightness and hue of the semi-transparent edge
pixels) and checked at 1:1 on #E07A33. Before/after stills: the review folder's before-after/.
- **Dark outline (ears, head, tail) at the start and end of every clip.** Cause: the in-betweens
  of the repair above were written with *premultiplied* colour (ffmpeg's `unpremultiply=inplace`
  is silently skipped on packed rgba), so each soft edge pixel was darkened by its own alpha: edge
  brightness ~87 vs 140-170 in every real frame. Fix: colour divided by alpha in those frames
  (detected automatically: edge brightness < 120), plus a soft alpha floor (0.3) that removes the
  faint motion-interpolation smudge where the tail used to be.
- **Yellow-green fringe on every frame.** Cause: chroma-key spill in the source footage (edge pixels
  R~G while the fur is R>>G; 7-9% of edge pixels yellow-green). Fix: in a 4 px edge band each pixel
  takes the hue of the solid pixels just inside it and keeps its own brightness and alpha (the fur
  wisps stay soft). Now 0.1-3.4%. Poster regenerated the same way.
- **Smeared, doubled phone and paws as he turns back from the camera (tap 168-180).** Cause: the
  source clip's own generated morph back to the side pose (not our processing). Fix: the tap clip
  plays 0-109 (finger on the screen; least motion there, 5.4) and then its own clean turn-in
  backwards to frame 0: tap, lift, lower, turn back. 219 frames, ends exactly on idle frame 0. The
  best real seam would have been a jump of 39 (ordinary step 5-20), so no cut is used.
- Every untouched frame is re-encoded from the ORIGINAL source (same index), not from the earlier
  derivative; frame counts and all event times are unchanged (tap: like at 4.45 s, duration 9.125).
  Script and backups of the previous files: session scratchpad `fixclips.js`, `decon.js`.
- Tests: `mascot footage` (browser-decoded seam frames + every 12th frame: edge brightness > 120,
  spill < 5%; tap ends on its first pose).

## The entrance (mascot-entrance-v2.webm, plays at 1.25x)
journey-edit 0.29-7.33 s (4 px left) + 9.42-10.83 s (12 px left) + mascot-arrival-clean.webm.
Mid-walk cut 33.1 (inside ordinary walking steps 22-46, invisible). Walk -> arrival cut 57.5 vs
12-28 around it: a small settle of feet and tail as he stops; the footage has no closer pose.

Video seconds (on screen divide by 1.25): walks in 0-3.25 · phone out 3.11-3.71 · checks
directions 3.71-5.31 (AR route at 4.0) · walks the route 5.31-8.11 · slows 8.11-8.54 · arrival 8.54
(pin) · looks up 9.84-11.44 · fist pump 11.54-12.84 ("You've arrived") · back to phone · 16.375
idle pose. On screen: arrival at 6.8 s, the social program from 13.1 s after he starts.

### Desktop choreography (measured 2026-12-06, production build)
- He starts partly beyond the left screen edge and walks in: the footage's natural ground speed is
  0.35 frame widths per video second (planted foot measured in both walks; standing measures 0.045,
  the noise floor), so the first walk covers about 1.0 frame width (START.desktopWalk1, ~88% of
  natural speed after the adaptive stop below). Total travel: 1440x900 666 px, 1920x1080 743,
  1366 524, 1280x800 530, 1280x680 506, 1024 450.
- Adaptive stop: where he stands to check directions (C1) is pushed right just far enough that
  his back clears every headline line and Get started (from the silhouette rows of the stand);
  the start moves left with it, so the first walk keeps its length.
- He is drawn IN FRONT of the copy (stage z-index 3 on desktop; it takes no pointer events).
- The copy is revealed spatially, never by a timer: per item (eyebrow, each headline line,
  paragraph, Get started) a clip-path polygon with ONE vertical edge per line of text (never a
  step through letters), up to his measured trailing edge at that line's height (alpha silhouette,
  60 bands x 66 times, `heroMascotProfile.ts`, the min over +-0.2 s, of both the timeline time and
  the presented video frame) minus max(18 px, 5% of the frame width). No rise or fade: the text
  sits in its final place and is only uncovered. What is still covered when he reaches his final
  spot opens then. Keyboard focus opens all of it.
- Measured on the production build (1440x900): the walk starts 0.4-1.4 s from navigation (the
  entrance download starts during HTML parsing, EARLY_ENTRANCE_SCRIPT); eyebrow, headline and Get
  started complete ~2.3-2.5 s after he starts (~2.7-3.9 s from navigation); the paragraph's right
  end is under his tail while he reads directions and completes as he walks the route (5-6.9 s
  after he starts).
- Phone and tablet: copy above the stage, visible at once (no crossing); bubbles area 19em tall so
  the third card stays clear of his shoes.
- Late start (scripts 3 s late): the pre-paint script releases the copy (data-hero-copy) and he
  starts just right of it instead of crossing it. Reduced motion, Safari/iOS, video failure, start
  timeout: copy visible at once (poster scene).

### Why walk 2 still slides a little
The second walk ("walks the route, texting") is 3.2 s of footage, but only ~70-150 px of room
remain between his stand (pushed clear of the headline) and his final spot, so it runs at ~15-27%
of the natural speed. No clean
trim exists inside it (best pose match 82 vs ordinary steps 35-45; standing trims 44+ vs near-static
frames). Fix needs footage: a 1.0-1.3 s "set off, a few steps, stop" route walk that starts on the
phone-check pose and ends on the arrival clip's first pose (same scale, camera, foot line).

## Cursor attention (desktop, mouse only, after the entrance)
Genuine head movement from the footage: in the idle clip he lifts his head from the phone, looks out
at the visitor and smiles (0.5-1.75 s), then returns to the phone; the scroll clip opens with the
same look (its first 0.46 s are the same footage). When the cursor lingers near his head (enter
within 0.55, leave beyond 0.75 of his height from the head; 0.3 s dwell):
- if that look is already under way (idle < 1.2 s) it counts at once;
- otherwise the next clip boundary plays the idle clip, whose head lift starts within 0.1 s.
No frame inside any clip matches the idle pose (measured against idle frames 0-11: only clip starts
and ends do), so switching earlier would be a visible cut. The stage carries data-react="glance"
while it shows, then the autonomous program continues. One glance per approach, 6 s cooldown (from
the start of the last glance); a scroll or resize forgets the pointer (stale position); never
mid-like or mid-laugh; off for touch, reduced motion, off-screen and hidden tabs.
Latency therefore depends on what he is doing: immediate in the idle look, up to the rest of the
current clip otherwise (idle 4.0 s, laugh 6.6 s). See "Directional cursor tracking: decision".

## Social clips (approved only)
Both start on idle frame 0 and end on idle's last frame; both play forward only:
- idle: looks up at the visitor 0.5-1.75, back to the phone and reads from 2.0 (updates arrive then)
- laugh (v2): browses, **finger on the screen 1.0-1.17** (like at 1.08), **laughs 2.75-5.1**, back by 5.25

## Architecture (components/HeroMascot.tsx)
One controller. ENTRANCE: one GSAP timeline in entrance-video seconds, driven by the video clock
(requestVideoFrameCallback). SOCIAL: a clip player running two alternating cycles
(A: idle [light-hearted update] > laugh [likes it with his tap, laughs]; B: idle [update] > idle
[update]), plus the cursor glance. No typing indicator and no new posts of his.
Events fire once from the playing clip's clock; clips swap on the next clip's first presented frame;
everything pauses off screen and in hidden tabs. Community bubbles: one ordered DOM stack with
relative times. Modes: static (reduced motion), timer (no VP9 alpha / failure / slow start), repeat
(in-app navigation back), cinematic (every full load).

## Flow lessons
- Flow outputs 16:9. Square start frames get zoomed and cropped: supply 16:9 frames with the character at ~80% of the height.
- Use one model for all clips; key each clip separately (greens differ).
- Don't mention on-screen text, UI or "pop-ups" in prompts.
- Never crossfade joins between takes (double images). Start and end every clip on the shared idle frame.

## Not done / known
- Walk 2 slides (see above); the walk -> arrival settle (57.5) remains.
- The paragraph finishes as he sets off on the route: clearing it during the stand would move his
  stand ~130 px right, which at 1440 hits the 0.2 frame-width minimum route walk (more sliding),
  and still leaves part of it covered.
- (Superseded 2026-12-07) Directional head tracking now exists: Mode E head sprites from the
  turn-centre-left/right-v2 footage (see "After the entrance" above); horizontal only by scope.
- The left look is milder than the right; blinks while holding a look are timer-based.
- Each clip start shows the pristine source still for ~3 frames before the footage settles to its
  own (softer) level; walking in the entrance carries motion blur.
- Safari and iOS: no entrance (VP9 alpha only); they start on the poster and the live mascot
  (H.264) takes over. Verified in Playwright WebKit (desktop and iPhone emulation), not yet on a
  real Apple device.
- A faint pale fringe on the tail fur edge comes from the source matting.
- 720p source: upscale in Flow if the mascot looks soft on large screens.
