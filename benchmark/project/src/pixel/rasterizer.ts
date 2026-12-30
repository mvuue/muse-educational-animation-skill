// Hard-pixel rasterizer for Pixel Science clips.
//
// Everything is written pixel by pixel into a Uint8ClampedArray. There is no
// anti-aliasing, no blur, no canvas shape rendering and no smooth gradient:
// shading comes only from fixed colour ramps plus Bayer dithering, lit from
// the top-left, with a 1 px dark outline (#24142e) on objects.

import { hexToRgb, rampColor, topLeftLight, type RGB } from './dithering.ts';

export const OUTLINE = '#24142e';

export type Point = [number, number];

export class Rasterizer {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;

  constructor(width = 270, height = 480) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  clear(hex: string): void {
    const [r, g, b] = hexToRgb(hex);
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = 255;
    }
  }

  set(x: number, y: number, color: string | RGB): void {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= this.width || py >= this.height) return;
    const [r, g, b] = typeof color === 'string' ? hexToRgb(color) : color;
    const i = (py * this.width + px) * 4;
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = 255;
  }

  get(x: number, y: number): RGB {
    const i = (y * this.width + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2]];
  }

  /** Copy one pixel from another rasterizer (camera moves, dissolves). */
  copyPixelFrom(other: Rasterizer, sx: number, sy: number, dx: number, dy: number): void {
    if (sx < 0 || sy < 0 || sx >= other.width || sy >= other.height) return;
    this.set(dx, dy, other.get(sx, sy));
  }

  rect(x: number, y: number, w: number, h: number, color: string | RGB): void {
    for (let py = Math.round(y); py < Math.round(y + h); py++) {
      for (let px = Math.round(x); px < Math.round(x + w); px++) {
        this.set(px, py, color);
      }
    }
  }

  /** Rectangle filled from a ramp, brightest at the top-left corner. */
  shadedRect(x: number, y: number, w: number, h: number, ramp: string[]): void {
    for (let py = Math.round(y); py < Math.round(y + h); py++) {
      for (let px = Math.round(x); px < Math.round(x + w); px++) {
        const t = 1 - ((px - x) / Math.max(1, w)) * 0.45 - ((py - y) / Math.max(1, h)) * 0.55;
        this.set(px, py, rampColor(ramp, t, px, py));
      }
    }
  }

  line(x1: number, y1: number, x2: number, y2: number, color: string | RGB, width = 1): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
    const half = Math.floor(width / 2);
    for (let s = 0; s <= steps; s++) {
      const cx = x1 + ((x2 - x1) * s) / steps;
      const cy = y1 + ((y2 - y1) * s) / steps;
      for (let oy = -half; oy <= width - 1 - half; oy++) {
        for (let ox = -half; ox <= width - 1 - half; ox++) {
          this.set(cx + ox, cy + oy, color);
        }
      }
    }
  }

  polyline(points: Point[], color: string | RGB, width = 1): void {
    for (let i = 0; i < points.length - 1; i++) {
      this.line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], color, width);
    }
  }

  /**
   * Filled ellipse. Pass a ramp for dithered top-left shading, or a single
   * colour for a flat fill. Set outline to draw the 1 px dark edge first.
   */
  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    fill: string | string[],
    outline = false,
  ): void {
    if (outline) this.ellipse(cx, cy, rx + 1, ry + 1, OUTLINE, false);
    for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) {
      for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
        const nx = (px - cx) / Math.max(1, rx);
        const ny = (py - cy) / Math.max(1, ry);
        if (nx * nx + ny * ny > 1) continue;
        if (Array.isArray(fill)) {
          // Flatten the normal a little so the terminator is not a hard disc.
          const t = topLeftLight(nx * 0.85, ny * 0.85) * 0.92 + 0.08;
          this.set(px, py, rampColor(fill, t, px, py));
        } else {
          this.set(px, py, fill);
        }
      }
    }
  }

  /** Scanline polygon fill. A ramp shades by position, brightest top-left. */
  polygon(points: Point[], fill: string | string[], outline = false): void {
    if (points.length < 3) return;
    const minX = Math.floor(Math.min(...points.map((p) => p[0])));
    const maxX = Math.ceil(Math.max(...points.map((p) => p[0])));
    const minY = Math.floor(Math.min(...points.map((p) => p[1])));
    const maxY = Math.ceil(Math.max(...points.map((p) => p[1])));
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        if (!pointInPolygon(px + 0.5, py + 0.5, points)) continue;
        if (Array.isArray(fill)) {
          const t =
            1 -
            ((px - minX) / Math.max(1, maxX - minX)) * 0.4 -
            ((py - minY) / Math.max(1, maxY - minY)) * 0.5;
          this.set(px, py, rampColor(fill, t, px, py));
        } else {
          this.set(px, py, fill);
        }
      }
    }
    if (outline) {
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        this.line(a[0], a[1], b[0], b[1], OUTLINE, 1);
      }
    }
  }

  /** Sphere shaded from a ramp, light from the top-left, 1 px outline. */
  shadedBall(cx: number, cy: number, r: number, ramp: string[], outline = true): void {
    if (outline) this.ellipse(cx, cy, r + 1, r + 1, OUTLINE, false);
    for (let py = Math.floor(cy - r); py <= Math.ceil(cy + r); py++) {
      for (let px = Math.floor(cx - r); px <= Math.ceil(cx + r); px++) {
        const nx = (px - cx) / Math.max(1, r);
        const ny = (py - cy) / Math.max(1, r);
        const d2 = nx * nx + ny * ny;
        if (d2 > 1) continue;
        const nz = Math.sqrt(1 - d2);
        // Diffuse term against a top-left light, plus a small ambient floor.
        const diffuse = Math.max(0, -nx * 0.45 - ny * 0.62 + nz * 0.64);
        const t = 0.12 + diffuse * 0.88;
        this.set(px, py, rampColor(ramp, t, px, py));
      }
    }
  }

  /**
   * Capsule from (x1, y1) radius r1 to (x2, y2) radius r2, shaded from a
   * ramp. This is the workhorse for fingers, limbs, vessels and nerves.
   */
  shadedCapsule(
    x1: number,
    y1: number,
    r1: number,
    x2: number,
    y2: number,
    r2: number,
    ramp: string[],
    outline = true,
  ): void {
    if (outline) {
      this.capsuleMask(x1, y1, r1 + 1, x2, y2, r2 + 1, (px, py) => this.set(px, py, OUTLINE));
    }
    this.capsuleMask(x1, y1, r1, x2, y2, r2, (px, py, nx, ny) => {
      const t = topLeftLight(nx, ny) * 0.9 + 0.1;
      this.set(px, py, rampColor(ramp, t, px, py));
    });
  }

  /** Flat capsule, useful for outlines and silhouettes drawn before fills. */
  capsule(
    x1: number,
    y1: number,
    r1: number,
    x2: number,
    y2: number,
    r2: number,
    color: string,
  ): void {
    this.capsuleMask(x1, y1, r1, x2, y2, r2, (px, py) => this.set(px, py, color));
  }

  private capsuleMask(
    x1: number,
    y1: number,
    r1: number,
    x2: number,
    y2: number,
    r2: number,
    plot: (px: number, py: number, nx: number, ny: number) => void,
  ): void {
    const minX = Math.floor(Math.min(x1 - r1, x2 - r2));
    const maxX = Math.ceil(Math.max(x1 + r1, x2 + r2));
    const minY = Math.floor(Math.min(y1 - r1, y2 - r2));
    const maxY = Math.ceil(Math.max(y1 + r1, y2 + r2));
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const u = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        const cx = x1 + dx * u;
        const cy = y1 + dy * u;
        const r = r1 + (r2 - r1) * u;
        const ox = px - cx;
        const oy = py - cy;
        if (ox * ox + oy * oy > r * r) continue;
        plot(px, py, ox / Math.max(1, r), oy / Math.max(1, r));
      }
    }
  }
}

export function pointInPolygon(x: number, y: number, points: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}
