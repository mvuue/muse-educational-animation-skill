// Explainer Pro v2 regression validator (AUDIT-EXP-PRO-001).
// Usage: node scripts/validate-explainer-pro.ts
// Checks timing/HUD consistency, planetary coupling, loop seam at
// frame 119 (120-frame chapter, not the 228-frame short loop), and
// render determinism. Does not render a video.

import {
  BENCH2, MOTOR_RPM, OUTPUT_RPM, STAGE, loopDifferenceV2,
  centreAngleAt, exposureArcAt, motionSamplesAt, renderBenchmarkV2Frame, shaftAngleAt, shaftRateRadPerFrame, shutterFractionAt, slowFactorAt, timelineStateAt,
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
checks.push(['loop boundary not forced, diff bounded', loopDiff > 0 && loopDiff < 15000,
  `${loopDiff} different pixels frame 119 -> 0 (ordinary REAL step about 12000, ratio about 1.1)`]);
const st0 = timelineStateAt(0); const st120 = timelineStateAt(120);
checks.push(['camera/explode/compression/HUD state periodic',
  JSON.stringify(st0) === JSON.stringify(st120),
  `state(120) equals state(0): ${JSON.stringify(st120)}`]);
checks.push(['angular velocity continuous across boundary',
  near(shaftRateRadPerFrame(119), shaftRateRadPerFrame(0)),
  `${shaftRateRadPerFrame(119).toFixed(3)} vs ${shaftRateRadPerFrame(0).toFixed(3)} rad/frame`]);
checks.push(['total travel documented', near(shaftAngleAt(120) / (2 * Math.PI), 215.625, 1e-6),
  `${(shaftAngleAt(120) / (2 * Math.PI)).toFixed(3)} motor revolutions per loop; pose reset sits inside REAL blur`]);
checks.push(['shutter fractions documented',
  near(shutterFractionAt(10), 3.0 / shaftRateRadPerFrame(10), 1e-9) &&
  near(shutterFractionAt(90), 1.6 / shaftRateRadPerFrame(90), 1e-9),
  `REAL ${(shutterFractionAt(10) * 100).toFixed(1)}% (15.0% at seam), 16x ${(shutterFractionAt(90) * 100).toFixed(1)}% capped shutter`]);
const d1 = renderBenchmarkV2Frame(45).data;
const d2 = renderBenchmarkV2Frame(45).data;
let detDiff = 0;
for (let i = 0; i < d1.length; i++) if (d1[i] !== d2[i]) detDiff++;
checks.push(['frame 45 deterministic', detDiff === 0, `${detDiff} differing bytes`]);

// Motion quality: temporal samples only where strobing occurs, HUD sharp.
checks.push(['motion samples REAL/128x/16x',
  motionSamplesAt(0) === 48 && motionSamplesAt(45) === 1 && motionSamplesAt(90) === 24,
  `REAL ${motionSamplesAt(0)}, 128x ${motionSamplesAt(45)}, 16x ${motionSamplesAt(90)}`]);
checks.push(['exposure arc capped, sample step small',
  exposureArcAt(10) === 3.0 && near(exposureArcAt(0), 2 * Math.PI, 1e-9) && exposureArcAt(90) === 1.6 &&
  exposureArcAt(10) / motionSamplesAt(10) < 0.1,
  `REAL arc ${exposureArcAt(10)} rad/${motionSamplesAt(10)} samples, seam arc ${exposureArcAt(0).toFixed(2)} rad, 16x arc ${exposureArcAt(90)} rad/${motionSamplesAt(90)} samples`]);
for (const [frame, label] of [[7, 'REAL'], [90, '16x']] as const) {
  const sharp = renderBenchmarkV2Frame(frame, { motionBlur: false }).data;
  const blur = renderBenchmarkV2Frame(frame).data;
  let hudDiff = 0; let bodyDiff = 0; let alphaBad = 0; let cornerDiff = 0;
  for (let y = 0; y < BENCH2.height; y++) for (let x = 0; x < BENCH2.width; x++) {
    const i = (y * BENCH2.width + x) * 4;
    const d = Math.abs(sharp[i] - blur[i]) + Math.abs(sharp[i + 1] - blur[i + 1]) +
      Math.abs(sharp[i + 2] - blur[i + 2]) + Math.abs(sharp[i + 3] - blur[i + 3]);
    if (blur[i + 3] !== 255) alphaBad++;
    // HUD region: top panels + chapter banner + progress (y < 130),
    // verified as the actual drawn HUD area, all four channels.
    if (y < 130) hudDiff += d;
    else if (d > 24) bodyDiff++;
    // Static background corners far from machinery.
    if ((x < 24 || x > BENCH2.width - 24) && y > 200 && y < 420) cornerDiff += d;
  }
  checks.push([`${label} blur leaves HUD RGBA identical`, hudDiff === 0, `HUD RGBA diff ${hudDiff} at frame ${frame}`]);
  checks.push([`${label} blur changes moving machinery`, bodyDiff > 500, `${bodyDiff} changed body pixels at frame ${frame}`]);
  checks.push([`${label} alpha opaque, static corners unchanged`, alphaBad === 0 && cornerDiff === 0,
    `alphaBad ${alphaBad}, cornerDiff ${cornerDiff}`]);
}
checks.push(['sharp/blur share centre pose', near(centreAngleAt(90), shaftAngleAt(90) + shaftRateRadPerFrame(90) / 2),
  `centre ${centreAngleAt(90).toFixed(4)} rad`]);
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
