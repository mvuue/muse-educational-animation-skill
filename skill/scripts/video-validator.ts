// Verify a rendered MP4 against the Pixel Science spec with ffprobe.
// Usage: node scripts/video-validator.ts [path/to/pixel_clip.mp4]
// Checks existence, resolution, frame rate, duration, codec and frame count.
// Never report a successful render unless this passes on a real file.

import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { SPEC } from './frame-renderer.ts';

const path = process.argv[2] ?? 'out/pixel_clip.mp4';
// Profile: default short loop (228f/7.6s) or Explainer Pro chapter
// (120f/4.0s). AUDIT-EXP-PRO-001: previously only the short-loop spec
// existed, so Pro renders could not be validated by this script.
const profile = process.argv[3] ?? 'short-loop';
const EXPECTED = profile === 'explainer-pro'
  ? { outputWidth: 1080, outputHeight: 1920, fps: 30, durationSeconds: 4.0, frames: 120 }
  : SPEC;

if (!existsSync(path)) {
  console.error(`FAIL: ${path} does not exist. Nothing was rendered.`);
  process.exit(1);
}

let probe: {
  streams?: Array<Record<string, string | number>>;
  format?: Record<string, string>;
};
try {
  const raw = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,r_frame_rate,codec_name,nb_frames',
      '-show_entries', 'format=duration',
      '-of', 'json',
      path,
    ],
    { encoding: 'utf8' },
  );
  probe = JSON.parse(raw);
} catch (error) {
  console.error(`FAIL: ffprobe could not read ${path}: ${String(error)}`);
  process.exit(1);
}

const stream = probe.streams?.[0] ?? {};
const [num, den] = String(stream.r_frame_rate ?? '0/1').split('/').map(Number);
const fps = den ? num / den : 0;
const duration = Number(probe.format?.duration ?? 0);
const frames = Number(stream.nb_frames ?? 0);
const size = statSync(path).size;

const checks: Array<[string, boolean, string]> = [
  ['file exists and is non-empty', size > 0, `${size} bytes`],
  [
    'resolution',
    stream.width === EXPECTED.outputWidth && stream.height === EXPECTED.outputHeight,
    `${stream.width}x${stream.height} (expected ${EXPECTED.outputWidth}x${EXPECTED.outputHeight})`,
  ],
  ['frame rate', Math.abs(fps - EXPECTED.fps) < 0.01, `${fps} fps (expected ${EXPECTED.fps})`],
  [
    'duration',
    Math.abs(duration - EXPECTED.durationSeconds) < 0.15,
    `${duration.toFixed(2)}s (expected about ${EXPECTED.durationSeconds}s)`,
  ],
  ['codec', stream.codec_name === 'h264', `${stream.codec_name} (expected h264)`],
  [
    'frame count',
    frames === 0 || Math.abs(frames - EXPECTED.frames) <= 1,
    `${frames || 'not reported'} (expected ${EXPECTED.frames})`,
  ],
];

let failed = false;
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failed = true;
}
if (failed) {
  console.error('VIDEO VALIDATION FAILED');
  process.exit(1);
}
console.log('VIDEO VALIDATION PASSED');
