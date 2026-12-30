// Render v2 benchmark stills + contact sheet. No video render here:
// previews are shown to the user and approval is required first.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { drawText } from '../../scripts/bitmap-font.ts';
import { encodePng, rasterizerToPng } from '../../scripts/png.ts';
import { Rasterizer } from '../../scripts/rasterizer.ts';
import { BENCH2, loopDifferenceV2, renderBenchmarkV2Frame } from './scene-v2.ts';

const out = resolve(process.argv[2] ?? 'out-v2');
mkdirSync(out, { recursive: true });
for (const frame of BENCH2.keyframes) {
  writeFileSync(join(out, `frame-${String(frame).padStart(3, '0')}.png`),
    rasterizerToPng(renderBenchmarkV2Frame(frame), BENCH2.scale));
}
const frames = [0, 15, 30, 45, 60, 75, 90, 105];
const cellW = 270;
const cellH = 480;
const sheet = new Rasterizer(cellW * 4, cellH * 2);
frames.forEach((frame, idx) => {
  const src = renderBenchmarkV2Frame(frame);
  const ox = (idx % 4) * cellW;
  const oy = Math.floor(idx / 4) * cellH;
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      sheet.copyPixelFrom(src, Math.floor((x / cellW) * src.width), Math.floor((y / cellH) * src.height), ox + x, oy + y);
    }
  }
  sheet.rect(ox + 6, oy + 6, 92, 24, '#05081d');
  drawText(sheet, `${(frame / 30).toFixed(1)}S F${frame}`, ox + 12, oy + 11, '#ffffff', 2);
});
writeFileSync(join(out, 'contact-sheet-v2.png'), encodePng(sheet.width, sheet.height, sheet.data));
console.log(`v2 stills -> ${out}`);
console.log(`loop frame0 vs frame119 differing pixels: ${loopDifferenceV2()}`);
