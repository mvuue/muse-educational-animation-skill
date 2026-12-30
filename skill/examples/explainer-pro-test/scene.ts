// Four-second Explainer Pro benchmark chapter: "WHY GEARS?"
// Original code-drawn mechanism, 360x640 hard-pixel buffer, 120 frames,
// 120 BPM beat grid. Every frame is a pure function of its frame number.

import { drawText } from '../../scripts/bitmap-font.ts';
import { clamp01, easeInOut, hash01, lerp, rampColor, segment } from '../../scripts/dithering.ts';
import { beat, eventPulse, popIn, PRO_SPEC } from '../../scripts/explainer-pro.ts';
import { drawCallout, drawChapterBanner, drawForceMeter, drawHud } from '../../scripts/hud.ts';
import { OUTLINE, Rasterizer, type Point } from '../../scripts/rasterizer.ts';
import {
  PRO_PALETTE,
  coilX,
  cylinderX,
  dustField,
  gear,
  glowDisc,
  metalPlate,
  ringGear,
  rivet,
  screwX,
  sparks,
  springX,
} from '../../scripts/volumetric.ts';

export const BENCH = {
  width: PRO_SPEC.bufferWidth,
  height: PRO_SPEC.bufferHeight,
  scale: PRO_SPEC.scale,
  fps: PRO_SPEC.fps,
  frames: 120,
  keyframes: [0, 15, 30, 45, 60, 75, 90, 105, 119],
} as const;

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

function speedAt(frame: number): number {
  if (frame < 15) return 0.85;
  if (frame < 75) return 0.075;
  if (frame < 105) return 0.24;
  return 0.85;
}
function shaftAngle(frame: number): number {
  let a = 0;
  for (let i = 0; i < frame; i++) a += speedAt(i);
  return a;
}

export function renderBenchmarkFrame(inputFrame: number): Rasterizer {
  const frame = ((inputFrame % BENCH.frames) + BENCH.frames) % BENCH.frames;
  if (frame === 119) return renderBenchmarkFrame(0);
  const r = new Rasterizer(BENCH.width, BENCH.height);
  const b = beat(frame);

  // Continuous cinematic camera: hook -> gear close-up -> pull-back ->
  // screw push-in -> opening composition for the loop.
  const camX = keys(frame, [[0, 186], [15, 178], [45, 162], [75, 176], [90, 194], [105, 190], [119, 186]]);
  const camY = keys(frame, [[0, 318], [30, 306], [60, 312], [90, 320], [119, 318]]);
  const zoom = keys(frame, [[0, 1.12], [15, 1.2], [45, 1.34], [75, 1.04], [90, 1.1], [105, 1.18], [119, 1.12]]);
  const X = (x: number) => 180 + (x - camX) * zoom;
  const Y = (y: number) => 335 + (y - camY) * zoom;
  const S = (v: number) => v * zoom;

  const explode = keys(frame, [[0, 0], [15, 0.15], [45, 1], [75, 0.72], [90, 0.25], [105, 0], [119, 0]]);
  const angle = shaftAngle(frame);
  const carrier = angle / 5.2;
  const fast = frame < 15 || frame >= 105;

  // --- Environment: navy depth, glow, parallax gears, dust -----------------
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      const t = 0.08 + (1 - y / r.height) * 0.2 + Math.max(0, 1 - Math.hypot(x - 180, y - 330) / 330) * 0.34;
      r.set(x, y, rampColor(PRO_PALETTE.navy, t, x, y));
    }
  }
  glowDisc(r, X(172), Y(305), S(190), PRO_PALETTE.navy, 0.95);
  glowDisc(r, X(292), Y(285), S(58), PRO_PALETTE.gold, 0.12 + b.pulse * 0.04);
  // Parallax background gears move against the camera.
  gear(r, 18 - (camX - 180) * 0.22, 176, 42, 18, -angle * 0.08, ['#0a112d', '#111a3d', '#1a2a63', '#24376f'], { depth: 3, hole: 12 });
  gear(r, 344 - (camX - 180) * 0.3, 512, 50, 22, angle * 0.06, ['#0a112d', '#111a3d', '#1a2a63', '#24376f'], { depth: 3, hole: 14 });
  dustField(r, frame, 54, 19, '#ffe9a8');

  for (const rr of [92, 118, 144]) {
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2 + frame * 0.0015;
      if (i % 3 !== 0) r.set(X(164) + Math.cos(a) * S(rr), Y(285) + Math.sin(a) * S(rr), '#24376f');
    }
  }
  for (let i = 0; i < 12; i++) r.line(18 + i * 30, 132, 18 + i * 30, i % 3 === 0 ? 146 : 140, '#2c4390', 2);

  // Golden work plate on the right, with rivets and a target hole.
  metalPlate(r, X(322), Y(138), S(52), S(356), PRO_PALETTE.gold);
  r.ellipse(X(328), Y(285), S(12), S(16), '#2a1604', true);
  r.ellipse(X(328), Y(285), S(7), S(10), '#0d0903', false);
  for (let i = 0; i < 6; i++) rivet(r, X(340), Y(168 + i * 58), Math.max(3, S(4)));

  // Glossy floor reflection: coloured streaks under the machine.
  for (let i = 0; i < 44; i++) {
    const x = 28 + hash01(i, 3, 8) * 292;
    const y = 438 + hash01(i, 4, 8) * 58;
    const len = 12 + hash01(i, 5, 8) * 44;
    const col = i % 5 === 0 ? '#8f9bbb' : i % 3 === 0 ? '#7c4a08' : '#1a2a63';
    r.line(X(x), Y(y), X(x + len), Y(y), col, i % 7 === 0 ? 2 : 1);
  }
  r.ellipse(X(178), Y(436), S(150), S(9), '#05081d', false);

  const axisY = 285;

  // Support struts and shelf tie the cutaway to the battery base.
  r.line(X(58), Y(338), X(76), Y(452), OUTLINE, Math.max(5, S(8)));
  r.line(X(58), Y(338), X(76), Y(452), '#444e72', Math.max(3, S(5)));
  r.line(X(196), Y(350), X(178), Y(452), OUTLINE, Math.max(5, S(8)));
  r.line(X(196), Y(350), X(178), Y(452), '#444e72', Math.max(3, S(5)));
  r.shadedRect(X(34), Y(448), S(196), S(10), PRO_PALETTE.steel);
  for (let i = 0; i < 6; i++) rivet(r, X(52 + i * 34), Y(453), 3);

  // --- Battery pack and energy path ---------------------------------------
  const battY = 472 + explode * 12;
  for (let i = 0; i < 5; i++) {
    const cx = 62 + i * 27;
    cylinderX(r, X(cx - 11), Y(battY), S(22), S(17), PRO_PALETTE.blue, { ribs: 6 });
    r.ellipse(X(cx + 11), Y(battY), S(5), S(17), PRO_PALETTE.steel, true);
    r.set(X(cx - 5), Y(battY - 10), '#ffffff');
  }
  r.shadedRect(X(42), Y(battY + 18), S(150), S(16), PRO_PALETTE.steel);
  drawText(r, 'BATTERY 18V', X(72), Y(battY + 21), '#fff3cf', 2);
  const wireColors = ['#e4572e', '#63ffb0', '#63b3ed'];
  for (let i = 0; i < 3; i++) {
    const pts: Point[] = [
      [X(76 + i * 22), Y(battY - 16)],
      [X(58 + i * 14), Y(414)],
      [X(48 + i * 10), Y(360)],
      [X(54 + i * 9), Y(332)],
    ];
    r.polyline(pts, OUTLINE, 4);
    r.polyline(pts, wireColors[i], 2);
    const u = (frame / 30 + i / 3) % 1;
    const px = lerp(pts[0][0], pts[3][0], u);
    const py = lerp(pts[0][1], pts[3][1], u) + Math.sin(u * Math.PI) * -18;
    r.shadedBall(px, py, 4, PRO_PALETTE.gold, true);
  }

  // --- Motor: housing, vents, copper coil, rotating magnet ----------------
  const motorX = 8 - explode * 20;
  cylinderX(r, X(motorX), Y(axisY), S(104), S(54), PRO_PALETTE.gold, { ribs: 13 });
  for (let i = 0; i < 6; i++) {
    r.line(X(motorX + 16 + i * 7), Y(axisY - 38), X(motorX + 20 + i * 7), Y(axisY - 18), '#6b3503', 3);
    r.line(X(motorX + 16 + i * 7), Y(axisY + 20), X(motorX + 20 + i * 7), Y(axisY + 40), '#6b3503', 3);
  }
  r.shadedRect(X(motorX + 26), Y(axisY - 50), S(54), S(17), PRO_PALETTE.steel);
  drawText(r, 'MOTOR', X(motorX + 32), Y(axisY - 46), '#fcda60', 1);
  // Cutaway window with coil and magnet rotor.
  r.ellipse(X(motorX + 66), Y(axisY - 4), S(34), S(38), OUTLINE, false);
  r.ellipse(X(motorX + 66), Y(axisY - 4), S(31), S(35), '#10162e', false);
  coilX(r, X(motorX + 42), Y(axisY - 4), S(48), S(24), 7, 0.35 + b.pulse * 0.45);
  const mx = X(motorX + 66);
  const my = Y(axisY - 4);
  const ma = angle * 0.9;
  for (const side of [0, 1]) {
    const a0 = ma + side * Math.PI;
    const pts: Point[] = [[mx, my]];
    for (let i = 0; i <= 10; i++) {
      const a = a0 + (i / 10) * Math.PI;
      pts.push([mx + Math.cos(a) * S(19), my + Math.sin(a) * S(19)]);
    }
    r.polygon(pts, side ? PRO_PALETTE.blue : PRO_PALETTE.red, true);
  }
  drawText(r, 'N', mx + Math.cos(ma + Math.PI / 2) * S(11) - 3, my + Math.sin(ma + Math.PI / 2) * S(11) - 4, '#ffffff', 1);
  drawText(r, 'S', mx + Math.cos(ma - Math.PI / 2) * S(11) - 3, my + Math.sin(ma - Math.PI / 2) * S(11) - 4, '#ffffff', 1);
  r.shadedBall(mx, my, S(6), PRO_PALETTE.steel, true);
  // Shaft from motor to sun gear, with speed arcs when fast.
  cylinderX(r, X(motorX + 100), Y(axisY), S(42), S(8), PRO_PALETTE.steel, { ribs: 5 });
  if (fast) {
    for (let i = 0; i < 7; i++) {
      const a = angle + i * 0.55;
      r.line(X(126) + Math.cos(a) * S(16), Y(axisY) + Math.sin(a) * S(16),
             X(126) + Math.cos(a + 0.7) * S(16), Y(axisY) + Math.sin(a + 0.7) * S(16), '#d7e2f2', 2);
    }
  }

  // --- Planetary gearbox ----------------------------------------------------
  const gearCx = 164 + explode * 4;
  const gearCy = axisY;
  ringGear(r, X(gearCx + explode * 10), Y(gearCy), S(78), 36, carrier * 0.12);
  // Carrier arms behind planets.
  for (let i = 0; i < 3; i++) {
    const a = carrier + (i / 3) * Math.PI * 2;
    r.line(X(gearCx), Y(gearCy), X(gearCx + Math.cos(a) * 37), Y(gearCy + Math.sin(a) * 37), OUTLINE, Math.max(5, S(9)));
    r.line(X(gearCx), Y(gearCy), X(gearCx + Math.cos(a) * 37), Y(gearCy + Math.sin(a) * 37), '#c12735', Math.max(3, S(6)));
  }
  const planetCenters: Point[] = [];
  for (let i = 0; i < 3; i++) {
    const a = carrier + (i / 3) * Math.PI * 2;
    const orbit = 37 + explode * 11;
    const px = gearCx + Math.cos(a) * orbit;
    const py = gearCy + Math.sin(a) * orbit;
    planetCenters.push([px, py]);
    gear(r, X(px), Y(py), S(22), 14, -angle * 0.72 + i, PRO_PALETTE.steel, { depth: S(2), hole: S(6) });
  }
  gear(r, X(gearCx), Y(gearCy), S(20), 12, angle, PRO_PALETTE.gold, { depth: S(3), hole: S(7) });
  if (fast) {
    for (let i = 0; i < 10; i++) {
      const a = angle * 1.2 + i * 0.63;
      r.line(X(gearCx) + Math.cos(a) * S(34), Y(gearCy) + Math.sin(a) * S(34),
             X(gearCx) + Math.cos(a + 0.55) * S(34), Y(gearCy) + Math.sin(a + 0.55) * S(34), '#fff3b0', 2);
    }
  }

  // --- Clutch spring, numbered ring and balls ------------------------------
  const springX0 = 240 + explode * 12;
  const compression = keys(frame, [[0, 0.15], [60, 0.2], [75, 0.85], [90, 0.55], [105, 0.3], [119, 0.15]]);
  springX(r, X(springX0), Y(axisY), S(46), S(25), 6, compression, angle * 0.25);
  for (let i = 0; i < 6; i++) {
    const a = carrier * 2 + (i / 6) * Math.PI * 2;
    r.shadedBall(X(springX0 - 8) + Math.cos(a) * S(4), Y(axisY) + Math.sin(a) * S(30), S(5), PRO_PALETTE.steel, true);
  }
  // Numbered torque band around the spring.
  cylinderX(r, X(springX0 + 24), Y(axisY), S(14), S(38), PRO_PALETTE.gold, { ribs: 5 });
  for (let n = 1; n <= 6; n++) {
    const a = -Math.PI / 2 + (n - 1) * 0.52 + compression * 0.7;
    drawText(r, String(n), X(springX0 + 31) + Math.cos(a) * S(4) - 3, Y(axisY) + Math.sin(a) * S(34) - 4, '#171b31', 1, '#fff3b0');
  }

  // --- Chuck, bit and screw --------------------------------------------------
  const chuckX = 296 + explode * 8;
  cylinderX(r, X(chuckX - 16), Y(axisY), S(28), S(22), PRO_PALETTE.steel, { ribs: 6 });
  for (let i = -1; i <= 1; i++) {
    const jaw: Point[] = [
      [X(chuckX + 8), Y(axisY + i * 13 - 5)],
      [X(chuckX + 30), Y(axisY + i * 4 - 2)],
      [X(chuckX + 30), Y(axisY + i * 4 + 3)],
      [X(chuckX + 8), Y(axisY + i * 13 + 6)],
    ];
    r.polygon(jaw, PRO_PALETTE.steel, true);
  }
  const screwAdvance = keys(frame, [[0, 0], [90, 2], [105, 9], [112, 9], [119, 0]]);
  screwX(r, X(chuckX + 24 + screwAdvance), Y(axisY), S(34), S(6), angle);
  const sparkAge = eventPulse(frame, 97, 14);
  if (sparkAge > 0.05) sparks(r, X(328), Y(axisY), sparkAge, 30, 97);
  if (frame >= 105) sparks(r, X(328), Y(axisY), ((frame - 105) % 8) / 8, 18, frame);

  // --- Labels, HUD and banners ----------------------------------------------
  const subtitle =
    frame < 30 ? 'FAST BUT WEAK' :
    frame < 60 ? 'PLANETS SHARE LOAD' :
    frame < 90 ? '16x TORQUE' :
    frame < 112 ? 'SLOWER. STRONGER.' : 'FAST BUT WEAK';
  drawChapterBanner(r, 2, 'WHY GEARS?', subtitle, popIn(frame, 0, 10));

  if (frame >= 30 && frame < 48) {
    drawCallout(r, 'SUN GEAR', 18, 438, X(gearCx), Y(gearCy + 16), segment(frame, 27, 32));
  } else if (frame >= 45 && frame < 63) {
    drawCallout(r, 'PLANETS', 238, 150, X(planetCenters[0][0]), Y(planetCenters[0][1]), segment(frame, 42, 47));
  } else if (frame >= 60 && frame < 78) {
    drawCallout(r, 'RING GEAR', 226, 438, X(gearCx + 56), Y(gearCy + 46), segment(frame, 57, 62));
  } else if (frame >= 90 && frame < 108) {
    drawCallout(r, 'OUTPUT', 238, 150, X(chuckX + 18), Y(axisY - 18), segment(frame, 87, 92));
  }

  const left = frame < 15 ? 'REAL SPEED' : frame < 75 ? '128x SLOW' : frame < 105 ? '16x SLOW' : 'REAL SPEED';
  const rpm = frame < 15 ? '12000' : frame < 75 ? '94' : frame < 105 ? '750' : '12000';
  const level = frame < 15 ? 1 : frame < 75 ? 0.16 : frame < 105 ? 0.48 : 1;
  drawHud(r, left, 'MOTOR RPM', rpm, level, frame);

  if (frame >= 68) {
    const force = keys(frame, [[68, 2], [75, 6], [90, 12], [105, 16], [119, 16]]);
    drawForceMeter(r, 'TORQUE', force, 16, 196, 566);
  }
  // Beat ticks along the bottom edge: visible proof of the sync grid.
  for (let i = 0; i < 8; i++) {
    const active = b.index % 8 === i;
    r.rect(18 + i * 42, 626, 30, 5, active ? '#fdc01d' : '#2b3352');
    if (active) r.rect(18 + i * 42, 624, 30, 2, '#ffffff');
  }
  return r;
}

export const BENCH_EVENTS = [
  { frame: 0, time: 0.0, kind: 'chapter', note: 'banner + motor at real speed' },
  { frame: 15, time: 0.5, kind: 'whoosh', note: 'camera dives, speed drops to 128x slow' },
  { frame: 30, time: 1.0, kind: 'label', note: 'SUN GEAR callout' },
  { frame: 45, time: 1.5, kind: 'label', note: 'PLANETS callout, exploded view' },
  { frame: 60, time: 2.0, kind: 'label', note: 'RING GEAR callout' },
  { frame: 75, time: 2.5, kind: 'ratchet', note: 'spring compresses, torque meter rises' },
  { frame: 90, time: 3.0, kind: 'assemble', note: 'parts reassemble, OUTPUT callout' },
  { frame: 97, time: 3.23, kind: 'spark', note: 'screw bites the plate, sparks' },
  { frame: 105, time: 3.5, kind: 'finale', note: 'real speed returns, impact' },
] as const;

export function loopDifference(): number {
  const a = renderBenchmarkFrame(0);
  const z = renderBenchmarkFrame(119);
  let diff = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (a.data[i] !== z.data[i] || a.data[i + 1] !== z.data[i + 1] || a.data[i + 2] !== z.data[i + 2]) diff++;
  }
  return diff;
}

export function determinismDifference(): number {
  const a = renderBenchmarkFrame(60);
  const z = renderBenchmarkFrame(60);
  let diff = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (a.data[i] !== z.data[i] || a.data[i + 1] !== z.data[i + 1] || a.data[i + 2] !== z.data[i + 2]) diff++;
  }
  return diff;
}

export { clamp01 };
