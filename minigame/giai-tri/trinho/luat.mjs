import { simulate, COLS, ROWS, FIRST_LEVEL, LAST_LEVEL, STRIKES } from './assets/engine.js';
import { nguyen, kiemNhip, taoLuatNao } from '../chung/cham-nhip.mjs';

export const DU_LIEU = null;

function tron(ds) {
    for (let i = ds.length - 1; i > 0; i--) {
        const j = nguyen(i + 1);
        [ds[i], ds[j]] = [ds[j], ds[i]];
    }
    return ds;
}

export function taoLuat() {
    return taoLuatNao({
        plan() {
            const L = {};
            for (let level = FIRST_LEVEL; level <= LAST_LEVEL; level++) {
                L[level] = Array.from({ length: STRIKES }, () => tron(Array.from({ length: COLS * ROWS }, (_, i) => i)).slice(0, level));
            }
            return { L };
        },
        simulate, toiDa: 4000,
        nhip: events => kiemNhip(events, 70, 'Bấm'),
        better: r => [r.score, r.level, r.accuracy],
    });
}
