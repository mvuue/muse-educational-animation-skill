# AUDIT-EXP-PRO-001 — Explainer Pro v2 Audit Report

## Problems discovered

1. **Speed mismatch (critical, confirmed).** `scene-v2.ts` advanced the
   shaft at 0.9, 0.9/8 and 0.9/2 rad/frame while the HUD claimed REAL,
   128x SLOW and 16x SLOW. The slow sections were only 8x/2x slower than
   the visual base, and the base itself was unrelated to 12000 RPM
   (physical rate 41.888 rad/frame at 30 fps).
2. **Illustrative numbers presented as plain values.** 12000/750 RPM and
   torque x16 are illustrative/ideal, but nothing on screen said so.
3. **Validator mismatch.** `video-validator.ts` only knew the 228-frame
   short-loop spec; `quality-control.md` only mentioned frame 227.
   Neither validated the 120-frame Explainer Pro chapter.
4. **Mechanics: no defect found.** 12/12/36, module 3 gives pitch radii
   18/18/54, orbit 36, ratio 4:1 per stage; ring fixed; carrier = sun/4;
   planet spin counter-rotates; stage 2 sun = stage 1 carrier; output
   = motor/16. Exploded view separates along the machine axis and
   reassembles to the same alignment.
5. **3D engine: no blocking defect found.** Real meshes, perspective
   camera, per-pixel depth buffer, winding-derived normals, flat
   shading. Known limits remain: trapezoid teeth (not involute), no
   true ambient occlusion or ray-traced shadows, edge depth tolerance
   can show outlines through thin parts at grazing angles.

## Corrections

- `skill/examples/explainer-pro-test/scene-v2.ts`: timing is now derived
  from first principles. `slowFactorAt` returns 1/128/16/1 and
  `shaftRateRadPerFrame = 2*pi*(12000/60)/(30*factor)`, integrated
  cumulatively so section boundaries are continuous. HUD state, RPM
  strings and level are derived from the same constants. HUD now reads
  `ILLUSTRATIVE RPM`, subtitle `750 RPM. IDEAL 16x.`, meter `IDEAL X`.
- `skill/scripts/validate-explainer-pro.ts` (new): regression tests for
  rate ratios at frames 15/74/75/104/105, angle continuity, pitch radii,
  carrier/ring/planet directions, stage coupling, RPM chain, 120-frame
  loop seam 0 vs 119, and determinism.
- `skill/scripts/video-validator.ts`: optional `explainer-pro` profile
  (1080x1920, 30 fps, 4.0 s, 120 frames); default short-loop unchanged.
- `skill/references/quality-control.md`: distinguishes frame 227
  (short loop) from frame 119 (Explainer Pro chapter).

Note: at exact physical rates the REAL and 16x sections strobe
(41.888 and 2.618 rad/frame). That is the honest consequence of the
displayed factors; the 128x section (0.327 rad/frame) is the readable
inspection state. No label was changed to hide the mismatch.

## Tests executed

- `node skill/scripts/validate-explainer-pro.ts` — **16/16 PASS**
  (rate ratios exactly 128.000000 and 16.000000; loop 0 differing
  pixels; determinism 0 differing bytes).
- `node skill/scripts/validate-mechanics.ts` — **11/11 PASS**.
- TypeScript `--noEmit` on scene-v2, validate-explainer-pro and
  video-validator with Node types — **OK**.
- `node skill/scripts/video-validator.ts <benchmark_4s.mp4> explainer-pro`
  — **PASS** (1080x1920, 30 fps, 4.00 s, H.264, 120 frames). This
  validates the existing v1 benchmark file; no new video was rendered.
- Audio loudnorm on existing v2 stems: music -15.91 LUFS / -10.47 dBTP,
  SFX -14.55 LUFS / -2.07 dBTP, mix **-13.99 LUFS / -6.25 dBTP**
  (target about -14 LUFS, true peak <= -1.5 dBTP: met). Event timing
  follows the shared frame map in `benchmark/v2/audio/events.json`.

## Visual proof

Still previews only (no full render): contact sheet at 0.5 s intervals
showing both stages, exploded view (1.5-2.5 s), reassembly (3.0 s),
HUD `ILLUSTRATIVE RPM` and `IDEAL X 16`. Shared as an image link in
the PR/chat because binary files are not committed.

## Remaining problems

- REAL/16x strobing is physically correct but visually harsh; a future
  motion-blur/streak treatment could soften it without changing timing.
- Trapezoid teeth, no AO/ray-traced shadows (documented limits).
- RPM values remain illustrative until a sourced machine is chosen.
- Full benchmark video still requires user approval of previews.
