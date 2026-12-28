export const W = 9;
export const H = 10;
export const N = 90;
export const KING = 1, ADVISOR = 2, ELEPHANT = 3, HORSE = 4, CHARIOT = 5, CANNON = 6, SOLDIER = 7;
export const NAMES = ['', 'Tướng', 'Sĩ', 'Tượng', 'Mã', 'Xe', 'Pháo', 'Tốt'];

const START = [
  -5, -4, -3, -2, -1, -2, -3, -4, -5,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, -6, 0, 0, 0, 0, 0, -6, 0,
  -7, 0, -7, 0, -7, 0, -7, 0, -7,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  7, 0, 7, 0, 7, 0, 7, 0, 7,
  0, 6, 0, 0, 0, 0, 0, 6, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  5, 4, 3, 2, 1, 2, 3, 4, 5,
];

const fx = i => i % W, ry = i => (i / W) | 0;
const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? y * W + x : -1);
const inPalace = (i, red) => { const x = fx(i), y = ry(i); return x >= 3 && x <= 5 && (red ? y >= 7 : y <= 2); };
const ownHalf = (i, red) => (red ? ry(i) >= 5 : ry(i) <= 4);
const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const HORSE_D = [[1, 2, 0, 1], [-1, 2, 0, 1], [1, -2, 0, -1], [-1, -2, 0, -1], [2, 1, 1, 0], [2, -1, 1, 0], [-2, 1, -1, 0], [-2, -1, -1, 0]];

let seed = 0x13579bdf;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
const Z = Array.from({length: 15}, () => Array.from({length: N}, rnd));
const ZTURN = rnd();
const zi = p => p + 7;

export const encode = (from, to) => `${from}-${to}`;
export function decode(s) {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(String(s));
  if (!m) return null;
  const from = +m[1], to = +m[2];
  return from < N && to < N ? [from, to] : null;
}

export class Xiangqi {
  constructor() {
    this.b = Int8Array.from(START);
    this.turn = 1;
    this.hash = 0;
    for (let i = 0; i < N; i += 1) if (this.b[i]) this.hash ^= Z[zi(this.b[i])][i];
    this.kings = [0, START.indexOf(1), START.indexOf(-1)];
    this.stack = [];
    this.hist = [this.hash];
    this.quiet = 0;
    this.ply = 0;
  }

  sign(side) { return side === 1 ? 1 : -1; }

  pseudo(side, capturesOnly = false) {
    const s = this.sign(side), red = side === 1, out = [];
    const b = this.b;
    const push = (from, to) => {
      const t = b[to];
      if (t * s > 0) return;
      if (capturesOnly && !t) return;
      out.push(from * 128 + to);
    };
    for (let i = 0; i < N; i += 1) {
      const p = b[i] * s;
      if (p <= 0) continue;
      const x = fx(i), y = ry(i);
      if (p === KING) {
        for (const [dx, dy] of ORTHO) { const t = at(x + dx, y + dy); if (t >= 0 && inPalace(t, red)) push(i, t); }
      } else if (p === ADVISOR) {
        for (const [dx, dy] of DIAG) { const t = at(x + dx, y + dy); if (t >= 0 && inPalace(t, red)) push(i, t); }
      } else if (p === ELEPHANT) {
        for (const [dx, dy] of DIAG) {
          const t = at(x + 2 * dx, y + 2 * dy), eye = at(x + dx, y + dy);
          if (t >= 0 && !b[eye] && ownHalf(t, red)) push(i, t);
        }
      } else if (p === HORSE) {
        for (const [dx, dy, lx, ly] of HORSE_D) {
          const t = at(x + dx, y + dy), leg = at(x + lx, y + ly);
          if (t >= 0 && !b[leg]) push(i, t);
        }
      } else if (p === CHARIOT) {
        for (const [dx, dy] of ORTHO) {
          let cx = x + dx, cy = y + dy, t;
          while ((t = at(cx, cy)) >= 0) {
            if (b[t]) { if (b[t] * s < 0) push(i, t); break; }
            if (!capturesOnly) out.push(i * 128 + t);
            cx += dx; cy += dy;
          }
        }
      } else if (p === CANNON) {
        for (const [dx, dy] of ORTHO) {
          let cx = x + dx, cy = y + dy, t, screen = false;
          while ((t = at(cx, cy)) >= 0) {
            if (!screen) {
              if (b[t]) screen = true;
              else if (!capturesOnly) out.push(i * 128 + t);
            } else if (b[t]) {
              if (b[t] * s < 0) out.push(i * 128 + t);
              break;
            }
            cx += dx; cy += dy;
          }
        }
      } else if (p === SOLDIER) {
        const fwd = red ? -1 : 1;
        const t = at(x, y + fwd);
        if (t >= 0) push(i, t);
        if (!ownHalf(i, red)) {
          for (const dx of [-1, 1]) { const u = at(x + dx, y); if (u >= 0) push(i, u); }
        }
      }
    }
    return out;
  }

  attacked(sq, by) {
    const s = this.sign(by), b = this.b, red = by === 1;
    const x = fx(sq), y = ry(sq);
    for (const [dx, dy] of ORTHO) {
      let cx = x + dx, cy = y + dy, t, d = 1, first = true;
      while ((t = at(cx, cy)) >= 0) {
        const v = b[t];
        if (v) {
          if (first) {
            if (v === CHARIOT * s) return true;
            if (v === KING * s && (dx === 0 || (d === 1 && inPalace(sq, red)))) return true;
            if (v === SOLDIER * s && d === 1) {
              const fwd = red ? -1 : 1;
              if (dx === 0 && cy + fwd === y) return true;
              if (dy === 0 && !ownHalf(t, red)) return true;
            }
            first = false;
          } else {
            if (v === CANNON * s) return true;
            break;
          }
        }
        cx += dx; cy += dy; d += 1;
      }
    }
    for (const [dx, dy, lx, ly] of HORSE_D) {
      const h = at(x - dx, y - dy);
      if (h < 0 || b[h] !== HORSE * s) continue;
      const leg = at(x - dx + lx, y - dy + ly);
      if (!b[leg]) return true;
    }
    for (const [dx, dy] of DIAG) {
      const a = at(x + dx, y + dy);
      if (a >= 0 && b[a] === ADVISOR * s) return true;
      const e = at(x + 2 * dx, y + 2 * dy), eye = at(x + dx, y + dy);
      if (e >= 0 && b[e] === ELEPHANT * s && !b[eye]) return true;
    }
    return false;
  }

  inCheck(side) {
    return this.attacked(this.kings[side], 3 - side);
  }

  make(m) {
    const from = (m / 128) | 0, to = m % 128;
    const b = this.b, p = b[from], cap = b[to];
    this.stack.push([m, cap, this.quiet, this.hash]);
    this.hash ^= Z[zi(p)][from];
    if (cap) this.hash ^= Z[zi(cap)][to];
    this.hash ^= Z[zi(p)][to] ^ ZTURN;
    b[to] = p;
    b[from] = 0;
    if (p === KING) this.kings[1] = to;
    else if (p === -KING) this.kings[2] = to;
    this.quiet = cap ? 0 : this.quiet + 1;
    this.turn = 3 - this.turn;
    this.ply += 1;
    this.hist.push(this.hash);
    return cap;
  }

  unmake() {
    const [m, cap, quiet, hash] = this.stack.pop();
    const from = (m / 128) | 0, to = m % 128;
    const p = this.b[to];
    this.b[from] = p;
    this.b[to] = cap;
    if (p === KING) this.kings[1] = from;
    else if (p === -KING) this.kings[2] = from;
    this.quiet = quiet;
    this.hash = hash;
    this.turn = 3 - this.turn;
    this.ply -= 1;
    this.hist.pop();
  }

  legalAfter(side) {
    return !this.inCheck(side);
  }

  legal() {
    const side = this.turn, out = [];
    for (const m of this.pseudo(side)) {
      this.make(m);
      if (!this.inCheck(side)) out.push(m);
      this.unmake();
    }
    return out;
  }

  repetitions() {
    let n = 0;
    for (let k = this.hist.length - 1; k >= 0; k -= 2) if (this.hist[k] === this.hash) n += 1;
    return n;
  }

  status() {
    const side = this.turn;
    if (!this.legal().length) return {winner: 3 - side, reason: this.inCheck(side) ? 'checkmate' : 'stalemate'};
    if (this.repetitions() >= 3) return {winner: 0, reason: 'repeat'};
    if (this.quiet >= 120) return {winner: 0, reason: 'quiet'};
    if (this.ply >= 400) return {winner: 0, reason: 'long'};
    return null;
  }
}

export function replay(moves) {
  const g = new Xiangqi();
  for (let k = 0; k < moves.length; k += 1) {
    const d = decode(moves[k]);
    if (!d) return {g, ok: false, at: k};
    const m = d[0] * 128 + d[1];
    if (!g.legal().includes(m)) return {g, ok: false, at: k};
    g.make(m);
  }
  return {g, ok: true, at: -1};
}
