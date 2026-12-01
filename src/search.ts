// Two-phase search. Phase 1 enumerates G1-reaching sequences at increasing exact depth;
// each is completed by an IDA* phase 2 limited to beat the best solution so far.
// Work is bounded by a node count only (deterministic).
import { MOVES, P2_MOVES } from './moves.ts';
import { twistOf, flipOf, sliceOf, rankPerm, SOLVED_SLICE } from './cube.ts';
import type { Cubie } from './cube.ts';
import type { Tables } from './pruning.ts';

const NONE = 99;
const MCP: number[][] = MOVES.map((m) => m.cp);
const MEP: number[][] = MOVES.map((m) => m.ep);

let pTS: Uint8Array = new Uint8Array(0);
let pFS: Uint8Array = new Uint8Array(0);
let pCS: Uint8Array = new Uint8Array(0);
let pES: Uint8Array = new Uint8Array(0);
let twM: Uint16Array = new Uint16Array(0);
let flM: Uint16Array = new Uint16Array(0);
let slM: Uint16Array = new Uint16Array(0);
let cpM: Uint16Array = new Uint16Array(0);
let e8M: Uint16Array = new Uint16Array(0);
let spM: Uint16Array = new Uint16Array(0);
let nodes = 0;
let budget = 0;
let aborted = false;
let bestLen = NONE;
let best: number[] = [];
const path1 = new Int32Array(48);
const path2 = new Int32Array(48);
let cur = new Int32Array(20);
let tmp = new Int32Array(20);
const startState = new Int32Array(20);

function dfs2(rem: number, c: number, e: number, s: number, lf: number, ply: number): boolean {
  if (++nodes > budget && bestLen < NONE) {
    aborted = true;
    return false;
  }
  if (rem === 0) return c === 0 && e === 0 && s === 0;
  if (pCS[c * 24 + s] > rem || pES[e * 24 + s] > rem) return false;
  for (let j = 0; j < 10; j++) {
    const m = P2_MOVES[j];
    const f = (m / 3) | 0;
    if (f === lf) continue;
    if (lf >= 3 && f === lf - 3) continue;
    path2[ply] = m;
    if (dfs2(rem - 1, cpM[c * 10 + j], e8M[e * 10 + j], spM[s * 10 + j], f, ply + 1)) return true;
    if (aborted) return false;
  }
  return false;
}

function onGoal(ply: number, lf: number): void {
  let maxLen2 = bestLen - 1 - ply;
  if (maxLen2 > 20) maxLen2 = 20;
  if (maxLen2 < 0) return;
  cur.set(startState);
  for (let k = 0; k < ply; k++) {
    const mcp = MCP[path1[k]];
    const mep = MEP[path1[k]];
    for (let i = 0; i < 8; i++) tmp[i] = cur[mcp[i]];
    for (let i = 0; i < 12; i++) tmp[8 + i] = cur[8 + mep[i]];
    const x = cur;
    cur = tmp;
    tmp = x;
  }
  const c = rankPerm(cur, 0, 8, 0);
  const e = rankPerm(cur, 8, 8, 0);
  const s = rankPerm(cur, 16, 4, 8);
  nodes += 25; // charge the cost of rebuilding the phase-2 start state
  const h = Math.max(pCS[c * 24 + s], pES[e * 24 + s]);
  for (let lim = h; lim <= maxLen2; lim++) {
    if (dfs2(lim, c, e, s, lf, 0)) {
      best = [];
      for (let k = 0; k < ply; k++) best.push(path1[k]);
      for (let k = 0; k < lim; k++) best.push(path2[k]);
      bestLen = ply + lim;
      return;
    }
    if (aborted) return;
  }
}

function dfs1(rem: number, tw: number, fl: number, sl: number, lf: number, ply: number): void {
  if (++nodes > budget && bestLen < NONE) {
    aborted = true;
    return;
  }
  if (rem === 0) {
    if (tw === 0 && fl === 0 && sl === SOLVED_SLICE) onGoal(ply, lf);
    return;
  }
  if (pTS[tw * 495 + sl] > rem || pFS[fl * 495 + sl] > rem) return;
  for (let m = 0; m < 18; m++) {
    const f = (m / 3) | 0;
    if (f === lf) continue;
    if (lf >= 3 && f === lf - 3) continue;
    path1[ply] = m;
    dfs1(rem - 1, twM[tw * 18 + m], flM[fl * 18 + m], slM[sl * 18 + m], f, ply + 1);
    if (aborted) return;
  }
}

// Returns the shortest solution found within the node budget (move ids), or null.
export function searchCube(tables: Tables, cube: Cubie, nodeBudget: number): number[] | null {
  pTS = tables.pTS; pFS = tables.pFS; pCS = tables.pCS; pES = tables.pES;
  twM = tables.twistMove; flM = tables.flipMove; slM = tables.sliceMove;
  cpM = tables.cpMove; e8M = tables.e8Move; spM = tables.spMove;
  nodes = 0;
  budget = nodeBudget;
  aborted = false;
  bestLen = NONE;
  best = [];
  for (let i = 0; i < 8; i++) startState[i] = cube.cp[i];
  for (let i = 0; i < 12; i++) startState[8 + i] = cube.ep[i];
  const tw = twistOf(cube.co);
  const fl = flipOf(cube.eo);
  const sl = sliceOf(cube.ep);
  for (let d1 = 0; d1 < bestLen && d1 <= 24 && !aborted; d1++) {
    dfs1(d1, tw, fl, sl, -1, 0);
  }
  return bestLen < NONE ? best : null;
}
