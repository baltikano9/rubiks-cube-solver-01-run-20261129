// The 18 moves (as cubie permutations) and coordinate move tables.
// Move id m = face*3 + k, faces ordered U R F D L B, k: 0 = cw, 1 = half, 2 = ccw.
import { identity, multiply, isSolved, twistOf, twistDecode, flipOf, flipDecode, ID_TO_MASK, MASK_TO_ID, rankPerm, unrankPerm } from './cube.ts';
import type { Cubie } from './cube.ts';

export const TWIST_N = 2187;
export const FLIP_N = 2048;
export const SLICE_N = 495;
export const PERM8_N = 40320;
export const PERM4_N = 24;
// Phase-2 move set: U U2 U' D D2 D' R2 L2 F2 B2 (as ids 0..17)
export const P2_MOVES: number[] = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];

function mk(cp: number[], co: number[], ep: number[], eo: number[]): Cubie {
  return { cp, co, ep, eo };
}
const Z8 = [0, 0, 0, 0, 0, 0, 0, 0];
const Z12 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

const BASE: Cubie[] = [
  // U
  mk([3, 0, 1, 2, 4, 5, 6, 7], Z8, [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], Z12),
  // R
  mk([4, 1, 2, 0, 7, 5, 6, 3], [2, 0, 0, 1, 1, 0, 0, 2], [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], Z12),
  // F
  mk([1, 5, 2, 3, 0, 4, 6, 7], [1, 2, 0, 0, 2, 1, 0, 0], [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0]),
  // D
  mk([0, 1, 2, 3, 5, 6, 7, 4], Z8, [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], Z12),
  // L
  mk([0, 2, 6, 3, 4, 1, 5, 7], [0, 1, 2, 0, 0, 2, 1, 0], [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], Z12),
  // B
  mk([0, 1, 3, 7, 4, 5, 2, 6], [0, 0, 1, 2, 0, 0, 2, 1], [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1]),
];

// Verified by hand against the standard clockwise-turn tables: each base move is a
// 4-cycle of corners and of edges; corner twists in every cycle sum to 0 mod 3 (R,F,L,B
// = 6) and edge flips sum to an even number (F,B = 4), so BASE[f]^4 must be identity.
export const MOVES: Cubie[] = [];
for (let f = 0; f < 6; f++) {
  const m1 = BASE[f];
  const m2 = multiply(m1, m1);
  const m3 = multiply(m2, m1);
  if (!isSolved(multiply(m3, m1))) throw new Error('bad base move table for face ' + f);
  MOVES.push(m1, m2, m3);
}
export const MOVE_NAMES: string[] = [];
for (const f of 'URFDLB') MOVE_NAMES.push(f, f + '2', f + "'");

export type MoveTables = {
  twistMove: Uint16Array; // [t*18+m]
  flipMove: Uint16Array; // [f*18+m]
  sliceMove: Uint16Array; // [s*18+m]
  cpMove: Uint16Array; // [c*10+j]
  e8Move: Uint16Array; // [e*10+j]
  spMove: Uint16Array; // [s*10+j]
};

export function buildMoveTables(): MoveTables {
  const twistMove = new Uint16Array(TWIST_N * 18);
  const flipMove = new Uint16Array(FLIP_N * 18);
  const sliceMove = new Uint16Array(SLICE_N * 18);
  const co = [0, 0, 0, 0, 0, 0, 0, 0];
  const nco = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let t = 0; t < TWIST_N; t++) {
    twistDecode(t, co);
    for (let m = 0; m < 18; m++) {
      const M = MOVES[m];
      for (let i = 0; i < 8; i++) nco[i] = (co[M.cp[i]] + M.co[i]) % 3;
      twistMove[t * 18 + m] = twistOf(nco);
    }
  }
  const eo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const neo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let f = 0; f < FLIP_N; f++) {
    flipDecode(f, eo);
    for (let m = 0; m < 18; m++) {
      const M = MOVES[m];
      for (let i = 0; i < 12; i++) neo[i] = (eo[M.ep[i]] + M.eo[i]) % 2;
      flipMove[f * 18 + m] = flipOf(neo);
    }
  }
  for (let s = 0; s < SLICE_N; s++) {
    const mask = ID_TO_MASK[s];
    for (let m = 0; m < 18; m++) {
      const M = MOVES[m];
      let nm = 0;
      for (let i = 0; i < 12; i++) if ((mask >> M.ep[i]) & 1) nm |= 1 << i;
      sliceMove[s * 18 + m] = MASK_TO_ID[nm];
    }
  }

  // Phase-2 permutation tables (moves only in the 10-move G1 set).
  const cpMove = new Uint16Array(PERM8_N * 10);
  const e8Move = new Uint16Array(PERM8_N * 10);
  const spMove = new Uint16Array(PERM4_N * 10);
  const p = new Int32Array(8);
  const q = new Int32Array(8);
  for (let c = 0; c < PERM8_N; c++) {
    unrankPerm(c, 8, p);
    for (let j = 0; j < 10; j++) {
      const M = MOVES[P2_MOVES[j]];
      for (let i = 0; i < 8; i++) q[i] = p[M.cp[i]];
      cpMove[c * 10 + j] = rankPerm(q, 0, 8, 0);
      for (let i = 0; i < 8; i++) q[i] = p[M.ep[i]]; // ep[i] < 8 for i < 8 in G1 moves
      e8Move[c * 10 + j] = rankPerm(q, 0, 8, 0);
    }
  }
  for (let s = 0; s < PERM4_N; s++) {
    unrankPerm(s, 4, p);
    for (let j = 0; j < 10; j++) {
      const M = MOVES[P2_MOVES[j]];
      for (let i = 0; i < 4; i++) q[i] = p[M.ep[i + 8] - 8];
      spMove[s * 10 + j] = rankPerm(q, 0, 4, 0);
    }
  }
  return { twistMove, flipMove, sliceMove, cpMove, e8Move, spMove };
}

export { identity };
