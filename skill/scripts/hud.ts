// Explainer Pro HUD: persistent measurement pills, chapter banners and
// callouts. Text stays bitmap-drawn; panels are hard-pixel rectangles with
// hazard stripes, bevels and rivets instead of flat UI boxes.

import { drawText, textHeight, textWidth } from './bitmap-font.ts';
import { clamp01 } from './dithering.ts';
import { OUTLINE, type Rasterizer } from './rasterizer.ts';
import { PRO_PALETTE, rivet } from './volumetric.ts';

function panel(
  r: Rasterizer,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  border = '#fdc01d',
): void {
  r.rect(x + 3, y + 4, w, h, '#03040f');
  r.rect(x, y, w, h, OUTLINE);
  r.rect(x + 2, y + 2, w - 4, h - 4, border);
  r.rect(x + 4, y + 4, w - 8, h - 8, fill);
  r.rect(x + 4, y + 4, w - 8, 2, '#ffffff');
}

function hazard(r: Rasterizer, x: number, y: number, w: number, h: number): void {
  for (let py = Math.round(y); py < Math.round(y + h); py++) {
    for (let px = Math.round(x); px < Math.round(x + w); px++) {
      r.set(px, py, (px + py) % 14 < 6 ? '#171b31' : '#fdc01d');
    }
  }
  r.rect(x, y, w, 2, OUTLINE);
  r.rect(x, y + h - 2, w, 2, OUTLINE);
  r.rect(x, y, 2, h, OUTLINE);
  r.rect(x + w - 2, y, 2, h, OUTLINE);
}

/** Top measurement strip: left time/speed state, right value + bar graph. */
export function drawHud(
  r: Rasterizer,
  leftLabel: string,
  rightLabel: string,
  value: string,
  level: number,
  frame: number,
): void {
  panel(r, 8, 8, 134, 30, '#101a42');
  drawText(r, leftLabel, 16, 17, '#fff3cf', 2);
  panel(r, r.width - 154, 8, 146, 30, '#101a42');
  drawText(r, rightLabel, r.width - 146, 13, '#8f9bbb', 1);
  drawText(r, value, r.width - 146, 23, '#63ffb0', 2);
  const bars = 12;
  const lit = Math.round(clamp01(level) * bars);
  for (let i = 0; i < bars; i++) {
    const bh = 4 + i;
    const x = r.width - 68 + i * 5;
    const pulse = i === lit - 1 && frame % 15 < 4;
    r.rect(x, 34 - bh, 3, bh, i < lit ? (pulse ? '#ffffff' : i > 8 ? '#e4572e' : '#fdc01d') : '#2b3352');
  }
}

/** Large chapter question banner with hazard ends and a numbered badge. */
export function drawChapterBanner(
  r: Rasterizer,
  chapter: number,
  title: string,
  subtitle: string,
  pop = 1,
): void {
  const w = Math.min(r.width - 36, Math.max(textWidth(title, 3) + 72, textWidth(subtitle, 2) + 56));
  const h = subtitle ? 58 : 42;
  const x = Math.round((r.width - w) / 2);
  const y = 48 - Math.round((1 - clamp01(pop)) * 18);
  panel(r, x, y, w, h, '#fff3cf', '#db9309');
  hazard(r, x + 5, y + 5, 18, h - 10);
  hazard(r, x + w - 23, y + 5, 18, h - 10);
  const titleW = textWidth(title, 3);
  drawText(r, title, Math.round((r.width - titleW) / 2), y + 8, '#171b31', 3, '#f3d27a');
  if (subtitle) {
    const subW = textWidth(subtitle, 2);
    const sx = Math.round((r.width - subW) / 2);
    r.rect(sx - 8, y + 34, subW + 16, 19, '#c12735');
    r.rect(sx - 8, y + 34, subW + 16, 2, '#ffb36b');
    drawText(r, subtitle, sx, y + 37, '#ffffff', 2, '#4d0d18');
  }
  r.shadedBall(x + 4, y + 4, 13, PRO_PALETTE.red, true);
  drawText(r, String(chapter), x, y - 3, '#ffffff', 2, '#4d0d18');
  rivet(r, x + w - 4, y + 4, 4);
}

/** Side callout with a leader line and target dot. Reveal is 0..1. */
export function drawCallout(
  r: Rasterizer,
  text: string,
  x: number,
  y: number,
  targetX: number,
  targetY: number,
  reveal = 1,
): void {
  const shown = text.slice(0, Math.max(1, Math.ceil(text.length * clamp01(reveal))));
  const w = textWidth(shown, 2) + 26;
  const h = textHeight(2) + 12;
  const px = Math.max(8, Math.min(r.width - w - 8, x));
  const py = Math.max(118, Math.min(r.height - h - 12, y));
  const anchorX = targetX < px ? px : px + w;
  const anchorY = py + h / 2;
  r.line(anchorX, anchorY, targetX, targetY, '#fff3cf', 2);
  r.line(anchorX, anchorY, targetX, targetY, '#171b31', 1);
  panel(r, px, py, w, h, '#fffaf0', '#171b31');
  hazard(r, px + 4, py + 4, 8, h - 8);
  drawText(r, shown, px + 19, py + 6, '#171b31', 2, '#f3d27a');
  r.shadedBall(targetX, targetY, 5, PRO_PALETTE.red, true);
  r.set(targetX - 1, targetY - 2, '#ffffff');
}

/** Bottom force / torque meter with segmented fill. */
export function drawForceMeter(
  r: Rasterizer,
  label: string,
  value: number,
  max: number,
  x = 18,
  y = 566,
): void {
  const w = 150;
  panel(r, x, y, w, 42, '#101a42');
  drawText(r, label, x + 10, y + 7, '#fff3cf', 2);
  drawText(r, String(Math.round(value)), x + w - 42, y + 7, '#63ffb0', 2);
  const segments = 16;
  const lit = Math.round(clamp01(value / max) * segments);
  for (let i = 0; i < segments; i++) {
    r.rect(x + 10 + i * 8, y + 29, 6, 7, i < lit ? (i > 11 ? '#e4572e' : '#fdc01d') : '#2b3352');
  }
}

/** Compact separated HUD: time-state left, motor/output RPM right. */
export function drawHudV2(
  r: Rasterizer,
  stateLabel: string,
  motorRpm: string,
  outputRpm: string,
  level: number,
  frame: number,
): void {
  panel(r, 8, 8, 118, 26, '#101a42');
  drawText(r, stateLabel, 15, 15, '#fff3cf', 2);
  panel(r, r.width - 150, 8, 142, 26, '#101a42');
  drawText(r, 'MOTOR', r.width - 142, 11, '#8f9bbb', 1);
  drawText(r, motorRpm, r.width - 142, 20, '#63ffb0', 1);
  drawText(r, 'OUT', r.width - 82, 11, '#8f9bbb', 1);
  drawText(r, outputRpm, r.width - 82, 20, '#fdc01d', 1);
  const bars = 10;
  const lit = Math.round(clamp01(level) * bars);
  for (let i = 0; i < bars; i++) {
    const bh = 3 + i;
    const pulse = i === lit - 1 && frame % 15 < 4;
    r.rect(r.width - 42 + i * 3, 30 - bh, 2, bh,
      i < lit ? (pulse ? '#ffffff' : i > 7 ? '#e4572e' : '#fdc01d') : '#2b3352');
  }
}

/** Chapter progress: one segment per beat, filled to the current beat. */
export function drawChapterProgress(r: Rasterizer, frame: number, y = 112): void {
  const beats = 8;
  const current = Math.floor(frame / 15) % beats;
  const w = 224;
  const x0 = Math.round((r.width - w) / 2);
  for (let i = 0; i < beats; i++) {
    const x = x0 + i * (w / beats);
    r.rect(x, y, w / beats - 4, 5, i < current ? '#db9309' : i === current ? '#fff3b0' : '#2b3352');
    if (i === current) r.rect(x, y - 2, w / beats - 4, 2, '#ffffff');
  }
}
