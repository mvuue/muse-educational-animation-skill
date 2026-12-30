// Explainer Pro v2 regression validator (AUDIT-EXP-PRO-001).
// Usage: node scripts/validate-explainer-pro.ts
// Checks timing/HUD consistency, planetary coupling, loop seam at
// frame 119 (120-frame chapter, not the 228-frame short loop), and
// render determinism. Does not render a video.

import {
  BENCH2, MOTOR_RPM, OUTPUT_RPM, STAGE, loopDifferenceV2,
  exposureArcAt, motionSamplesAt, renderBenchmarkV2Frame, shaftAngleAt, shaftRateRadPerFrame, slowFactorAt,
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

// Motion quality: temporal samples only where strobing occurs, HUD sharp.
checks.push(['motion samples REAL/128x/16x',
  motionSamplesAt(0) === 36 && motionSamplesAt(45) === 1 && motionSamplesAt(90) === 24,
  `REAL ${motionSamplesAt(0)}, 128x ${motionSamplesAt(45)}, 16x ${motionSamplesAt(90)}`]);
checks.push(['exposure arc capped, sample step small',
  exposureArcAt(0) === 3.0 && exposureArcAt(90) === 1.6 &&
  exposureArcAt(0) / motionSamplesAt(0) < 0.1,
  `REAL arc ${exposureArcAt(0)} rad/${motionSamplesAt(0)} samples, 16x arc ${exposureArcAt(90)} rad/${motionSamplesAt(90)} samples`]);
const sharp90 = renderBenchmarkV2Frame(90, { motionBlur: false }).data;
const blur90 = renderBenchmarkV2Frame(90).data;
let hudDiff = 0; let bodyDiff = 0;
for (let y = 0; y < BENCH2.height; y++) for (let x = 0; x < BENCH2.width; x++) {
  const i = (y * BENCH2.width + x) * 4;
  const d = Math.abs(sharp90[i] - blur90[i]) + Math.abs(sharp90[i + 1] - blur90[i + 1]);
  if (y < 130) hudDiff += d; else if (d > 24) bodyDiff++;
}
checks.push(['motion blur leaves HUD sharp', hudDiff === 0, `HUD diff ${hudDiff}`]);
checks.push(['motion blur changes fast machinery', bodyDiff > 500, `${bodyDiff} changed body pixels at 16x`]);
const sharp45 = renderBenchmarkV2Frame(45, { motionBlur: false }).data;
const blur45 = renderBenchmarkV2Frame(45).data;
let slowDiff = 0;
for (let i = 0; i < sharp45.length; i++) if (sharp45[i] !== blur45[i]) slowDiff++;
checks.push(['128x section stays sharp', slowDiff === 0, `${slowDiff} differing bytes at frame 45`]);

let failed = false;
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failed = true;
}
if (failed) { console.error('EXPLAINER PRO VALIDATION FAILED'); process.exit(1); }
console.log('EXPLAINER PRO VALIDATION PASSED');
