// Genuine 3D mesh renderer with a hard-pixel finish.
//
// Geometry is real: vertices, extruded gear teeth, cylinders, springs and
// boxes in a right-handed world (X = machine axis, Y = up, Z = toward the
// viewer). A perspective camera orbits the assembly, triangles are depth
// tested per pixel, and shading is quantized into fixed ramps with Bayer
// dithering so the result keeps the Pixel Science identity instead of
// becoming generic smooth 3D.

import { rampColor } from './dithering.ts';
import { OUTLINE, type Rasterizer } from './rasterizer.ts';

export type Vec3 = [number, number, number];
type Face = { v: [number, number, number]; ramp: string[]; bias: number; edge: boolean };

export class Mesh {
  verts: Vec3[] = [];
  faces: Face[] = [];

  addVert(v: Vec3): number {
    this.verts.push(v);
    return this.verts.length - 1;
  }
  tri(a: number, b: number, c: number, ramp: string[], bias = 0, edge = false): void {
    this.faces.push({ v: [a, b, c], ramp, bias, edge });
  }
  quad(a: number, b: number, c: number, d: number, ramp: string[], bias = 0, edge = false): void {
    this.tri(a, b, c, ramp, bias, edge);
    this.tri(a, c, d, ramp, bias, edge);
  }
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Point in the YZ plane (gear/cylinder cross-section), angle around X. */
function yz(cx: number, cy: number, cz: number, r: number, a: number): Vec3 {
  return [cx, cy + Math.cos(a) * r, cz + Math.sin(a) * r];
}

export function box(
  mesh: Mesh,
  center: Vec3,
  size: Vec3,
  ramp: string[],
  rotX = 0,
  bias = 0,
): void {
  const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2];
  const corners: Vec3[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    let y = sy * hy;
    let z = sz * hz;
    const y2 = y * Math.cos(rotX) - z * Math.sin(rotX);
    const z2 = y * Math.sin(rotX) + z * Math.cos(rotX);
    y = y2; z = z2;
    corners.push(mesh.addVert(add(center, [sx * hx, y, z])) as unknown as Vec3);
  }
  const idx = corners as unknown as number[];
  // corners order: x-major, then y, then z
  const faces: Array<[number, number, number, number]> = [
    [0, 1, 3, 2], [4, 6, 7, 5], // -x, +x
    [0, 4, 5, 1], [2, 3, 7, 6], // -y, +y
    [0, 2, 6, 4], [1, 5, 7, 3], // -z, +z
  ];
  for (const [a, b, c, d] of faces) mesh.quad(idx[a], idx[b], idx[c], idx[d], ramp, bias, true);
}

export function cylinderX(
  mesh: Mesh,
  center: Vec3,
  length: number,
  radius: number,
  ramp: string[],
  opts: { segments?: number; capped?: boolean; bias?: number; radius2?: number } = {},
): void {
  const seg = opts.segments ?? 28;
  const r2 = opts.radius2 ?? radius;
  const x0 = center[0] - length / 2;
  const x1 = center[0] + length / 2;
  const ring0: number[] = [];
  const ring1: number[] = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    ring0.push(mesh.addVert(yz(x0, center[1], center[2], radius, a)));
    ring1.push(mesh.addVert(yz(x1, center[1], center[2], r2, a)));
  }
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    mesh.quad(ring0[i], ring1[i], ring1[j], ring0[j], ramp, opts.bias ?? 0, i % 7 === 0);
  }
  if (opts.capped !== false) {
    const c0 = mesh.addVert([x0, center[1], center[2]]);
    const c1 = mesh.addVert([x1, center[1], center[2]]);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      mesh.tri(c0, ring0[j], ring0[i], ramp, (opts.bias ?? 0) - 0.08, i % 7 === 0);
      mesh.tri(c1, ring1[i], ring1[j], ramp, (opts.bias ?? 0) + 0.05, i % 7 === 0);
    }
  }
}

/** Trapezoid-tooth gear profile radii/angles, extruded along X. */
function gearProfile(teeth: number, pitchR: number, module: number, internal = false) {
  const outer = internal ? pitchR - module : pitchR + module;
  const root = internal ? pitchR + 1.25 * module : pitchR - 1.25 * module;
  const pts: Array<{ a: number; r: number }> = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    // root land, rising flank, tip land, falling flank
    pts.push({ a: a + step * 0.0, r: root });
    pts.push({ a: a + step * 0.28, r: root });
    pts.push({ a: a + step * 0.42, r: outer });
    pts.push({ a: a + step * 0.62, r: outer });
    pts.push({ a: a + step * 0.76, r: root });
  }
  return pts;
}

export function gearX(
  mesh: Mesh,
  center: Vec3,
  thickness: number,
  teeth: number,
  pitchR: number,
  module: number,
  rotation: number,
  ramp: string[],
  opts: { hubRamp?: string[]; bias?: number } = {},
): void {
  const profile = gearProfile(teeth, pitchR, module, false);
  const x0 = center[0] - thickness / 2;
  const x1 = center[0] + thickness / 2;
  const back: number[] = [];
  const front: number[] = [];
  for (const p of profile) {
    back.push(mesh.addVert(yz(x0, center[1], center[2], p.r, p.a + rotation)));
    front.push(mesh.addVert(yz(x1, center[1], center[2], p.r, p.a + rotation)));
  }
  const n = profile.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    mesh.quad(back[i], front[i], front[j], back[j], ramp, (opts.bias ?? 0) - 0.12, true);
  }
  const cb = mesh.addVert([x0, center[1], center[2]]);
  const cf = mesh.addVert([x1, center[1], center[2]]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    mesh.tri(cb, back[j], back[i], ramp, (opts.bias ?? 0) - 0.16, false);
    mesh.tri(cf, front[i], front[j], ramp, opts.bias ?? 0, false);
  }
  // Hub and axle hole suggestion.
  cylinderX(mesh, center, thickness + 4, pitchR * 0.34, opts.hubRamp ?? ramp, { segments: 20 });
  cylinderX(mesh, [center[0] + thickness / 2 + 2, center[1], center[2]], 2, pitchR * 0.16,
    ['#05081d', '#0a112d', '#10162e'], { segments: 16 });
  // Rotation marker ball on the front face.
  const ma = rotation;
  sphere(mesh, [x1 + 2, center[1] + Math.cos(ma) * pitchR * 0.62, center[2] + Math.sin(ma) * pitchR * 0.62],
    Math.max(2.2, module * 0.9), ['#4d0d18', '#c12735', '#ff8a5c', '#ffd0a8']);
}

export function ringGearX(
  mesh: Mesh,
  center: Vec3,
  thickness: number,
  teeth: number,
  pitchR: number,
  module: number,
  outerR: number,
  ramp: string[],
  opts: { bias?: number } = {},
): void {
  const profile = gearProfile(teeth, pitchR, module, true);
  const x0 = center[0] - thickness / 2;
  const x1 = center[0] + thickness / 2;
  const innerB: number[] = [];
  const innerF: number[] = [];
  const outerB: number[] = [];
  const outerF: number[] = [];
  for (const p of profile) {
    innerB.push(mesh.addVert(yz(x0, center[1], center[2], p.r, p.a)));
    innerF.push(mesh.addVert(yz(x1, center[1], center[2], p.r, p.a)));
    outerB.push(mesh.addVert(yz(x0, center[1], center[2], outerR, p.a)));
    outerF.push(mesh.addVert(yz(x1, center[1], center[2], outerR, p.a)));
  }
  const n = profile.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // Inner toothed surface (normals face the axis).
    mesh.quad(innerB[i], innerB[j], innerF[j], innerF[i], ramp, (opts.bias ?? 0) - 0.2, true);
    // Outer cylindrical surface.
    mesh.quad(outerB[i], outerF[i], outerF[j], outerB[j], ramp, (opts.bias ?? 0) - 0.05, i % 10 === 0);
    // Front and back annulus faces.
    mesh.quad(innerF[i], outerF[i], outerF[j], innerF[j], ramp, opts.bias ?? 0, false);
    mesh.quad(innerB[i], innerB[j], outerB[j], outerB[i], ramp, (opts.bias ?? 0) - 0.18, false);
  }
}

export function sphere(mesh: Mesh, center: Vec3, radius: number, ramp: string[]): void {
  const rings = 7;
  const seg = 12;
  const grid: number[][] = [];
  for (let ri = 0; ri <= rings; ri++) {
    const phi = (ri / rings) * Math.PI;
    const row: number[] = [];
    for (let si = 0; si < seg; si++) {
      const th = (si / seg) * Math.PI * 2;
      row.push(mesh.addVert([
        center[0] + Math.cos(phi) * radius,
        center[1] + Math.sin(phi) * Math.cos(th) * radius,
        center[2] + Math.sin(phi) * Math.sin(th) * radius,
      ]));
    }
    grid.push(row);
  }
  for (let ri = 0; ri < rings; ri++) {
    for (let si = 0; si < seg; si++) {
      const sj = (si + 1) % seg;
      mesh.quad(grid[ri][si], grid[ri + 1][si], grid[ri + 1][sj], grid[ri][sj], ramp, 0, false);
    }
  }
}

/** Helical spring as a real tube mesh along X. Compression 0..1. */
export function springMeshX(
  mesh: Mesh,
  center: Vec3,
  length: number,
  radius: number,
  wire: number,
  coils: number,
  compression: number,
  phase: number,
  ramp: string[],
): void {
  const len = length * (1 - compression * 0.36);
  const steps = Math.max(60, coils * 22);
  const tubeSeg = 6;
  const rings: number[][] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = phase + u * coils * Math.PI * 2;
    const c: Vec3 = [
      center[0] - len / 2 + u * len,
      center[1] + Math.cos(a) * radius,
      center[2] + Math.sin(a) * radius,
    ];
    const row: number[] = [];
    for (let s = 0; s < tubeSeg; s++) {
      const b = (s / tubeSeg) * Math.PI * 2;
      row.push(mesh.addVert([
        c[0] + Math.cos(b) * wire * 0.7,
        c[1] + Math.cos(a + Math.PI / 2) * Math.sin(b) * wire,
        c[2] + Math.sin(a + Math.PI / 2) * Math.sin(b) * wire,
      ]));
    }
    rings.push(row);
  }
  for (let i = 0; i < steps; i++) {
    for (let s = 0; s < tubeSeg; s++) {
      const sj = (s + 1) % tubeSeg;
      mesh.quad(rings[i][s], rings[i + 1][s], rings[i + 1][sj], rings[i][sj], ramp, 0, false);
    }
  }
}

export type Camera = {
  target: Vec3;
  azimuth: number; // radians around Y
  elevation: number; // radians around X after azimuth
  distance: number;
  focal: number; // screen pixels per world unit at target depth
  cx: number;
  cy: number;
};

export function project(cam: Camera, p: Vec3): { x: number; y: number; depth: number } {
  let v = sub(p, cam.target);
  const ca = Math.cos(cam.azimuth);
  const sa = Math.sin(cam.azimuth);
  v = [v[0] * ca + v[2] * sa, v[1], -v[0] * sa + v[2] * ca];
  const ce = Math.cos(cam.elevation);
  const se = Math.sin(cam.elevation);
  v = [v[0], v[1] * ce - v[2] * se, v[1] * se + v[2] * ce];
  const depth = cam.distance - v[2];
  const scale = (cam.focal * cam.distance) / Math.max(40, depth);
  return { x: cam.cx + v[0] * scale, y: cam.cy - v[1] * scale, depth };
}

const LIGHT = norm([0.38, 0.78, 0.62]);

/** Render a mesh into the rasterizer with per-pixel depth testing. */
export function renderMesh(r: Rasterizer, mesh: Mesh, cam: Camera): void {
  const depthBuf = new Float32Array(r.width * r.height).fill(Infinity);
  const projected = mesh.verts.map((v) => project(cam, v));
  type DrawFace = {
    pts: Array<{ x: number; y: number; depth: number }>;
    ramp: string[];
    shade: number;
    edge: boolean;
    idx: [number, number, number];
  };
  const faces: DrawFace[] = [];
  for (const f of mesh.faces) {
    const [a, b, c] = f.v.map((i) => mesh.verts[i]);
    const normal = norm(cross(sub(b, a), sub(c, a)));
    // View direction is roughly +Z in world space for our camera family;
    // cull only strongly back-facing flat faces to keep cutaways readable.
    const diffuse = Math.max(0, dot(normal, LIGHT));
    const spec = Math.pow(Math.max(0, dot(normal, norm([-0.2, 0.55, 0.82]))), 6) * 0.35;
    const shade = Math.max(0.04, Math.min(1, 0.22 + diffuse * 0.72 + spec + f.bias));
    faces.push({
      pts: f.v.map((i) => projected[i]),
      ramp: f.ramp,
      shade,
      edge: f.edge,
      idx: f.v,
    });
  }
  // Painter order far-to-near plus depth buffer for correctness.
  faces.sort((p, q) => Math.max(...q.pts.map((t) => t.depth)) - Math.max(...p.pts.map((t) => t.depth)));

  for (const f of faces) {
    const [p0, p1, p2] = f.pts;
    const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x)));
    const maxX = Math.min(r.width - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x)));
    const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y)));
    const maxY = Math.min(r.height - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y)));
    const denom = (p1.y - p2.y) * (p0.x - p2.x) + (p2.x - p1.x) * (p0.y - p2.y);
    if (Math.abs(denom) < 1e-9) continue;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const w0 = ((p1.y - p2.y) * (x - p2.x) + (p2.x - p1.x) * (y - p2.y)) / denom;
        const w1 = ((p2.y - p0.y) * (x - p2.x) + (p0.x - p2.x) * (y - p2.y)) / denom;
        const w2 = 1 - w0 - w1;
        if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
        const depth = w0 * p0.depth + w1 * p1.depth + w2 * p2.depth;
        const di = y * r.width + x;
        if (depth >= depthBuf[di]) continue;
        depthBuf[di] = depth;
        r.set(x, y, rampColor(f.ramp, f.shade, x, y));
      }
    }
  }
  // Feature edges with depth test, for the strong pixel outline.
  for (const f of faces) {
    if (!f.edge) continue;
    for (let e = 0; e < 3; e++) {
      const a = f.pts[e];
      const b = f.pts[(e + 1) % 3];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = Math.round(a.x + (b.x - a.x) * u);
        const y = Math.round(a.y + (b.y - a.y) * u);
        if (x < 0 || y < 0 || x >= r.width || y >= r.height) continue;
        const depth = a.depth + (b.depth - a.depth) * u;
        if (depth <= depthBuf[y * r.width + x] + 2.5) r.set(x, y, OUTLINE);
      }
    }
  }
}
