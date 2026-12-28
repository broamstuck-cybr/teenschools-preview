import { createBoardGame } from '../../chung/board-game.mjs';
import { W, H, N, KING, NAMES, replay, decode, encode } from './rules.js';

let cacheKey = '';
let cache = null;

function position(g) {
    const key = `${g.id}:${g.moves.length}:${g.moves[g.moves.length - 1]}`;
    if (key !== cacheKey) {
        cacheKey = key;
        const r = replay(g.moves);
        const legal = new Map();
        for (const m of r.g.legal()) {
            const from = (m / 128) | 0, to = m % 128;
            if (!legal.has(from)) legal.set(from, []);
            legal.get(from).push(to);
        }
        cache = { g: r.g, legal, check: r.g.inCheck(r.g.turn) };
    }
    return cache;
}

function metrics(v) {
    const cell = Math.min(v.w / (W + 0.9), v.h / (H + 0.9));
    const ox = (v.w - cell * (W - 1)) / 2, oy = (v.h - cell * (H - 1)) / 2;
    return { cell, ox, oy };
}

const flipOf = v => v.me === 2;

function pt(i, m, flip) {
    let x = i % W, y = (i / W) | 0;
    if (flip) { x = W - 1 - x; y = H - 1 - y; }
    return [m.ox + x * m.cell, m.oy + y * m.cell];
}

const GLYPH = { 1: ['帥', '將'], 2: ['仕', '士'], 3: ['相', '象'], 4: ['傌', '馬'], 5: ['俥', '車'], 6: ['炮', '砲'], 7: ['兵', '卒'] };
const FONT = '"Kaiti SC", "STKaiti", "KaiTi", "BiauKai", "Noto Serif CJK SC", "Noto Serif SC", "Songti SC", "SimSun", serif';
const sprites = new Map();

function sprite(code, size) {
    const key = `${code}:${Math.round(size)}`;
    if (sprites.has(key)) return sprites.get(key);
    const s = Math.ceil(size * 1.2);
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const r = size / 2, cx = s / 2, cy = s / 2;
    const red = code > 0;
    const ink = red ? '#b3121b' : '#1b1b1b';
    g.shadowColor = 'rgba(0, 0, 0, .4)';
    g.shadowBlur = size * 0.08;
    g.shadowOffsetY = size * 0.05;
    const side = g.createLinearGradient(0, cy - r, 0, cy + r);
    side.addColorStop(0, '#d9a866');
    side.addColorStop(1, '#8a5a2b');
    g.fillStyle = side;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.shadowColor = 'transparent';
    const face = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r * 0.92);
    face.addColorStop(0, '#fbecc8');
    face.addColorStop(0.7, '#efd39c');
    face.addColorStop(1, '#ddb675');
    g.fillStyle = face;
    g.beginPath();
    g.arc(cx, cy - size * 0.02, r * 0.9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = Math.max(1, size * 0.035);
    g.beginPath();
    g.arc(cx, cy - size * 0.02, r * 0.74, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = ink;
    g.font = `700 ${size * 0.52}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(GLYPH[Math.abs(code)][red ? 0 : 1], cx, cy + size * 0.01);
    sprites.set(key, c);
    return c;
}

function piece(ctx, v, code, x, y, size, alpha = 1) {
    const c = sprite(code, size);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(c, x - c.width / 2, y - c.height / 2);
    ctx.restore();
}

const ownAt = (v, i) => {
    const p = position(v.game).g.b[i];
    return v.me === 1 ? p > 0 : p < 0;
};

createBoardGame({
    aspect: (W + 0.9) / (H + 0.9),
    minMouse: 380,
    minTouch: 340,
    reasons: { checkmate: 'chiếu bí', stalemate: 'hết nước đi (bí)', repeat: 'lặp thế 3 lần', quiet: '60 nước không ăn quân', long: 'ván quá dài' },
    sideName: side => (side === 1 ? 'Đỏ' : 'Đen'),
    idleHint: (v, coarse) => `${coarse ? 'chạm' : 'bấm'} vào quân của mình rồi ${coarse ? 'chạm' : 'bấm'} ô muốn đi (chấm xanh là ô đi được).${position(v.game).check ? ' Bạn đang bị chiếu!' : ''}`,
    hit(x, y, v) {
        const m = metrics(v);
        let gx = Math.round((x - m.ox) / m.cell), gy = Math.round((y - m.oy) / m.cell);
        if (gx < 0 || gy < 0 || gx >= W || gy >= H) return -1;
        if (flipOf(v)) { gx = W - 1 - gx; gy = H - 1 - gy; }
        return gy * W + gx;
    },
    canAim(t, v) {
        const pos = position(v.game);
        if (v.select >= 0 && (pos.legal.get(v.select) || []).includes(t)) return true;
        return ownAt(v, t) && pos.legal.has(t);
    },
    click(t, v) {
        const pos = position(v.game);
        if (v.select >= 0 && (pos.legal.get(v.select) || []).includes(t)) return { play: encode(v.select, t) };
        if (ownAt(v, t)) {
            if (!pos.legal.has(t)) return { select: -1, hint: `${NAMES[Math.abs(pos.g.b[t])]} này không có nước đi hợp lệ.` };
            return { select: t, hint: `Đã chọn ${NAMES[Math.abs(pos.g.b[t])]}. ${v.coarse ? 'Chạm' : 'Bấm'} vào chấm xanh để đi, hoặc chọn quân khác.` };
        }
        return v.select >= 0 ? { select: -1, hint: 'Ô đó không đi được. Hãy chọn lại quân.' } : null;
    },
    draw(ctx, v) {
        const m = metrics(v);
        const { cell, ox, oy } = m;
        const flip = flipOf(v);
        ctx.clearRect(0, 0, v.w, v.h);
        const bw = cell * (W - 1), bh = cell * (H - 1);
        ctx.save();
        ctx.shadowColor = 'rgba(60, 30, 0, .45)';
        ctx.shadowBlur = cell * 0.4;
        ctx.shadowOffsetY = cell * 0.08;
        const paper = ctx.createLinearGradient(0, oy - cell * 0.4, 0, oy + bh + cell * 0.4);
        paper.addColorStop(0, '#f8e7bf');
        paper.addColorStop(1, '#eccf94');
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.roundRect(ox - cell * 0.42, oy - cell * 0.42, bw + cell * 0.84, bh + cell * 0.84, cell * 0.12);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#7a2e12';
        ctx.lineWidth = Math.max(1.5, cell * 0.035);
        ctx.strokeRect(ox - cell * 0.12, oy - cell * 0.12, bw + cell * 0.24, bh + cell * 0.24);
        ctx.lineWidth = Math.max(1, cell * 0.025);
        ctx.beginPath();
        for (let y = 0; y < H; y++) { ctx.moveTo(ox, oy + y * cell); ctx.lineTo(ox + bw, oy + y * cell); }
        for (let x = 0; x < W; x++) {
            if (x === 0 || x === W - 1) { ctx.moveTo(ox + x * cell, oy); ctx.lineTo(ox + x * cell, oy + bh); continue; }
            ctx.moveTo(ox + x * cell, oy); ctx.lineTo(ox + x * cell, oy + 4 * cell);
            ctx.moveTo(ox + x * cell, oy + 5 * cell); ctx.lineTo(ox + x * cell, oy + bh);
        }
        for (const top of [0, 7]) {
            ctx.moveTo(ox + 3 * cell, oy + top * cell); ctx.lineTo(ox + 5 * cell, oy + (top + 2) * cell);
            ctx.moveTo(ox + 5 * cell, oy + top * cell); ctx.lineTo(ox + 3 * cell, oy + (top + 2) * cell);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(122, 46, 18, .75)';
        ctx.font = `700 ${cell * 0.42}px "Times New Roman", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SỞ  HÀ', ox + bw * 0.26, oy + 4.5 * cell);
        ctx.fillText('HÁN  GIỚI', ox + bw * 0.74, oy + 4.5 * cell);
        ctx.font = `600 ${Math.max(9, cell * 0.24)}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(122, 46, 18, .7)';
        for (let x = 0; x < W; x++) {
            const label = String(flip ? W - x : x + 1);
            ctx.fillText(label, ox + x * cell, oy - cell * 0.27);
            ctx.fillText(label, ox + x * cell, oy + bh + cell * 0.27);
        }
        if (!v.game) return;
        const pos = position(v.game);
        const b = pos.g.b;
        const last = v.game.moves[v.game.moves.length - 1];
        const lm = last ? decode(last) : null;
        if (lm) {
            for (const s of lm) {
                const [x, y] = pt(s, m, flip);
                ctx.strokeStyle = 'rgba(37, 99, 235, .85)';
                ctx.lineWidth = Math.max(2, cell * 0.06);
                ctx.strokeRect(x - cell * 0.46, y - cell * 0.46, cell * 0.92, cell * 0.92);
            }
        }
        const size = cell * 1.0;
        for (let i = 0; i < N; i++) {
            if (!b[i]) continue;
            const [x, y] = pt(i, m, flip);
            if (Math.abs(b[i]) === KING && pos.check && (b[i] > 0) === (pos.g.turn === 1)) {
                ctx.fillStyle = 'rgba(220, 38, 38, .45)';
                ctx.beginPath();
                ctx.arc(x, y, size * 0.62, 0, Math.PI * 2);
                ctx.fill();
            }
            if (i === v.select) {
                ctx.fillStyle = 'rgba(250, 204, 21, .6)';
                ctx.beginPath();
                ctx.arc(x, y, size * 0.6, 0, Math.PI * 2);
                ctx.fill();
            }
            piece(ctx, v, b[i], x, y - (i === v.select ? cell * 0.06 : 0), size);
        }
        if (v.select >= 0 && v.myTurn) {
            for (const t of pos.legal.get(v.select) || []) {
                const [x, y] = pt(t, m, flip);
                ctx.fillStyle = b[t] ? 'rgba(220, 38, 38, .55)' : 'rgba(22, 163, 74, .75)';
                ctx.beginPath();
                ctx.arc(x, y, b[t] ? size * 0.55 : cell * 0.15, 0, Math.PI * 2);
                if (b[t]) { ctx.lineWidth = cell * 0.08; ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); } else ctx.fill();
            }
        }
        if (v.hover >= 0 && v.myTurn) {
            const ok = (v.select >= 0 && (pos.legal.get(v.select) || []).includes(v.hover)) || (ownAt(v, v.hover) && pos.legal.has(v.hover));
            if (ok) {
                const [x, y] = pt(v.hover, m, flip);
                ctx.strokeStyle = 'rgba(250, 204, 21, .95)';
                ctx.lineWidth = Math.max(2, cell * 0.07);
                ctx.beginPath();
                ctx.arc(x, y, size * 0.56, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
    },
});
