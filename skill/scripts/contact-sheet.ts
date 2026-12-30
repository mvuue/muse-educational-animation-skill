// Contact sheet builder: key frames side by side with frame labels.
// Usage: node scripts/contact-sheet.ts [out.png] [frame,frame,...]

import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { drawText } from './bitmap-font.ts';
import { KEYFRAMES, renderPaperCutFrame, SPEC } from './frame-renderer.ts';
import { encodePng } from './png.ts';
import { Rasterizer } from './rasterizer.ts';

export function makeContactSheet(frames: number[] = [...KEYFRAMES]): Buffer {
  const cols = Math.min(3, frames.length);
  const rows = Math.ceil(frames.length / cols);
  const cellScale = 2;
  const cellW = SPEC.width * cellScale;
  const cellH = SPEC.height * cellScale;
  const labelH = 28;
  const gap = 10;
  const sheetW = cols * cellW + (cols + 1) * gap;
  const sheetH = rows * (cellH + labelH) + (rows + 1) * gap;
  const sheet = new Rasterizer(sheetW, sheetH);
  sheet.clear('#14102a');

  frames.forEach((frame, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const originX = gap + col * (cellW + gap);
    const originY = gap + row * (cellH + labelH + gap);
    const still = renderPaperCutFrame(frame);
    for (let y = 0; y < cellH; y++) {
      for (let x = 0; x < cellW; x++) {
        sheet.copyPixelFrom(
          still,
          Math.floor(x / cellScale),
          Math.floor(y / cellScale),
          originX + x,
          originY + y,
        );
      }
    }
    drawText(sheet, `FRAME ${frame}`, originX + 4, originY + cellH + 7, '#ffffff', 2);
  });

  return encodePng(sheetW, sheetH, sheet.data);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2] ?? 'out/contact-sheet.png';
  const frames = process.argv[3]
    ? process.argv[3].split(',').map((n) => parseInt(n, 10))
    : [...KEYFRAMES];
  writeFileSync(out, makeContactSheet(frames));
  console.log(`wrote ${out} (${frames.length} frames: ${frames.join(', ')})`);
}
