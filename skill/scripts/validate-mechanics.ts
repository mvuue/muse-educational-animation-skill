// Automated mechanical validation for the Explainer Pro benchmark gearbox.
// Usage: node scripts/validate-mechanics.ts

import { validateTwoStage, type PlanetaryStage } from './mechanics.ts';

export const BENCH_STAGE: PlanetaryStage = {
  sunTeeth: 12,
  planetTeeth: 12,
  ringTeeth: 36,
  module: 3,
  planets: 3,
};

const results = validateTwoStage(BENCH_STAGE, 12000, 16);
let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}: ${r.detail}`);
  if (!r.ok) failed++;
}
if (failed > 0) {
  console.error(`${failed} mechanical checks failed`);
  process.exit(1);
}
console.log('All mechanical checks passed.');
