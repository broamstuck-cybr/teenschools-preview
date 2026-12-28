export const KOMI = 7.5;
export const PASS = -1;
export const SIZES = [9, 13, 19];
export const MAX_CELLS = 19 * 19;

export function sizeFor(level) {
  const l = level | 0;
  if (l >= 10) return 19;
  if (l >= 7) return 13;
  return 9;
}

let seed = 0x2545f491;
const rnd32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
const GEO = new Map();

export function geometry(size) {
  let g = GEO.get(size);
  if (g) return g;
  if (!SIZES.includes(size)) throw new Error('bad size');
  const cells = size * size;
  const nb = Array.from({length: cells}, (_, i) => {
    const x = i % size, y = (i / size) | 0, out = [];
    if (x > 0) out.push(i - 1);
    if (x < size - 1) out.push(i + 1);
    if (y > 0) out.push(i - size);
    if (y < size - 1) out.push(i + size);
    return out;
  });
  const diag = Array.from({length: cells}, (_, i) => {
    const x = i % size, y = (i / size) | 0, out = [];
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < size && ny < size) out.push(ny * size + nx);
    }
    return out;
  });
  const lines = size === 9 ? [2, 4, 6] : size === 13 ? [3, 6, 9] : [3, 9, 15];
  const stars = size === 19 ? lines.flatMap(y => lines.map(x => y * size + x))
    : [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]].map(([a, b]) => lines[b] * size + lines[a]);
  g = {size, cells, nb, diag, stars, zob: [null, Array.from({length: cells}, rnd32), Array.from({length: cells}, rnd32)]};
  GEO.set(size, g);
  return g;
}
for (const s of SIZES) geometry(s);

const mark = new Int32Array(MAX_CELLS);
let markGen = 1;
const nextGen = () => {
  if (markGen > 1e9) { mark.fill(0); markGen = 1; }
  return ++markGen;
};
const stack = new Int16Array(MAX_CELLS);

export class Board {
  constructor(size = 19, superko = true) {
    const g = geometry(size);
    this.size = size;
    this.cells = g.cells;
    this.nb = g.nb;
    this.diag = g.diag;
    this.zob = g.zob;
    this.b = new Int8Array(g.cells);
    this.toMove = 1;
    this.ko = -1;
    this.passes = 0;
    this.caps = [0, 0, 0];
    this.hash = 0;
    this.n = 0;
    this.last = PASS;
    this.superko = superko;
    this.seen = superko ? new Set([0]) : null;
  }

  clone(superko = false) {
    const c = new Board(this.size, false);
    c.b.set(this.b);
    c.toMove = this.toMove;
    c.ko = this.ko;
    c.passes = this.passes;
    c.caps = this.caps.slice();
    c.hash = this.hash;
    c.n = this.n;
    c.last = this.last;
    if (superko && this.seen) { c.superko = true; c.seen = new Set(this.seen); }
    return c;
  }

  group(i, out) {
    const NB = this.nb;
    const color = this.b[i];
    const gen = nextGen();
    let sp = 0, libs = 0, size = 0;
    stack[sp++] = i;
    mark[i] = gen;
    const libMark = -gen;
    while (sp) {
      const c = stack[--sp];
      size += 1;
      if (out) out.push(c);
      for (const nb of NB[c]) {
        const v = this.b[nb];
        if (v === 0) {
          if (mark[nb] !== libMark) { mark[nb] = libMark; libs += 1; }
        } else if (v === color && mark[nb] !== gen) {
          mark[nb] = gen;
          stack[sp++] = nb;
        }
      }
    }
    return {libs, size};
  }

  libsOf(i) {
    return this.group(i, null).libs;
  }

  fewLibs(i, cap) {
    const NB = this.nb;
    const color = this.b[i];
    const gen = nextGen();
    const libMark = -gen;
    let sp = 0, libs = 0;
    stack[sp++] = i;
    mark[i] = gen;
    while (sp) {
      const c = stack[--sp];
      for (const nb of NB[c]) {
        const v = this.b[nb];
        if (v === 0) {
          if (mark[nb] !== libMark) { mark[nb] = libMark; libs += 1; if (libs > cap) return libs; }
        } else if (v === color && mark[nb] !== gen) {
          mark[nb] = gen;
          stack[sp++] = nb;
        }
      }
    }
    return libs;
  }

  lastLib(i) {
    const NB = this.nb;
    const color = this.b[i];
    const gen = nextGen();
    let sp = 0;
    stack[sp++] = i;
    mark[i] = gen;
    while (sp) {
      const c = stack[--sp];
      for (const nb of NB[c]) {
        const v = this.b[nb];
        if (v === 0) return nb;
        if (v === color && mark[nb] !== gen) { mark[nb] = gen; stack[sp++] = nb; }
      }
    }
    return -1;
  }

  isEye(i, color) {
    if (this.b[i] !== 0) return false;
    const DIAG = this.diag;
    for (const nb of this.nb[i]) if (this.b[nb] !== color) return false;
    let bad = 0;
    for (const d of DIAG[i]) if (this.b[d] === 3 - color) bad += 1;
    const edge = DIAG[i].length < 4;
    return edge ? bad === 0 : bad < 2;
  }

  remove(i) {
    const list = [];
    this.group(i, list);
    const color = this.b[i];
    for (const c of list) { this.b[c] = 0; this.hash ^= this.zob[color][c]; }
    return list.length;
  }

  legal(i) {
    const NB = this.nb;
    if (i === PASS) return true;
    if (i < 0 || i >= this.cells || this.b[i] !== 0 || i === this.ko) return false;
    const color = this.toMove, opp = 3 - color;
    let ok = false;
    for (const nb of NB[i]) {
      const v = this.b[nb];
      if (v === 0) { ok = true; break; }
    }
    if (!ok) {
      this.b[i] = color;
      for (const nb of NB[i]) {
        const v = this.b[nb];
        if (v === opp && this.fewLibs(nb, 0) === 0) { ok = true; break; }
        if (v === color && this.fewLibs(nb, 0) > 0) { ok = true; break; }
      }
      this.b[i] = 0;
      if (!ok) return false;
    }
    if (!this.superko) return true;
    const c = this.clone(false);
    c.apply(i);
    return !this.seen.has(c.hash);
  }

  apply(i) {
    const NB = this.nb;
    const color = this.toMove, opp = 3 - color;
    this.n += 1;
    this.last = i;
    if (i === PASS) {
      this.passes += 1;
      this.ko = -1;
      this.toMove = opp;
      if (this.seen) this.seen.add(this.hash);
      return 0;
    }
    this.passes = 0;
    this.b[i] = color;
    this.hash ^= this.zob[color][i];
    let captured = 0, capAt = -1;
    for (const nb of NB[i]) {
      if (this.b[nb] === opp && this.fewLibs(nb, 0) === 0) {
        const k = this.remove(nb);
        captured += k;
        capAt = nb;
      }
    }
    this.caps[color] += captured;
    this.ko = -1;
    if (captured === 1) {
      const g = this.group(i, null);
      if (g.size === 1 && g.libs === 1) this.ko = capAt;
    }
    this.toMove = opp;
    if (this.seen) this.seen.add(this.hash);
    return captured;
  }

  play(i) {
    if (!this.legal(i)) return false;
    this.apply(i);
    return true;
  }
}

export function replay(moves, size = 19) {
  const board = new Board(size, true);
  for (let k = 0; k < moves.length; k += 1) {
    if (!board.play(moves[k])) return {board, ok: false, at: k};
  }
  return {board, ok: true, at: -1};
}

export function areaScore(b, dead = []) {
  const CELLS = b.length;
  const NB = geometry(Math.round(Math.sqrt(CELLS))).nb;
  const board = Int8Array.from(b);
  for (const d of dead) board[d] = 0;
  const owner = new Int8Array(CELLS);
  const seen = new Uint8Array(CELLS);
  let black = 0, white = 0;
  for (let i = 0; i < CELLS; i += 1) {
    if (board[i] === 1) { black += 1; owner[i] = 1; }
    else if (board[i] === 2) { white += 1; owner[i] = 2; }
  }
  for (let i = 0; i < CELLS; i += 1) {
    if (board[i] !== 0 || seen[i]) continue;
    const region = [i];
    seen[i] = 1;
    let touch = 0;
    for (let k = 0; k < region.length; k += 1) {
      for (const nb of NB[region[k]]) {
        if (board[nb] === 0) { if (!seen[nb]) { seen[nb] = 1; region.push(nb); } }
        else touch |= board[nb];
      }
    }
    if (touch === 1 || touch === 2) {
      for (const c of region) owner[c] = touch;
      if (touch === 1) black += region.length; else white += region.length;
    }
  }
  return {black, white: white + KOMI, owner, margin: black - white - KOMI};
}
