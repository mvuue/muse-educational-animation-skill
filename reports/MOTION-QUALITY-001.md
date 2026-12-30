# MOTION-QUALITY-001 — Strobing Reduction Report

## Investigation

At exact physical rates the motor shaft advances 41.888 rad/frame in
REAL sections and 2.618 rad/frame at 16x slow. Single-sample rendering
aliases those rotations into harsh strobing. The 128x section
(0.327 rad/frame) is already readable and must stay sharp.

## Technique

Temporal supersampling over the exact frame interval, like a camera
shutter integrating light:

- REAL: 12 sub-samples across the frame interval.
- 16x slow: 6 sub-samples.
- 128x slow: 1 sample (unchanged, sharp inspection state).

Sub-samples are centred in the interval
(`base + (i+0.5)/samples * rate`), camera and HUD are held at the frame
state, and pixel values are averaged in the hard-pixel buffer before
the exact 3x upscale. The shaft still advances exactly
`shaftRateRadPerFrame` per frame; nothing is slowed down. Because every
sub-sample is a true mesh render at a true mechanical angle, no gear
geometry is invented; fast parts read as rotational streaks inside
their real swept volume. Static parts and HUD are bit-identical.

## Modified files

- `skill/examples/explainer-pro-test/scene-v2.ts`
  (`renderSceneAtAngle`, `motionSamplesAt`, temporal integration in
  `renderBenchmarkV2Frame`, optional `{motionBlur:false}` for A/B).
- `skill/scripts/validate-explainer-pro.ts` (motion regression checks).
- `reports/MOTION-QUALITY-001.md` (this report).

## Verification

- `validate-explainer-pro.ts`: **20/20 PASS**, including exact 128/16
  rate ratios, loop frame 0 vs 119 = 0 differing pixels, HUD diff
  under blur = 0, 8793 changed machinery pixels at 16x, and the 128x
  section bit-identical with/without blur.
- Mechanics and HUD numbers unchanged from AUDIT-EXP-PRO-001.

## Previews (no full render)

- Comparison: frame 7 REAL original vs improved (top), frame 90 16x
  original vs improved (bottom).
- Close-up of both planetary stages at frame 45 (128x, sharp).
- Shared as images in chat/PR discussion; binaries are not committed.

## Remaining notes

- Blur cost: fast frames render 6-12x; stills are fine, full render
  will take proportionally longer in REAL/16x sections.
- Streaks are honest shutter integration, not decorative smearing;
  tooth detail is intentionally unreadable at REAL speed and readable
  at 128x, which is the story the HUD tells.

## Refinement pass (user review)

Sparse samples (12/6 over the full interval) read as double exposure.
Refined to dense samples over a capped shutter arc with triangular
centre-dominant weights: REAL 36 samples over 3.0 rad, 16x 24 samples
over 1.6 rad, sample step under 0.1 rad. Slower components blur
proportionally less (carrier /4, output /16), stationary parts and HUD
remain bit-identical, and streaks stay inside the swept silhouette.
Validator: 21/21 PASS.

## MOTION-VALIDATION-002

- Forced frame-119 identity removed. Frame 119 renders its natural
  state; boundary difference frame 119 -> 0 measured at 19642 pixels,
  about twice an ordinary REAL-section step (about 10000), because beat
  ticks/HUD pulse advance and total motor travel is 215.625 revolutions
  per loop, so gear pose cannot be identical at wrap without changing
  speed or durations. Camera, explode, compression and HUD state are
  exactly periodic (state(120) = state(0)) and angular velocity is
  continuous across the boundary (41.888 rad/frame both sides). The
  pose reset sits inside REAL-speed blur where teeth are unreadable.
- Fair A/B: sharp reference now renders at the same centre angle
  (`centreAngleAt`) as the blurred version; differences are temporal
  integration only.
- Exposure is capped shutter, not full-frame integration: REAL arc
  3.0 rad of 41.888 rad travel = 7.2% shutter (about 26 degrees);
  16x arc 1.6 rad of 2.618 rad = 61.1% shutter (about 220 degrees).
  Angular velocity unchanged; streaks remain inside the swept volume
  because every sample is a true mesh render.
- HUD integrity now checks RGBA over the drawn HUD region in both
  REAL and 16x sections: diff 0. Alpha fully opaque, static corners
  unchanged, machinery changes 7165 (REAL) / 7088 (16x) body pixels.
- Validator: 27/27 PASS. Mechanics: 11/11 PASS.

## LOOP-CONTINUITY-003

Phase math: total motor travel per 120-frame loop is 215.625
revolutions (30 REAL frames at 6.667 rev/frame, 60 at 128x, 30 at
16x). Exact pose repetition needs a multiple of 16 revolutions
(output integer too). Nearest duration solutions break the beat grid:
46/48/26 frames totals 120 frames/320 rev but section boundaries at
23/71/97 destroy 120 BPM event sync; 34/64/24 totals 122 frames
(4.067 s)/240 rev with boundaries at 17/81/105. Both were quantified
and rejected to preserve camera, HUD and sound synchronization.

Chosen solution: cinematic shutter ramp across the seam. Within 8
frames of the boundary the REAL exposure arc widens from 3.0 rad
toward a full revolution (48 samples), so rotating parts approach
rotationally invariant streak discs; the torque meter also leaves
before the seam (frame 112) as part of the story conclusion. No frame
copying, no speed change.

Measured rendered transition: frame 119 -> 0 difference fell from
19642 to 13274 pixels, versus ordinary REAL steps of 11738
(frame 0 -> 1) and 12238 (118 -> 119): boundary/ordinary ratio about
1.1, down from about 1.7-2.0. Remaining difference is mostly beat
progress/HUD pulse advancing musically plus residual carrier pose
inside the streak disc. Trade-off: exact mechanical phase repetition
is mathematically incompatible with 120 frames, beat-aligned sections
and unchanged velocities; the seam is concealed by genuine shutter
integration rather than faked.

## Final checks (user review)

Rendered transition measured frame by frame (112-119, 0-7):
consecutive differences range 11738-28724 pixels, decreasing toward
the seam and rising after it; frame 119 -> 0 is 13274, frame 2 -> 3
is 13573. No frame is duplicated or frozen (minimum step 11738
pixels); the apparently small 2 -> 3 step in the preview is an
artifact of preview scaling/encoding, not the source frames.
Exposure is symmetric across the seam: arc 3.41 -> 6.28 -> 3.41 rad,
48 samples throughout, mean luminance 55.8-56.1 near the seam.
Bright-pixel silhouette count stays near 56k across the boundary; no
component disappears. HUD chapter progress completes its 8th beat at
frame 119 and resets to beat 1 at frame 0, matching the 120 BPM
musical loop. Implementation marked ready for external review.
