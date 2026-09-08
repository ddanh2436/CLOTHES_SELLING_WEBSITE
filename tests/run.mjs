/**
 * Test runner.
 *
 * Each suite runs in its own process. Node caches modules for the life of a
 * process, so a suite that needs a pristine cart store cannot share one with a
 * suite that fills it.
 */

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const suites = ['logic.test.mjs', 'pages.test.mjs', 'cart.test.mjs', 'orders.test.mjs'];

let failed = 0;

for (const suite of suites) {
  const rule = '-'.repeat(Math.max(3, 50 - suite.length));
  console.log(`\n--- ${suite} ${rule}`);
  const result = spawnSync(process.execPath, [here + suite], { stdio: 'inherit' });
  if (result.status !== 0) failed += 1;
}

console.log(failed ? `\n${failed} suite(s) failed.` : '\nAll suites passed.');
process.exit(failed ? 1 : 0);
