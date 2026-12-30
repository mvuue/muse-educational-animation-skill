// Volumetric pixel primitives for Explainer Pro clips.
//
// These are still hard pixels drawn into the rasterizer: no canvas shapes, no
// blur, no anti-aliasing and no image assets. Depth comes from offset faces,
// fixed colour ramps, Bayer dithering, rim light and contact shadows.

import { hash01, rampColor } from './dithering.ts';
import { OUTLINE, type Point, type Rasterizer } from './rasterizer.ts';

export const PRO_PALETTE = {
  navy: ['#05081d', '#09112d', '#101a42', '#1a2a63', '#2c4390'],
  gold: ['#6b3503', '#a85b06', '#db9309', '#fdc01d', '#fcda60', '#fff3b0'],
  steel: ['#171b31', '#2b3352', '#444e72', '#667299', '#8f9bbb', '#d7e2f2'],
  red: ['#4d0d18', '#8f1626', '#c12735', '#e4572e', '#ff8a5c', '#ffd0a8'],
  blue: ['#10275e', '#1d4e9e', '#2f7fd0', '#63b3ed', '#a8d8ff', '#e6f5ff'],
  copper: ['#4a1f0d', '#7c3a16', '#b45f24', '#e08a3c', '#ffb36b', '#ffe0b3'],
  cream: ['#8a6a3b', '#c9a45c', '#ecd28a', '#fff3cf', '#fffaf0'],
};

/** Dithered radial glow made from concentric hard-pixel rings. */
export function glowDisc(
  r: Rasterizer,
  cx: number,
  cy: number,
  radius: number,
  ramp: string[],
  strength = 1,
): void {
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      const d = Math.hypot(x - cx, (y - cy) * 1.15) / radius;
      if (d > 1) continue;
      const t = Math.max(0, 1 - d) * strength;
      // Sparse outer rings keep the background dark and pixelated.
      if (d > 0.55 && hash01(x >> 1, y >> 1, 77) > t * 1.7) continue;
      r.set(x, y, rampColor(ramp, 0.12 + t * 0.72, x, y));
    }
  }
}

/** Small deterministic dust / sparkle field. Phase is in whole cycles. */
export function dustField(
  r: Rasterizer,
  frame: number,
  count: number,
  seed = 9,
  color = '#ffe9a8',
): void {
  for (let i = 0; i < count; i++) {
    const x0 = hash01(i, seed, 1) * r.width;
    const y0 = hash01(i, seed, 2) * r.height;
    const drift = ((frame / 120 + hash01(i, seed, 3)) % 1) * 18;
    const x = Math.round((x0 + drift) % r.width);
    const y = Math.round(y0 + Math.sin((frame / 30 + i) * Math.PI * 2) * 2);
    if (hash01(i, frame >> 3, seed) > 0.28) r.set(x, y, color);
  }
}

export function rivet(r: Rasterizer, cx: number, cy: number, radius = 4): void {
  r.shadedBall(cx, cy, radius, PRO_PALETTE.steel, true);
  r.line(cx - radius + 2, cy, cx + radius - 2, cy, '#20263f', 1);
  r.set(cx - 1, cy - radius + 1, '#ffffff');
}

/** Horizontal cylinder along X, with elliptical end faces and brushed lines. */
export function cylinderX(
  r: Rasterizer,
  x: number,
  cy: number,
  length: number,
  radius: number,
  ramp: string[],
  opts: { face?: boolean; ribs?: number; highlight?: string } = {},
): void {
  const faceRx = Math.max(5, radius * 0.34);
  // Contact shadow / dark underside first.
  r.ellipse(x + length / 2, cy + radius + 5, length / 2, 7, '#03040f', false);
  for (let px = Math.round(x); px <= Math.round(x + length); px++) {
    for (let py = Math.round(cy - radius); py <= Math.round(cy + radius); py++) {
      const ny = (py - cy) / radius;
      const endShade = Math.min(1, Math.min(px - x, x + length - px) / 12 + 0.35);
      let t = 0.18 + Math.max(0, 1 - Math.abs(ny + 0.28)) * 0.72;
      t *= endShade;
      if (opts.ribs && Math.round(px - x) % opts.ribs === 0) t *= 0.62;
      if (hash01(px, py >> 2, 41) > 0.965) t += 0.18; // brushed flecks
      r.set(px, py, rampColor(ramp, t, px, py));
    }
  }
  r.line(x, cy - radius, x + length, cy - radius, OUTLINE, 2);
  r.line(x, cy + radius, x + length, cy + radius, OUTLINE, 2);
  r.line(x + 3, cy - radius + 4, x + length - 4, cy - radius + 4, opts.highlight ?? '#fff7cf', 2);
  if (opts.face !== false) {
    r.ellipse(x + length, cy, faceRx + 1, radius + 1, OUTLINE, false);
    r.ellipse(x + length, cy, faceRx, radius, ramp, false);
    r.ellipse(x + length, cy, Math.max(2, faceRx * 0.42), radius * 0.42, PRO_PALETTE.steel, true);
  }
  r.ellipse(x, cy, faceRx * 0.55, radius, OUTLINE, false);
  r.ellipse(x, cy, faceRx * 0.42, radius - 2, ramp, false);
}

/** Gear with real teeth. Rotation is radians; depth offsets the back face. */
export function gear(
  r: Rasterizer,
  cx: number,
  cy: number,
  radius: number,
  teeth: number,
  rotation: number,
  ramp: string[],
  opts: { depth?: number; hole?: number; hubRamp?: string[]; marker?: string } = {},
): void {
  const depth = opts.depth ?? 7;
  const drawFace = (ox: number, oy: number, shade: number, outline: boolean) => {
    const inner = radius - Math.min(10, radius * 0.18);
    for (let y = Math.floor(cy + oy - radius - 2); y <= Math.ceil(cy + oy + radius + 2); y++) {
      for (let x = Math.floor(cx + ox - radius - 2); x <= Math.ceil(cx + ox + radius + 2); x++) {
        const dx = x - cx - ox;
        const dy = y - cy - oy;
        const d = Math.hypot(dx, dy);
        if (d > radius + 1) continue;
        const a = Math.atan2(dy, dx) - rotation;
        const toothPhase = ((a / (Math.PI * 2)) * teeth) % 1;
        const tooth = toothPhase > 0.18 && toothPhase < 0.62;
        const limit = tooth ? radius : inner;
        if (d > limit) {
          if (outline && d <= limit + 1.4) r.set(x, y, OUTLINE);
          continue;
        }
        const nx = dx / radius;
        const ny = dy / radius;
        let t = 0.22 + Math.max(0, -nx * 0.38 - ny * 0.55 + 0.55) * 0.72;
        t *= shade;
        if (d > inner - 3 && tooth) t += 0.12;
        if (hash01(x >> 1, y >> 1, 23) > 0.97) t += 0.16;
        r.set(x, y, rampColor(ramp, t, x, y));
      }
    }
  };
  drawFace(depth, depth * 0.55, 0.48, true);
  drawFace(0, 0, 1, true);
  // Spokes / lightening holes make rotation readable at small size.
  const holes = Math.max(3, Math.min(6, Math.round(teeth / 4)));
  for (let i = 0; i < holes; i++) {
    const a = rotation + (i / holes) * Math.PI * 2;
    const hx = cx + Math.cos(a) * radius * 0.52;
    const hy = cy + Math.sin(a) * radius * 0.52;
    r.ellipse(hx, hy, radius * 0.13, radius * 0.13, '#0a0f28', true);
    r.ellipse(hx - 1, hy - 1, radius * 0.07, radius * 0.07, PRO_PALETTE.steel[2], false);
  }
  const hole = opts.hole ?? radius * 0.2;
  r.ellipse(cx, cy, hole + 2, hole + 2, OUTLINE, false);
  r.ellipse(cx, cy, hole, hole, opts.hubRamp ?? PRO_PALETTE.steel, false);
  r.ellipse(cx, cy, Math.max(2, hole * 0.38), Math.max(2, hole * 0.38), '#10162e', false);
  const mx = cx + Math.cos(rotation) * radius * 0.72;
  const my = cy + Math.sin(rotation) * radius * 0.72;
  r.shadedBall(mx, my, Math.max(3, radius * 0.09), PRO_PALETTE.red, true);
  if (opts.marker) r.set(mx - 1, my - 1, opts.marker);
}

/** Ring gear: toothed outside, darker toothed inner race, bolt circle. */
export function ringGear(
  r: Rasterizer,
  cx: number,
  cy: number,
  radius: number,
  teeth: number,
  rotation: number,
): void {
  gear(r, cx, cy, radius, teeth, rotation, PRO_PALETTE.gold, {
    depth: 2,
    hole: radius * 0.68,
    hubRamp: PRO_PALETTE.steel,
  });
  // Re-cut the centre so planets remain visible inside the ring.
  r.ellipse(cx, cy, radius * 0.66, radius * 0.66, '#0a112d', false);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + rotation * 0.15;
    const x1 = cx + Math.cos(a) * radius * 0.64;
    const y1 = cy + Math.sin(a) * radius * 0.64;
    const x2 = cx + Math.cos(a) * radius * 0.72;
    const y2 = cy + Math.sin(a) * radius * 0.72;
    r.line(x1, y1, x2, y2, i % 2 ? '#667299' : '#2b3352', 2);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    rivet(r, cx + Math.cos(a) * radius * 0.84, cy + Math.sin(a) * radius * 0.84, 3);
  }
}

/** Helical spring along X. Compression is 0..1. */
export function springX(
  r: Rasterizer,
  x: number,
  cy: number,
  length: number,
  radius: number,
  coils: number,
  compression: number,
  phase = 0,
): void {
  const len = length * (1 - compression * 0.34);
  const steps = Math.max(80, Math.round(len * 3));
  // Back half first, then front half, for a woven coil read.
  for (const front of [false, true]) {
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = phase + u * coils * Math.PI * 2;
      const isFront = Math.sin(a) > 0;
      if (isFront !== front) continue;
      const px = x + u * len + Math.cos(a) * 3;
      const py = cy + Math.sin(a) * radius;
      const t = front ? 0.72 + Math.cos(a) * 0.2 : 0.3;
      const col = rampColor(PRO_PALETTE.blue, t, Math.round(px), Math.round(py));
      r.rect(px - 3, py - 3, 7, 7, OUTLINE);
      r.rect(px - 2, py - 2, 5, 5, col);
      if (front && i % 17 === 0) r.set(px - 1, py - 1, '#ffffff');
    }
  }
  cylinderX(r, x - 8, cy, 8, radius + 5, PRO_PALETTE.steel, { face: false });
  cylinderX(r, x + len, cy, 8, radius + 5, PRO_PALETTE.gold, { face: false });
}

/** Copper coil windings around a horizontal core. */
export function coilX(
  r: Rasterizer,
  x: number,
  cy: number,
  length: number,
  radius: number,
  turns: number,
  glow = 0,
): void {
  cylinderX(r, x, cy, length, radius * 0.55, PRO_PALETTE.steel, { face: false });
  for (let i = 0; i < turns; i++) {
    const px = x + 4 + (i / Math.max(1, turns - 1)) * (length - 8);
    for (let y = cy - radius; y <= cy + radius; y++) {
      const ny = (y - cy) / radius;
      const bulge = Math.sqrt(Math.max(0, 1 - ny * ny)) * 3;
      const t = 0.25 + Math.max(0, 1 - Math.abs(ny + 0.25)) * 0.65 + glow * 0.18;
      r.line(px - bulge, y, px + bulge, y, rampColor(PRO_PALETTE.copper, t, px, y), 2);
    }
    r.line(px - 2, cy - radius + 3, px + 1, cy - radius + 3, '#ffe0b3', 1);
  }
}

/** Screw / bolt along X with a helical thread suggestion. */
export function screwX(
  r: Rasterizer,
  x: number,
  cy: number,
  length: number,
  radius: number,
  rotation: number,
): void {
  cylinderX(r, x, cy, length, radius, PRO_PALETTE.steel, { face: false });
  for (let i = 0; i < length; i += 5) {
    const off = ((i + rotation * 8) % 10) - 5;
    r.line(x + i, cy - radius + 2, x + i + off, cy + radius - 2, '#20263f', 2);
    r.line(x + i + 2, cy - radius + 2, x + i + off + 2, cy + radius - 2, '#e8f1ff', 1);
  }
  const tip: Point[] = [
    [x + length, cy - radius],
    [x + length + radius * 1.8, cy],
    [x + length, cy + radius],
  ];
  r.polygon(tip, PRO_PALETTE.steel, true);
  r.ellipse(x, cy, radius * 0.45, radius + 4, PRO_PALETTE.steel, true);
  r.line(x - 2, cy, x + 2, cy, '#10162e', 3);
}

/** Deterministic spark burst. Age 0..1. */
export function sparks(
  r: Rasterizer,
  cx: number,
  cy: number,
  age: number,
  count = 22,
  seed = 5,
): void {
  if (age < 0 || age > 1) return;
  for (let i = 0; i < count; i++) {
    const a = hash01(i, seed, 1) * Math.PI * 2;
    const speed = 18 + hash01(i, seed, 2) * 52;
    const d = speed * age;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d + age * age * 22;
    const tail = 3 + hash01(i, seed, 3) * 7;
    const col = age < 0.35 ? '#fff7cf' : age < 0.7 ? '#fdc01d' : '#e4572e';
    r.line(x - Math.cos(a) * tail, y - Math.sin(a) * tail, x, y, col, age < 0.4 ? 2 : 1);
  }
}

/** Brushed / riveted side plate used as an environment anchor. */
export function metalPlate(
  r: Rasterizer,
  x: number,
  y: number,
  w: number,
  h: number,
  ramp: string[] = PRO_PALETTE.gold,
): void {
  r.shadedRect(x, y, w, h, ramp);
  r.rect(x, y, w, 3, OUTLINE);
  r.rect(x, y + h - 3, w, 3, OUTLINE);
  r.rect(x, y, 3, h, OUTLINE);
  r.rect(x + w - 3, y, 3, h, OUTLINE);
  r.rect(x + 5, y + 5, w - 10, 2, '#fff3b0');
  for (let py = y + 12; py < y + h - 8; py += 9) {
    for (let px = x + 8; px < x + w - 8; px += 7) {
      if (hash01(px, py, 61) > 0.82) r.set(px, py, '#7c4a08');
    }
  }
  for (const [rx, ry] of [
    [x + 12, y + 14],
    [x + w - 12, y + 14],
    [x + 12, y + h - 14],
    [x + w - 12, y + h - 14],
  ] as Point[]) rivet(r, rx, ry, 4);
}
