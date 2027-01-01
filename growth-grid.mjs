// Optional reproduction of the README experiment. Writes CSV to stdout.
import { readFile } from 'node:fs/promises';
import { loadEngine } from './web/engine.mjs';
import { disagree, SPAN, LATER } from './web/growth.mjs';

const engine = await loadEngine(await readFile(new URL('./web/pendula.wasm', import.meta.url)));
const referenceSkip = 40000;
let total = 0, caught = 0, missed = 0, falseFlags = 0;
console.log('A,Omega,zeta,kappa,first,after_' + LATER + ',after_' + referenceSkip + ',flag,reference_disagreement');
for (const drive of [0.8, 1.1, 1.4, 1.7, 2.0]) {
  for (const omega of [0.5, 0.667, 0.9, 1.2]) {
    for (const zeta of [0.05, 0.1, 0.25]) {
      for (const kappa of [0.1, 0.3]) {
        const params = { drive, omega, zeta, kappa, lambda: 1 };
        engine.setParams(params);
        engine.start(6, 0);
        const first = engine.growth(SPAN);
        const later = engine.growthAfter(LATER, SPAN);
        const reference = engine.growthAfter(referenceSkip, SPAN);
        if (![first, later, reference].every(Number.isFinite)) {
          throw new Error('Unavailable growth rate for ' + JSON.stringify(params));
        }
        const flag = disagree(first, later);
        const mismatch = disagree(first, reference);
        total++;
        if (mismatch && flag) caught++;
        if (mismatch && !flag) missed++;
        if (!mismatch && flag) falseFlags++;
        console.log([drive, omega, zeta, kappa, first, later, reference, flag, mismatch].join(','));
      }
    }
  }
}
console.error({ total, disagreements: caught + missed, caught, missed, falseFlags });
