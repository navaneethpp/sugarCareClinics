// Which feature switches are ON in THIS build: src/data/flags.ts (all OFF), or — for a TEST build only — the list in
// TEST_SWITCHES (e.g. TEST_SWITCHES=malayalam,glp1; built into dist-switches/, refused by the go-live guard).
// Measuring has its own test switch (TEST_TRACKING, src/lib/tracking.ts).
import { flags } from '../data/flags.ts';

export const TEST_SWITCHES: string[] = (process.env.TEST_SWITCHES ?? '').split(',').map((s) => s.trim()).filter(Boolean);
for (const s of TEST_SWITCHES) if (s !== 'malayalam' && s !== 'glp1') throw new Error(`TEST_SWITCHES: unknown switch "${s}" (malayalam, glp1)`);

export const malayalamOn: boolean = flags.malayalam || TEST_SWITCHES.includes('malayalam');
export const glp1On: boolean = flags.glp1 || TEST_SWITCHES.includes('glp1');
