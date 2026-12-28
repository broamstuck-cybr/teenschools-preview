import { doc, ghi, goiMayChu } from './nen-tang.mjs';
import { taoKyLuc } from './ky-luc.mjs';
import { docNuoc, ID_PHONG } from './luat-co.mjs';

const TRUM = 10;
const LUOT_MS = 60000;
const CHO_BOT_MS = 30000;

export const tuXaCo = (action, body, query) => action.startsWith('room-')
    || (['state', 'move', 'resign'].includes(action) && Number(body.get('id') || query.get('id')) >= ID_PHONG);

export function taoMayCo({ game, check, workerUrl }) {
    return nen => {
        const bots = JSON.parse(document.getElementById('gameConfig').textContent).bots;
        const K = ten => `${game}.${ten}`;
        const kyLuc = taoKyLuc(K('ky-luc'), nen.id);
        let worker = null;
        let viec = new Map();
        let soViec = 0;

        function bo(loi) {
            worker?.terminate();
            worker = null;
            for (const v of viec.values()) {
                clearTimeout(v.hen);
                v.reject(loi);
            }
            viec = new Map();
        }
        function layWorker() {
            if (worker) return worker;
            worker = new Worker(workerUrl, { type: 'module' });
            worker.addEventListener('message', ({ data }) => {
                const v = viec.get(data.id);
                if (!v) return;
                viec.delete(data.id);
                clearTimeout(v.hen);
                if (data.error) v.reject(new Error(data.error));
                else v.resolve(data.out);
            });
            worker.addEventListener('error', () => bo(new Error('Máy tính nước đi bị lỗi.')));
            return worker;
        }
        const hoiWorker = (moves, level) => new Promise((resolve, reject) => {
            const id = ++soViec;
            const hen = setTimeout(() => bo(new Error('Máy nghĩ quá lâu.')), CHO_BOT_MS);
            viec.set(id, { resolve, reject, hen });
            layWorker().postMessage({ id, moves, level });
        });
        async function hoiBot(moves, level) {
            if (game === 'covay' && nen.gnugo && level >= 7) {
                try {
                    const phanHoi = await goiMayChu(game, 'may', { post: true, body: { moves: JSON.stringify(moves), level } });
                    const ra = await phanHoi.json();
                    if (phanHoi.ok && ra.ok) return ra.nuoc;
                } catch {}
            }
            return hoiWorker(moves, level);
        }

        const soMoi = () => { const n = (Number(doc(K('so'), 0)) || 0) + 1; ghi(K('so'), n); return n; };
        const luot = g => (g.moves.length % 2 === 0 ? 1 : 2);
        const benNguoi = g => 3 - g.benMay;
        const xong = (g, winner, reason, extra = null) => Object.assign(g, { status: 'done', winner, reason, extra });
        const nhanKetQua = (g, over) => { if (over) xong(g, over.winner, over.reason, over.extra ?? null); };
        const hetGio = (g, now) => { if (g.status === 'playing' && luot(g) !== g.benMay && now - g.luc > LUOT_MS + 1500) xong(g, g.benMay, 'timeout'); };

        async function mayDi(g) {
            try {
                const ra = await hoiBot(g.moves, g.level);
                if (ra.move === 'resign') xong(g, benNguoi(g), 'resign');
                else {
                    g.moves.push(ra.move);
                    nhanKetQua(g, ra.over);
                }
                return true;
            } catch {
                return false;
            }
        }

        const xemThap = l => (l ? { level: l.level, wins: l.wins, bossWins: l.boss, score: l.score, active: l.active, next: l.level } : null);
        const xemVan = (g, now, cho = false) => ({
            id: g.id, mode: 'bot', level: g.level, status: g.status, code: null, public: false,
            me: benNguoi(g), turn: luot(g), moves: [...g.moves], winner: g.winner, reason: g.reason, extra: g.extra, line: g.extra?.line ?? null,
            limitMs: LUOT_MS, leftMs: g.status === 'playing' ? Math.max(0, LUOT_MS - (now - g.luc)) : null,
            players: { [g.benMay]: { bot: g.level, name: bots[g.level] || 'Máy' }, [benNguoi(g)]: { id: nen.id, name: 'Bạn', avatar: null } },
            botPending: cho,
        });
        const thongKe = () => ({ best_level: 0, boss_w: 0, boss_l: 0, solo_w: 0, solo_l: 0, ...doc(K('thong-ke'), {}) });

        function tinhThap(l, g) {
            const tk = thongKe();
            let gained = 0;
            if (g.winner === benNguoi(g)) {
                gained = g.level * 100;
                l.wins += 1;
                l.score += gained;
                if (g.level === TRUM) { l.boss += 1; tk.boss_w += 1; }
                tk.best_level = Math.max(tk.best_level, g.level);
                l.level = Math.min(TRUM, g.level + 1);
            } else if (g.winner !== 0) {
                l.active = false;
                if (g.level === TRUM) tk.boss_l += 1;
            }
            ghi(K('thong-ke'), tk);
            kyLuc.ghi({ van: l.id, score: l.score, level: Math.min(TRUM, l.wins), hits: l.wins });
            return gained;
        }

        function chonCap(active, mo, tho) {
            if (!tho) return active ? [false, active.level] : [true, 1];
            const cap = Number(tho);
            if (!Number.isInteger(cap) || cap < 1 || cap > TRUM) throw new Error('Cấp máy không hợp lệ.');
            if (cap > mo) throw new Error(`Cấp ${cap} chưa mở khoá. Hãy leo tới cấp đó trước.`);
            return [!(active && cap === active.level), cap];
        }

        async function xuLy(action, post, body) {
            if (action === 'leaderboard') return kyLuc.bang();
            if (action === 'stats') { const tk = thongKe(); return { stats: Object.values(tk).some(Boolean) ? tk : {} }; }
            const now = Date.now();
            let g = doc(K('van'), null);
            let l = doc(K('thap'), null);
            let mo = Math.max(1, Math.min(TRUM, Number(doc(K('mo-khoa'), 1)) || 1));
            const truoc = g ? g.moves.length : -1;

            if (action === 'start' && post) {
                if (g?.status === 'playing' && l?.active) return { game: xemVan(g, now, luot(g) === g.benMay), ladder: xemThap(l), unlocked: mo };
                const [moi, cap] = chonCap(l?.active ? l : null, mo, body.get('level'));
                if (moi) l = { id: soMoi(), level: cap, wins: 0, boss: 0, score: 0, active: true };
                g = { id: soMoi(), benMay: Math.random() < 0.5 ? 1 : 2, level: l.level, status: 'playing', moves: [], winner: null, reason: null, extra: null, luc: now, tinh: false };
            } else if (!g) {
                if (action !== 'state') throw new Error('Không tìm thấy ván cờ.');
                return { game: null, ladder: xemThap(l), unlocked: mo };
            } else if (action === 'move' && post) {
                if (g.status !== 'playing') throw new Error('Ván cờ đã kết thúc.');
                if (luot(g) === g.benMay) throw new Error('Chưa tới lượt của bạn.');
                const nuoc = docNuoc(game, body);
                hetGio(g, now);
                if (g.status === 'playing') {
                    const sau = [...g.moves, nuoc];
                    const ra = await check(sau, g.level);
                    if (!ra.ok) throw new Error(ra.message || 'Nước đi không hợp lệ.');
                    g.moves = sau;
                    nhanKetQua(g, ra.over);
                }
            } else if (action === 'resign' && post && g.status === 'playing') {
                xong(g, g.benMay, 'resign');
            }

            hetGio(g, now);
            let cho = false;
            if (g.status === 'playing' && luot(g) === g.benMay) {
                if (post) {
                    ghi(K('van'), g);
                    cho = !(await mayDi(g));
                } else cho = true;
            }
            if (g.moves.length !== truoc) g.luc = Date.now();
            let result = null;
            if (g.status === 'done' && !g.tinh && l?.active) {
                const gained = tinhThap(l, g);
                result = { ladder: xemThap(l), gained, score: l.score, best: kyLuc.tot() };
            }
            if (g.status === 'done') g.tinh = true;
            if (l) mo = Math.max(mo, Math.min(TRUM, l.level));
            ghi(K('van'), g);
            ghi(K('thap'), l);
            ghi(K('mo-khoa'), mo);
            return { game: xemVan(g, Date.now(), cho), ladder: xemThap(l), unlocked: mo, ...(result ? { result } : {}) };
        }

        async function phongDangMo() {
            if (!nen.coMayChu) return null;
            try {
                const ra = await (await goiMayChu(game, 'state')).json();
                return ra.ok ? ra.game : null;
            } catch {
                return null;
            }
        }

        let hang = Promise.resolve();
        return {
            async goi(action, post, body, query) {
                const cho = hang.then(() => xuLy(action, post, body));
                hang = cho.catch(() => {});
                const ra = await cho;
                if (action === 'state' && !query.get('id')) {
                    const phong = await phongDangMo();
                    if (phong) return { ...ra, game: phong };
                }
                return ra;
            },
            async nhan(action, phanHoi, traJson) {
                const ra = await phanHoi.json().catch(() => ({ ok: false }));
                const van = ra.game;
                if (phanHoi.ok && van?.status === 'done' && doc(K('solo-cuoi'), 0) !== van.id) {
                    ghi(K('solo-cuoi'), van.id);
                    const tk = thongKe();
                    if (van.winner === van.me) tk.solo_w += 1;
                    else if (van.winner !== 0) tk.solo_l += 1;
                    ghi(K('thong-ke'), tk);
                }
                return traJson(ra, phanHoi.status);
            },
        };
    };
}
