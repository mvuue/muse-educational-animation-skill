// Deterministic colour-ramp shading with a 4x4 Bayer matrix.
// No Math.random, no Date: every result is a pure function of its inputs.

export type RGB = [number, number, number];

export const BAYER4: number[][] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const hexCache = new Map<string, RGB>();

export function hexToRgb(hex: string): RGB {
  const cached = hexCache.get(hex);
  if (cached) return cached;
  const h = hex.replace('#', '');
  const rgb: RGB = [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
  hexCache.set(hex, rgb);
  return rgb;
}

/** Integer hash -> [0, 1). Stable across runs, platforms and frame order. */
export function hash01(x: number, y: number, seed = 0): number {
  let n = (x * 374761393 + y * 668265263 + seed * 974634211) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  n = (n ^ (n >> 16)) >>> 0;
  return n / 4294967296;
}

/**
 * Pick a colour from a fixed ramp (dark to light, 3 to 6 entries) for a
 * brightness value t in [0, 1]. The Bayer threshold decides which of the two
 * neighbouring ramp steps a pixel takes, so gradients become dither texture
 * instead of smooth blends.
 */
export function rampColor(ramp: string[], t: number, x: number, y: number): RGB {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (ramp.length - 1);
  const lower = Math.floor(scaled);
  const frac = scaled - lower;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const threshold = (BAYER4[((iy % 4) + 4) % 4][((ix % 4) + 4) % 4] + 0.5) / 16;
  const index = frac > threshold ? Math.min(ramp.length - 1, lower + 1) : lower;
  return hexToRgb(ramp[index]);
}

/** Brightness for a point lit from the top-left. nx, ny are in [-1, 1]. */
export function topLeftLight(nx: number, ny: number): number {
  // Light direction points from the top-left, so surfaces facing up-left
  // (negative nx, negative ny) are brightest.
  const facing = (-nx * 0.62 - ny * 0.78) * 0.5 + 0.5;
  return Math.max(0, Math.min(1, facing));
}

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Progress of frame inside [start, end], clamped to [0, 1]. */
export function segment(frame: number, start: number, end: number): number {
  if (end <= start) return frame >= end ? 1 : 0;
  return clamp01((frame - start) / (end - start));
}

export const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number): number => t * t * t;
export const easeOutBack = (t: number): number => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
