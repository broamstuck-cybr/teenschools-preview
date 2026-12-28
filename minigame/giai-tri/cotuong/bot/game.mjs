import {replay, decode} from '../assets/rules.js';
import {botMove} from './bot.mjs';

function over(g) {
  const st = g.status();
  return st ? {winner: st.winner, reason: st.reason} : null;
}

export function check(moves) {
  if (!moves.every(m => typeof m === 'string' && decode(m))) return {ok: false, message: 'Nước đi không hợp lệ.'};
  const r = replay(moves);
  if (!r.ok) return {ok: false, message: r.at === moves.length - 1 ? 'Nước đi không đúng luật (hoặc để tướng bị chiếu).' : 'Ván cờ không hợp lệ.'};
  return {ok: true, over: over(r.g)};
}

export function move(moves, level) {
  const m = botMove(moves, level);
  if (m === null) throw new Error('over');
  const r = replay([...moves, m]);
  return {move: m, over: over(r.g)};
}
