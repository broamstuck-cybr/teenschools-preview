import { simulate } from './assets/engine.js';
import { nguyen, heSoLech, taoLuatNao } from '../chung/cham-nhip.mjs';

export const DU_LIEU = 'puzzles.json';
const SO_BAI = 800;

function chonKho(i) {
    if (i < 5) return ['starter', 1];
    const r = nguyen(100);
    if (i < 12) return r < 80 ? ['1', 1] : ['2', 2];
    if (i < 25) return r < 50 ? ['1', 1] : r < 85 ? ['2', 2] : ['3', 3];
    return r < 35 ? ['1', 1] : r < 75 ? ['2', 2] : ['3', 3];
}

function nhip(events) {
    const giai = [];
    let truoc = 0;
    for (const [, dap, luc] of events) {
        if (dap !== 'skip') giai.push(luc - truoc);
        truoc = luc;
    }
    return giai.length >= 8 && heSoLech(giai) < 0.15 ? 'Thời gian giải các bài đều tăm tắp (giống phần mềm) nên ván không được tính.' : null;
}

export function taoLuat(kho) {
    return taoLuatNao({
        plan() {
            const plan = [];
            const daDung = new Set();
            for (let i = 0; i < SO_BAI; i++) {
                const [ten, t] = chonKho(i);
                let so;
                let lan = 0;
                do so = kho[ten][nguyen(kho[ten].length)]; while (daDung.has(so.join()) && ++lan < 200);
                daDung.add(so.join());
                const n = [...so];
                for (let k = 3; k > 0; k--) {
                    const j = nguyen(k + 1);
                    [n[k], n[j]] = [n[j], n[k]];
                }
                plan.push({ n, t });
            }
            return plan;
        },
        simulate, toiDa: 1100, nhip,
        better: r => [r.score, r.hits, -r.skipped],
    });
}
