# MECHANICAL-PHASE-AUDIT-002 — Report

## Finding: concern confirmed and fixed

Old rendered planet orientation was
`planetSpin + planetPhase(STAGE, movingOrbitAngle)`.
planetSpin is already the absolute orientation (-1/2 sun rate for
12/12/36), and planetPhase added the moving carrier angle (+1/4 sun
rate), so planets rendered at -1/4 sun rate — mechanically wrong,
with drifting tooth-engagement phase.

Fix: `planetOrientation(stage, sunAngle, planetIndex)` in
mechanics.ts = dynamic absolute spin + constant assembly phase
(index orbit angle + half-tooth offset). Initial assembly pose is
unchanged; angular velocity is now exactly -1/2 sun rate in stage 1
and -1/8 input rate in stage 2. Applied to multi-scene.ts and
scene-v2.ts.

## Tests (validate-multi-scene.ts, 47/47 PASS)

- Planet absolute spin = -1/2 sun rate for all 3 planets, both stages
  (regression test fails under the old double-carrier formula).
- Sun-planet mesh invariant Zs(sun-phi)+Zp(planet-phi) constant and
  planet-ring invariant Zr(0-phi)-Zp(planet-phi) constant across the
  orbit, all planets, both stages.
- Two-stage chain over the full 600-frame timeline: stage 1 carrier
  drives stage 2 sun, both rings fixed, output exactly input/16.
- All 28 previous checks retained. Mechanics validator 11/11.

Trapezoid teeth remain a simplified educational approximation, not
involute CAD geometry; mesh tests verify phase relationships of the
pitch geometry, not contact stress or backlash.

## Production

Corrected 20-second MP4 re-rendered with the fixed phase, same
600-frame timeline, motor speed, narration, subtitles and audio
headroom. PR #4-#7 untouched and unmerged.
