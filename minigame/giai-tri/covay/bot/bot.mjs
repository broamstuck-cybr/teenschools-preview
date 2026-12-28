import {PASS, areaScore, replay, sizeFor} from '../assets/rules.js';

export const RESIGN = -2;
const RAVE_K = 600;

export const LEVELS = [
  {playouts: 40, ms: 400, noise: 0.45, top: 6},
  {playouts: 120, ms: 600, noise: 0.25, top: 4},
  {playouts: 350, ms: 900, noise: 0.12, top: 3},
  {playouts: 900, ms: 1300, noise: 0.05, top: 2},
  {playouts: 2000, ms: 2000, noise: 0, top: 1},
  {playouts: 4000, ms: 3000, noise: 0, top: 1},
  {playouts: 8000, ms: 4000, noise: 0, top: 1},
  {playouts: 16000, ms: 5000, noise: 0, top: 1},
  {playouts: 1e9, ms: 6500, noise: 0, top: 1, opening: 6},
  {playouts: 1e9, ms: 8000, noise: 0, top: 1, opening: 6},
];

function savesSelf(bd, i, color) {
  let empties = 0;
  for (const nb of bd.nb[i]) if (bd.b[nb] === 0) empties += 1;
  if (empties >= 2) return true;
  bd.b[i] = color;
  const g = bd.group(i, null);
  bd.b[i] = 0;
  return !(g.libs <= 1 && g.size >= 2);
}

function playoutMove(bd, rand) {
  const NB = bd.nb, CELLS = bd.cells;
  const color = bd.toMove, opp = 3 - color;
  const last = bd.last;
  if (last >= 0 && bd.b[last] === opp && rand() < 0.9) {
    if (bd.fewLibs(last, 1) === 1) {
      const l = bd.lastLib(last);
      if (l >= 0 && bd.legal(l)) return l;
    }
    for (const nb of NB[last]) {
      if (bd.b[nb] === color && bd.fewLibs(nb, 1) === 1) {
        const l = bd.lastLib(nb);
        if (l >= 0 && bd.legal(l)) {
          bd.b[l] = color;
          const libs = bd.fewLibs(l, 1);
          bd.b[l] = 0;
          if (libs >= 2) return l;
        }
      }
    }
  }
  const start = Math.floor(rand() * CELLS);
  for (let k = 0; k < CELLS; k += 1) {
    const i = (start + k) % CELLS;
    if (bd.b[i] !== 0 || i === bd.ko || bd.isEye(i, color)) continue;
    if (!bd.legal(i)) continue;
    if (!savesSelf(bd, i, color) && rand() < 0.8) continue;
    return i;
  }
  return PASS;
}

function playout(bd, rand, seq) {
  let guard = 0;
  const max = bd.cells * 3;
  while (bd.passes < 2 && guard < max) {
    const color = bd.toMove;
    const m = playoutMove(bd, rand);
    bd.apply(m);
    if (seq) seq.push(m, color);
    guard += 1;
  }
  return areaScore(bd.b);
}

function candidates(bd, superko) {
  const out = [];
  const color = bd.toMove;
  for (let i = 0; i < bd.cells; i += 1) {
    if (bd.b[i] !== 0 || bd.isEye(i, color)) continue;
    if (superko ? bd.legal(i) : (i !== bd.ko && bd.legal(i))) out.push(i);
  }
  return out;
}

class Node {
  constructor(bd, superko = false) {
    this.player = bd.toMove;
    this.moves = candidates(bd, superko);
    if (!this.moves.length) this.moves.push(PASS);
    const k = this.moves.length;
    this.n = new Float64Array(k);
    this.w = new Float64Array(k);
    this.an = new Float64Array(k);
    this.aw = new Float64Array(k);
    this.child = new Array(k).fill(null);
    this.total = 0;
    const opp = 3 - bd.toMove;
    const CELLS = bd.cells, SIZE = bd.size, NB = bd.nb;
    const early = CELLS / 361;
    const capture = new Uint8Array(CELLS);
    const seen = new Uint8Array(CELLS);
    const list = [];
    for (let i = 0; i < CELLS; i += 1) {
      if (bd.b[i] !== opp || seen[i]) continue;
      list.length = 0;
      const g = bd.group(i, list);
      for (const c of list) seen[c] = 1;
      if (g.libs === 1) { const l = bd.lastLib(i); if (l >= 0) capture[l] = 1; }
    }
    this.prior = new Float64Array(k);
    for (let j = 0; j < k; j += 1) {
      const m = this.moves[j];
      let pn = 6, pw = 3;
      if (m >= 0) {
        const x = m % SIZE, y = (m / SIZE) | 0;
        const line = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y);
        if (line === 0 && bd.n < 120 * early) { pn = 14; pw = 3; }
        else if (line === 1 && bd.n < 60 * early) { pn = 10; pw = 4; }
        else if ((line === 2 || line === 3) && bd.n < 40 * early) { pn = 8; pw = 5; }
        if (capture[m]) { pn = 12; pw = 11; }
        if (bd.last >= 0 && NB[bd.last].includes(m)) { pw += 1; pn += 1; }
      }
      this.n[j] = pn;
      this.w[j] = pw;
      this.prior[j] = pn;
    }
  }

  select() {
    let best = 0, bv = -1;
    for (let j = 0; j < this.moves.length; j += 1) {
      const n = this.n[j], an = this.an[j];
      const q = this.w[j] / n;
      const beta = an > 0 ? Math.sqrt(RAVE_K / (3 * this.total + RAVE_K)) : 0;
      const aq = an > 0 ? this.aw[j] / an : 0.5;
      const v = (1 - beta) * q + beta * aq + 0.25 * Math.sqrt(Math.log(this.total + 2) / n);
      if (v > bv) { bv = v; best = j; }
    }
    return best;
  }
}

export function search(bd, cfg, {rand = Math.random, now = Date.now} = {}) {
  const root = new Node(bd, true);
  const deadline = now() + cfg.ms;
  const seq = [];
  const owner = new Int8Array(bd.cells);
  let it = 0;
  for (; it < cfg.playouts; it += 1) {
    if ((it & 63) === 0 && now() > deadline) break;
    const b = bd.clone(false);
    const path = [];
    seq.length = 0;
    let node = root;
    while (true) {
      const j = node.select();
      path.push([node, j]);
      const m = node.moves[j];
      const color = b.toMove;
      b.apply(m);
      seq.push(m, color);
      if (b.passes >= 2) break;
      if (!node.child[j]) {
        if (node.n[j] - node.prior[j] >= 4) node.child[j] = new Node(b);
        break;
      }
      node = node.child[j];
    }
    const res = playout(b, rand, seq);
    const blackWins = res.margin > 0;
    owner.fill(0);
    let depth = path.length;
    for (let k = seq.length - 2; k >= 0; k -= 2) {
      const m = seq[k], color = seq[k + 1];
      if (m >= 0) owner[m] = color;
      const d = k / 2;
      if (d < path.length && d === depth - 1) {
        const [nd, j] = path[d];
        const win = (nd.player === 1) === blackWins ? 1 : 0;
        nd.n[j] += 1;
        nd.w[j] += win;
        nd.total += 1;
        for (let t = 0; t < nd.moves.length; t += 1) {
          const mv = nd.moves[t];
          if (mv >= 0 && owner[mv] === nd.player) { nd.an[t] += 1; nd.aw[t] += win; }
        }
        depth -= 1;
      }
    }
  }
  return {root, playouts: it};
}

export function ownership(bd, count = 400, rand = Math.random) {
  const CELLS = bd.cells;
  const own = new Float64Array(CELLS);
  for (let k = 0; k < count; k += 1) {
    const b = bd.clone(false);
    b.passes = 0;
    const res = playout(b, rand, null);
    for (let i = 0; i < CELLS; i += 1) {
      if (res.owner[i] === 1) own[i] += 1;
      else if (res.owner[i] === 2) own[i] -= 1;
    }
  }
  for (let i = 0; i < CELLS; i += 1) own[i] /= count;
  return own;
}

export function finalScore(moves, size = 19, count = 300) {
  const {board} = replay(moves, size);
  const own = ownership(board, count);
  const dead = [];
  for (let i = 0; i < board.cells; i += 1) {
    const v = board.b[i];
    if (v === 1 && own[i] < -0.3) dead.push(i);
    if (v === 2 && own[i] > 0.3) dead.push(i);
  }
  const s = areaScore(board.b, dead);
  return {black: s.black, white: s.white, margin: s.margin, winner: s.margin > 0 ? 1 : 2, dead, owner: Array.from(s.owner)};
}

export function chooseMove(moves, level, {rand = Math.random, now = Date.now, cfg: over = null} = {}) {
  const lv = Math.min(10, Math.max(1, level | 0));
  const cfg = over || LEVELS[lv - 1];
  const {board, ok} = replay(moves, sizeFor(lv));
  if (!ok) throw new Error('bad position');
  const me = board.toMove;
  if (board.last === PASS && board.n > 0) {
    const own = ownership(board, 160, rand);
    const dead = [];
    for (let i = 0; i < board.cells; i += 1) {
      if (board.b[i] === 1 && own[i] < -0.3) dead.push(i);
      if (board.b[i] === 2 && own[i] > 0.3) dead.push(i);
    }
    const s = areaScore(board.b, dead);
    if ((me === 1 && s.margin > 0) || (me === 2 && s.margin < 0)) return PASS;
  }
  if (rand() < cfg.noise) {
    const list = candidates(board, true);
    return list.length ? list[Math.floor(rand() * list.length)] : PASS;
  }
  const {root, playouts} = search(board, cfg, {rand, now});
  const order = root.moves.map((m, j) => [m, root.n[j], root.w[j] / root.n[j]]).sort((a, b) => b[1] - a[1]);
  const best = order[0];
  if (lv >= 4 && playouts >= 600 && board.n > Math.round(80 * board.cells / 361) && best[2] < 0.04) return RESIGN;
  if (cfg.opening && board.n < cfg.opening * 2) {
    const pool = order.filter(e => e[1] >= best[1] * 0.6);
    return pool[Math.floor(rand() * pool.length)][0];
  }
  if (cfg.top > 1) {
    const pool = order.slice(0, cfg.top);
    return pool[Math.floor(rand() * pool.length)][0];
  }
  return best[0];
}
