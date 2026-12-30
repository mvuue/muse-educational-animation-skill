// Deterministic frame renderer for the Pixel Science paper-cut example.
//
// Every frame is a pure function of its frame number: no Math.random, no
// Date, no state between frames. Procedural variation uses seeded hashes.
// The Remotion composition is only a display shell around this buffer:
// 270x480 internal pixels, shown at exactly 4x (1080x1920), 30 fps,
// 228 frames, and frame 227 is pixel-identical to frame 0.

import { drawText, drawTextCentered, textWidth } from './bitmap-font.ts';
import {
  clamp01,
  easeIn,
  easeInOut,
  easeOut,
  easeOutBack,
  hash01,
  lerp,
  rampColor,
  segment,
} from './dithering.ts';
import { OUTLINE, Rasterizer, type Point } from './rasterizer.ts';

export const SPEC = {
  width: 270,
  height: 480,
  outputWidth: 1080,
  outputHeight: 1920,
  scale: 4,
  fps: 30,
  frames: 228,
  durationSeconds: 7.6,
} as const;

export const KEYFRAMES = [0, 30, 80, 108, 136, 160, 175] as const;

const SKIN = ['#7e3f3a', '#ad6148', '#d98a62', '#f4b98c', '#ffd9b4', '#ffeed6'];
const SKIN_FOLDED = ['#6e3532', '#9c523e', '#c67a54', '#e8a878', '#f7c9a0'];
const CUFF = ['#123a86', '#1f5fc4', '#2f80ed', '#78b4ff'];
const BG_GLOW = ['#1a1140', '#2c1c62', '#47308c', '#6d4bb8', '#9a72dc'];
const SUNSET = ['#241a5c', '#5a3590', '#c05a92', '#ff9a7a', '#ffd08a'];
const PAPER = ['#b9c4de', '#dbe4f4', '#f4f7ff', '#ffffff'];
const SPACE = ['#070b1c', '#0d1430', '#152048'];
const EPIDERMIS = ['#8e3f4e', '#d07a72', '#f2ab90', '#ffd6b4'];
const DERMIS = ['#7c2246', '#a83a5c', '#d05f76', '#ee8c93'];
const FAT = ['#a8641e', '#e0a030', '#ffd05a', '#fff0a4'];
const MUSCLE = ['#4a0f28', '#741a35', '#a02c42', '#c84a50'];
const BLOOD = ['#5c0f22', '#941b32', '#c92a3e', '#ef5a52'];
const NERVE = ['#b8860b', '#f2c230', '#ffd94e', '#fff3a0'];
const REPAIR = ['#2f6fb8', '#5aa7e8', '#9fd4ff', '#dff4ff'];

/** Frame 227 duplicates frame 0 so the 228-frame loop is seamless. */
export function loopFrame(frame: number): number {
  const f = ((Math.round(frame) % SPEC.frames) + SPEC.frames) % SPEC.frames;
  return f === SPEC.frames - 1 ? 0 : f;
}

export function renderPaperCutFrame(frame: number): Rasterizer {
  const f = loopFrame(frame);
  const out = new Rasterizer(SPEC.width, SPEC.height);

  if (f < 47) {
    drawZoomedFingertip(out, f);
    return out;
  }
  if (f < 57) {
    const under = new Rasterizer(SPEC.width, SPEC.height);
    drawCrossSection(under, f);
    const above = new Rasterizer(SPEC.width, SPEC.height);
    drawZoomedFingertip(above, f);
    dissolve(out, above, under, segment(f, 47, 57));
    return out;
  }
  if (f < 180) {
    drawCrossSection(out, f);
    return out;
  }
  if (f < 189) {
    const under = new Rasterizer(SPEC.width, SPEC.height);
    drawCrossSection(under, 179);
    const above = new Rasterizer(SPEC.width, SPEC.height);
    drawZoomedFingertip(above, f);
    dissolve(out, under, above, segment(f, 180, 189));
    return out;
  }
  drawZoomedFingertip(out, f);
  return out;
}

export function renderFrame(frame: number): Uint8ClampedArray {
  return renderPaperCutFrame(frame).data;
}

/** Blocky dithered dissolve, revealing from the centre outward. */
function dissolve(out: Rasterizer, from: Rasterizer, to: Rasterizer, p: number): void {
  const block = 4;
  for (let y = 0; y < SPEC.height; y++) {
    for (let x = 0; x < SPEC.width; x++) {
      const bx = Math.floor(x / block);
      const by = Math.floor(y / block);
      const dist = Math.hypot(bx * block + 3 - 135, by * block + 3 - 200) / 300;
      const threshold = dist * 0.9 + hash01(bx, by, 41) * 0.18;
      const src = p * 1.2 > threshold ? to : from;
      out.copyPixelFrom(src, x, y, x, y);
    }
  }
}

function zoomAt(f: number): { zoom: number; progress: number } {
  if (f >= 36 && f < 57) {
    const p = easeInOut(segment(f, 36, 57));
    return { zoom: Math.exp(lerp(0, Math.log(6), p)), progress: p };
  }
  if (f >= 180 && f < 202) {
    const p = easeOut(segment(f, 180, 202));
    return { zoom: Math.exp(lerp(Math.log(6), 0, p)), progress: 1 - p };
  }
  if (f >= 57 && f < 180) return { zoom: 6, progress: 1 };
  return { zoom: 1, progress: 0 };
}

function drawZoomedFingertip(out: Rasterizer, f: number): void {
  const scene = new Rasterizer(SPEC.width, SPEC.height);
  drawFingertipWorld(scene, f);
  const { zoom, progress } = zoomAt(f);
  if (zoom <= 1.01) {
    out.data.set(scene.data);
    return;
  }
  // Camera dive into the cut on the finger pad, nearest-pixel sampling only.
  // The source centre travels from the frame centre to the cut as the zoom
  // grows, so the shot is continuous at 1x and centred on the cut at 7x.
  const cx = lerp(135, 130, progress);
  const cy = lerp(240, 112, progress);
  for (let y = 0; y < SPEC.height; y++) {
    for (let x = 0; x < SPEC.width; x++) {
      const sx = Math.round(cx + (x - 135) / zoom);
      const sy = Math.round(cy + (y - 240) / zoom);
      if (sx < 0 || sy < 0 || sx >= SPEC.width || sy >= SPEC.height) {
        out.set(x, y, BG_GLOW[0]);
      } else {
        out.copyPixelFrom(scene, sx, sy, x, y);
      }
    }
  }
}

function paperTipX(f: number): number {
  if (f <= 22) return lerp(82, 114, easeIn(segment(f, 0, 22)));
  if (f <= 36) return lerp(114, 74, easeOut(segment(f, 22, 36)));
  if (f < 196) return lerp(74, 30, easeOut(segment(f, 36, 56)));
  if (f <= 224) return lerp(30, 82, easeInOut(segment(f, 196, 224)));
  return 82;
}

function drawFingertipWorld(r: Rasterizer, f: number): void {
  // Dithered purple glow, brightest behind the finger.
  for (let y = 0; y < SPEC.height; y++) {
    for (let x = 0; x < SPEC.width; x++) {
      const d = Math.hypot(x - 138, y - 225) / 295;
      r.set(x, y, rampColor(BG_GLOW, clamp01(1 - d), x, y));
    }
  }
  drawWindow(r, f);
  drawShelf(r);
  drawDust(r, f, 26, 3);

  const shake =
    f >= 22 && f <= 38 ? Math.round(3 * Math.sin((f - 22) * 1.9) * Math.exp(-(f - 22) / 5)) : 0;
  const bob = Math.round(Math.sin((f / 227) * Math.PI * 4));
  drawHand(r, shake, bob);
  drawPaper(r, paperTipX(f), 108 + bob);
  drawCut(r, f, shake, bob);
}

function drawWindow(r: Rasterizer, f: number): void {
  const x = 14;
  const y = 34;
  const w = 66;
  const h = 88;
  r.rect(x - 3, y - 3, w + 6, h + 6, OUTLINE);
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      r.set(px, py, rampColor(SUNSET, (py - y) / h, px, py));
    }
  }
  // Dark buildings with blinking yellow windows.
  const buildings: Array<[number, number, number]> = [
    [x, 26, 20],
    [x + 18, 38, 16],
    [x + 34, 30, 18],
    [x + 50, 44, 16],
  ];
  for (const [bx, bh, bw] of buildings) {
    r.rect(bx, y + h - bh, bw, bh, '#1c1440');
    for (let wy = y + h - bh + 6; wy < y + h - 6; wy += 10) {
      for (let wx = bx + 4; wx < bx + bw - 4; wx += 8) {
        const lit = hash01(wx, wy, Math.floor(f / 18)) > 0.45;
        r.rect(wx, wy, 3, 4, lit ? '#ffd94e' : '#34245e');
      }
    }
  }
  r.rect(x + Math.floor(w / 2) - 1, y, 3, h, OUTLINE);
  r.rect(x, y + Math.floor(h / 2) - 1, w, 3, OUTLINE);
}

function drawShelf(r: Rasterizer): void {
  const books: Array<[number, number, string[]]> = [
    [202, 44, ['#7c2246', '#c92a3e', '#ef7a6a']],
    [214, 52, ['#123a86', '#2f80ed', '#78b4ff']],
    [226, 40, ['#8a5a12', '#e0a030', '#ffd05a']],
    [238, 48, ['#3c2a7a', '#6d4bb8', '#b79af0']],
  ];
  for (const [bx, bh, ramp] of books) {
    r.rect(bx - 1, 118 - bh - 1, 12, bh + 1, OUTLINE);
    r.shadedRect(bx, 118 - bh, 10, bh, ramp);
    r.rect(bx + 2, 118 - bh + 6, 6, 2, ramp[2]);
  }
  r.shadedBall(250, 104, 12, ['#8e2a5c', '#d14a8a', '#f78fc0', '#ffc4de']);
  r.rect(194, 118, 68, 5, OUTLINE);
  r.rect(196, 119, 64, 3, '#5a3a22');
}

function drawDust(r: Rasterizer, f: number, count: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    const baseX = 8 + hash01(i, 1, seed) * 254;
    const baseY = 10 + hash01(i, 2, seed) * 430;
    const cycles = 1 + Math.floor(hash01(i, 3, seed) * 2);
    const phase = hash01(i, 4, seed) * Math.PI * 2;
    const dx = Math.round(3 * Math.sin((f / 227) * Math.PI * 2 * cycles + phase));
    const dy = Math.round(4 * Math.cos((f / 227) * Math.PI * 2 * cycles + phase));
    const bright = hash01(i, 5, seed) > 0.6;
    r.set(baseX + dx, baseY + dy, bright ? '#cdbcf5' : '#8f7cc9');
  }
}

function drawHand(r: Rasterizer, shake: number, bob: number): void {
  const ox = shake;
  const oy = bob;
  // Silhouette outlines first, so palm, index finger and thumb root read as
  // one shape, then the skin fills inside them.
  r.capsule(138 + ox, 210 + oy, 30, 138 + ox, 112 + oy, 27, OUTLINE);
  r.ellipse(135 + ox, 292 + oy, 65, 84, OUTLINE);
  r.capsule(135 + ox, 335 + oy, 50, 135 + ox, 408 + oy, 46, OUTLINE);

  r.shadedCapsule(138 + ox, 210 + oy, 28, 138 + ox, 112 + oy, 25, SKIN, false);
  r.ellipse(135 + ox, 292 + oy, 63, 82, SKIN);
  r.shadedCapsule(135 + ox, 335 + oy, 48, 135 + ox, 408 + oy, 44, SKIN, false);

  // Three folded fingers across the palm.
  const foldedY = [248, 278, 308];
  for (let i = 0; i < 3; i++) {
    const y = foldedY[i] + oy;
    const x1 = 88 + ox + i * 4;
    const x2 = 176 + ox - i * 3;
    r.shadedCapsule(x1, y, 15, x2, y - 4, 14, SKIN_FOLDED, true);
    r.line(x1 + 24, y - 11, x1 + 24, y + 9, '#9c523e', 2);
    r.line(x2 - 26, y - 13, x2 - 26, y + 7, '#9c523e', 2);
  }

  // Thumb laid diagonally across the folded fingers.
  r.shadedCapsule(84 + ox, 338 + oy, 21, 166 + ox, 258 + oy, 16, SKIN, true);
  r.ellipse(160 + ox, 262 + oy, 8, 5, ['#d98a9a', '#f2b8c4', '#ffe0e6'], true);
  r.line(112 + ox, 306 + oy, 124 + ox, 318 + oy, '#ad6148', 2);

  // Index finger creases and fingerprint on the pad.
  r.line(120 + ox, 152 + oy, 156 + ox, 152 + oy, '#c67a54', 2);
  r.line(121 + ox, 184 + oy, 155 + ox, 184 + oy, '#c67a54', 2);
  for (const rad of [5, 8, 11, 14]) {
    for (let a = 0; a < Math.PI * 2; a += 0.18) {
      const px = 138 + ox + Math.cos(a) * rad;
      const py = 112 + oy + Math.sin(a) * rad * 1.25;
      if (py > 136 + oy) continue;
      r.set(px, py, '#d98a62');
    }
  }

  // Blue hoodie cuff.
  r.polygon(
    [
      [78 + ox, 384 + oy],
      [192 + ox, 384 + oy],
      [202 + ox, 480],
      [68 + ox, 480],
    ],
    CUFF,
    true,
  );
  for (let x = 88; x <= 186; x += 12) {
    r.line(x + ox, 390 + oy, x - 4 + ox, 478, '#123a86', 3);
    r.line(x + 4 + ox, 390 + oy, x + ox, 478, '#2f80ed', 2);
  }
  r.line(78 + ox, 384 + oy, 192 + ox, 384 + oy, OUTLINE, 3);
}

function drawPaper(r: Rasterizer, tipX: number, tipY: number): void {
  const sheet: Point[] = [
    [tipX, tipY],
    [tipX - 104, tipY - 44],
    [tipX - 126, tipY + 58],
    [tipX - 22, tipY + 86],
  ];
  const shadow: Point[] = sheet.map(([x, y]) => [x + 6, y + 8] as Point);
  r.polygon(shadow, '#241a52');
  r.polygon(sheet, PAPER, true);
  // Thin blue ruled lines following the sheet angle.
  for (let i = 0; i < 5; i++) {
    const t = i / 5;
    const x1 = lerp(tipX - 112, tipX - 30, t) + 8;
    const y1 = lerp(tipY - 30, tipY + 66, t);
    const x2 = lerp(tipX - 16, tipX - 12, t);
    const y2 = lerp(tipY - 6, tipY + 70, t);
    r.line(x1, y1, x2, y2, '#8fb4e8', 1);
  }
  r.line(tipX - 104, tipY - 44, tipX, tipY, '#ffffff', 2);
}

function drawCut(r: Rasterizer, f: number, shake: number, bob: number): void {
  const ox = shake;
  const oy = bob;
  if (f >= 24 && f < 180) {
    r.line(122 + ox, 104 + oy, 144 + ox, 118 + oy, '#8e1428', 3);
    r.line(123 + ox, 103 + oy, 143 + ox, 116 + oy, '#e02a3e', 2);
    const dropR = 1 + 4 * easeOut(segment(f, 24, 36));
    if (f < 56) r.shadedBall(146 + ox, 126 + oy, dropR, BLOOD);
  } else if (f >= 180 && f < 224) {
    // Faint pink scar that fades away as the loop resets.
    const fade = segment(f, 180, 224);
    const color = fade < 0.5 ? '#e89aa8' : '#f4b98c';
    r.line(124 + ox, 105 + oy, 142 + ox, 117 + oy, color, 2);
  }
}

// ---------------------------------------------------------------------------
// Cross-section under the skin
// ---------------------------------------------------------------------------

function woundOpen(f: number): number {
  if (f < 90) return 1;
  if (f < 122) return lerp(1, 0.8, easeInOut(segment(f, 90, 122)));
  if (f < 168) return lerp(0.8, 0.03, Math.pow(easeInOut(segment(f, 122, 168)), 0.8));
  return 0;
}

/** Half-width of the V wound at depth y. The point of the V sits at y 292. */
/**
 * Half-width of the superficial wound at depth y. It is a narrow slit
 * whose point sits at y 178, at the epidermis and upper dermis boundary:
 * a paper cut never reaches the fat layer (which starts at y 270).
 */
function gapHalf(y: number, open: number): number {
  if (open <= 0 || y < 92 || y > 178) return 0;
  return 24 * open * (1 - (y - 92) / 86);
}

function drawCrossSection(r: Rasterizer, f: number): void {
  const open = woundOpen(f);

  // Dark blue space above the skin, with drifting dust.
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x < SPEC.width; x++) {
      r.set(x, y, rampColor(SPACE, y / 130, x, y));
    }
  }
  drawDust(r, f, 14, 9);

  drawSkinLayers(r, f, open);
  drawVessel(r, f, -1);
  drawVessel(r, f, 1);
  drawWoundInterior(r, f, open);
  drawNerve(r, f);

  if (f >= 54 && f < 92) drawPaperWedge(r, f);
  if (f >= 90 && f < 168) drawClotAndRepair(r, f, open);
  if (f >= 168) {
    drawClosedSurface(r);
  }

  drawTimeLabel(r, f);
  drawCallouts(r, f);
  if (f >= 168 && f < 182) drawHealed(r, f);
}

/** Final state: one continuous, visibly closed skin surface. */
function drawClosedSurface(r: Rasterizer): void {
  // New epidermis band where the cut was, level with the surrounding skin.
  for (let x = 104; x <= 166; x++) {
    const top = Math.round(96 + Math.sin(x / 17) * 2);
    for (let y = top; y < 118; y++) {
      r.set(x, y, rampColor(EPIDERMIS, 0.95 - (y - top) / 34, x, y));
    }
  }
  for (let x = 110; x <= 162; x += 13) {
    r.ellipse(x, 109, 6, 5, EPIDERMIS);
    r.ellipse(x - 2, 107, 2, 2, '#a84a5c');
  }
  // Unbroken cream surface line across the whole width, over the old cut.
  for (let x = 0; x < SPEC.width; x++) {
    const y = Math.round(96 + Math.sin(x / 17) * 2);
    r.set(x, y, '#ffeed6');
    r.set(x, y + 1, '#ffd6b4');
  }
  // Faint short scar under the closed surface, not an opening.
  r.line(135, 104, 135, 122, '#e89aa8', 2);
}

function drawSkinLayers(r: Rasterizer, f: number, open: number): void {
  const bands: Array<[number, number, string[]]> = [
    [98, 170, EPIDERMIS],
    [170, 270, DERMIS],
    [270, 350, FAT],
    [350, 480, MUSCLE],
  ];
  for (const [y1, y2, ramp] of bands) {
    for (let y = y1; y < y2; y++) {
      for (let x = 0; x < SPEC.width; x++) {
        if (Math.abs(x - 135) < gapHalf(y, open)) continue;
        const t = 0.75 - ((y - y1) / (y2 - y1)) * 0.45;
        r.set(x, y, rampColor(ramp, t, x, y));
      }
    }
  }

  // Wavy skin surface: 2 px cream line, then flat brick-like cells.
  for (let x = 0; x < SPEC.width; x++) {
    if (Math.abs(x - 135) < gapHalf(98, open)) continue;
    const y = Math.round(96 + Math.sin(x / 17) * 2);
    r.set(x, y, '#ffeed6');
    r.set(x, y + 1, '#ffd6b4');
  }
  for (let x = 4; x < SPEC.width; x += 18) {
    const cx = shiftFromWound(x + 8, 108, open);
    if (cx === null) continue;
    r.rect(cx - 8, 102, 16, 9, '#8e3f4e');
    r.shadedRect(cx - 7, 103, 14, 7, EPIDERMIS);
  }

  // Outer skin: rounded cells with a dark nucleus, jittered grid.
  for (let row = 0; row < 3; row++) {
    const cy = 126 + row * 21;
    for (let col = 0; col < 11; col++) {
      const jitterX = (hash01(col, row, 21) - 0.5) * 6;
      const jitterY = (hash01(col, row, 22) - 0.5) * 5;
      const rawX = 16 + col * 25 + (row % 2) * 12 + jitterX;
      const cx = shiftFromWound(rawX, cy, open);
      if (cx === null) continue;
      r.ellipse(cx, cy + jitterY, 12, 10, '#8e3f4e');
      r.ellipse(cx, cy + jitterY, 11, 9, EPIDERMIS);
      r.ellipse(cx - 3, cy + jitterY - 2, 2, 2, '#a84a5c');
    }
  }

  // Inner skin: flowing wavy collagen lines that stop at the wound edges.
  for (let row = 0; row < 8; row++) {
    const baseY = 180 + row * 12;
    for (let x = 0; x < SPEC.width - 8; x += 8) {
      const y1 = baseY + Math.sin((x + row * 30 + f * 0.6) / 16) * 3;
      const y2 = baseY + Math.sin((x + 8 + row * 30 + f * 0.6) / 16) * 3;
      if (Math.abs(x + 4 - 135) < gapHalf(baseY, open) + 2) continue;
      r.line(x, y1, x + 8, y2, DERMIS[1 + (row % 3)], 2);
    }
  }

  // Fat: big golden cells.
  for (let row = 0; row < 3; row++) {
    const cy = 288 + row * 28;
    for (let col = 0; col < 8; col++) {
      const jitterX = (hash01(col, row, 31) - 0.5) * 8;
      const rawX = 22 + col * 34 + (row % 2) * 16 + jitterX;
      const cx = shiftFromWound(rawX, cy, open);
      if (cx === null) continue;
      r.ellipse(cx, cy, 16, 13, '#a8641e');
      r.ellipse(cx, cy, 15, 12, FAT);
      r.ellipse(cx - 5, cy - 4, 4, 3, '#fff0a4');
    }
  }

  // Muscle: horizontal dark red bands with striations.
  for (let band = 0; band < 5; band++) {
    const y = 352 + band * 26;
    r.rect(0, y, SPEC.width, 3, '#38091c');
    for (let x = 6 + (band % 2) * 9; x < SPEC.width; x += 18) {
      if (Math.abs(x - 135) < gapHalf(y + 12, open)) continue;
      r.line(x, y + 6, x, y + 20, MUSCLE[3], 2);
      r.line(x + 8, y + 8, x + 8, y + 18, MUSCLE[1], 2);
    }
  }
}

/**
 * Cells near the wound move sideways with it instead of being covered.
 * Returns null when the cell would still sit inside the opening.
 */
function shiftFromWound(cx: number, cy: number, open: number): number | null {
  const gap = gapHalf(cy, open);
  if (gap <= 0) return cx;
  const dx = cx - 135;
  if (Math.abs(dx) >= gap + 14) return cx;
  const shifted = 135 + Math.sign(dx || 1) * (gap + 14);
  if (shifted < 8 || shifted > SPEC.width - 8) return null;
  return shifted;
}

function pointAlongPath(path: Point[], t: number): Point {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const len = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    lengths.push(len);
    total += len;
  }
  let dist = ((t % 1) + 1) % 1;
  dist *= total;
  for (let i = 0; i < lengths.length; i++) {
    if (dist <= lengths[i]) {
      const u = lengths[i] === 0 ? 0 : dist / lengths[i];
      return [
        lerp(path[i][0], path[i + 1][0], u),
        lerp(path[i][1], path[i + 1][1], u),
      ];
    }
    dist -= lengths[i];
  }
  return path[path.length - 1];
}

function drawVessel(r: Rasterizer, f: number, side: -1 | 1): void {
  // Blood vessels are thick red tubes carrying visible red blood cells.
  // They end in the dermis with fine capillaries, well above the fat.
  const mx = (x: number) => (side === -1 ? x : SPEC.width - x);
  const path: Point[] = [
    [mx(30), 480],
    [mx(28), 340],
    [mx(34), 252],
    [mx(54), 202],
    [mx(86), 172],
    [mx(100), 150],
  ];
  const pulse = Math.round(Math.sin(f * 0.35) * 0.5);
  r.polyline(path, '#4a0f28', 15 + pulse);
  r.polyline(path, BLOOD[1], 11 + pulse);
  r.polyline(
    path.map(([x, y]) => [x - 2 * side, y - 2] as Point),
    BLOOD[2],
    4,
  );
  r.shadedBall(mx(100), 150, 7, BLOOD);
  // Fine capillaries reaching towards the shallow wound.
  const capillaries: Point[][] = [
    [
      [mx(86), 172],
      [mx(108), 158],
      [mx(114), 144],
    ],
    [
      [mx(72), 190],
      [mx(98), 186],
      [mx(112), 170],
    ],
  ];
  for (const cap of capillaries) {
    r.polyline(cap, '#4a0f28', 5);
    r.polyline(cap, BLOOD[2], 3);
  }
  // Red blood cells flowing inside the tube towards the wound.
  for (let i = 0; i < 9; i++) {
    const t = i / 9 + f * 0.004;
    const [cx, cy] = pointAlongPath(path, t);
    r.ellipse(cx, cy, 5, 4, '#ef5a52');
    r.ellipse(cx, cy, 2, 2, '#c92a3e');
  }
}

function drawNerve(r: Rasterizer, f: number): void {
  // Sensory nerve: a thin bright-yellow branching fibre, visually distinct
  // from the thick red vessels. Its free endings sit in the upper skin
  // beside the shallow cut, where a paper edge can expose them.
  const lit = f >= 54 && f < 92;
  const pulse = lit ? 0.5 + 0.5 * Math.sin(f * 0.9) : 0;
  const main: Point[] = [
    [248, 480],
    [242, 368],
    [234, 278],
    [222, 208],
    [210, 166],
  ];
  const branches: Point[][] = [
    [
      [210, 166],
      [190, 144],
      [168, 126],
    ],
    [
      [222, 208],
      [196, 182],
      [168, 158],
    ],
    [
      [234, 278],
      [212, 254],
      [196, 238],
    ],
  ];
  for (const path of [main, ...branches]) {
    r.polyline(path, '#6e4d08', lit ? 7 : 6);
    r.polyline(path, lit && pulse > 0.4 ? NERVE[3] : NERVE[2], lit ? 4 : 3);
  }
  // Fine free nerve endings reaching into the upper skin near the wound.
  const endings: Point[] = [
    [168, 126],
    [160, 138],
    [168, 158],
    [160, 168],
  ];
  r.line(168, 126, 160, 138, NERVE[2], 2);
  r.line(168, 158, 160, 168, NERVE[2], 2);
  for (const [ex, ey] of endings) {
    r.shadedBall(ex, ey, lit ? 4 : 3, NERVE);
    if (lit) r.set(ex, ey, '#ffffff');
  }
  if (lit) {
    // Pain signal: bright pulses start at the endings, converge into the
    // main nerve and travel down and out of frame, toward the brain.
    const route: Point[] = [
      [168, 126],
      [190, 144],
      [210, 166],
      [222, 208],
      [234, 278],
      [242, 368],
      [248, 480],
    ];
    for (let k = 0; k < 3; k++) {
      const t = ((f - 54) / 20 + k / 3) % 1;
      for (const back of [0.055, 0.03]) {
        if (t - back < 0) continue;
        const [tx, ty] = pointAlongPath(route, t - back);
        r.shadedBall(tx, ty, 2, ['#ffd94e', '#fff3a0'], false);
      }
      const [sx, sy] = pointAlongPath(route, t);
      // Bright core, halo ring and a downward chevron on the main nerve,
      // so the direction toward the brain reads at a glance.
      for (let a = 0; a < Math.PI * 2; a += 0.45) {
        r.set(sx + Math.cos(a) * 7, sy + Math.sin(a) * 7, '#ffd94e');
      }
      r.shadedBall(sx, sy, 5, ['#ffd94e', '#fff3a0', '#ffffff']);
      r.set(sx, sy, '#ffffff');
      r.set(sx + 1, sy, '#ffffff');
      if (t > 0.32) {
        r.line(sx - 6, sy + 9, sx, sy + 15, '#fff3a0', 2);
        r.line(sx + 6, sy + 9, sx, sy + 15, '#fff3a0', 2);
      }
    }
    drawText(r, 'TO BRAIN', 136, 416, '#fff3a0', 2);
    r.line(252, 438, 252, 466, '#fff3a0', 3);
    r.line(246, 458, 252, 468, '#fff3a0', 3);
    r.line(258, 458, 252, 468, '#fff3a0', 3);
  }
}

function drawWoundInterior(r: Rasterizer, f: number, open: number): void {
  if (open <= 0.02) return;
  const topHalf = gapHalf(96, open);
  // Superficial slit: epidermis and upper dermis only, point at y 178.
  r.polygon(
    [
      [135 - topHalf, 94],
      [135 + topHalf, 94],
      [135, 178],
    ],
    ['#2a0f24', '#4a1430', '#6e1c38'],
  );
  r.line(135 - topHalf, 94, 135, 178, '#f2ab90', 3);
  r.line(135 + topHalf, 94, 135, 178, '#f2ab90', 3);
  r.line(135 - topHalf, 94, 135, 178, '#ffd6b4', 1);
  if (f < 100) {
    for (let i = 0; i < 5; i++) {
      const cx = 114 + hash01(i, 1, 51) * 42;
      const cy = 68 + hash01(i, 2, 51) * 18 + Math.round(Math.sin(f * 0.2 + i) * 2);
      r.ellipse(cx, cy, 5, 4, '#ef5a52');
      r.ellipse(cx, cy, 2, 2, '#c92a3e');
    }
  }
}

function drawPaperWedge(r: Rasterizer, f: number): void {
  let offsetY = 0;
  if (f < 72) offsetY = lerp(0, 6, easeInOut(segment(f, 54, 72)));
  else offsetY = lerp(6, -175, easeIn(segment(f, 74, 90)));
  // The tip stays in the upper skin, far above the fat layer at y 270.
  const tipY = 158 + offsetY;
  const sheet: Point[] = [
    [120, -10 + offsetY],
    [150, -10 + offsetY],
    [143, tipY - 40],
    [135, tipY],
    [127, tipY - 40],
  ];
  r.polygon(sheet, PAPER, true);
  for (let i = 0; i < 4; i++) {
    const y = 22 + i * 30 + offsetY;
    if (y > tipY - 52) continue;
    r.line(124 + i * 2, y, 146 - i * 2, y + 7, '#8fb4e8', 1);
  }
  for (let i = 0; i < 4; i++) {
    const y = tipY - 36 + i * 8;
    r.line(127 + i, y, 132 + i, y + 4, '#dbe4f4', 2);
    r.line(143 - i, y, 138 - i, y + 4, '#dbe4f4', 2);
  }
}

function drawClotAndRepair(r: Rasterizer, f: number, open: number): void {
  if (f < 122) {
    // MINUTES, hemostasis: platelets stream in from the capillaries, a
    // fibrin net forms across the shallow gap, red cells are trapped in
    // it and a scab seals the surface.
    const p = segment(f, 90, 122);
    for (let i = 0; i < 22; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const local = clamp01(p * 1.5 - hash01(i, 1, 61) * 0.5);
      if (local <= 0) continue;
      const startX = 135 + side * 88;
      const startY = 146 + hash01(i, 2, 61) * 54;
      const endX = 135 + (hash01(i, 3, 61) - 0.5) * 30;
      const endY = 112 + hash01(i, 4, 61) * 46;
      const cx = lerp(startX, endX, easeOut(local));
      const cy = lerp(startY, endY, easeOut(local)) + Math.sin(local * 9 + i) * 3;
      r.shadedBall(cx, cy, 3, ['#e0a030', '#ffd94e', '#fff3a0']);
    }
    const threads = Math.floor(4 + p * 16);
    for (let i = 0; i < threads; i++) {
      const y1 = 108 + hash01(i, 1, 71) * 52;
      const y2 = 108 + hash01(i, 2, 71) * 52;
      const half1 = Math.max(4, gapHalf(y1, 1) - 3);
      const half2 = Math.max(4, gapHalf(y2, 1) - 3);
      r.line(135 - half1, y1, 135 + half2, y2, '#ffeed6', 1);
      r.line(135 + half1, y1 + 4, 135 - half2, y2 + 4, '#f2d8b4', 1);
    }
    const rows = Math.floor(1 + p * 5);
    for (let row = 0; row < rows; row++) {
      const y = 166 - row * 12;
      const half = Math.max(6, gapHalf(y, 1) - 6);
      for (let x = 135 - half; x <= 135 + half; x += 12) {
        const jitter = (hash01(x, row, 81) - 0.5) * 5;
        r.ellipse(x + jitter, y, 6, 5, '#ef5a52');
        r.ellipse(x + jitter, y, 2, 2, '#c92a3e');
      }
    }
    const scabW = lerp(8, 44, easeOut(p));
    r.ellipse(135, 96, scabW / 2, 7, ['#4a2412', '#7a3c1a', '#a86432'], true);
    return;
  }

  // DAYS: immune response first, then skin cells migrate across the
  // surface from both edges until they meet and close it.
  const p = easeInOut(segment(f, 122, 168));

  // New pink tissue filling the shallow wound from its base upward.
  const fillTop = Math.round(lerp(178, 112, p));
  for (let y = fillTop; y < 178; y++) {
    const half = Math.max(0, gapHalf(y, 1) - 2);
    for (let x = Math.round(135 - half); x <= 135 + half; x++) {
      r.set(x, y, rampColor(['#c95a72', '#ee8c93', '#f7b8b0', '#ffd6c4'], 1 - (y - fillTop) / 110, x, y));
    }
  }
  // Fading fibrin remnants inside the closing wound.
  if (f < 150) {
    for (let i = 0; i < 8; i++) {
      const y1 = 112 + hash01(i, 1, 71) * 44;
      const y2 = 112 + hash01(i, 2, 71) * 44;
      r.line(135 - Math.max(4, gapHalf(y1, 1) - 4), y1, 135 + Math.max(4, gapHalf(y2, 1) - 4), y2, '#f2d8b4', 1);
    }
  }
  // Debris that immune cells clear away.
  const debris = Math.max(0, Math.floor(10 * (1 - segment(f, 124, 148))));
  for (let i = 0; i < debris; i++) {
    const cx = 120 + hash01(i, 1, 91) * 30;
    const cy = 118 + hash01(i, 2, 91) * 40;
    r.shadedBall(cx, cy, 2, ['#4a2412', '#7a3c1a', '#a86432'], false);
  }
  drawImmuneCells(r, f);
  drawFibroblasts(r, f);

  // Skin cell migration: keratinocyte fronts advance from both wound
  // edges across the surface and meet in the middle.
  const migrate = easeInOut(segment(f, 136, 164));
  const leftFront = lerp(108, 134, migrate);
  const rightFront = lerp(162, 136, migrate);
  for (const [edge, front, dir] of [
    [92, leftFront, 1],
    [178, rightFront, -1],
  ] as Array<[number, number, number]>) {
    const x1 = Math.min(edge, front);
    const x2 = Math.max(edge, front);
    for (let x = Math.round(x1); x <= x2; x++) {
      const top = Math.round(96 + Math.sin(x / 17) * 2);
      for (let y = top; y < 120; y++) {
        r.set(x, y, rampColor(['#d07a72', '#f2ab90', '#ffd6b4', '#ffeed6'], 0.95 - (y - top) / 36, x, y));
      }
    }
    for (let x = Math.round(x1) + 6; x < x2 - 2; x += 13) {
      r.ellipse(x, 110, 6, 5, EPIDERMIS);
      r.ellipse(x - 2, 108, 2, 2, '#a84a5c');
    }
    // Elongated leading cells at the migrating front.
    for (const cy of [106, 118]) {
      r.ellipse(front, cy, 8, 5, ['#d07a72', '#f2ab90', '#ffd6b4']);
      r.ellipse(front - dir * 2, cy - 1, 2, 2, '#8e3f4e');
      r.line(front + dir * 7, cy, front + dir * 12, cy + 2, '#f2ab90', 2);
    }
  }
  if (migrate < 1) {
    // The remaining surface gap, visibly shrinking between the fronts.
    for (let x = Math.round(leftFront); x <= rightFront; x++) {
      const top = Math.round(96 + Math.sin(x / 17) * 2);
      r.set(x, top, '#2a0f24');
      r.set(x, top + 1, '#4a1430');
      r.set(x, top + 2, '#6e1c38');
    }
    r.line(leftFront, 98, leftFront, 118, '#ffeed6', 1);
    r.line(rightFront, 98, rightFront, 118, '#ffeed6', 1);
  } else {
    drawClosedSurface(r);
  }

  const scabW = lerp(44, 0, Math.pow(p, 0.7));
  if (scabW > 8 && migrate < 0.85) {
    r.ellipse(135, 94, scabW / 2, 6, ['#4a2412', '#7a3c1a', '#a86432'], true);
  }
}

/** Neutrophils and macrophages arriving from the vessels to clear debris. */
function drawImmuneCells(r: Rasterizer, f: number): void {
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const arrive = easeOut(clamp01(segment(f, 122, 140) * 1.5 - hash01(i, 1, 101) * 0.35));
    if (arrive <= 0) continue;
    const leave = easeInOut(segment(f, 154, 168));
    const startX = 135 + side * 92;
    const startY = 168 + hash01(i, 2, 101) * 40;
    const targetX = 102 + (i % 4) * 22 + hash01(i, 3, 101) * 8;
    const targetY = 122 + Math.floor(i / 4) * 32 + hash01(i, 4, 101) * 12;
    const cx = lerp(lerp(startX, targetX, arrive), targetX + side * 34, leave);
    const cy = lerp(lerp(startY, targetY, arrive), targetY + 58, leave);
    const bob = Math.round(Math.sin(f * 0.3 + i * 1.7) * 1.5);
    const big = i % 3 === 0;
    // Pale immune cell with a lobed purple nucleus, distinct from red
    // blood cells, platelets and skin cells.
    r.shadedBall(cx, cy + bob, big ? 11 : 9, ['#8a7cc9', '#b8aef0', '#e2dcff', '#ffffff']);
    r.ellipse(cx - 3, cy - 2 + bob, 3, 3, '#5a3a9a');
    r.ellipse(cx + 3, cy + 1 + bob, 3, 3, '#6d4bb8');
    r.ellipse(cx, cy + 4 + bob, 2, 2, '#5a3a9a');
    if (big && arrive > 0.7 && leave < 0.4) {
      // Engulfed debris inside a macrophage.
      r.shadedBall(cx + 4, cy - 4 + bob, 2, ['#4a2412', '#a86432'], false);
    }
  }
}

/** Fibroblasts in the dermis laying down new collagen under the wound. */
function drawFibroblasts(r: Rasterizer, f: number): void {
  const p = segment(f, 128, 168);
  for (let i = 0; i < 5; i++) {
    const cx = 100 + i * 18 + (hash01(i, 1, 111) - 0.5) * 10;
    const cy = 202 + hash01(i, 2, 111) * 34;
    r.ellipse(cx, cy, 9, 4, ['#a83a5c', '#ee8c93', '#ffd6c4']);
    r.ellipse(cx, cy, 3, 2, '#7c2246');
    const strands = Math.floor(p * 3);
    for (let k = 0; k < strands; k++) {
      const y = cy - 8 - k * 5;
      r.line(cx - 12, y, cx + 12, y - 3, '#f7b8b0', 1);
    }
  }
}

function drawTimeLabel(r: Rasterizer, f: number): void {
  if (f < 54 || f >= 168) return;
  const stage = f < 90 ? 0 : f < 122 ? 1 : 2;
  const labels = ['SLOW', 'MINUTES', 'DAYS'];
  const arrows = '>'.repeat(stage + 1);
  // Arrows light up in turn.
  for (let i = 0; i <= stage; i++) {
    const lit = Math.floor(f / 6) % (stage + 1) === i;
    drawText(r, '>', 20 + i * 12, 40, lit ? '#ffb14e' : '#8f7cc9', 2);
  }
  drawText(r, labels[stage], 20 + arrows.length * 12 + 4, 40, '#ffffff', 2);
  // Three progress bars, one per stage.
  const ranges: Array<[number, number]> = [
    [54, 90],
    [90, 122],
    [122, 168],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 20 + i * 34;
    r.rect(x - 1, 61, 30, 7, OUTLINE);
    r.rect(x, 62, 28, 5, '#241a52');
    const fill = Math.round(28 * segment(f, ranges[i][0], ranges[i][1]));
    if (fill > 0) r.rect(x, 62, fill, 5, i === 2 ? '#7cf0a0' : '#ffb14e');
  }
}

function drawCallout(
  r: Rasterizer,
  text: string,
  x: number,
  y: number,
  targetX: number,
  targetY: number,
  visibleChars: number,
): void {
  const shown = text.slice(0, Math.max(0, Math.min(text.length, visibleChars)));
  if (shown.length === 0) return;
  const w = textWidth(text, 2);
  const lineStartX = x + w / 2;
  r.line(lineStartX, y + 16, targetX, targetY, '#ffffff', 1);
  r.shadedBall(targetX, targetY, 2, ['#ffb14e', '#ffd94e', '#ffffff'], false);
  drawText(r, shown, x, y, '#ffffff', 2);
}

/** Two stacked label lines with one leader line, clear of the subject. */
function drawStackedCallout(
  r: Rasterizer,
  lines: [string, string],
  x: [number, number],
  y: number,
  targetX: number,
  targetY: number,
  visibleChars: number,
): void {
  const full = lines.join(' ');
  const shown = full.slice(0, Math.max(0, Math.min(full.length, visibleChars)));
  if (shown.length === 0) return;
  const anchorX = x[0] + textWidth(lines[0], 2) / 2;
  r.line(anchorX, y + 32, targetX, targetY, '#ffffff', 1);
  r.shadedBall(targetX, targetY, 2, ['#ffb14e', '#ffd94e', '#ffffff'], false);
  drawText(r, shown.slice(0, lines[0].length), x[0], y, '#ffffff', 2);
  if (shown.length > lines[0].length + 1) {
    drawText(r, shown.slice(lines[0].length + 1), x[1], y + 16, '#ffffff', 2);
  }
}

function drawCallouts(r: Rasterizer, f: number): void {
  // Long labels stack in two lines with 8 px screen margins, type in
  // quickly, and keep leader lines clear of the paper and the wound.
  if (f >= 58 && f < 72) {
    const chars = Math.floor(segment(f, 58, 64) * 11);
    drawStackedCallout(r, ['PAPER', 'EDGE'], [10, 10], 58, 128, 138, chars);
  } else if (f >= 72 && f < 92) {
    const chars = Math.floor(segment(f, 72, 78) * 14);
    drawStackedCallout(r, ['NERVE', 'ENDINGS'], [192, 172], 58, 166, 130, chars);
  } else if (f >= 94 && f < 122) {
    const chars = Math.floor(segment(f, 94, 99) * 11);
    drawCallout(r, 'FIBRIN NET', 136, 70, 148, 140, chars);
  } else if (f >= 126 && f < 146) {
    const chars = Math.floor(segment(f, 126, 132) * 13);
    drawStackedCallout(r, ['IMMUNE', 'CELLS'], [192, 204], 58, 152, 140, chars);
  } else if (f >= 146 && f < 168) {
    const chars = Math.floor(segment(f, 146, 151) * 9);
    const front = lerp(162, 140, easeInOut(segment(f, 136, 164)));
    drawCallout(r, 'NEW SKIN', 160, 70, front, 108, chars);
  }
}

function drawHealed(r: Rasterizer, f: number): void {
  const p = easeOutBack(segment(f, 168, 178));
  const cy = 52;
  const rayLen = 10 + 14 * clamp01(p);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const x1 = 135 + Math.cos(a) * 80;
    const y1 = cy + Math.sin(a) * 30;
    r.line(x1, y1, 135 + Math.cos(a) * (80 + rayLen), cy + Math.sin(a) * (30 + rayLen * 0.6), '#ffd94e', 3);
  }
  drawTextCentered(r, 'HEALED!', 135, 38, '#7cf0a0', 3);
}
