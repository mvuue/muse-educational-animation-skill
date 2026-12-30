// Scaffold a new Pixel Science Remotion project.
// Usage: node scripts/create-project.ts <target-folder>
//
// Copies templates/remotion-project/ into the target and the pixel engine
// scripts into <target>/src/pixel/, so the project is self-contained.
// Refuses to write into a non-empty folder: the reference example and
// existing projects can never be overwritten by accident.

import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const targetArg = process.argv[2];

if (!targetArg) {
  console.error('Usage: node scripts/create-project.ts <target-folder>');
  process.exit(1);
}

const target = resolve(targetArg);
if (existsSync(target) && readdirSync(target).length > 0) {
  console.error(`Refusing to scaffold into non-empty folder: ${target}`);
  console.error('Choose a new folder. Existing projects are never overwritten.');
  process.exit(1);
}

mkdirSync(target, { recursive: true });
cpSync(join(skillRoot, 'templates', 'remotion-project'), target, { recursive: true });

const pixelDir = join(target, 'src', 'pixel');
mkdirSync(pixelDir, { recursive: true });
for (const file of [
  'rasterizer.ts',
  'dithering.ts',
  'bitmap-font.ts',
  'frame-renderer.ts',
  'png.ts',
  'volumetric.ts',
  'hud.ts',
  'explainer-pro.ts',
  'mesh3d.ts',
  'mechanics.ts',
]) {
  cpSync(join(skillRoot, 'scripts', file), join(pixelDir, file));
}

console.log(`Created Pixel Science project at ${target}`);
console.log('Next steps:');
console.log(`  cd ${target}`);
console.log('  npm install');
console.log('  npm run studio');
