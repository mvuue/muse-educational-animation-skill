# EXTERNAL-REVIEW-FIX-001 — Report

1. Validator: new `skill/scripts/validate-multi-scene.ts` imports the
   exact 600-frame scene source. Sections 0-89 REAL, 90-179 16x,
   180-419 128x, 420-539 16x, 540-599 REAL; angular velocities
   41.887902 / 2.617994 / 0.327249 rad/frame; cumulative angle exact at
   every boundary (1100 motor revolutions total); no phase jump in
   600 frames (max deviation 8.82e-13). Result: 28/28 PASS.
2. Subtitle/HUD: subtitle-safe region reserved (ASS MarginV 300);
   Arabic subtitle now sits above the IDEAL X torque meter with clear
   separation in every interval; full-resolution previews checked.
3. Audio: re-encoded MP4 true peak -2.04 dBTP (target <= -2.0),
   integrated -17.05 LUFS, narration-forward mix preserved.
4. Timeline: BENCH2_EVENTS rewritten for the 600-frame production;
   non-periodic timeline documentation corrected; loop-only helper
   removed from the multi-scene source.
5. Mechanics: tooth phases distinct, planet chord 62.35 > outer
   diameter 42.00 (no intersection), root clearances hold, ring
   fixed, carrier = sun/4, planet counter-rotates, stage coupling
   unchanged. Trapezoid teeth are a simplified educational
   approximation, not involute CAD geometry.
6. PR #4 and PR #5 untouched. No long-form production.
