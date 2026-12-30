// Validator for the 600-frame three-scene production. Imports the exact
// scene source used to render the 20-second video.
import { BENCH2, STAGE, slowFactorAt, shaftRateRadPerFrame, shaftAngleAt, motionSamplesAt, exposureArcAt, timelineStateAt, BENCH2_EVENTS } from '../examples/explainer-pro-test/multi-scene.ts';
import { planetaryGeometry, planetaryAngles, planetPhase, planetOrientation, validatePlanetaryStage } from './mechanics.ts';

let pass = 0, fail = 0;
function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`);
  ok ? pass++ : fail++;
}
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

check('600 frames / 20s', BENCH2.frames === 600 && BENCH2.frames / BENCH2.fps === 20);
const sections: [number, number, number][] = [[0,89,1],[90,179,16],[180,419,128],[420,539,16],[540,599,1]];
for (const [a,b,f] of sections) {
  check(`slow factor frames ${a}-${b}`, slowFactorAt(a) === f && slowFactorAt(b) === f, `=${f}`);
  const expected = 2*Math.PI*200/(30*f);
  check(`angular velocity frames ${a}-${b}`, near(shaftRateRadPerFrame(a), expected, 1e-12), `${expected.toFixed(6)} rad/frame`);
}
// Cumulative angle: continuous and exact at every boundary.
let expectedAngle = 0;
for (const [a,b,f] of sections) {
  check(`cumulative angle at frame ${a}`, near(shaftAngleAt(a), expectedAngle, 1e-9), `${expectedAngle.toFixed(4)} rad`);
  expectedAngle += (b-a+1) * 2*Math.PI*200/(30*f);
}
check('cumulative angle at frame 600', near(shaftAngleAt(600), expectedAngle, 1e-9), `${(expectedAngle/(2*Math.PI)).toFixed(4)} motor rev`);
// No phase jump: per-frame delta equals the section rate everywhere.
let maxJump = 0;
for (let fr = 0; fr < 600; fr++) maxJump = Math.max(maxJump, Math.abs((shaftAngleAt(fr+1)-shaftAngleAt(fr)) - shaftRateRadPerFrame(fr)));
check('no mechanical phase jump in 600 frames', maxJump < 1e-9, `max deviation ${maxJump.toExponential(2)}`);
// Motion blur sample counts per section.
check('motion samples REAL/16x/128x', motionSamplesAt(0)===24 && motionSamplesAt(90)===16 && motionSamplesAt(180)===1 && motionSamplesAt(420)===16 && motionSamplesAt(540)===24);
check('exposure arcs capped', exposureArcAt(0)===3.0 && exposureArcAt(90)===1.6);
// Timeline sanity: camera/explode finite, scene transitions gradual.
let maxCamStep = 0;
for (let fr = 1; fr < 600; fr++) {
  const a = timelineStateAt(fr-1), b = timelineStateAt(fr);
  maxCamStep = Math.max(maxCamStep, Math.abs(b.distance-a.distance), Math.abs(b.azimuth-a.azimuth)*100);
}
check('camera transitions gradual', maxCamStep < 6, `max step ${maxCamStep.toFixed(2)}`);
check('events inside timeline', BENCH2_EVENTS.every(e => e.frame >= 0 && e.frame < 600 && Math.abs(e.time - e.frame/30) < 0.02));
// Mechanics beyond ratios.
const geo = planetaryGeometry(STAGE);
check('pitch radii 18/18/54 orbit 36', geo.sunPitch===18 && geo.planetPitch===18 && geo.ringPitch===54 && geo.orbitRadius===36);
check('stage geometry validator', validatePlanetaryStage(STAGE).every(c => c.ok));
const ang = planetaryAngles(STAGE, Math.PI*2);
check('ring fixed, carrier = sun/4, planet counter-rotates', ang.ring===0 && near(ang.carrier, Math.PI/2) && ang.planetSpin < 0,
  `carrier ${ang.carrier.toFixed(4)} planet ${ang.planetSpin.toFixed(4)}`);
const phases = [0,1,2].map(i => planetPhase(STAGE, i*2*Math.PI/3));
check('planet tooth phases distinct', new Set(phases.map(p=>p.toFixed(6))).size === 3, phases.map(p=>p.toFixed(3)).join(','));
const chord = 2*geo.orbitRadius*Math.sin(Math.PI/3);
check('adjacent planets clear (no intersection)', chord > 2*geo.planetOuter, `chord ${chord.toFixed(2)} > outer dia ${(2*geo.planetOuter).toFixed(2)}`);
check('root clearance sun/planet and planet/ring', geo.sunRoot+geo.planetRoot < geo.orbitRadius && geo.orbitRadius+geo.planetRoot <= geo.ringTip+1e-9);
// MECHANICAL-PHASE-AUDIT-002: rendered planet orientation regression.
// Old formula planetSpin + planetPhase(moving orbit) gave -1/4 sun rate.
for (const stageSun of [1, 0.25]) { // stage 1 sun rate, stage 2 sun rate
  for (let i = 0; i < 3; i++) {
    const v = (planetOrientation(STAGE, stageSun*2, i) - planetOrientation(STAGE, 0, i)) / 2;
    check(`planet ${i} absolute spin = -1/2 sun (sun rate ${stageSun})`, near(v, -0.5*stageSun, 1e-12), `${v}`);
  }
}
// Mesh phase invariants across orbit, all planets, both stages:
// sun-planet: Zs(sun-phi)+Zp(planet-phi) constant; planet-ring:
// Zr(0-phi)-Zp(planet-phi) constant (mod 2pi).
for (const sunRate of [1, 0.25]) {
  for (let i = 0; i < 3; i++) {
    let okS = true, okR = true, refS = 0, refR = 0;
    for (let k = 0; k <= 24; k++) {
      const sun = sunRate * k * 0.37;
      const phi = sun/4 + i*2*Math.PI/3;
      const pl = planetOrientation(STAGE, sun, i);
      const ms = 12*(sun-phi) + 12*(pl-phi);
      const mr = 36*(0-phi) - 12*(pl-phi);
      if (k === 0) { refS = ms; refR = mr; }
      if (Math.abs(ms-refS) > 1e-9) okS = false;
      if (Math.abs(mr-refR) > 1e-9) okR = false;
    }
    check(`sun-planet mesh phase planet ${i} sunRate ${sunRate}`, okS);
    check(`planet-ring mesh phase planet ${i} sunRate ${sunRate}`, okR);
  }
}
// Two-stage chain over full timeline: output = input/16 exactly.
let chainOk = true;
for (let fr = 0; fr <= 600; fr += 15) {
  const input = shaftAngleAt(fr);
  const s1 = planetaryAngles(STAGE, input);
  const s2 = planetaryAngles(STAGE, s1.carrier);
  if (!near(s2.carrier, input/16, 1e-9) || s1.ring !== 0 || s2.ring !== 0) chainOk = false;
}
check('two-stage output = input/16, rings fixed, full timeline', chainOk);
console.log(`\n${pass}/${pass+fail} checks passed. Note: trapezoid tooth profile is a simplified educational approximation, not involute CAD geometry.`);
if (fail) process.exit(1);
