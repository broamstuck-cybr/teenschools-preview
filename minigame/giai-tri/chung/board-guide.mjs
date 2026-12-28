const XQ_GLYPH = { K: ['帥', '將'], A: ['仕', '士'], E: ['相', '象'], H: ['傌', '馬'], R: ['俥', '車'], C: ['炮', '砲'], P: ['兵', '卒'] };
const XQ_FONT = '"Kaiti SC", "STKaiti", "KaiTi", "BiauKai", "Noto Serif CJK SC", "Noto Serif SC", "Songti SC", "SimSun", serif';
const CHESS_COL = { K: 0, Q: 1, R: 2, B: 3, N: 4, P: 5 };
const GREEN = 'rgba(22, 163, 74, .85)';
const RED = 'rgba(220, 38, 38, .9)';
const ORANGE = 'rgba(234, 88, 12, .9)';

const list = s => (Array.isArray(s) ? s : String(s || '').split(/\s+/)).filter(Boolean);
const sqOf = name => [name.charCodeAt(0) - 97, parseInt(name.slice(1), 10) - 1];

function loadImage(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    return img;
}

function boardSize(kind, d) {
    if (d.legend) return [list(d.legend).length, 1];
    if (kind === 'chess') return [8, 8];
    if (kind === 'xiangqi') return [9, 10];
    if (kind === 'tulenh') return [11, 12];
    return d.n || [9, 9];
}

function view(kind, d) {
    const [cols, rows] = boardSize(kind, d);
    if (!d.v) return [0, 0, cols - 1, rows - 1];
    const [a, b] = d.v.split('-').map(sqOf);
    return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
}

function layout(kind, d, w) {
    const [f0, r0, f1, r1] = view(kind, d);
    const cols = f1 - f0 + 1, rows = r1 - r0 + 1;
    if (d.legend) {
        const cell = w / cols;
        return { w, h: cell * 1.5, cell, f0, r0, f1, r1, center: (f) => [cell * (f + 0.5), cell * 0.55] };
    }
    const points = kind === 'xiangqi' || kind === 'go' || kind === 'tulenh';
    const margin = kind === 'chess' ? 0.9 : kind === 'xiangqi' || kind === 'tulenh' ? 1.3 : kind === 'go' ? 1.2 : 0.5;
    const spanX = (points ? cols - 1 : cols) + margin, spanY = (points ? rows - 1 : rows) + margin;
    const cell = w / spanX;
    const h = cell * spanY;
    const ox = cell * margin / 2, oy = cell * margin / 2;
    const center = (f, r) => {
        const x = f - f0, y = r1 - r;
        return points ? [ox + x * cell, oy + y * cell] : [ox + (x + 0.5) * cell, oy + (y + 0.5) * cell];
    };
    return { w, h, cell, ox, oy, cols, rows, f0, r0, f1, r1, points, center };
}

function aspectOf(kind, d) {
    const L = layout(kind, d, 100);
    return L.w / L.h;
}

function inView(L, f, r) {
    return f >= L.f0 && f <= L.f1 && r >= L.r0 && r <= L.r1;
}

function chessBoxes(img) {
    if (img.__boxes) return img.__boxes;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const boxes = [];
    for (let row = 0; row < 2; row++) for (let col = 0; col < 6; col++) {
        let x0 = 160, y0 = 160, x1 = -1, y1 = -1;
        for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
            if (data[((row * 160 + y) * c.width + col * 160 + x) * 4 + 3] > 40) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
            }
        }
        boxes.push(x1 < 0 ? [0, 0, 160, 160] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]);
    }
    boxes.maxH = Math.max(...boxes.map(b => b[3]));
    img.__boxes = boxes;
    return boxes;
}

const discCache = new Map();

function disc(code, size) {
    const key = `${code}:${Math.round(size)}`;
    if (discCache.has(key)) return discCache.get(key);
    const s = Math.ceil(size * 1.2);
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const r = size / 2, cx = s / 2, cy = s / 2;
    const red = code === code.toUpperCase();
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
    g.font = `700 ${size * 0.52}px ${XQ_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(XQ_GLYPH[code.toUpperCase()][red ? 0 : 1], cx, cy + size * 0.01);
    discCache.set(key, c);
    return c;
}

function stone(ctx, x, y, r, black) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, .35)';
    ctx.shadowBlur = r * 0.35;
    ctx.shadowOffsetY = r * 0.12;
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    if (black) {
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

function drawChessBoard(ctx, L, d) {
    const { cell, ox, oy, cols, rows } = L;
    ctx.save();
    ctx.shadowColor = 'rgba(10, 10, 40, .45)';
    ctx.shadowBlur = cell * 0.3;
    ctx.fillStyle = '#1e2235';
    ctx.beginPath();
    ctx.roundRect(ox - cell * 0.36, oy - cell * 0.36, cell * (cols + 0.72), cell * (rows + 0.72), cell * 0.18);
    ctx.fill();
    ctx.restore();
    for (let f = L.f0; f <= L.f1; f++) for (let r = L.r0; r <= L.r1; r++) {
        const [x, y] = L.center(f, r);
        ctx.fillStyle = (f + r) % 2 === 1 ? '#e9edf7' : '#7b8bb8';
        ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell);
    }
    if (d.coords === false) return;
    ctx.font = `600 ${Math.max(8, cell * 0.24)}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(200, 210, 240, .9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let f = L.f0; f <= L.f1; f++) ctx.fillText('abcdefgh'[f], L.center(f, L.r0)[0], oy + cell * (rows + 0.19));
    for (let r = L.r0; r <= L.r1; r++) ctx.fillText(String(r + 1), ox - cell * 0.19, L.center(L.f0, r)[1]);
}

function drawXiangqiBoard(ctx, L) {
    const { cell, ox, oy } = L;
    const bw = cell * 8, bh = cell * 9;
    ctx.save();
    ctx.shadowColor = 'rgba(60, 30, 0, .35)';
    ctx.shadowBlur = cell * 0.3;
    const paper = ctx.createLinearGradient(0, oy - cell * 0.5, 0, oy + bh + cell * 0.5);
    paper.addColorStop(0, '#f8e7bf');
    paper.addColorStop(1, '#eccf94');
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.roundRect(ox - cell * 0.6, oy - cell * 0.6, bw + cell * 1.2, bh + cell * 1.2, cell * 0.14);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#7a2e12';
    ctx.lineWidth = Math.max(1.5, cell * 0.04);
    ctx.strokeRect(ox - cell * 0.14, oy - cell * 0.14, bw + cell * 0.28, bh + cell * 0.28);
    ctx.lineWidth = Math.max(1, cell * 0.028);
    ctx.beginPath();
    for (let y = 0; y < 10; y++) { ctx.moveTo(ox, oy + y * cell); ctx.lineTo(ox + bw, oy + y * cell); }
    for (let x = 0; x < 9; x++) {
        if (x === 0 || x === 8) { ctx.moveTo(ox + x * cell, oy); ctx.lineTo(ox + x * cell, oy + bh); continue; }
        ctx.moveTo(ox + x * cell, oy); ctx.lineTo(ox + x * cell, oy + 4 * cell);
        ctx.moveTo(ox + x * cell, oy + 5 * cell); ctx.lineTo(ox + x * cell, oy + bh);
    }
    for (const top of [0, 7]) {
        ctx.moveTo(ox + 3 * cell, oy + top * cell); ctx.lineTo(ox + 5 * cell, oy + (top + 2) * cell);
        ctx.moveTo(ox + 5 * cell, oy + top * cell); ctx.lineTo(ox + 3 * cell, oy + (top + 2) * cell);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(122, 46, 18, .7)';
    ctx.font = `700 ${cell * 0.4}px "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SỞ  HÀ', ox + bw * 0.26, oy + 4.5 * cell);
    ctx.fillText('HÁN  GIỚI', ox + bw * 0.74, oy + 4.5 * cell);
}

const TL_COL = { C: 0, H: 1, I: 2, M: 3, E: 4, T: 5, A: 6, G: 7, S: 8, F: 9, N: 10 };
const TL_SHORT = ['TL', 'SCH', 'BB', 'DQ', 'CB', 'XT', 'PB', 'CX', 'TLA', 'KQ', 'HQ'];

function tlBoxes(img) {
    if (img.__tl) return img.__tl;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const boxes = [];
    for (let row = 0; row < 2; row++) for (let col = 0; col < 11; col++) {
        let x0 = 160, y0 = 160, x1 = -1, y1 = -1;
        for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
            if (data[((row * 160 + y) * c.width + col * 160 + x) * 4 + 3] > 40) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
            }
        }
        boxes.push(x1 < 0 ? [0, 0, 160, 160] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]);
    }
    img.__tl = boxes;
    return boxes;
}

function drawTulenhBoard(ctx, L) {
    const { cell } = L;
    const [lx, ty] = L.center(L.f0, L.r1), [rx, by] = L.center(L.f1, L.r0);
    const pad = cell * 0.5;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 20, 10, .35)';
    ctx.shadowBlur = cell * 0.3;
    ctx.fillStyle = '#cfe0a0';
    ctx.beginPath();
    ctx.roundRect(lx - pad, ty - pad, rx - lx + pad * 2, by - ty + pad * 2, cell * 0.14);
    ctx.fill();
    ctx.restore();
    const seaR = L.center(1, 0)[0] + cell * 0.5;
    if (L.f0 <= 1) {
        ctx.fillStyle = '#3b82d0';
        ctx.fillRect(lx - pad, ty - pad, seaR - lx + pad, by - ty + pad * 2);
        ctx.fillStyle = 'rgba(244, 226, 170, .9)';
        ctx.fillRect(seaR, ty - pad, cell * 0.5, by - ty + pad * 2);
    }
    if (L.r0 <= 5 && L.r1 >= 6) {
        const ry = (L.center(0, 5)[1] + L.center(0, 6)[1]) / 2;
        const x0 = Math.max(seaR, lx - pad);
        ctx.fillStyle = '#5aa7ea';
        ctx.fillRect(x0, ry - cell * 0.4, rx + pad - x0, cell * 0.8);
        for (const f of [5, 7]) {
            if (f < L.f0 || f > L.f1) continue;
            const x = L.center(f, 0)[0];
            ctx.fillStyle = '#c9b48a';
            ctx.beginPath();
            ctx.roundRect(x - cell * 0.32, ry - cell * 0.42, cell * 0.64, cell * 0.84, cell * 0.12);
            ctx.fill();
        }
    }
    ctx.strokeStyle = 'rgba(30, 55, 30, .75)';
    ctx.lineWidth = Math.max(1, cell * 0.028);
    ctx.beginPath();
    for (let r = L.r0; r <= L.r1; r++) { const y = L.center(0, r)[1]; ctx.moveTo(lx, y); ctx.lineTo(rx, y); }
    for (let f = L.f0; f <= L.f1; f++) {
        const x = L.center(f, 0)[0];
        for (let r = L.r0; r < L.r1; r++) {
            if (r === 5 && f >= 2 && f !== 5 && f !== 7) continue;
            ctx.moveTo(x, L.center(f, r)[1]); ctx.lineTo(x, L.center(f, r + 1)[1]);
        }
    }
    ctx.stroke();
    ctx.font = `600 ${Math.max(8, cell * 0.26)}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(20, 50, 20, .8)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let f = L.f0; f <= L.f1; f++) ctx.fillText('abcdefghijk'[f], L.center(f, 0)[0], by + cell * 0.4);
    for (let r = L.r0; r <= L.r1; r++) ctx.fillText(String(r + 1), rx + cell * 0.38, L.center(0, r)[1]);
}

function drawGoBoard(ctx, L) {
    const { cell, ox, oy, cols, rows } = L;
    const bw = cell * (cols - 1), bh = cell * (rows - 1);
    ctx.save();
    ctx.shadowColor = 'rgba(60, 30, 0, .35)';
    ctx.shadowBlur = cell * 0.3;
    const wood = ctx.createLinearGradient(0, 0, L.w, L.h);
    wood.addColorStop(0, '#f1c983');
    wood.addColorStop(0.5, '#e5b46a');
    wood.addColorStop(1, '#d9a257');
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.roundRect(ox - cell * 0.55, oy - cell * 0.55, bw + cell * 1.1, bh + cell * 1.1, cell * 0.16);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(70, 40, 10, .85)';
    ctx.lineWidth = Math.max(1, cell * (cols > 12 ? 0.05 : 0.035));
    ctx.beginPath();
    for (let i = 0; i < rows; i++) { ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + bw, oy + i * cell); }
    for (let i = 0; i < cols; i++) { ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + bh); }
    ctx.stroke();
    const stars = cols === 19 ? [3, 9, 15] : cols === 13 ? [3, 6, 9] : cols === 9 ? [2, 4, 6] : [];
    ctx.fillStyle = 'rgba(70, 40, 10, .9)';
    for (const a of stars) for (const b of stars) {
        if (cols === 9 && (a === 4) !== (b === 4)) continue;
        const [x, y] = L.center(a, b);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.5, cell * 0.11), 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawCaroBoard(ctx, L, d) {
    const { cell, ox, oy, cols, rows } = L;
    ctx.save();
    ctx.shadowColor = 'rgba(60, 30, 0, .3)';
    ctx.shadowBlur = cell * 0.25;
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath();
    ctx.roundRect(cell * 0.05, cell * 0.05, L.w - cell * 0.1, L.h - cell * 0.1, cell * 0.14);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#b9d3ee';
    ctx.lineWidth = Math.max(1, cell * 0.03);
    ctx.beginPath();
    for (let i = 0; i <= rows; i++) { ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + cols * cell, oy + i * cell); }
    for (let i = 0; i <= cols; i++) { ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + rows * cell); }
    ctx.stroke();
    const edge = String(d.edge || '');
    ctx.strokeStyle = '#3b5b85';
    ctx.lineWidth = Math.max(3, cell * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (edge.includes('l')) { ctx.moveTo(ox, oy); ctx.lineTo(ox, oy + rows * cell); }
    if (edge.includes('r')) { ctx.moveTo(ox + cols * cell, oy); ctx.lineTo(ox + cols * cell, oy + rows * cell); }
    if (edge.includes('t')) { ctx.moveTo(ox, oy); ctx.lineTo(ox + cols * cell, oy); }
    if (edge.includes('b')) { ctx.moveTo(ox, oy + rows * cell); ctx.lineTo(ox + cols * cell, oy + rows * cell); }
    ctx.stroke();
}

function drawPiece(ctx, kind, L, code, x, y, art, alpha = 1) {
    const { cell } = L;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (kind === 'chess') {
        const img = art;
        const white = code === code.toUpperCase();
        const col = CHESS_COL[code.toUpperCase()];
        if (img?.complete && img.naturalWidth) {
            const bx = chessBoxes(img);
            const [sx, sy, sw, sh] = bx[(white ? 0 : 6) + col];
            const k = cell * 0.92 / bx.maxH;
            ctx.drawImage(img, col * 160 + sx, (white ? 0 : 160) + sy, sw, sh, x - sw * k / 2, y - sh * k / 2, sw * k, sh * k);
        } else {
            ctx.fillStyle = white ? '#fff' : '#111';
            ctx.font = `700 ${cell * 0.5}px system-ui`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(code.toUpperCase(), x, y);
        }
    } else if (kind === 'xiangqi') {
        const c = disc(code, cell * 0.92);
        ctx.drawImage(c, x - c.width / 2, y - c.height / 2);
    } else if (kind === 'tulenh') {
        const red = code === code.toUpperCase();
        const col = TL_COL[code.toUpperCase()];
        if (art?.complete && art.naturalWidth) {
            const [sx, sy, sw, sh] = tlBoxes(art)[(red ? 0 : 11) + col];
            const k = cell * 0.98 / Math.max(sw, sh);
            ctx.drawImage(art, col * 160 + sx, (red ? 0 : 160) + sy, sw, sh, x - sw * k / 2, y - sh * k / 2, sw * k, sh * k);
        } else {
            const r = cell * 0.44;
            ctx.fillStyle = red ? '#9f1d1d' : '#14532d';
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = red ? '#fde2e2' : '#dcfce7';
            ctx.beginPath();
            ctx.arc(x, y, r * 0.84, 0, Math.PI * 2);
            ctx.fill();
            const label = TL_SHORT[col];
            ctx.fillStyle = red ? '#7f1d1d' : '#14532d';
            ctx.font = `800 ${cell * (label.length > 2 ? 0.26 : 0.34)}px system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, x, y);
        }
    } else if (kind === 'go') {
        stone(ctx, x, y, cell * 0.46, code === 'B');
    } else {
        const s = cell * 0.84;
        if (art?.complete && art.naturalWidth) {
            ctx.drawImage(art, code === 'X' ? 0 : 160, 0, 160, 160, x - s / 2, y - s / 2, s, s);
        } else {
            ctx.lineWidth = cell * 0.14;
            ctx.strokeStyle = code === 'X' ? '#e53935' : '#1e88e5';
            ctx.beginPath();
            if (code === 'X') {
                ctx.moveTo(x - s / 3, y - s / 3); ctx.lineTo(x + s / 3, y + s / 3);
                ctx.moveTo(x + s / 3, y - s / 3); ctx.lineTo(x - s / 3, y + s / 3);
            } else ctx.arc(x, y, s / 3, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    ctx.restore();
}

function pieces(spec) {
    return list(spec).map(t => ({ code: t[0], sq: sqOf(t.slice(1)) }));
}

function squares(spec) {
    const out = [];
    for (const t of list(spec)) {
        if (t.includes(':')) {
            const [a, b] = t.split(':').map(sqOf);
            for (let f = Math.min(a[0], b[0]); f <= Math.max(a[0], b[0]); f++) for (let r = Math.min(a[1], b[1]); r <= Math.max(a[1], b[1]); r++) out.push([f, r]);
        } else out.push(sqOf(t));
    }
    return out;
}

function arrow(ctx, points, cell, color, bend) {
    const w = Math.max(3, cell * 0.13);
    const pts = points.map(p => [...p]);
    const seg = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) || 1;
    const skip = Math.min(cell * 0.4, seg / 2) / seg;
    pts[0][0] += (pts[1][0] - pts[0][0]) * skip;
    pts[0][1] += (pts[1][1] - pts[0][1]) * skip;
    let [px, py] = pts[pts.length - 2];
    const [ex, ey] = pts[pts.length - 1];
    let control = null;
    if (bend && pts.length === 2) {
        const len = Math.hypot(ex - px, ey - py) || 1;
        let nx = (ey - py) / len, ny = -(ex - px) / len;
        if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
        control = [(px + ex) / 2 + nx * cell * 0.7, (py + ey) / 2 + ny * cell * 0.7];
        [px, py] = control;
    }
    const ang = Math.atan2(ey - py, ex - px);
    const head = Math.max(9, cell * 0.38);
    const tipX = ex - Math.cos(ang) * cell * 0.12, tipY = ey - Math.sin(ang) * cell * 0.12;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = w;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (control) ctx.quadraticCurveTo(control[0], control[1], tipX - Math.cos(ang) * head * 0.7, tipY - Math.sin(ang) * head * 0.7);
    else {
        for (let i = 1; i < pts.length - 1; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.lineTo(tipX - Math.cos(ang) * head * 0.7, tipY - Math.sin(ang) * head * 0.7);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - Math.cos(ang - 0.45) * head, tipY - Math.sin(ang - 0.45) * head);
    ctx.lineTo(tipX - Math.cos(ang + 0.45) * head, tipY - Math.sin(ang + 0.45) * head);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawLegend(ctx, kind, L, d, art) {
    const codes = list(d.legend);
    const names = d.names || [];
    codes.forEach((code, i) => {
        const [x, y] = L.center(i);
        drawPiece(ctx, kind, { ...L, cell: L.cell * 0.9 }, code, x, y, art);
        ctx.fillStyle = getComputedStyle(ctx.canvas).color;
        ctx.font = `600 ${Math.max(10, L.cell * 0.2)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(names[i] || '', x, L.cell * 1.27);
    });
}

function draw(canvas, kind, d, art) {
    const w = canvas.clientWidth;
    if (!w) return;
    const L = layout(kind, d, w);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(L.h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, L.h);
    if (d.legend) { drawLegend(ctx, kind, L, d, art); return; }
    if (kind === 'chess') drawChessBoard(ctx, L, d);
    else if (kind === 'xiangqi') drawXiangqiBoard(ctx, L);
    else if (kind === 'go') drawGoBoard(ctx, L);
    else if (kind === 'tulenh') drawTulenhBoard(ctx, L);
    else drawCaroBoard(ctx, L, d);
    const { cell } = L;
    const round = L.points;
    for (const [f, r] of squares(d.zone)) {
        if (!inView(L, f, r)) continue;
        const [x, y] = L.center(f, r);
        ctx.fillStyle = 'rgba(239, 68, 68, .22)';
        ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell);
    }
    for (const [f, r] of squares(d.hl)) {
        if (!inView(L, f, r)) continue;
        const [x, y] = L.center(f, r);
        ctx.fillStyle = 'rgba(250, 204, 21, .55)';
        ctx.beginPath();
        if (round) ctx.arc(x, y, cell * 0.5, 0, Math.PI * 2);
        else ctx.rect(x - cell / 2, y - cell / 2, cell, cell);
        ctx.fill();
    }
    for (const [f, r] of squares(d.chk)) {
        const [x, y] = L.center(f, r);
        const glow = ctx.createRadialGradient(x, y, cell * 0.1, x, y, cell * 0.62);
        glow.addColorStop(0, 'rgba(239, 68, 68, .9)');
        glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x - cell * 0.7, y - cell * 0.7, cell * 1.4, cell * 1.4);
    }
    for (const p of pieces(d.p)) if (inView(L, ...p.sq)) drawPiece(ctx, kind, L, p.code, ...L.center(...p.sq), art);
    for (const p of pieces(d.g)) if (inView(L, ...p.sq)) drawPiece(ctx, kind, L, p.code, ...L.center(...p.sq), art, 0.42);
    for (const [key, black] of [['tb', true], ['tw', false]]) {
        for (const [f, r] of squares(d[key])) {
            const [x, y] = L.center(f, r);
            const s = cell * 0.32;
            ctx.fillStyle = black ? 'rgba(15, 15, 15, .85)' : 'rgba(255, 255, 255, .95)';
            ctx.strokeStyle = black ? 'rgba(255, 255, 255, .5)' : 'rgba(0, 0, 0, .45)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.rect(x - s / 2, y - s / 2, s, s);
            ctx.fill();
            ctx.stroke();
        }
    }
    for (const [f, r] of squares(d.dot)) {
        const [x, y] = L.center(f, r);
        ctx.fillStyle = GREEN;
        ctx.strokeStyle = 'rgba(255, 255, 255, .85)';
        ctx.lineWidth = Math.max(1, cell * 0.03);
        ctx.beginPath();
        ctx.arc(x, y, cell * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    for (const [f, r] of squares(d.cap)) {
        const [x, y] = L.center(f, r);
        ctx.strokeStyle = RED;
        ctx.lineWidth = cell * 0.08;
        ctx.beginPath();
        ctx.arc(x, y, cell * 0.45, 0, Math.PI * 2);
        ctx.stroke();
    }
    for (const [f, r] of squares(d.no)) {
        const [x, y] = L.center(f, r);
        const s = cell * 0.22;
        ctx.lineCap = 'round';
        for (const [color, width] of [['rgba(255, 255, 255, .9)', cell * 0.16], [RED, cell * 0.09]]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s);
            ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s);
            ctx.stroke();
        }
    }
    for (const [key, color, dash] of [['win', 'rgba(245, 158, 11, .9)', null], ['bad', RED, [cell * 0.25, cell * 0.2]]]) {
        for (const seg of list(d[key])) {
            const [a, b] = seg.split('-').map(sqOf);
            const [x0, y0] = L.center(...a), [x1, y1] = L.center(...b);
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = cell * 0.14;
            ctx.lineCap = 'round';
            if (dash) ctx.setLineDash(dash);
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
            ctx.restore();
        }
    }
    for (const [key, color] of [['ar2', ORANGE], ['ar', GREEN]]) {
        for (const path of list(d[key])) {
            const bend = path.endsWith('~');
            arrow(ctx, path.replace('~', '').split('-').map(sqOf).map(s => L.center(...s)), cell, color, bend);
        }
    }
    for (const [name, text] of Object.entries(d.lab || {})) {
        const [x, y] = L.center(...sqOf(name));
        ctx.font = `800 ${cell * 0.42}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = cell * 0.1;
        ctx.strokeStyle = 'rgba(255, 255, 255, .95)';
        ctx.strokeText(text, x, y);
        ctx.fillStyle = '#0f172a';
        ctx.fillText(text, x, y);
    }
}

function init(dialog) {
    const kind = dialog.dataset.kind;
    const art = dialog.dataset.pieces ? loadImage(dialog.dataset.pieces) : null;
    const pages = [...dialog.querySelectorAll('.lg-page')];
    const navs = [...dialog.querySelectorAll('[data-guide-go]')];
    const holder = dialog.querySelector('.lg-pages');
    const count = dialog.querySelector('.lg-count');
    const prev = dialog.querySelector('[data-guide-prev]');
    const next = dialog.querySelector('[data-guide-next]');
    const store = `guide.${kind}.${dialog.dataset.game || ''}`;
    let current = 0;

    const paint = () => {
        for (const canvas of pages[current].querySelectorAll('canvas[data-fig]')) {
            const d = canvas.__fig || (canvas.__fig = JSON.parse(canvas.dataset.fig));
            canvas.style.aspectRatio = String(aspectOf(kind, d));
            draw(canvas, kind, d, art);
        }
    };

    const show = i => {
        current = Math.max(0, Math.min(pages.length - 1, i));
        pages.forEach((page, n) => { page.hidden = n !== current; });
        navs.forEach((b, n) => b.setAttribute('aria-current', n === current ? 'step' : 'false'));
        count.textContent = `${current + 1} / ${pages.length}`;
        prev.disabled = current === 0;
        next.disabled = current === pages.length - 1;
        holder.scrollTop = 0;
        navs[current].scrollIntoView({ block: 'nearest', inline: 'nearest' });
        requestAnimationFrame(paint);
        try { localStorage.setItem(store, pages[current].dataset.chap); } catch {}
    };

    const open = id => {
        let target = id;
        if (!target) { try { target = localStorage.getItem(store) || ''; } catch { target = ''; } }
        const i = pages.findIndex(p => p.dataset.chap === target);
        if (!dialog.open) dialog.showModal();
        show(i < 0 ? 0 : i);
    };

    document.addEventListener('click', event => {
        const button = event.target.closest('[data-guide-open]');
        if (!button) return;
        event.preventDefault();
        open(button.dataset.guideOpen);
    });
    dialog.addEventListener('click', event => {
        if (event.target === dialog || event.target.closest('[data-guide-close]')) { dialog.close(); return; }
        const go = event.target.closest('[data-guide-go]');
        if (go) show(navs.indexOf(go));
        else if (event.target.closest('[data-guide-prev]')) show(current - 1);
        else if (event.target.closest('[data-guide-next]')) show(current + 1);
    });
    dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
    });
    art?.addEventListener('load', () => { if (dialog.open) paint(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (dialog.open) paint(); }).observe(holder);
}

const dialog = document.getElementById('guide');
if (dialog) init(dialog);
