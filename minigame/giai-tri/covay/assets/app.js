import { createBoardGame } from '../../chung/board-game.mjs';
import { PASS, geometry, sizeFor, replay } from './rules.js';

let cacheKey = '';
let cache = null;
let shownSize = 9;

const sizeOf = g => (g ? (g.extra?.size || sizeFor(g.level)) : 9);

function position(g) {
    const size = sizeOf(g);
    const key = `${g.id}:${size}:${g.moves.length}:${g.moves[g.moves.length - 1]}`;
    if (key !== cacheKey) {
        cacheKey = key;
        cache = replay(g.moves.filter(m => Number.isInteger(m)), size).board;
    }
    return cache;
}

function metrics(v) {
    const size = sizeOf(v.game);
    const side = Math.min(v.w, v.h);
    const pad = side * (size === 19 ? 0.055 : size === 13 ? 0.065 : 0.08);
    const cell = (side - pad * 2) / (size - 1);
    return { side, pad, cell, size };
}

const pt = (i, m) => [m.pad + (i % m.size) * m.cell, m.pad + Math.floor(i / m.size) * m.cell];

function stone(ctx, x, y, r, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (alpha === 1) {
        ctx.shadowColor = 'rgba(0, 0, 0, .35)';
        ctx.shadowBlur = r * 0.35;
        ctx.shadowOffsetY = r * 0.12;
    }
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    if (color === 1) {
        grad.addColorStop(0, '#6b6b6b');
        grad.addColorStop(0.45, '#1f1f1f');
        grad.addColorStop(1, '#050505');
    } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.6, '#eceae4');
        grad.addColorStop(1, '#bdb8ad');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function caps(g) {
    const b = position(g);
    return `ăn được: Đen ${b.caps[1]} · Trắng ${b.caps[2]}`;
}

createBoardGame({
    aspect: 1,
    get minMouse() { return shownSize === 19 ? 540 : shownSize === 13 ? 400 : 300; },
    get minTouch() { return shownSize === 19 ? 600 : shownSize === 13 ? 420 : 320; },
    reasons: { score: 'đếm đất' },
    sideName: side => (side === 1 ? 'Đen' : 'Trắng'),
    idleHint: (v, coarse) => `${coarse ? 'chạm 1 lần để chọn giao điểm (sáng vàng), chạm lần nữa để đặt' : 'bấm vào giao điểm để đặt quân'}; hết nước hay thì Bỏ lượt (${caps(v.game)}).`,
    resultDetail: g => g.extra?.black !== undefined ? `Đen ${String(g.extra.black).replace('.', ',')} – Trắng ${String(g.extra.white).replace('.', ',')} điểm` : '',
    controls: [{
        label: 'Bỏ lượt',
        onClick: ({ play, confirm }) => {
            if (confirm.dataset.armed === '1') {
                confirm.dataset.armed = '';
                confirm.textContent = 'Bỏ lượt';
                play(PASS);
                return;
            }
            confirm.dataset.armed = '1';
            confirm.textContent = 'Chắc bỏ lượt?';
            setTimeout(() => { confirm.dataset.armed = ''; confirm.textContent = 'Bỏ lượt'; }, 3000);
        },
    }],
    hit(x, y, v) {
        const m = metrics(v);
        const SIZE = m.size;
        const gx = Math.round((x - m.pad) / m.cell), gy = Math.round((y - m.pad) / m.cell);
        if (gx < 0 || gy < 0 || gx >= SIZE || gy >= SIZE) return -1;
        const [px, py] = pt(gy * SIZE + gx, m);
        return Math.hypot(px - x, py - y) <= m.cell * 0.55 ? gy * SIZE + gx : -1;
    },
    canAim(t, v) {
        return position(v.game).legal(t);
    },
    click(t, v) {
        if (!position(v.game).legal(t)) return { select: -1, hint: 'Không đặt được ở đó: ô đã có quân, tự sát hoặc cướp lại ngay (ko).' };
        if (v.pointer === 'mouse' || v.armed === t) return { play: t };
        const SIZE = sizeOf(v.game);
        return { arm: t, hint: `Đã chọn cột ${t % SIZE + 1}, hàng ${Math.floor(t / SIZE) + 1}. Chạm lần nữa vào điểm vàng để đặt quân.` };
    },
    draw(ctx, v) {
        const m = metrics(v);
        const { side, pad, cell, size: SIZE } = m;
        const g = v.game;
        if (g && SIZE !== shownSize) {
            shownSize = SIZE;
            requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
        }
        ctx.clearRect(0, 0, v.w, v.h);
        ctx.save();
        ctx.shadowColor = 'rgba(40, 20, 0, .45)';
        ctx.shadowBlur = side * 0.025;
        ctx.shadowOffsetY = side * 0.008;
        const wood = ctx.createLinearGradient(0, 0, side, side);
        wood.addColorStop(0, '#f1c983');
        wood.addColorStop(0.5, '#e5b46a');
        wood.addColorStop(1, '#d9a257');
        ctx.fillStyle = wood;
        ctx.beginPath();
        ctx.roundRect(side * 0.012, side * 0.012, side * 0.976, side * 0.976, side * 0.02);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(70, 40, 10, .85)';
        ctx.lineWidth = Math.max(1, side / (SIZE === 19 ? 500 : 380));
        ctx.beginPath();
        for (let i = 0; i < SIZE; i++) {
            const p = pad + i * cell;
            ctx.moveTo(pad, p); ctx.lineTo(side - pad, p);
            ctx.moveTo(p, pad); ctx.lineTo(p, side - pad);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(70, 40, 10, .9)';
        for (const s of geometry(SIZE).stars) {
            const [x, y] = pt(s, m);
            ctx.beginPath();
            ctx.arc(x, y, cell * 0.11, 0, Math.PI * 2);
            ctx.fill();
        }
        const aim = v.hover >= 0 && v.myTurn && g && position(g).legal(v.hover) ? v.hover : -1;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const font = Math.max(9, Math.min(cell * 0.42, pad * 0.4));
        for (let i = 0; i < SIZE; i++) {
            const p = pad + i * cell;
            for (const [hot, x, y] of [[i === aim % SIZE, p, pad * 0.45], [i === aim % SIZE, p, side - pad * 0.45], [i === Math.floor(aim / SIZE), pad * 0.45, p], [i === Math.floor(aim / SIZE), side - pad * 0.45, p]]) {
                const on = hot && aim >= 0;
                ctx.font = `${on ? 800 : 600} ${on ? font * 1.15 : font}px system-ui, sans-serif`;
                ctx.fillStyle = on ? '#c2410c' : 'rgba(90, 55, 20, .75)';
                ctx.fillText(String(i + 1), x, y);
            }
        }
        if (!g) return;
        const b = position(g);
        const done = g.status === 'done' && g.extra?.owner;
        const dead = new Set(done ? g.extra.dead || [] : []);
        const r = cell * 0.46;
        for (let i = 0; i < SIZE * SIZE; i++) {
            if (!b.b[i]) continue;
            const [x, y] = pt(i, m);
            stone(ctx, x, y, r, b.b[i], dead.has(i) ? 0.45 : 1);
        }
        if (done) {
            const t = Math.min(1, (performance.now() - v.endAt) / 700);
            for (let i = 0; i < SIZE * SIZE; i++) {
                const o = g.extra.owner[i];
                if (!o || (b.b[i] && !dead.has(i))) continue;
                const [x, y] = pt(i, m);
                const s = cell * 0.3 * t;
                ctx.fillStyle = o === 1 ? 'rgba(15, 15, 15, .85)' : 'rgba(255, 255, 255, .92)';
                ctx.strokeStyle = o === 1 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.45)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.rect(x - s / 2, y - s / 2, s, s);
                ctx.fill();
                ctx.stroke();
            }
        }
        const last = g.moves[g.moves.length - 1];
        if (Number.isInteger(last) && last >= 0 && b.b[last]) {
            const [x, y] = pt(last, m);
            ctx.strokeStyle = b.b[last] === 1 ? '#fbbf24' : '#e11d48';
            ctx.lineWidth = Math.max(2, cell * 0.07);
            ctx.beginPath();
            ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
            ctx.stroke();
        }
        if (aim >= 0) {
            const [x, y] = pt(aim, m);
            const armed = v.armed === aim;
            ctx.fillStyle = armed ? 'rgba(255, 193, 7, .55)' : 'rgba(255, 213, 79, .45)';
            ctx.beginPath();
            ctx.arc(x, y, r * 1.08, 0, Math.PI * 2);
            ctx.fill();
            stone(ctx, x, y, r, g.turn, armed ? 0.75 : 0.5);
        }
    },
});
