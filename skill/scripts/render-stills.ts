// Render still previews for approval. This never renders the full video.
// Usage: node scripts/render-stills.ts [outDir] [frame,frame,...]
// Each still is the 270x480 buffer upscaled exactly 4x to 1080x1920,
// plus a labelled contact sheet of the same frames.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeContactSheet } from './contact-sheet.ts';
import { KEYFRAMES, renderPaperCutFrame, SPEC } from './frame-renderer.ts';
import { rasterizerToPng } from './png.ts';

const outDir = process.argv[2] ?? 'out';
const frames = process.argv[3]
  ? process.argv[3].split(',').map((n) => parseInt(n, 10))
  : [...KEYFRAMES];

mkdirSync(outDir, { recursive: true });
for (const frame of frames) {
  const path = join(outDir, `frame-${String(frame).padStart(3, '0')}.png`);
  writeFileSync(path, rasterizerToPng(renderPaperCutFrame(frame), SPEC.scale));
  console.log(`wrote ${path}`);
}
const sheetPath = join(outDir, 'contact-sheet.png');
writeFileSync(sheetPath, makeContactSheet(frames));
console.log(`wrote ${sheetPath}`);
