import { simulate, PLAN_LENGTH, MAX_EVENTS } from './assets/engine.js';
import { nguyen, kiemNhip, taoLuatNao } from '../chung/cham-nhip.mjs';

export const DU_LIEU = '../chung/go-chu/words.json';

export function taoLuat(tu) {
    const words = tu.vi.filter(w => { const n = [...w].length; return n >= 2 && n <= 12; });
    return taoLuatNao({
        plan() {
            const plan = [];
            let truoc = '';
            while (plan.length < PLAN_LENGTH) {
                const word = words[nguyen(words.length)];
                if (word === truoc) continue;
                truoc = word;
                plan.push([word, 8 + nguyen(85)]);
            }
            return plan;
        },
        simulate, toiDa: MAX_EVENTS,
        nhip: events => kiemNhip(events, 150),
        better: r => [r.score, r.hits],
    });
}
