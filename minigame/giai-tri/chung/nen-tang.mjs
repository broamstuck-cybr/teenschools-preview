import { MAY_CHU, TRANG_CHU } from './cau-hinh.mjs';

const goc = new URL('../', import.meta.url);
const mayChu = MAY_CHU && MAY_CHU !== 'tat' ? new URL(MAY_CHU.replace(/\/*$/, '/')) : goc;
const goiThat = window.fetch.bind(window);
const TEN = 'goi.ten';
const PID = 'goi.nguoi-choi';
const GIAO_DIEN = 'goi.giao-dien';

export const doc = (khoa, macDinh) => {
    try {
        const tho = localStorage.getItem(khoa);
        return tho === null ? macDinh : JSON.parse(tho) ?? macDinh;
    } catch {
        return macDinh;
    }
};
export const ghi = (khoa, giaTri) => { try { localStorage.setItem(khoa, JSON.stringify(giaTri)); } catch {} };
export const taiJson = async url => {
    const phanHoi = await goiThat(url);
    if (!phanHoi.ok) throw new Error('Không tải được dữ liệu của game.');
    return phanHoi.json();
};

function layPid() {
    let pid = doc(PID, '');
    if (!/^[a-f0-9]{32}$/.test(pid)) {
        pid = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
        ghi(PID, pid);
    }
    return pid;
}

const pid = layPid();
if (!doc(TEN, '')) ghi(TEN, `Người chơi ${1000 + parseInt(pid.slice(0, 6), 16) % 9000}`);
const tenHienTai = () => String(doc(TEN, 'Người chơi')).slice(0, 24);
const dauThu = () => ({ 'X-Nguoi-Choi': pid, 'X-Ten': encodeURIComponent(tenHienTai()) });

async function thuMayChu() {
    if (MAY_CHU === 'tat' || !location.protocol.startsWith('http')) return null;
    try {
        const phanHoi = await goiThat(new URL('api/suc-khoe', mayChu), { headers: dauThu(), cache: 'no-store', signal: AbortSignal.timeout(4000) });
        const ketQua = await phanHoi.json();
        return phanHoi.ok && ketQua.goi === 'co-chu-tri' ? ketQua : null;
    } catch {
        return null;
    }
}

export async function goiMayChu(game, action, { post = false, body = null, query = '' } = {}) {
    const phanHoi = await goiThat(new URL(`api/${game}?action=${action}${query}`, mayChu), {
        method: post ? 'POST' : 'GET', headers: dauThu(), cache: 'no-store', ...(post ? { body: new URLSearchParams(body || '') } : {}),
    });
    return phanHoi;
}

function nutGiaoDien() {
    const nut = document.createElement('button');
    nut.type = 'button';
    nut.className = 'tg-chip';
    const root = document.documentElement;
    const toi = () => root.getAttribute('data-theme') === 'dark';
    const nhan = () => {
        nut.textContent = toi() ? '☀ Ngày' : '☾ Đêm';
        nut.title = toi() ? 'Chuyển sang giao diện ngày' : 'Chuyển sang giao diện đêm';
    };
    nut.addEventListener('click', () => {
        const sau = toi() ? 'light' : 'dark';
        if (sau === 'dark') root.setAttribute('data-theme', 'dark');
        else root.removeAttribute('data-theme');
        try {
            localStorage.setItem(GIAO_DIEN, sau);
            localStorage.setItem(GIAO_DIEN + '.at', String(Date.now()));
        } catch {}
        nhan();
        document.dispatchEvent(new CustomEvent('goi:giao-dien', { detail: { theme: sau } }));
    });
    nhan();
    return nut;
}

function oTen() {
    const nhan = document.createElement('label');
    nhan.className = 'tg-chip goi-ten';
    const o = document.createElement('input');
    o.maxLength = 24;
    o.autocomplete = 'off';
    o.spellcheck = false;
    o.value = tenHienTai();
    o.setAttribute('aria-label', 'Tên của bạn khi chơi cùng người khác');
    o.addEventListener('change', () => {
        const ten = o.value.replace(/\s+/g, ' ').trim().slice(0, 24);
        if (ten) ghi(TEN, ten);
        o.value = tenHienTai();
    });
    nhan.append('Tên', o);
    return nhan;
}

function lapThanhNut(coMayChu) {
    let thanh = document.querySelector('.tg-controls');
    if (!thanh) {
        thanh = document.createElement('div');
        thanh.className = 'tg-controls';
        document.querySelector('.tg-top').append(thanh);
    }
    if (TRANG_CHU) {
        const ve = document.createElement('a');
        ve.className = 'tg-chip goi-ve';
        ve.href = TRANG_CHU;
        ve.textContent = '← Các game';
        thanh.prepend(ve);
    }
    if (coMayChu) thanh.append(oTen());
    thanh.append(nutGiaoDien());
}

function anPhanNhieuNguoi() {
    const solo = document.querySelector('button[data-mode="solo"]');
    if (solo) {
        solo.classList.add('goi-an');
        solo.closest('.tg-segment')?.classList.add('goi-an');
    }
    if (new URLSearchParams(location.search).has('room')) history.replaceState(null, '', location.pathname);
}

const traJson = (duLieu, status = 200) => new Response(JSON.stringify(duLieu), { status, headers: { 'Content-Type': 'application/json' } });

export async function khoiDong({ game, xuLy, tuXa = action => action.startsWith('room-') }) {
    const ketNoi = await thuMayChu();
    const nen = { game, id: ketNoi?.id || 1, coMayChu: Boolean(ketNoi), gnugo: Boolean(ketNoi?.gnugo) };
    document.documentElement.dataset.mayChu = ketNoi ? 'co' : 'khong';
    lapThanhNut(nen.coMayChu);
    if (!ketNoi) anPhanNhieuNguoi();
    const cauHinh = document.getElementById('gameConfig');
    if (cauHinh) cauHinh.textContent = JSON.stringify({ ...JSON.parse(cauHinh.textContent), userId: nen.id });
    if (document.body.dataset.userId) document.body.dataset.userId = String(nen.id);
    const xu = await xuLy(nen);

    window.fetch = async (nguon, tuyChon = {}) => {
        const tho = typeof nguon === 'string' ? nguon : nguon?.url ?? String(nguon);
        const url = new URL(tho, location.href);
        if (url.origin !== location.origin || !url.pathname.endsWith('/api.php')) return goiThat(nguon, tuyChon);
        const action = url.searchParams.get('action') || 'leaderboard';
        const post = String(tuyChon.method || 'GET').toUpperCase() === 'POST';
        const body = new URLSearchParams(String(tuyChon.body || ''));
        const query = new URLSearchParams(url.searchParams);
        query.delete('action');
        if (action === 'ticket') {
            const ws = new URL(`${game}/socket`, mayChu);
            ws.protocol = ws.protocol === 'https:' ? 'wss:' : 'ws:';
            return nen.coMayChu ? traJson({ ok: true, url: ws.href, token: `${pid}.${encodeURIComponent(tenHienTai())}` }) : traJson({ ok: false, message: 'Chưa có máy chủ cho phòng nhiều người.' }, 503);
        }
        if (nen.coMayChu && tuXa(action, body, query)) {
            const phanHoi = await goiMayChu(game, action, { post, body, query: query.size ? `&${query}` : '' });
            return xu.nhan ? xu.nhan(action, phanHoi, traJson) : phanHoi;
        }
        try {
            return traJson({ ok: true, ...(await xu.goi(action, post, body, query)) });
        } catch (loi) {
            return traJson({ ok: false, message: loi.message || 'Có lỗi xảy ra.' }, 409);
        }
    };
    return nen;
}
