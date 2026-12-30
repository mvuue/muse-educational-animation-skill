// Explainer Pro v2 regression validator (AUDIT-EXP-PRO-001).
// Usage: node scripts/validate-explainer-pro.ts
// Checks timing/HUD consistency, planetary coupling, loop seam at
// frame 119 (120-frame chapter, not the 228-frame short loop), and
// render determinism. Does not render a video.

import {
  BENCH2, MOTOR_RPM, OUTPUT_RPM, STAGE, loopDifferenceV2,
  renderBenchmarkV2Frame, shaftAngleAt, shaftRateRadPerFrame, slowFactorAt,
} from '../examples/explainer-pro-test/scene-v2.ts';
import { planetaryAngles, planetaryGeometry } from './mechanics.ts';

const checks: Array<[string, boolean, string]> = [];
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

// Timing: displayed slow factor must equal physical rate ratio.
const realRate = shaftRateRadPerFrame(0);
checks.push(['real rate from RPM', near(realRate, (2 * Math.PI * (MOTOR_RPM / 60)) / BENCH2.fps),
  `${realRate.toFixed(6)} rad/frame at ${MOTOR_RPM} RPM, ${BENCH2.fps} fps`]);
for (const [frame, factor] of [[15, 128], [74, 128], [75, 16], [104, 16], [105, 1]] as const) {
  checks.push([`slow factor frame ${frame}`, slowFactorAt(frame) === factor &&
    near(realRate / shaftRateRadPerFrame(frame), factor),
  `HUD ${factor}x, rate ratio ${(realRate / shaftRateRadPerFrame(frame)).toFixed(6)}`]);
}
// Cumulative angle is continuous across section boundaries (no jumps
// beyond one frame of the faster neighbouring rate).
for (const boundary of [15, 75, 105]) {
  const step = shaftAngleAt(boundary) - shaftAngleAt(boundary - 1);
  checks.push([`angle continuity at ${boundary}`, near(step, shaftRateRadPerFrame(boundary - 1)),
    `step ${step.toFixed(6)} rad`]);
}

// Mechanics: geometry, directions, coupling.
const g = planetaryGeometry(STAGE);
checks.push(['pitch radii 18/18/54 orbit 36',
  g.sunPitch === 18 && g.planetPitch === 18 && g.ringPitch === 54 && g.orbitRadius === 36,
  `sun ${g.sunPitch}, planet ${g.planetPitch}, ring ${g.ringPitch}, orbit ${g.orbitRadius}`]);
const a1 = planetaryAngles(STAGE, 4);
checks.push(['stage1 carrier = sun/4, ring fixed, planet counter-rotates',
  near(a1.carrier, 1) && a1.ring === 0 && a1.planetSpin < 0,
  `sun 4, carrier ${a1.carrier}, planetSpin ${a1.planetSpin}, ring ${a1.ring}`]);
const a2 = planetaryAngles(STAGE, a1.carrier);
checks.push(['stage2 sun = stage1 carrier, output = sun/16',
  near(a2.carrier, 4 / 16), `stage2 carrier ${a2.carrier} for motor angle 4`]);
checks.push(['RPM chain 12000 -> 750', OUTPUT_RPM === 750 && MOTOR_RPM / 16 === OUTPUT_RPM,
  `${MOTOR_RPM} -> ${MOTOR_RPM / 4} -> ${OUTPUT_RPM}`]);

// Loop: 120-frame chapter, frame 119 identical to frame 0, deterministic.
checks.push(['chapter is 120 frames', BENCH2.frames === 120, `${BENCH2.frames} frames`]);
const loopDiff = loopDifferenceV2();
checks.push(['frame 0 vs 119 pixel-identical', loopDiff === 0, `${loopDiff} different pixels`]);
const d1 = renderBenchmarkV2Frame(45).data;
const d2 = renderBenchmarkV2Frame(45).data;
let detDiff = 0;
for (let i = 0; i < d1.length; i++) if (d1[i] !== d2[i]) detDiff++;
checks.push(['frame 45 deterministic', detDiff === 0, `${detDiff} differing bytes`]);

let failed = false;
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failed = true;
}
if (failed) { console.error('EXPLAINER PRO VALIDATION FAILED'); process.exit(1); }
console.log('EXPLAINER PRO VALIDATION PASSED');
