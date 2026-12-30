// Render benchmark stills, contact sheet and/or the full PNG frame sequence.
// Usage:
//   node render.ts stills <out-dir>
//   node render.ts frames <out-dir>

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { drawText } from '../../scripts/bitmap-font.ts';
import { encodePng, rasterizerToPng } from '../../scripts/png.ts';
import { Rasterizer } from '../../scripts/rasterizer.ts';
import { BENCH, determinismDifference, loopDifference, renderBenchmarkFrame } from './scene.ts';

const mode = process.argv[2] ?? 'stills';
const out = resolve(process.argv[3] ?? 'out');
mkdirSync(out, { recursive: true });

if (mode === 'stills') {
  for (const frame of BENCH.keyframes) {
    const png = rasterizerToPng(renderBenchmarkFrame(frame), BENCH.scale);
    writeFileSync(join(out, `frame-${String(frame).padStart(3, '0')}.png`), png);
  }
  // Contact sheet at half-second intervals, 4 columns x 2 rows plus loop frame.
  const frames = [0, 15, 30, 45, 60, 75, 90, 105];
  const cellW = 270;
  const cellH = 480;
  const sheet = new Rasterizer(cellW * 4, cellH * 2);
  frames.forEach((frame, idx) => {
    const src = renderBenchmarkFrame(frame);
    const ox = (idx % 4) * cellW;
    const oy = Math.floor(idx / 4) * cellH;
    for (let y = 0; y < cellH; y++) {
      for (let x = 0; x < cellW; x++) {
        const sx = Math.floor((x / cellW) * src.width);
        const sy = Math.floor((y / cellH) * src.height);
        sheet.copyPixelFrom(src, sx, sy, ox + x, oy + y);
      }
    }
    sheet.rect(ox + 6, oy + 6, 92, 24, '#05081d');
    drawText(sheet, `${(frame / 30).toFixed(1)}S F${frame}`, ox + 12, oy + 11, '#ffffff', 2);
  });
  writeFileSync(join(out, 'contact-sheet.png'), encodePng(sheet.width, sheet.height, sheet.data));
  console.log(`stills -> ${out}`);
  console.log(`loop frame0 vs frame119 differing pixels: ${loopDifference()}`);
  console.log(`determinism frame60 twice differing pixels: ${determinismDifference()}`);
} else if (mode === 'frames') {
  for (let frame = 0; frame < BENCH.frames; frame++) {
    const png = rasterizerToPng(renderBenchmarkFrame(frame), BENCH.scale);
    writeFileSync(join(out, `frame-${String(frame).padStart(3, '0')}.png`), png);
  }
  console.log(`frames -> ${out} (${BENCH.frames} frames at ${BENCH.width * BENCH.scale}x${BENCH.height * BENCH.scale})`);
} else {
  console.error('Usage: node render.ts stills|frames <out-dir>');
  process.exit(1);
}
