// Verify the loop seam: frame 227 must be pixel-identical to frame 0,
// and rendering must be deterministic across repeated calls.
// Usage: node scripts/loop-validator.ts
// Exit code 0 means the seam is exact.

import { renderPaperCutFrame, SPEC } from './frame-renderer.ts';

function countDifferences(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let diff = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) diff++;
  }
  return diff;
}

const first = renderPaperCutFrame(0).data;
const last = renderPaperCutFrame(SPEC.frames - 1).data;
const again = renderPaperCutFrame(0).data;

const seamDiff = countDifferences(first, last);
const repeatDiff = countDifferences(first, again);

console.log(`frames: ${SPEC.frames} at ${SPEC.fps} fps (${SPEC.durationSeconds}s)`);
console.log(`buffer: ${SPEC.width}x${SPEC.height}, output ${SPEC.outputWidth}x${SPEC.outputHeight} (${SPEC.scale}x)`);
console.log(`frame 0 vs frame ${SPEC.frames - 1}: ${seamDiff} different pixels`);
console.log(`frame 0 rendered twice: ${repeatDiff} different pixels`);

if (seamDiff !== 0 || repeatDiff !== 0) {
  console.error('LOOP VALIDATION FAILED');
  process.exit(1);
}
console.log('LOOP VALIDATION PASSED');
