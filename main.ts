// Entry point: node main.ts  (reads <I>/<id>/cube.txt, writes <O>/<id>/solution.txt)
// <I>/<O> come from MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR (grader process driver),
// falling back to /input and /output when run directly in a container.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildTables } from './src/pruning.ts';
import { solveFacelets } from './src/solve.ts';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const tables = buildTables();
for (let n = 1; n <= 10; n++) {
  const id = 'i' + String(n).padStart(3, '0');
  mkdirSync(join(O, id), { recursive: true });
  let sol = '';
  try {
    const text = readFileSync(join(I, id, 'cube.txt'), 'utf8');
    sol = solveFacelets(tables, text);
  } catch {
    sol = '';
  }
  // Fixed per-cube node budgets only: no clock, no randomness -> identical output each run.
  writeFileSync(join(O, id, 'solution.txt'), sol + '\n');
}
