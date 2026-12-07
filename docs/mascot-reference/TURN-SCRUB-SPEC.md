# Cursor body-turn scrub (mascot) - handover spec

Assets (new, nothing existing was changed):
- `public/img/mascot/mascot-turn.pack`  45 WebP frames (alpha) concatenated, 660x596 each, 1.6 MB
- `public/img/mascot/mascot-turn.json`  offsets (`offsets[i]..offsets[i+1]` = frame i), anchors, scale

Frame order: index 0 = facing screen-right (full right profile), index 22 = front, index 44 = facing screen-left
(full left profile). One continuous sweep from one Flow take; every second frame is a motion-compensated
in-between (no cross-fades, no double mascot). Edge colour was despilled (no green rim). Never mirror him.

## Placement (so he stands exactly where the idle stands)
The frames are native size (720p source); the idle frame space is 600x720 (idle foot line y=692, idle torso x=304.1,
idle height 667 px). Draw each frame at scale 1.1805 with its anchor (json `anchorInCrop`: footY 584, torsoX 325.9)
placed on the idle's (torso x 304.1, foot y 692). The drawn frame is therefore ~779 px wide and overhangs the 600 px
idle frame (about 81 px on the left, 98 px on the right: the tail tip in the profiles). The stage / canvas must not
clip it. Check against `FRAMING.silhouette` in heroMascotTiming.ts (the right/left tail tips are the widest part).

## Scrub rule (tested)
- Mouse only (touch screens keep the idle, as today). Cursor x as a fraction of the HERO width: target = (1 - x) * 44.
  Cursor on the right = profile facing right (index 0), cursor on the left = facing left (index 44), middle = front.
- Critically damped spring on the frame position (omega 22 /s, about 0.12 s settle); draw `round(pos)`, instant swap,
  never an opacity cross-fade between frames. Decode all frames first (`createImageBitmap`) and keep them as bitmaps.
- Tested headless: a slow sweep advances 2-3 frames per step with no stalls; a fast flick across the screen jumps at
  most 6 frames per rendered frame. A live-feel check by a person is still needed.

## Hand-off with the idle (decide and A/B this)
The scrub's front frame (index 22) is NOT the idle pose (different hands/head/tail, fitted difference about 12-15 against
ordinary steps of 2-5), so swapping idle <-> scrub is a visible pose change. Recommended: swap to the scrub only while the
cursor is moving over the hero and already off-centre (the turn masks the swap), hold the last turned pose, and return to
the idle reading pose with the existing return path (the idle's own handoff, or a fast swap when the cursor leaves).
Do not cross-fade. If the swap still reads as a jump, tell me and I will build a bridge clip.

## Known limits
- Source is 720p scaled 1.18x: a little soft at large sizes.
- The fast middle of the turn (front passing) is Flow's own speed; the in-betweens halve the steps.

## Notes
The pack in the site is this original full-profile turn. A phone-in-hand Flow take was tried and dropped (its back and hoodie
drifted from the master mascot). The cursor only reacts on his side of the hero (him plus about half his width each side),
and he eases back to the phone pose before the live clip takes over (heroMascotTurn.ts).
