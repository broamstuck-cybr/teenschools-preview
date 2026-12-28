import {replay, PASS, sizeFor, areaScore} from '../assets/rules.js';
import {chooseMove, finalScore, RESIGN, LEVELS} from './bot.mjs';

let gg = {available: () => false};
export const dungGnugo = mod => { gg = mod; };

export const STRONG = {
  7: {gg: 5, mix: 0.3},
  8: {gg: 8, mix: 0.12},
  9: {gg: 10, mix: 0},
  10: {gg: 10, mix: 0, opening: true},
};
const useGG = level => !!STRONG[level] && gg.available();
const limit = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), ms))]);

async function over(moves, size, level) {
  const {board} = replay(moves, size);
  if (board.passes < 2) return null;
  let s = null, dead = null;
  if (useGG(level)) {
    try {
      dead = await limit(gg.deadStones(moves, size), 15000);
      s = areaScore(board.b, dead);
    } catch { s = null; }
  }
  if (!s) {
    const f = finalScore(moves, size);
    s = f;
    dead = f.dead;
  }
  return {winner: s.margin > 0 ? 1 : 2, reason: 'score', extra: {size, black: s.black, white: s.white, dead, owner: Array.from(s.owner)}};
}

export async function check(moves, level = 0) {
  const size = sizeFor(level);
  if (!moves.every(m => Number.isInteger(m) && m >= PASS && m < size * size)) return {ok: false, message: 'Nước đi không hợp lệ.'};
  const r = replay(moves, size);
  if (!r.ok) return {ok: false, message: r.at === moves.length - 1 ? 'Không đặt được quân ở đó (ô đã có quân, tự sát hoặc cướp lại ngay).' : 'Ván cờ không hợp lệ.'};
  return {ok: true, over: await over(moves, size, level)};
}

function cornerOpening(board, size, rand) {
  const lo = 3, hi = size - 4, side = size >= 19 ? 7 : 5;
  const corners = [[lo, lo, 1, 1], [hi, lo, -1, 1], [lo, hi, 1, -1], [hi, hi, -1, -1]];
  const free = corners.filter(([cx, cy, dx, dy]) => {
    for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) {
      const px = dx > 0 ? x : size - 1 - x, py = dy > 0 ? y : size - 1 - y;
      if (board.b[py * size + px]) return false;
    }
    return true;
  });
  if (!free.length) return null;
  const [cx, cy, dx, dy] = free[Math.floor(rand() * free.length)];
  const shapes = [[0, 0], [-dx, 0], [0, -dy]];
  const [ox, oy] = shapes[Math.floor(rand() * shapes.length)];
  return (cy + oy) * size + cx + ox;
}

async function strongMove(moves, level, size, board) {
  const cfg = STRONG[level];
  const rand = Math.random;
  const mine = Math.floor(moves.length / 2);
  if (cfg.opening && mine < 2 && rand() < 0.75) {
    const m = cornerOpening(board, size, rand);
    if (m !== null) return m;
  }
  if (cfg.mix && rand() < cfg.mix && board.n > 4) {
    return chooseMove(moves, level, {cfg: {...LEVELS[level - 1], ms: 1500}});
  }
  const me = board.toMove;
  if (board.n > Math.round(90 * board.cells / 361)) {
    const est = await gg.estimate(moves, size);
    const lead = me === 1 ? est : -est;
    if (lead < -(size >= 19 ? 45 : 28)) return RESIGN;
  }
  const m = await gg.genmove(moves, size, cfg.gg);
  if (m === 'resign') return RESIGN;
  return m;
}

export async function move(moves, level) {
  const size = sizeFor(level);
  const r = replay(moves, size);
  if (!r.ok) throw new Error('bad');
  if (r.board.passes >= 2) throw new Error('over');
  let m = null;
  if (useGG(level)) {
    try {
      m = await limit(strongMove(moves, level, size, r.board), 14000);
      if (m !== RESIGN && !replay([...moves, m], size).ok) m = null;
    } catch { m = null; }
  }
  if (m === null) m = chooseMove(moves, level);
  if (m === RESIGN) return {move: 'resign'};
  return {move: m, over: await over([...moves, m], size, level)};
}
