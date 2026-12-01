// Per-cube driver: searches the cube and its inverse, keeps the shorter solution.
import { parseFacelets, invert, multiply, isSolved } from './cube.ts';
import type { Cubie } from './cube.ts';
import { MOVES, MOVE_NAMES } from './moves.ts';
import { searchCube } from './search.ts';
import type { Tables } from './pruning.ts';

// Fixed node budget per direction (never time based).
export const NODE_BUDGET = 18_000_000;

function invertMoves(ms: number[]): number[] {
  const r: number[] = [];
  for (let i = ms.length - 1; i >= 0; i--) {
    const m = ms[i];
    r.push(((m / 3) | 0) * 3 + (2 - (m % 3)));
  }
  return r;
}

function works(cube: Cubie, ms: number[]): boolean {
  let c = cube;
  for (const m of ms) c = multiply(c, MOVES[m]);
  return isSolved(c);
}

export function solveFacelets(t: Tables, facelets: string): string {
  const cube = parseFacelets(facelets.trim());
  if (!cube) return '';
  if (isSolved(cube)) return '';
  const a = searchCube(t, cube, NODE_BUDGET);
  // Inverse cube: a solution S of cube^-1 gives reverse-inverse(S) for cube.
  const bRaw = searchCube(t, invert(cube), NODE_BUDGET);
  const b = bRaw ? invertMoves(bRaw) : null;
  const cands: number[][] = [];
  if (a) cands.push(a);
  if (b) cands.push(b);
  cands.sort((x, y) => x.length - y.length); // stable: ties keep order a, b
  let out: number[] = cands.length ? cands[0] : [];
  for (const c of cands) {
    if (works(cube, c)) { out = c; break; }
  }
  return out.map((m) => MOVE_NAMES[m]).join(' ');
}
