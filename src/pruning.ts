// Pruning tables, built at runtime by breadth-first search from the solved state.
import { buildMoveTables, TWIST_N, FLIP_N, SLICE_N, PERM8_N, PERM4_N } from './moves.ts';
import type { MoveTables } from './moves.ts';
import { SOLVED_SLICE } from './cube.ts';

export type Tables = MoveTables & {
  pTS: Uint8Array; // twist x slice  [t*495+s]
  pFS: Uint8Array; // flip  x slice  [f*495+s]
  pCS: Uint8Array; // cperm x sperm  [c*24+s]
  pES: Uint8Array; // eperm8 x sperm [e*24+s]
};

const UNSEEN = 255; // sentinel; real distances are always <= 254 (BFS depth is far smaller)

// Breadth-first distance table over the product of two coordinates A x B (index a*nB+b).
// The start pair has distance 0; mvA/mvB are the per-coordinate move tables ([x*nM+m]).
// Sizes: twist*slice 2187*495, flip*slice 2048*495, cperm*sperm and e8perm*sperm 40320*24.
function bfs(nA: number, nB: number, nM: number, mvA: Uint16Array, mvB: Uint16Array, startA: number, startB: number): Uint8Array {
  const size = nA * nB;
  const t = new Uint8Array(size).fill(UNSEEN);
  t[startA * nB + startB] = 0;
  for (let d = 0; d < UNSEEN - 1; d++) {
    let found = false;
    for (let idx = 0; idx < size; idx++) {
      if (t[idx] !== d) continue;
      const a = (idx / nB) | 0;
      const b = idx - a * nB;
      const ba = a * nM;
      const bb = b * nM;
      for (let m = 0; m < nM; m++) {
        const ni = mvA[ba + m] * nB + mvB[bb + m];
        if (t[ni] === UNSEEN) {
          t[ni] = d + 1;
          found = true;
        }
      }
    }
    if (!found) break;
  }
  return t;
}

export function buildTables(): Tables {
  const mt = buildMoveTables();
  const pTS = bfs(TWIST_N, SLICE_N, 18, mt.twistMove, mt.sliceMove, 0, SOLVED_SLICE);
  const pFS = bfs(FLIP_N, SLICE_N, 18, mt.flipMove, mt.sliceMove, 0, SOLVED_SLICE);
  const pCS = bfs(PERM8_N, PERM4_N, 10, mt.cpMove, mt.spMove, 0, 0);
  const pES = bfs(PERM8_N, PERM4_N, 10, mt.e8Move, mt.spMove, 0, 0);
  return { ...mt, pTS, pFS, pCS, pES };
}
