import {Xiangqi, replay, encode, KING, ADVISOR, ELEPHANT, HORSE, CHARIOT, CANNON, SOLDIER, W} from '../assets/rules.js';

const MATE = 100000;
const VAL = [0, 0, 200, 200, 420, 900, 450, 100];

export const LEVELS = [
  {depth: 1, ms: 400, noise: 30, blunder: 0.5},
  {depth: 1, ms: 400, noise: 20, blunder: 0.3},
  {depth: 2, ms: 600, noise: 15, blunder: 0.18},
  {depth: 2, ms: 700, noise: 10, blunder: 0.1},
  {depth: 3, ms: 900, noise: 8, blunder: 0.05},
  {depth: 4, ms: 1200, noise: 5, blunder: 0.02},
  {depth: 20, ms: 1500, noise: 0, blunder: 0},
  {depth: 20, ms: 2500, noise: 0, blunder: 0},
  {depth: 20, ms: 3200, noise: 0, blunder: 0, opening: 4},
  {depth: 30, ms: 4200, noise: 0, blunder: 0, opening: 4},
];

function pst(p, i, red) {
  const x = i % W, y = (i / W) | 0;
  const adv = red ? 9 - y : y;
  const cx = 4 - Math.abs(x - 4);
  switch (p) {
    case SOLDIER: return adv >= 5 ? 90 + (adv - 5) * 18 + cx * 8 - (adv === 9 ? 40 : 0) : (adv - 3) * 6;
    case HORSE: return cx * 10 + Math.min(adv, 6) * 8 - (x === 0 || x === 8 ? 25 : 0);
    case CANNON: return (x === 4 ? 25 : 0) + (adv <= 2 ? 10 : 0) + (adv === 7 ? 15 : 0);
    case CHARIOT: return cx * 4 + (adv >= 5 ? 20 : 0);
    case KING: return x === 4 ? 10 : 0;
    default: return 0;
  }
}

function evaluate(g) {
  let score = 0;
  const b = g.b;
  for (let i = 0; i < 90; i += 1) {
    const v = b[i];
    if (!v) continue;
    const red = v > 0, p = red ? v : -v;
    const s = VAL[p] + pst(p, i, red);
    score += red ? s : -s;
  }
  return g.turn === 1 ? score : -score;
}

class Abort extends Error {}

class Search {
  constructor(g, deadline) {
    this.g = g;
    this.deadline = deadline;
    this.nodes = 0;
    this.tt = new Map();
    this.killers = [];
    this.history = new Int32Array(128 * 128);
  }

  tick() {
    if ((++this.nodes & 2047) === 0 && Date.now() > this.deadline) throw new Abort();
  }

  order(moves, ply, ttMove) {
    const b = this.g.b;
    const k = this.killers[ply] || [];
    return moves.map(m => {
      const to = m % 128, from = (m / 128) | 0;
      let s = 0;
      if (m === ttMove) s = 1e9;
      else if (b[to]) s = 1e6 + VAL[Math.abs(b[to])] * 10 - VAL[Math.abs(b[from])];
      else if (m === k[0]) s = 9e5;
      else if (m === k[1]) s = 8e5;
      else s = this.history[m];
      return [m, s];
    }).sort((a, z) => z[1] - a[1]).map(e => e[0]);
  }

  quiesce(alpha, beta, ply) {
    this.tick();
    const g = this.g;
    const stand = evaluate(g);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const side = g.turn;
    for (const m of this.order(g.pseudo(side, true), ply, 0)) {
      g.make(m);
      if (g.inCheck(side)) { g.unmake(); continue; }
      const v = -this.quiesce(-beta, -alpha, ply + 1);
      g.unmake();
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  search(depth, alpha, beta, ply, nullOk) {
    this.tick();
    const g = this.g;
    if (ply > 0 && g.repetitions() >= 2) return 0;
    const side = g.turn;
    const check = g.inCheck(side);
    if (check) depth += 1;
    if (depth <= 0) return this.quiesce(alpha, beta, ply);
    const key = g.hash;
    const hit = this.tt.get(key);
    if (hit && hit.depth >= depth && ply > 0) {
      if (hit.flag === 0) return hit.val;
      if (hit.flag === 1 && hit.val >= beta) return hit.val;
      if (hit.flag === -1 && hit.val <= alpha) return hit.val;
    }
    if (nullOk && !check && depth >= 3 && ply > 0) {
      g.turn = 3 - g.turn;
      g.hash ^= 1;
      const v = -this.search(depth - 3, -beta, -beta + 1, ply + 1, false);
      g.hash ^= 1;
      g.turn = 3 - g.turn;
      if (v >= beta) return beta;
    }
    const a0 = alpha;
    let best = -MATE, bestMove = 0, legal = 0;
    for (const m of this.order(g.pseudo(side), ply, hit?.move || 0)) {
      g.make(m);
      if (g.inCheck(side)) { g.unmake(); continue; }
      legal += 1;
      let v;
      if (legal === 1) v = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        v = -this.search(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (v > alpha && v < beta) v = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      }
      g.unmake();
      if (v > best) { best = v; bestMove = m; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (!g.b[m % 128]) {
          const k = this.killers[ply] || (this.killers[ply] = [0, 0]);
          if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
          this.history[m] += depth * depth;
        }
        break;
      }
    }
    if (!legal) return -MATE + ply;
    this.tt.set(key, {depth, val: best, move: bestMove, flag: best <= a0 ? -1 : best >= beta ? 1 : 0});
    return best;
  }
}

export function chooseMove(g, level, {rand = Math.random} = {}) {
  const cfg = LEVELS[Math.min(10, Math.max(1, level | 0)) - 1];
  const roots = g.legal();
  if (!roots.length) return null;
  if (roots.length === 1) return roots[0];
  if (cfg.blunder && rand() < cfg.blunder) return roots[Math.floor(rand() * roots.length)];
  const s = new Search(g, Date.now() + cfg.ms);
  const base = g.stack.length;
  const margin = cfg.noise + (cfg.opening && g.ply < cfg.opening * 2 ? 20 : 0);
  let scores = new Map(roots.map(m => [m, 0]));
  let order = roots.slice();
  const start = Date.now();
  let stable = 0, prevBest = null, partial = null;
  for (let depth = 1; depth <= cfg.depth; depth += 1) {
    const t0 = Date.now();
    const cur = new Map();
    try {
      let alpha = -MATE - 1;
      for (const m of order) {
        g.make(m);
        const v = -s.search(depth - 1, -MATE - 1, -(alpha - margin - 1), 1, true);
        g.unmake();
        cur.set(m, v);
        if (v > alpha) alpha = v;
      }
      scores = cur;
      order = [...cur].sort((a, z) => z[1] - a[1]).map(e => e[0]);
      if (Math.abs(alpha) > MATE - 500) break;
      stable = order[0] === prevBest ? stable + 1 : 0;
      prevBest = order[0];
      const used = Date.now() - start, step = Date.now() - t0;
      if (depth >= 4 && used + step * 2.5 > cfg.ms) break;
      if (depth >= 5 && used > cfg.ms * 0.45) break;
      const gap = order.length > 1 ? cur.get(order[0]) - cur.get(order[1]) : 1e9;
      if (depth >= 6 && stable >= 3 && gap > 150 && used > cfg.ms * 0.2) break;
    } catch (e) {
      if (!(e instanceof Abort)) throw e;
      while (g.stack.length > base) g.unmake();
      if (!margin && cur.has(order[0])) {
        const head = cur.get(order[0]);
        const better = [...cur].filter(([, v]) => v > head).sort((a, z) => z[1] - a[1]);
        if (better.length) partial = better[0][0];
      }
      break;
    }
  }
  if (partial !== null) return partial;
  const ranked = [...scores].sort((a, z) => z[1] - a[1]);
  const top = ranked[0][1];
  if (margin > 0 && Math.abs(top) < MATE - 500) {
    const pool = ranked.filter(([, v]) => v >= top - margin);
    return pool[Math.floor(rand() * pool.length)][0];
  }
  return ranked[0][0];
}

export function botMove(moves, level) {
  const {g, ok} = replay(moves);
  if (!ok) throw new Error('bad');
  const depthBefore = g.stack.length;
  const m = chooseMove(g, level);
  while (g.stack.length > depthBefore) g.unmake();
  if (m === null) return null;
  return encode((m / 128) | 0, m % 128);
}
