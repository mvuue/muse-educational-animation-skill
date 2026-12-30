// Scene template for a new Pixel Science topic.
//
// Copy this file into a scaffolded project as src/scenes/<topic>.ts, then
// replace the placeholder drawing with the approved storyboard. Keep the
// contract: a pure function of frame number, hard pixels only, fixed colour
// ramps with Bayer dithering, top-left light, 1 px dark outlines, bitmap
// labels, and frame 227 identical to frame 0 for looping clips.

import { drawTextCentered } from '../pixel/bitmap-font.ts';
import { easeInOut, hash01, rampColor, segment } from '../pixel/dithering.ts';
import { loopFrame, SPEC } from '../pixel/frame-renderer.ts';
import { Rasterizer } from '../pixel/rasterizer.ts';

const BACKGROUND = ['#0d1430', '#1c2a62', '#2f4a9a', '#4a72c4'];
const SUBJECT = ['#7a3c1a', '#c47a2a', '#f2b84e', '#ffe9a4'];

export function renderSceneFrame(frame: number): Rasterizer {
  const f = loopFrame(frame);
  const r = new Rasterizer(SPEC.width, SPEC.height);

  // Dithered background, brightest behind the subject.
  for (let y = 0; y < SPEC.height; y++) {
    for (let x = 0; x < SPEC.width; x++) {
      const d = Math.hypot(x - 135, y - 220) / 300;
      r.set(x, y, rampColor(BACKGROUND, Math.max(0, 1 - d), x, y));
    }
  }

  // Ambient particles on whole loop cycles, so the seam stays exact.
  for (let i = 0; i < 22; i++) {
    const baseX = 10 + hash01(i, 1, 7) * 250;
    const baseY = 12 + hash01(i, 2, 7) * 430;
    const phase = hash01(i, 3, 7) * Math.PI * 2;
    const dx = Math.round(3 * Math.sin((f / 227) * Math.PI * 2 + phase));
    const dy = Math.round(4 * Math.cos((f / 227) * Math.PI * 2 + phase));
    r.set(baseX + dx, baseY + dy, '#bcd2f5');
  }

  // Placeholder subject motion: eased travel out and back, returning to the
  // exact start position before the loop seam. Replace with the real
  // scientific structures from the approved storyboard.
  const travel = easeInOut(segment(f, 20, 110)) - easeInOut(segment(f, 150, 220));
  const cx = 80 + travel * 110;
  const cy = 220 - Math.sin(travel * Math.PI) * 40;
  r.shadedCapsule(cx - 34, cy + 26, 14, cx + 30, cy - 22, 20, SUBJECT);
  r.shadedBall(cx + 34, cy - 26, 16, SUBJECT);

  // One bitmap callout at a time, clear of the edges and the subject.
  if (f >= 40 && f < 140) {
    drawTextCentered(r, 'LABEL', 135, 52, '#ffffff', 2);
  }

  return r;
}
