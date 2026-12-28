export const nguyen = (n, ngau = Math.random) => Math.floor(ngau() * n);

export function docJson(chuoi) {
    try { return JSON.parse(String(chuoi ?? '')); } catch { return null; }
}

export function docVan(body, toiDa) {
    const events = docJson(body.get('events'));
    const endMs = Number(body.get('duration'));
    if (!Array.isArray(events) || events.length > toiDa || !Number.isInteger(endMs) || endMs < 0) return null;
    return { events, endMs };
}

export function kiemNhip(events, nhanhMs = 70, chu = 'Thao tác') {
    const gaps = [];
    for (let i = 1; i < events.length; i++) {
        const gap = events[i].at(-1) - events[i - 1].at(-1);
        if (gap < 600) gaps.push(gap);
    }
    if (gaps.filter(gap => gap < nhanhMs).length > 3) return `${chu} nhanh bất thường (giống phần mềm) nên ván không được tính.`;
    if (gaps.length < 40) return null;
    const tb = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const lech = Math.sqrt(gaps.reduce((a, b) => a + (b - tb) ** 2, 0) / gaps.length);
    return lech < 20 ? `${chu} đều bất thường (giống phần mềm) nên ván không được tính.` : null;
}

export function heSoLech(values) {
    const tb = values.reduce((a, b) => a + b, 0) / values.length;
    return tb > 0 ? Math.sqrt(values.reduce((a, b) => a + (b - tb) ** 2, 0) / values.length) / tb : 0;
}

export const soSanh = khoa => (a, b) => {
    const x = khoa(a), y = khoa(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
    return 0;
};

export function taoLuatNao({ plan, simulate, toiDa, nhip, better }) {
    const cham = (de, body) => {
        const van = docVan(body, toiDa);
        if (!van) return 'Dữ liệu ván chơi không hợp lệ.';
        const result = simulate(de, van.events, van.endMs);
        if (typeof result === 'string') return result;
        if (!result) return 'Nhật ký ván chơi không khớp với đề nên không được tính.';
        return { van, result: { ...result, duration: Math.floor(van.endMs / 1000) } };
    };
    return {
        langs: ['vi'],
        plan,
        better: soSanh(better),
        chamMotMinh(de, body) {
            const ra = cham(de, body);
            return typeof ra === 'string' ? ra : ra.result;
        },
        chamPhong(de, body, elapsedMs, seconds) {
            if (elapsedMs < 0 || elapsedMs > (seconds + 30) * 1000) return 'Thời gian ván chơi không hợp lệ.';
            const ra = cham(de, body);
            if (typeof ra === 'string') return ra;
            if (ra.van.endMs > elapsedMs + 2000 || ra.van.endMs > seconds * 1000 + 500) return 'Thời gian ván chơi không hợp lệ.';
            return nhip(ra.van.events) ?? ra.result;
        },
    };
}
