// Explainer Pro benchmark v2: genuine 3D meshes, two-stage planetary
// gearbox with derived kinematics, orbiting perspective camera, compact HUD.
// 360x640 hard-pixel buffer, 120 frames, 120 BPM. Pure function of frame.

import { drawText } from '../../scripts/bitmap-font.ts';
import { easeInOut, hash01, lerp, rampColor, segment } from '../../scripts/dithering.ts';
import { beat, eventPulse, popIn, PRO_SPEC } from '../../scripts/explainer-pro.ts';
import { drawCallout, drawChapterBanner, drawChapterProgress, drawForceMeter, drawHudV2 } from '../../scripts/hud.ts';
import { planetaryAngles, planetaryGeometry, planetOrientation, type PlanetaryStage } from '../../scripts/mechanics.ts';
import {
  Mesh, box, cylinderX, gearX, project, renderMesh, ringGearX, sphere, springMeshX,
  type Camera, type Vec3,
} from '../../scripts/mesh3d.ts';
import { Rasterizer } from '../../scripts/rasterizer.ts';
import { PRO_PALETTE, dustField, glowDisc, sparks } from '../../scripts/volumetric.ts';

export const BENCH2 = {
  width: PRO_SPEC.bufferWidth,
  height: PRO_SPEC.bufferHeight,
  scale: PRO_SPEC.scale,
  fps: PRO_SPEC.fps,
  frames: 1800,
  keyframes: [0, 15, 30, 45, 60, 75, 90, 105, 119],
} as const;

export const STAGE: PlanetaryStage = { sunTeeth: 12, planetTeeth: 12, ringTeeth: 36, module: 3, planets: 3 };
const GEO = planetaryGeometry(STAGE); // sun/planet pitch 18, ring pitch 54, orbit 36, ratio 4

type Key = [number, number];
function keys(frame: number, points: Key[]): number {
  if (frame <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (frame <= points[i][0]) {
      const [f0, v0] = points[i - 1];
      const [f1, v1] = points[i];
      return lerp(v0, v1, easeInOut(segment(frame, f0, f1)));
    }
  }
  return points[points.length - 1][1];
}

// Illustrative machine values, labelled as such in the HUD. The timing
// below is nevertheless exact for these values: a displayed slow factor S
// means simulated time advances at 1/S of real time, so the motor shaft
// advances 2*pi*(RPM/60)/(fps*S) radians per rendered frame.
// AUDIT-EXP-PRO-001: the previous 0.9, 0.9/8, 0.9/2 rates were only
// 8x/2x slower than the visual base while the HUD claimed 128x/16x.
export const MOTOR_RPM = 12000;
export const TOTAL_RATIO = 16; // two ideal 4:1 stages
export const OUTPUT_RPM = MOTOR_RPM / TOTAL_RATIO; // 750

export function slowFactorAt(frameIn: number): number { const frame = frameIn % 600;
  if (frame < 90) return 1;          // scene 1 hook: REAL
  if (frame < 180) return 16;        // scene 1 close-up
  if (frame < 420) return 128;       // scene 2 planetary macro
  if (frame < 540) return 16;        // scene 3 wide system
  return 1;                          // finale REAL
}
export function shaftRateRadPerFrame(frame: number): number {
  return (2 * Math.PI * (MOTOR_RPM / 60)) / (BENCH2.fps * slowFactorAt(frame));
}
const SECTIONS: [number, number][] = [[0,1],[90,16],[180,128],[420,16],[540,1],[600,1]];
export function shaftAngleAt(frameIn: number): number { const chapter = Math.floor(frameIn/600); const frame = frameIn % 600;
  let angle = 0;
  for (let i = 0; i < SECTIONS.length - 1; i++) {
    const [start, factor] = SECTIONS[i];
    const end = SECTIONS[i+1][0];
    const span = Math.max(0, Math.min(frame, end) - start);
    angle += span * (2*Math.PI*(MOTOR_RPM/60)/(30*factor));
    if (frame <= end) break;
  }
  return angle + chapter * 1100 * 2 * Math.PI;
}
function shaftAngle(frame: number): number {
  return shaftAngleAt(frame);
}

function planetaryStage(
  mesh: Mesh,
  cx: number,
  sunAngle: number,
  explode: number,
  ringRamp: string[],
): { planetCenters: Vec3[]; carrierAngle: number } {
  const ang = planetaryAngles(STAGE, sunAngle);
  // Ring fixed (angle 0), separated axially when exploded.
  ringGearX(mesh, [cx - explode * 16, 0, 0], 15, STAGE.ringTeeth, GEO.ringPitch, STAGE.module,
    GEO.ringPitch + 11, ringRamp);
  // Carrier disc + arms on the output side.
  cylinderX(mesh, [cx + 11 + explode * 10, 0, 0], 5, 15, PRO_PALETTE.red, { segments: 24 });
  const planetCenters: Vec3[] = [];
  for (let i = 0; i < STAGE.planets; i++) {
    const orbitA = ang.carrier + (i / STAGE.planets) * Math.PI * 2;
    const py = Math.cos(orbitA) * GEO.orbitRadius;
    const pz = Math.sin(orbitA) * GEO.orbitRadius;
    planetCenters.push([cx, py, pz]);
    // Carrier arm from centre to planet pin.
    const armLen = GEO.orbitRadius;
    box(mesh, [cx + 11 + explode * 10, py / 2, pz / 2], [5, armLen, 7], PRO_PALETTE.red, -orbitA);
    cylinderX(mesh, [cx + 4 + explode * 5, py, pz], 22, 4.5, PRO_PALETTE.steel, { segments: 14 });
    gearX(mesh, [cx, py, pz], 14, STAGE.planetTeeth, GEO.planetPitch, STAGE.module,
      planetOrientation(STAGE, sunAngle, i), PRO_PALETTE.steel, { hubRamp: PRO_PALETTE.steel, bias: 0.18 });
  }
  // Sun gear last so its hub reads in front of the carrier centre.
  gearX(mesh, [cx + explode * 4, 0, 0], 16, STAGE.sunTeeth, GEO.sunPitch, STAGE.module,
    ang.sun, PRO_PALETTE.gold, { hubRamp: PRO_PALETTE.steel });
  return { planetCenters, carrierAngle: ang.carrier };
}

/** Non-mechanical timeline state for the 600-frame, three-scene production (not periodic). */
export function timelineStateAt(frameIn: number) { const frame = frameIn % 600; const chapter = Math.floor(frameIn/600);
  return {
    explode: 0, // mounting locked: slowdown changes angular velocity only, never axial position
    compression: keys(frame, [[0,0.15],[420,0.2],[500,0.85],[560,0.4],[600,0.3]]),
    camTargetX: (chapter === 1 ? -34 : chapter === 2 ? 26 : 0) + keys(frame, [[0,58],[90,72],[165,40],[210,-30],[330,-20],[405,0],[450,14],[600,30]]),
    camTargetY: keys(frame, [[0,0],[210,4],[450,-4],[600,-4]]),
    azimuth: chapter * 0.55 + Math.sin(frame/600*Math.PI*2 + chapter) * 0.18 + keys(frame, [[0,-0.42],[90,-0.55],[180,-0.85],[240,-1.12],[360,-0.95],[450,-0.72],[600,-0.9]]),
    elevation: keys(frame, [[0,0.16],[180,0.3],[330,0.38],[480,0.2],[600,0.2]]),
    distance: (chapter === 1 ? -70 : chapter === 2 ? 55 : 0) + Math.sin(frame/300*Math.PI + chapter*2) * 28 + keys(frame, [[0,365],[90,340],[180,350],[240,300],[360,330],[450,500],[600,475]]),
    slowFactor: slowFactorAt(Math.min(frame,599)),
  };
}

function renderSceneAtAngle(frameIn: number, angle: number, fixedCamera = false): Rasterizer { const frame = frameIn % 600; const chapter = Math.floor(frameIn/600);
  const r = new Rasterizer(BENCH2.width, BENCH2.height);
  const b = beat(frame);
  const { explode, compression } = timelineStateAt(frame);

  // Background depth.
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      const t = 0.08 + (1 - y / r.height) * 0.2 + Math.max(0, 1 - Math.hypot(x - 180, y - 330) / 340) * 0.36;
      r.set(x, y, rampColor(PRO_PALETTE.navy, t, x, y));
    }
  }
  glowDisc(r, 180, 322, 205, PRO_PALETTE.navy, 0.9);
  dustField(r, frame, 46, 31, '#ffe9a8');
  for (const rr of [86, 116, 146]) {
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2 + frame * 0.0012;
      if (i % 3 !== 0) r.set(180 + Math.cos(a) * rr, 338 + Math.sin(a) * rr, '#1a2a63');
    }
  }
  for (let i = 0; i < 12; i++) r.line(18 + i * 30, 132, 18 + i * 30, i % 3 === 0 ? 146 : 140, '#2c4390', 2);

  // Orbiting perspective camera.
  const tl = timelineStateAt(frame);
  const cam: Camera = {
    target: fixedCamera ? [0, 0, 0] : [tl.camTargetX, tl.camTargetY, 0],
    azimuth: fixedCamera ? -0.85 : tl.azimuth,
    elevation: tl.elevation,
    distance: fixedCamera ? 420 : tl.distance,
    focal: 1.14,
    cx: 180,
    cy: 352,
  };

  const mesh = new Mesh();

  // Floor, work plate and supports.
  box(mesh, [0, -84, -34], [340, 8, 104], ['#05081d', '#0a112d', '#16224d', '#24376f']);
  box(mesh, [188, 0, -30], [20, 188, 104], PRO_PALETTE.gold);
  for (const yy of [-72, -36, 36, 72]) for (const zz of [-44, 44]) {
    sphere(mesh, [177, yy, zz - 30], 4.5, PRO_PALETTE.steel);
  }
  for (const yy of [-58, -20, 20, 58]) box(mesh, [177, yy, -30], [4, 10, 88], ['#6b3503', '#a85b06', '#db9309']);
  for (let i = 0; i < 6; i++) sphere(mesh, [176, -75 + i * 30, -68], 4, PRO_PALETTE.steel);
  box(mesh, [-92, -62, 0], [10, 52, 10], PRO_PALETTE.steel);
  box(mesh, [34, -62, 0], [10, 52, 10], PRO_PALETTE.steel);

  // Battery pack: case, five cells, terminals.
  box(mesh, [-64, -116, 48], [132, 34, 62], PRO_PALETTE.steel);
  for (let i = 0; i < 5; i++) {
    cylinderX(mesh, [-64, -108, 24 + i * 13], 104, 11, PRO_PALETTE.blue, { segments: 20, bias: 0.08 });
    cylinderX(mesh, [-8, -108, 24 + i * 13], 6, 5, PRO_PALETTE.steel, { segments: 12 });
  }
  // Energy wires as tube segments (spring mesh with few coils reads as cable).
  springMeshX(mesh, [-104, -58, 26], 58, 15, 2.2, 1.15, 0, frame * 0.02, PRO_PALETTE.red);
  springMeshX(mesh, [-96, -58, 34], 58, 15, 2.2, 1.15, 0, frame * 0.02 + 2, PRO_PALETTE.blue);

  // Motor housing, vents, copper coil and rotating magnet.
  const motorX = -124 - explode * 16;
  cylinderX(mesh, [motorX, 0, 0], 74, 43, PRO_PALETTE.gold, { segments: 36 });
  cylinderX(mesh, [motorX - 40, 0, 0], 10, 36, PRO_PALETTE.steel, { segments: 32 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(mesh, [motorX - 18, Math.cos(a) * 43, Math.sin(a) * 43], [26, 7, 5],
      ['#2a1604', '#4a2a08', '#6b3503'], -a);
  }
  // Cutaway face: dark disc, copper windings, two-pole magnet rotor.
  cylinderX(mesh, [motorX + 38, 0, 0], 4, 34, ['#05081d', '#0a112d', '#16224d'], { segments: 36 });
  springMeshX(mesh, [motorX + 42, 0, 0], 10, 25, 3.4, 5, 0, angle * 0.15, PRO_PALETTE.copper);
  const ma = angle;
  box(mesh, [motorX + 44, Math.cos(ma) * 11, Math.sin(ma) * 11], [7, 24, 17], PRO_PALETTE.red, -ma);
  box(mesh, [motorX + 44, -Math.cos(ma) * 11, -Math.sin(ma) * 11], [7, 24, 17], PRO_PALETTE.blue, -ma);
  cylinderX(mesh, [motorX + 58, 0, 0], 34, 7, PRO_PALETTE.steel, { segments: 18 });

  // Two planetary stages: 4:1 x 4:1 = 16:1. Stage 2 sun is driven by
  // stage 1 carrier, exactly as the angle chain below states.
  const stage1 = planetaryStage(mesh, -46, angle, explode, PRO_PALETTE.gold);
  const stage2Sun = stage1.carrierAngle;
  const stage2 = planetaryStage(mesh, 26 + explode * 26, stage2Sun, explode, PRO_PALETTE.gold);
  // Inter-stage shaft.
  cylinderX(mesh, [-8 + explode * 8, 0, 0], 42, 6.5, PRO_PALETTE.steel, { segments: 16 });

  // Clutch spring, torque band with balls, chuck, bit and screw.
  const springCx = 92 + explode * 40;
  springMeshX(mesh, [springCx, 0, 0], 48, 24, 3.6, 6, compression, angle / 16, ['#10275e', '#1d4e9e', '#2f7fd0', '#63b3ed']);
  cylinderX(mesh, [springCx - 28, 0, 0], 8, 29, PRO_PALETTE.steel, { segments: 32 });
  cylinderX(mesh, [springCx + 27, 0, 0], 14, 31, PRO_PALETTE.gold, { segments: 36 });
  for (let i = 0; i < 6; i++) {
    const a = angle / 16 + (i / 6) * Math.PI * 2;
    sphere(mesh, [springCx - 22, Math.cos(a) * 27, Math.sin(a) * 27], 4.6, PRO_PALETTE.steel);
  }
  const chuckX = 134 + explode * 44;
  cylinderX(mesh, [chuckX, 0, 0], 30, 23, PRO_PALETTE.steel, { segments: 32, radius2: 13 });
  for (let i = 0; i < 3; i++) {
    const a = angle / 16 + (i / 3) * Math.PI * 2;
    box(mesh, [chuckX + 20, Math.cos(a) * 8, Math.sin(a) * 8], [24, 7, 7], PRO_PALETTE.steel, -a);
  }
  const advance = keys(frame, [[0,0],[60,6],[180,6],[480,6],[570,10],[600,10]]);
  cylinderX(mesh, [chuckX + 34 + advance, 0, 0], 34, 5.5, PRO_PALETTE.steel, { segments: 16 });
  springMeshX(mesh, [chuckX + 34 + advance, 0, 0], 30, 6.5, 1.5, 7, 0, angle / 16, PRO_PALETTE.steel);
  cylinderX(mesh, [chuckX + 56 + advance, 0, 0], 12, 5, PRO_PALETTE.steel, { segments: 14, radius2: 0.5 });

  renderMesh(r, mesh, cam);

  // Floor reflection streaks and contact shadow (screen-space finish).
  for (let i = 0; i < 40; i++) {
    const x = 24 + hash01(i, 7, 8) * 300;
    const y = 452 + hash01(i, 8, 8) * 64;
    const len = 10 + hash01(i, 9, 8) * 42;
    r.line(x, y, x + len, y, i % 5 === 0 ? '#8f9bbb' : i % 3 === 0 ? '#7c4a08' : '#1a2a63', i % 7 === 0 ? 2 : 1);
  }
  const sparkAge = Math.max(eventPulse(frame, 62, 14), eventPulse(frame, 562, 14));
  const screwTip = project(cam, [162, 0, 0]);
  if (sparkAge > 0.05) sparks(r, screwTip.x, screwTip.y, sparkAge, 30, 97);
  if (frame >= 545) sparks(r, screwTip.x, screwTip.y, ((frame - 545) % 8) / 8, 16, frame);

  // Torque-band numbers projected from the 3D band.
  for (let n = 1; n <= 3; n++) {
    const a = -Math.PI / 2 + (n - 1) * 0.52 + compression * 0.7;
    const p = project(cam, [springCx + 34, Math.cos(a) * 31, Math.sin(a) * 31]);
    if (p.x > 8 && p.x < r.width - 10) drawText(r, String(n), p.x - 3, p.y - 4, '#171b31', 1, '#fff3b0');
  }
  const battP = project(cam, [-64, -138, 48]);
  drawText(r, 'BATTERY 18V', Math.max(10, battP.x - 62), Math.min(548, battP.y), '#fff3cf', 2);
  const motorP = project(cam, [motorX, 52, 0]);
  drawText(r, 'MOTOR', Math.max(10, motorP.x - 18), Math.max(150, motorP.y - 14), '#fcda60', 1);

  // Story: scene 1 hook, scene 2 planetary macro, scene 3 torque conclusion.
  const scene = chapter * 3 + (frame < 180 ? 1 : frame < 420 ? 2 : 3);
  const title = scene === 1 ? 'TOO FAST?' : scene === 2 ? 'PLANET GEARS' : '16x TORQUE';
  const subtitle = scene === 1 ? (frame < 90 ? 'FAST BUT WEAK' : 'CLOSE-UP: THE BIT') : scene === 2 ? '128x SLOW-MO VIEW' : 'TORQUE x16 IDEAL';
  drawChapterBanner(r, ((scene-1)%9)+1, title, subtitle, popIn(frame % 180 + 5, 0, 10));
  drawChapterProgress(r, frame, 116);

  const sunP = project(cam, [-38, 6, 16]);
  const planetP = project(cam, stage1.planetCenters[0]);
  const ringP = project(cam, [26 + explode * 26 - explode * 16, 52, 18]);
  const outP = project(cam, [chuckX + 22, 14, 0]);
  if (frame >= 210 && frame < 270) {
    drawCallout(r, 'SUN GEAR', 16, 448, sunP.x, sunP.y, segment(frame, 205, 210));
  } else if (frame >= 285 && frame < 345) {
    drawCallout(r, 'PLANETS', 244, 150, planetP.x, planetP.y, segment(frame, 280, 285));
  } else if (frame >= 360 && frame < 415) {
    drawCallout(r, 'FIXED RING', 222, 448, ringP.x, ringP.y, segment(frame, 355, 360));
  } else if (frame >= 470 && frame < 535) {
    drawCallout(r, 'OUTPUT', 244, 150, outP.x, outP.y, segment(frame, 465, 470));
  }

  const slow = slowFactorAt(frame);
  const state = slow === 1 ? 'REAL' : `${slow}x SLOW`;
  const level = slow === 1 ? 1 : slow === 128 ? 0.16 : 0.48;
  drawHudV2(r, state, String(MOTOR_RPM), String(OUTPUT_RPM), level, frame);
  drawText(r, 'SLOW-MO IS VIEW ONLY', r.width - 142, 48, '#8f9bbb', 1); drawText(r, 'ILLUSTRATIVE RPM', r.width - 142, 36, '#8f9bbb', 1);

  if (frame >= 450 && frame < 590) {
    const ratio = frame < 500 ? 4 : 16; // discrete stage ratio, never a fake intermediate
    drawForceMeter(r, 'IDEAL X', ratio, 16, 196, 566);
  }
  for (let i = 0; i < 8; i++) {
    const active = b.index % 8 === i;
    r.rect(18 + i * 42, 626, 30, 5, active ? '#fdc01d' : '#2b3352');
    if (active) r.rect(18 + i * 42, 624, 30, 2, '#ffffff');
  }
  return r;
}

// MOTION-QUALITY-001 (refined): directional rotational streaks via
// dense temporal supersampling over a capped shutter arc. The shaft
// still advances shaftRateRadPerFrame per frame; only the exposure
// window is capped, so samples are a few degrees apart and read as a
// continuous streak instead of sparse double-exposure copies. Because
// every component angle derives from the one shaft angle, slower parts
// (carrier /4, output /16) automatically receive proportionally less
// blur, stationary parts and HUD stay bit-identical, and averaging true
// mesh renders cannot leak outside the swept silhouette. Triangular
// weights keep the mid-interval pose dominant so teeth, hubs and
// shafts remain recognisable.
export function boundaryBlendAt(_frame: number): number { return 0; }
export function motionSamplesAt(frame: number): number {
  const slow = slowFactorAt(frame);
  if (slow === 1) return 16;
  if (slow === 16) return 12;
  return 1;
}
/** Capped shutter fraction: exposure arc / full frame travel.
 * REAL: 3.0/41.888 = 7.2% (about a 26-degree shutter).
 * 16x: 1.6/2.618 = 61.1% (about a 220-degree shutter).
 * This is capped shutter exposure, not full-frame integration;
 * angular velocity itself is unchanged. */
export function shutterFractionAt(frame: number): number {
  return exposureArcAt(frame) / shaftRateRadPerFrame(frame);
}
/** Mechanical centre pose shared by sharp and blurred renders. */
export function centreAngleAt(frame: number): number {
  return shaftAngleAt(frame) + shaftRateRadPerFrame(frame) / 2;
}
export function exposureArcAt(frame: number): number {
  const slow = slowFactorAt(frame);
  const rate = shaftRateRadPerFrame(frame);
  if (slow === 1) return Math.min(rate, 3.0 + boundaryBlendAt(frame) * (2 * Math.PI - 3.0));
  if (slow === 16) return Math.min(rate, 1.6);
  return rate;
}

export function gearMountPositions(frame: number) {
  const { explode } = timelineStateAt(frame);
  return {
    axis: [1, 0, 0] as const,
    stage1Sun: [-46 + explode * 4, 0, 0],
    stage1Ring: [-46 - explode * 16, 0, 0],
    stage2SunFrontGear: [26 + explode * 26 + explode * 4, 0, 0],
    stage2Ring: [26 + explode * 26 - explode * 16, 0, 0],
    stage2Carrier: [26 + explode * 26 + 11 + explode * 10, 0, 0],
    chuck: [134 + explode * 44, 0, 0],
  };
}
export function renderBenchmarkV2Frame(
  inputFrame: number,
  options: { motionBlur?: boolean; fixedCamera?: boolean } = {},
): Rasterizer {
  const frame = ((inputFrame % BENCH2.frames) + BENCH2.frames) % BENCH2.frames;
  // No forced frame-119 identity: the final frame renders its natural
  // state and loop continuity is measured, not assumed.
  const samples = options.motionBlur === false ? 1 : motionSamplesAt(frame);
  const centre = centreAngleAt(frame);
  if (samples === 1) return renderSceneAtAngle(frame, centre, options.fixedCamera);
  const arc = exposureArcAt(frame);
  const acc = new Float32Array(BENCH2.width * BENCH2.height * 4);
  let weightSum = 0;
  for (let i = 0; i < samples; i++) {
    const t = samples === 1 ? 0.5 : i / (samples - 1);
    const w = 1 - Math.abs(t - 0.5) * 1.2; // triangular, centre-dominant
    weightSum += w;
    const sub = renderSceneAtAngle(frame, centre + (t - 0.5) * arc, options.fixedCamera);
    for (let j = 0; j < acc.length; j++) acc[j] += (sub.data[j] * w);
  }
  const out = new Rasterizer(BENCH2.width, BENCH2.height);
  for (let j = 0; j < acc.length; j++) out.data[j] = Math.round(acc[j] / weightSum);
  return out;
}

export const BENCH2_EVENTS = [
  { frame: 0, time: 0.0, kind: 'chapter', note: 'scene 1 hook, REAL speed' },
  { frame: 62, time: 2.07, kind: 'spark', note: 'screw bites plate' },
  { frame: 90, time: 3.0, kind: 'whoosh', note: '16x bit close-up' },
  { frame: 180, time: 6.0, kind: 'chapter', note: 'scene 2 planetary macro, 128x' },
  { frame: 210, time: 7.0, kind: 'label', note: 'SUN GEAR callout' },
  { frame: 285, time: 9.5, kind: 'label', note: 'PLANETS callout' },
  { frame: 360, time: 12.0, kind: 'label', note: 'FIXED RING callout' },
  { frame: 420, time: 14.0, kind: 'chapter', note: 'scene 3 wide system, 16x' },
  { frame: 470, time: 15.67, kind: 'label', note: 'OUTPUT callout' },
  { frame: 500, time: 16.67, kind: 'ratchet', note: 'ideal torque x16' },
  { frame: 540, time: 18.0, kind: 'finale', note: 'REAL speed finale' },
  { frame: 562, time: 18.73, kind: 'spark', note: 'final screw contact' },
] as const;


