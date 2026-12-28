import {SIZE, CELLS, DIRS, CENTER} from '../assets/rules.js';

const FIVE = 7, OPEN4 = 6, FOUR = 5, OPEN3 = 4;
const WIN = 10000000;
const W = [0, 6, 30, 40, 260, 300, 2600, 0];

const LINE = new Int16Array(CELLS * 4 * 11).fill(-1);
for (let i = 0; i < CELLS; i += 1) {
  const x = i % SIZE, y = (i / SIZE) | 0;
  DIRS.forEach(([dx, dy], d) => {
    for (let k = -5; k <= 5; k += 1) {
      const nx = x + dx * k, ny = y + dy * k;
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) LINE[(i * 4 + d) * 11 + k + 5] = ny * SIZE + nx;
    }
  });
}

const POS = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10];
const SHAPE = new Int8Array(1 << 20).fill(-1);

function decode(key) {
  const w = new Int8Array(11);
  w[5] = 1;
  for (let k = 0; k < 10; k += 1) w[POS[k]] = (key >> (2 * k)) & 3;
  return w;
}

function isFive(w) {
  let l = 5, r = 5;
  while (l > 0 && w[l - 1] === 1) l -= 1;
  while (r < 10 && w[r + 1] === 1) r += 1;
  if (r - l + 1 < 5) return false;
  const a = l > 0 ? w[l - 1] : 0, b = r < 10 ? w[r + 1] : 0;
  return !(a === 2 && b === 2);
}

function shapeOf(key) {
  if (SHAPE[key] >= 0) return SHAPE[key];
  const w = decode(key);
  let result = 0;
  if (isFive(w)) result = FIVE;
  else {
    let fives = 0;
    for (const j of POS) {
      if (w[j] !== 0) continue;
      w[j] = 1;
      if (isFive(w)) fives += 1;
      w[j] = 0;
    }
    if (fives >= 2) result = OPEN4;
    else if (fives === 1) result = FOUR;
    else {
      for (let k = 0; k < 10; k += 1) {
        if (((key >> (2 * k)) & 3) !== 0) continue;
        const s = shapeOf(key | (1 << (2 * k)));
        const m = s === OPEN4 ? OPEN3 : s === FOUR ? 3 : s === OPEN3 ? 2 : s === 3 ? 1 : 0;
        if (m > result) result = m;
      }
    }
  }
  SHAPE[key] = result;
  return result;
}
for (let key = 0; key < 1 << 20; key += 1) shapeOf(key);

let seed = 0x9e3779b9;
const rnd32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
const Z1 = [new Uint32Array(CELLS), new Uint32Array(CELLS), new Uint32Array(CELLS)];
const Z2 = [new Uint32Array(CELLS), new Uint32Array(CELLS), new Uint32Array(CELLS)];
for (let p = 1; p <= 2; p += 1) for (let i = 0; i < CELLS; i += 1) { Z1[p][i] = rnd32(); Z2[p][i] = rnd32(); }

class Abort extends Error {}

export class Pos {
  constructor(moves = []) {
    this.b = new Int8Array(CELLS);
    this.n = 0;
    this.hist = [];
    this.near = new Uint8Array(CELLS);
    this.sh = [null, new Uint8Array(CELLS * 4), new Uint8Array(CELLS * 4)];
    this.h1 = 0;
    this.h2 = 0;
    for (let i = 0; i < CELLS; i += 1) for (let d = 0; d < 4; d += 1) this.refresh(i, d);
    for (const m of moves) this.play(m);
  }

  side() { return this.n % 2 === 0 ? 1 : 2; }

  key(i, d, p) {
    const base = (i * 4 + d) * 11;
    let key = 0;
    for (let k = 0; k < 10; k += 1) {
      const c = LINE[base + POS[k]];
      const v = c < 0 ? 3 : this.b[c] === 0 ? 0 : this.b[c] === p ? 1 : 2;
      key |= v << (2 * k);
    }
    return key;
  }

  refresh(i, d) {
    this.sh[1][i * 4 + d] = SHAPE[this.key(i, d, 1)];
    this.sh[2][i * 4 + d] = SHAPE[this.key(i, d, 2)];
  }

  touch(i) {
    for (let d = 0; d < 4; d += 1) {
      const base = (i * 4 + d) * 11;
      for (let k = 0; k < 11; k += 1) {
        const c = LINE[base + k];
        if (c >= 0 && this.b[c] === 0) this.refresh(c, d);
      }
    }
  }

  bumpNear(i, delta) {
    const x = i % SIZE, y = (i / SIZE) | 0;
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) this.near[ny * SIZE + nx] += delta;
    }
  }

  play(i) {
    const p = this.side();
    this.b[i] = p;
    this.h1 ^= Z1[p][i];
    this.h2 ^= Z2[p][i];
    this.n += 1;
    this.hist.push(i);
    this.bumpNear(i, 1);
    this.touch(i);
  }

  undo() {
    const i = this.hist.pop();
    const p = this.b[i];
    this.b[i] = 0;
    this.h1 ^= Z1[p][i];
    this.h2 ^= Z2[p][i];
    this.n -= 1;
    this.bumpNear(i, -1);
    for (let d = 0; d < 4; d += 1) this.refresh(i, d);
    this.touch(i);
  }

  cands() {
    const out = [];
    if (!this.n) return out;
    let x0 = SIZE, y0 = SIZE, x1 = -1, y1 = -1;
    for (const i of this.hist) {
      const x = i % SIZE, y = (i / SIZE) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(SIZE - 1, x1 + 2); y1 = Math.min(SIZE - 1, y1 + 2);
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
      const i = y * SIZE + x;
      if (this.b[i] === 0 && this.near[i] > 0) out.push(i);
    }
    return out;
  }

  maxShape(p, i) {
    const s = this.sh[p];
    const o = i * 4;
    return Math.max(s[o], s[o + 1], s[o + 2], s[o + 3]);
  }

  val(p, i) {
    const s = this.sh[p];
    let sum = 0, f4 = 0, o3 = 0, o4 = 0;
    for (let d = 0; d < 4; d += 1) {
      const v = s[i * 4 + d];
      if (v === FIVE) return 1000000;
      sum += W[v];
      if (v === OPEN4) o4 += 1;
      else if (v === FOUR) f4 += 1;
      else if (v === OPEN3) o3 += 1;
    }
    if (o4 || f4 >= 2) sum += 20000;
    else if (f4 && o3) sum += 12000;
    else if (o3 >= 2) sum += 4000;
    return sum;
  }

  winning(p, i) {
    const s = this.sh[p];
    let f4 = 0;
    for (let d = 0; d < 4; d += 1) {
      const v = s[i * 4 + d];
      if (v === OPEN4) return true;
      if (v === FOUR) f4 += 1;
    }
    return f4 >= 2;
  }

  fivesNear(p, i) {
    const out = [];
    for (let d = 0; d < 4; d += 1) {
      const base = (i * 4 + d) * 11;
      for (let k = 0; k < 11; k += 1) {
        const c = LINE[base + k];
        if (c >= 0 && this.b[c] === 0 && this.sh[p][c * 4 + d] === FIVE && !out.includes(c)) out.push(c);
      }
    }
    return out;
  }
}

export const LEVELS = [
  {depth: 0, beam: 0, noise: 0.9, miss5: 0.3, miss4: 0.45, miss3: 0.8, vcf: 0, vct: 0, guard: false, ms: 300},
  {depth: 0, beam: 0, noise: 0.55, miss5: 0.1, miss4: 0.2, miss3: 0.55, vcf: 0, vct: 0, guard: false, ms: 300},
  {depth: 0, beam: 0, noise: 0.3, miss5: 0, miss4: 0.06, miss3: 0.3, vcf: 2, vct: 0, guard: false, ms: 400},
  {depth: 2, beam: 8, noise: 0.18, miss5: 0, miss4: 0, miss3: 0.15, vcf: 4, vct: 0, guard: false, ms: 600},
  {depth: 3, beam: 9, noise: 0.1, miss5: 0, miss4: 0, miss3: 0.05, vcf: 6, vct: 0, guard: false, ms: 800},
  {depth: 4, beam: 10, noise: 0.05, miss5: 0, miss4: 0, miss3: 0, vcf: 8, vct: 0, guard: true, ms: 1000},
  {depth: 5, beam: 11, noise: 0.03, miss5: 0, miss4: 0, miss3: 0, vcf: 10, vct: 2, guard: true, ms: 1200},
  {depth: 6, beam: 12, noise: 0.015, miss5: 0, miss4: 0, miss3: 0, vcf: 12, vct: 3, guard: true, gvct: 3, ms: 1600},
  {depth: 8, beam: 13, noise: 0.005, miss5: 0, miss4: 0, miss3: 0, vcf: 16, vct: 4, guard: true, gvct: 4, ms: 2200},
  {depth: 10, beam: 15, noise: 0, miss5: 0, miss4: 0, miss3: 0, vcf: 20, vct: 5, guard: true, gvct: 5, ms: 3000, opening: 8},
];

class Search {
  constructor(pos, cfg, deadline) {
    this.pos = pos;
    this.cfg = cfg;
    this.deadline = deadline;
    this.nodes = 0;
    this.tt = new Map();
    this.vcfFail = new Map();
  }

  tick() {
    this.nodes += 1;
    if ((this.nodes & 1023) === 0 && Date.now() > this.deadline) throw new Abort();
  }

  hkey() { return this.pos.h1 * 2097152 + (this.pos.h2 & 2097151); }

  vcf(depth) {
    const pos = this.pos;
    const me = pos.side(), opp = 3 - me;
    const cands = pos.cands();
    let oppFive = -1, oppFives = 0;
    const attacks = [];
    for (const c of cands) {
      const m = pos.maxShape(me, c);
      if (m === FIVE) return c;
      if (pos.maxShape(opp, c) === FIVE) { oppFives += 1; oppFive = c; }
      if (m >= FOUR) attacks.push(c);
    }
    if (oppFives >= 2 || depth <= 0) return -1;
    const k = this.hkey();
    if ((this.vcfFail.get(k) ?? -1) >= depth) return -1;
    let list = oppFive >= 0 ? attacks.filter(c => c === oppFive) : attacks;
    list = list.map(c => [c, pos.val(me, c)]).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    for (const a of list) {
      this.tick();
      pos.play(a);
      const fives = pos.fivesNear(me, a);
      let win = fives.length >= 2;
      if (!win && fives.length === 1 && depth > 1) {
        pos.play(fives[0]);
        win = this.vcf(depth - 1) >= 0;
        pos.undo();
      }
      pos.undo();
      if (win) return a;
    }
    this.vcfFail.set(k, depth);
    return -1;
  }

  vct(depth) {
    const r = this.vcf(this.cfg.vcf);
    if (r >= 0) return r;
    if (depth <= 0) return -1;
    const pos = this.pos;
    const me = pos.side(), opp = 3 - me;
    const cands = pos.cands();
    for (const c of cands) if (pos.maxShape(opp, c) === FIVE) return -1;
    const attacks = cands.filter(c => pos.maxShape(me, c) >= OPEN3)
      .map(c => [c, pos.val(me, c) + pos.val(opp, c) * 0.3]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(e => e[0]);
    for (const a of attacks) {
      this.tick();
      pos.play(a);
      const defenses = this.defenses(me);
      let ok = defenses !== null;
      if (ok && defenses.length) {
        for (const d of defenses) {
          pos.play(d);
          const v = this.vct(depth - 1);
          pos.undo();
          if (v < 0) { ok = false; break; }
        }
      }
      pos.undo();
      if (ok) return a;
    }
    return -1;
  }

  defenses(attacker) {
    const pos = this.pos;
    const def = 3 - attacker;
    const cands = pos.cands();
    const fives = [];
    let threat = false;
    for (const c of cands) {
      const m = pos.maxShape(attacker, c);
      if (m === FIVE) fives.push(c);
      else if (pos.winning(attacker, c)) threat = true;
    }
    if (fives.length >= 2) return [];
    if (fives.length === 1) return fives;
    if (!threat) return null;
    const out = [];
    for (const c of cands) if (pos.maxShape(attacker, c) >= FOUR || pos.maxShape(def, c) >= FOUR) out.push(c);
    return out.length > 14 ? out.map(c => [c, pos.val(attacker, c) + pos.val(def, c)]).sort((a, b) => b[1] - a[1]).slice(0, 14).map(e => e[0]) : out;
  }

  moves(beam) {
    const pos = this.pos;
    const me = pos.side(), opp = 3 - me;
    const cands = pos.cands();
    if (!cands.length) return {list: [CENTER]};
    const oppFives = [];
    let threat = false;
    const scored = [];
    for (const c of cands) {
      const vm = pos.val(me, c), vo = pos.val(opp, c);
      if (vm >= 1000000) return {win: c};
      if (vo >= 1000000) oppFives.push(c);
      else if (pos.winning(opp, c) || pos.maxShape(opp, c) === OPEN4) threat = true;
      scored.push([c, vm * 1.05 + vo, vm, vo]);
    }
    if (oppFives.length >= 2) return {lost: true, list: [oppFives[0]]};
    if (oppFives.length === 1) return {list: oppFives};
    scored.sort((a, b) => b[1] - a[1]);
    let list;
    if (threat) {
      list = scored.filter(([c]) => pos.maxShape(me, c) >= FOUR || pos.maxShape(opp, c) >= FOUR).map(e => e[0]);
      for (const [c] of scored.slice(0, 3)) if (!list.includes(c)) list.push(c);
    } else list = scored.slice(0, beam).map(e => e[0]);
    return {list};
  }

  evaluate() {
    const pos = this.pos;
    const me = pos.side(), opp = 3 - me;
    let sm = 0, so = 0, oppFive = 0, meWin = false, oppWin = 0;
    for (const c of pos.cands()) {
      const vm = pos.val(me, c), vo = pos.val(opp, c);
      if (vm >= 1000000) return WIN - 1;
      if (vo >= 1000000) { oppFive += 1; continue; }
      if (pos.winning(me, c)) meWin = true;
      if (pos.winning(opp, c)) oppWin += 1;
      sm += vm;
      so += vo;
    }
    if (oppFive >= 2) return -(WIN - 2);
    if (!oppFive && meWin) return WIN / 2;
    if (oppFive === 0 && oppWin >= 2 && !meWin) so += 30000;
    return Math.round(sm - so * 0.8);
  }

  negamax(depth, alpha, beta, ply, ext) {
    this.tick();
    const pos = this.pos;
    if (pos.n >= CELLS) return 0;
    const k = this.hkey();
    const hit = this.tt.get(k);
    if (hit && hit.depth >= depth) {
      if (hit.flag === 0) return hit.val;
      if (hit.flag === 1 && hit.val >= beta) return hit.val;
      if (hit.flag === -1 && hit.val <= alpha) return hit.val;
    }
    const gen = this.moves(this.cfg.beam);
    if (gen.win !== undefined) return WIN - ply;
    if (gen.lost) return -(WIN - ply - 1);
    if (depth <= 0) return this.evaluate();
    let list = gen.list;
    if (hit && hit.move >= 0 && list.includes(hit.move)) list = [hit.move, ...list.filter(c => c !== hit.move)];
    const forced = list.length === 1 && ext < 6;
    let best = -Infinity, bestMove = -1;
    const a0 = alpha;
    for (const m of list) {
      pos.play(m);
      const v = -this.negamax(forced ? depth : depth - 1, -beta, -alpha, ply + 1, forced ? ext + 1 : ext);
      pos.undo();
      if (v > best) { best = v; bestMove = m; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    this.tt.set(k, {depth, val: best, move: bestMove, flag: best <= a0 ? -1 : best >= beta ? 1 : 0});
    return best;
  }
}

function pickNoisy(scored, noise, rand) {
  if (!scored.length) return -1;
  const top = scored[0][1];
  const pool = scored.filter(e => e[1] >= top * (1 - noise) - 1).slice(0, Math.max(1, Math.round(1 + noise * 8)));
  return pool[Math.floor(rand() * pool.length)][0];
}

export const lastInfo = {depth: 0, nodes: 0, stage: ''};

export function chooseMove(moves, level, {rand = Math.random, now = Date.now} = {}) {
  const cfg = LEVELS[Math.min(10, Math.max(1, level | 0)) - 1];
  const pos = new Pos(moves);
  if (pos.n === 0) {
    if (cfg.noise > 0.2) { const o = [-1, 0, 1]; return CENTER + o[Math.floor(rand() * 3)] * SIZE + o[Math.floor(rand() * 3)]; }
    return CENTER;
  }
  const me = pos.side(), opp = 3 - me;
  const cands = pos.cands();
  if (!cands.length) { for (let i = 0; i < CELLS; i += 1) if (!pos.b[i]) return i; return -1; }
  const myFive = cands.find(c => pos.maxShape(me, c) === FIVE);
  if (myFive !== undefined && rand() >= cfg.miss5) return myFive;
  const oppFive = cands.find(c => pos.maxShape(opp, c) === FIVE);
  if (oppFive !== undefined && rand() >= cfg.miss4) return oppFive;
  const deadline = now() + cfg.ms;
  lastInfo.depth = 0;
  const s = new Search(pos, cfg, deadline);
  try {
    if (cfg.vcf && oppFive === undefined) {
      const r = s.vcf(cfg.vcf);
      if (r >= 0) return r;
    }
    if (cfg.vct && oppFive === undefined) {
      const saved = s.deadline;
      s.deadline = now() + cfg.ms * (cfg.gvct ? 0.2 : 0.4);
      const r = s.vct(cfg.vct);
      s.deadline = saved;
      if (r >= 0) return r;
    }
  } catch (e) {
    if (!(e instanceof Abort)) throw e;
    s.deadline = deadline;
  }
  if (cfg.depth === 0) {
    const defend = rand() < cfg.miss3 ? 0.25 : 1;
    const scored = cands.map(c => [c, pos.val(me, c) * 1.05 + pos.val(opp, c) * defend + rand() * 3]).sort((a, b) => b[1] - a[1]);
    return pickNoisy(scored, cfg.noise, rand);
  }
  const gen = s.moves(cfg.beam);
  let root = gen.list.slice();
  if (cfg.guard && root.length > 1) {
    const check = (list, vct, until) => {
      const safe = [], left = [];
      s.deadline = until;
      for (let k = 0; k < list.length; k += 1) {
        const m = list[k];
        try {
          pos.play(m);
          const bad = (vct ? s.vct(vct) : s.vcf(cfg.vcf)) >= 0;
          pos.undo();
          if (!bad) safe.push(m);
        } catch (e) {
          if (!(e instanceof Abort)) throw e;
          while (pos.n > moves.length) pos.undo();
          left.push(...list.slice(k));
          break;
        }
      }
      return {safe, left};
    };
    const start = now();
    const until = start + cfg.ms * (cfg.gvct ? 0.6 : 0.35);
    let r = check(root, 0, until);
    let safe = r.safe.concat(r.left);
    if (!r.safe.length && !r.left.length) {
      const wide = cands.filter(c => !root.includes(c)).map(c => [c, pos.val(me, c) + pos.val(opp, c)]).sort((a, b) => b[1] - a[1]).slice(0, 30).map(e => e[0]);
      r = check(wide, 0, until);
      safe = r.safe.concat(r.left);
    }
    if (safe.length) root = safe;
    if (cfg.gvct && root.length > 1 && now() < until) {
      r = check(root, cfg.gvct, until);
      let good = r.safe.concat(r.left);
      if (!good.length && now() < until) {
        const wide = cands.filter(c => !root.includes(c)).map(c => [c, pos.val(me, c) + pos.val(opp, c)]).sort((a, b) => b[1] - a[1]).slice(0, 24).map(e => e[0]);
        r = check(wide, 0, until);
        if (r.safe.length) {
          const r2 = check(r.safe, cfg.gvct, until);
          good = r2.safe.concat(r2.left);
        }
      }
      if (good.length) root = good;
    }
    s.deadline = deadline;
  }
  if (root.length === 1) return root[0];
  let best = root[0];
  let scores = new Map();
  for (let depth = 1; depth <= cfg.depth; depth += 1) {
    const t0 = now();
    if (depth > 4 && deadline - t0 < 400) break;
    try {
      const cur = new Map();
      let alpha = -Infinity, bm = root[0];
      for (const m of root) {
        pos.play(m);
        const v = -s.negamax(depth - 1, -Infinity, -alpha, 1, 0);
        pos.undo();
        cur.set(m, v);
        if (v > alpha) { alpha = v; bm = m; }
      }
      best = bm;
      scores = cur;
      lastInfo.depth = depth;
      root = [bm, ...root.filter(c => c !== bm)];
      if (alpha >= WIN / 2 || alpha <= -WIN / 2) break;
      if (depth >= 4 && (now() - t0) * 3 > deadline - now()) break;
    } catch (e) {
      if (!(e instanceof Abort)) throw e;
      while (pos.n > moves.length) pos.undo();
      break;
    }
  }
  if (cfg.opening && pos.n < cfg.opening && scores.size > 1) {
    const top = scores.get(best);
    if (Math.abs(top) < WIN / 4) {
      const pool = [...scores].filter(([, v]) => v >= top - Math.max(25, Math.abs(top) * 0.03)).map(e => e[0]);
      return pool[Math.floor(rand() * pool.length)];
    }
  }
  if (cfg.noise > 0 && scores.size > 1) {
    const top = scores.get(best);
    if (Math.abs(top) < WIN / 4) {
      const margin = Math.max(30, Math.abs(top) * cfg.noise);
      const pool = [...scores].filter(([, v]) => v >= top - margin).map(e => e[0]);
      return pool[Math.floor(rand() * pool.length)];
    }
  }
  return best;
}
