import { replay, CELLS } from '../assets/rules.js';
import { chooseMove } from './bot.mjs';

function over(moves) {
    const { winner, line } = replay(moves);
    if (winner) return { winner, reason: 'five', extra: { line } };
    return moves.length >= CELLS ? { winner: 0, reason: 'full' } : null;
}

export function check(moves) {
    if (!moves.every(m => Number.isInteger(m) && m >= 0 && m < CELLS)) return { ok: false, message: 'Nước đi không hợp lệ.' };
    if (new Set(moves).size !== moves.length) return { ok: false, message: 'Ô này đã có quân.' };
    if (over(moves.slice(0, -1))) return { ok: false, message: 'Ván cờ đã kết thúc.' };
    return { ok: true, over: over(moves) };
}

export function move(moves, level) {
    const m = chooseMove(moves, level);
    return { move: m, over: over([...moves, m]) };
}
