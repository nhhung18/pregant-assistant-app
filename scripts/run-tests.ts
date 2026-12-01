import { runFetalGrowthUnitTests } from '../src/utils/fetalGrowth.test';
import { runObstetricEngineUnitTests } from '../src/utils/obstetricEngine.test';

const suites: { name: string; fn: () => boolean }[] = [
  { name: 'fetalGrowth', fn: runFetalGrowthUnitTests },
  { name: 'obstetricEngine', fn: runObstetricEngineUnitTests },
];

let failed = false;
for (const suite of suites) {
  try {
    suite.fn();
    console.log(`PASS ${suite.name}`);
  } catch (err) {
    console.error(`FAIL ${suite.name}: ${err instanceof Error ? err.message : err}`);
    failed = true;
  }
}

if (failed) process.exit(1);
