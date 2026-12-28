import { taoKyLuc } from './ky-luc.mjs';

export function taoMay({ game, bat, cham, dong }) {
    return nen => {
        const van = new Map();
        const kyLuc = lang => taoKyLuc(`${game}.ky-luc${lang ? `.${lang}` : ''}`, nen.id);
        return {
            goi(action, post, body, query) {
                const lang = body.get('lang') || query.get('lang') || '';
                if (action === 'leaderboard') return kyLuc(lang).bang();
                if (action === 'start') {
                    const run = crypto.randomUUID?.() ?? String(Math.random()).slice(2);
                    const de = bat(lang);
                    van.clear();
                    van.set(run, { de, lang });
                    return { run, lang, ...de };
                }
                if (action === 'begin' || action === 'progress') return {};
                if (action === 'finish') {
                    const run = body.get('run');
                    const v = van.get(run);
                    if (!v) throw new Error('Ván này đã kết thúc hoặc đã được bắt đầu lại.');
                    van.delete(run);
                    const result = cham(v.de, body);
                    if (typeof result === 'string') throw new Error(result);
                    const so = kyLuc(v.lang);
                    so.ghi({ van: run, ...dong(result) });
                    return { run, result, best: so.tot() };
                }
                throw new Error('Thao tác không hợp lệ.');
            },
        };
    };
}

export const diemNao = result => ({ score: result.score, level: result.level, hits: result.hits });
