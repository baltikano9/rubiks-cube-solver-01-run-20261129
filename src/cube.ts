// Cubie-level cube representation, facelet parsing and coordinate helpers.
// Corners: URF UFL ULB UBR DFR DLF DBL DRB (0..7)
// Edges:   UR UF UL UB DR DF DL DB FR FL BL BR (0..11)
// State semantics: slot i holds cubie cp[i] with twist co[i] (edges: ep/eo).

export type Cubie = { cp: number[]; co: number[]; ep: number[]; eo: number[] };

export function identity(): Cubie {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

// Apply a, then b.
export function multiply(a: Cubie, b: Cubie): Cubie {
  const r = identity();
  for (let i = 0; i < 8; i++) {
    const j = b.cp[i];
    r.cp[i] = a.cp[j];
    r.co[i] = (a.co[j] + b.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const j = b.ep[i];
    r.ep[i] = a.ep[j];
    r.eo[i] = (a.eo[j] + b.eo[i]) % 2;
  }
  return r;
}

export function invert(a: Cubie): Cubie {
  const r = identity();
  for (let i = 0; i < 8; i++) {
    r.cp[a.cp[i]] = i;
    r.co[a.cp[i]] = (3 - a.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    r.ep[a.ep[i]] = i;
    r.eo[a.ep[i]] = a.eo[i];
  }
  return r;
}

export function isSolved(a: Cubie): boolean {
  for (let i = 0; i < 8; i++) if (a.cp[i] !== i || a.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (a.ep[i] !== i || a.eo[i] !== 0) return false;
  return true;
}

// ---- facelet parsing (Kociemba order U R F D L B, 9 each) ----
const CF: number[][] = [
  [8, 9, 20], // URF
  [6, 18, 38], // UFL
  [0, 36, 47], // ULB
  [2, 45, 11], // UBR
  [29, 26, 15], // DFR
  [27, 44, 24], // DLF
  [33, 53, 42], // DBL
  [35, 17, 51], // DRB
];
const CC: string[] = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EF: number[][] = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
];
const EC: string[] = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

// Accepts exactly 54 face letters (U,R,F,D,L,B order, 9 per face). All whitespace
// (trailing newline, CRLF, faces split over lines) is ignored before the length check.
export function parseFacelets(raw: string): Cubie | null {
  const s = raw.replace(/\s+/g, '');
  if (s.length !== 54) return null;
  const c = identity();
  for (let i = 0; i < 8; i++) {
    let o = 0;
    while (o < 3 && s[CF[i][o]] !== 'U' && s[CF[i][o]] !== 'D') o++;
    if (o === 3) return null;
    const c0 = s[CF[i][o]]; // the U/D sticker
    const c1 = s[CF[i][(o + 1) % 3]];
    const c2 = s[CF[i][(o + 2) % 3]];
    let found = -1;
    for (let j = 0; j < 8; j++) {
      // Also match the U/D letter so an impossible colour combo is rejected, not mis-identified.
      if (CC[j][0] === c0 && CC[j][1] === c1 && CC[j][2] === c2) found = j;
    }
    if (found < 0) return null;
    c.cp[i] = found;
    c.co[i] = o;
  }
  for (let i = 0; i < 12; i++) {
    const a = s[EF[i][0]];
    const b = s[EF[i][1]];
    let found = -1;
    let ori = 0;
    for (let j = 0; j < 12; j++) {
      if (EC[j][0] === a && EC[j][1] === b) { found = j; ori = 0; }
      else if (EC[j][0] === b && EC[j][1] === a) { found = j; ori = 1; }
    }
    if (found < 0) return null;
    c.ep[i] = found;
    c.eo[i] = ori;
  }
  return c;
}

// ---- coordinates ----
export function twistOf(co: ArrayLike<number>): number {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + co[i];
  return t;
}
export function twistDecode(t: number, co: number[]): void {
  let sum = 0;
  for (let i = 6; i >= 0; i--) {
    co[i] = t % 3;
    t = (t - co[i]) / 3;
    sum += co[i];
  }
  co[7] = (3 - (sum % 3)) % 3;
}
export function flipOf(eo: ArrayLike<number>): number {
  let f = 0;
  for (let i = 0; i < 11; i++) f = f * 2 + eo[i];
  return f;
}
export function flipDecode(f: number, eo: number[]): void {
  let sum = 0;
  for (let i = 10; i >= 0; i--) {
    eo[i] = f & 1;
    f >>= 1;
    sum += eo[i];
  }
  eo[11] = sum & 1;
}

// UD-slice position coordinate: which 4 of 12 slots hold slice edges (ids 8..11).
export const MASK_TO_ID = new Int16Array(4096).fill(-1);
export const ID_TO_MASK: number[] = [];
for (let m = 0; m < 4096; m++) {
  let n = 0;
  for (let b = 0; b < 12; b++) n += (m >> b) & 1;
  if (n === 4) {
    MASK_TO_ID[m] = ID_TO_MASK.length;
    ID_TO_MASK.push(m);
  }
}
export const SOLVED_SLICE = MASK_TO_ID[0xf00];

export function sliceOf(ep: ArrayLike<number>): number {
  let m = 0;
  for (let i = 0; i < 12; i++) if (ep[i] >= 8) m |= 1 << i;
  return MASK_TO_ID[m];
}

// Lehmer rank of a[off..off+n) with `sub` subtracted from each value. Identity -> 0.
export function rankPerm(a: ArrayLike<number>, off: number, n: number, sub: number): number {
  let r = 0;
  for (let i = 0; i < n; i++) {
    let c = 0;
    const v = a[off + i];
    for (let j = i + 1; j < n; j++) if (a[off + j] < v) c++;
    r = r * (n - i) + c;
  }
  return r;
}
// NOTE: `sub` is unused (the rank depends only on relative order); callers pass 0.
// Inverse of unrankPerm: unrankPerm(rankPerm(a,0,n,0), n, out) reproduces a.

const digits = new Int32Array(16);
export function unrankPerm(idx: number, n: number, out: Int32Array): void {
  for (let i = n - 1; i >= 0; i--) {
    const radix = n - i;
    digits[i] = idx % radix;
    idx = (idx - digits[i]) / radix;
  }
  let used = 0; // bitmask
  for (let i = 0; i < n; i++) {
    let k = digits[i];
    for (let v = 0; v < n; v++) {
      if ((used >> v) & 1) continue;
      if (k === 0) { out[i] = v; used |= 1 << v; break; }
      k--;
    }
  }
}
