import { createApi, selectButton, setupFullscreen, setupConfirmButton, createSound, formatNumber as format } from '../../chung/brain-arcade.mjs';
import { createArcadeLeaderboard } from '../../chung/arcade-leaderboard.mjs';
import { SIZE } from './rules.js';

const config = JSON.parse(document.getElementById('gameConfig').textContent);
const $ = id => document.getElementById(id);
const api = createApi(config.csrf);
const sound = createSound('caro.sound', true);
const canvas = $('board');
const ctx = canvas.getContext('2d');
const BOSS = 10;
const REASONS = {
    five: '5 quân liền',
    resign: 'nhận thua',
    timeout: 'hết giờ',
    abandon: 'bỏ ván',
    full: 'kín bàn',
};

const state = {
    mode: 'ranked',
    game: null,
    busy: false,
    hover: -1,
    armed: -1,
    pointer: 'mouse',
    receivedAt: 0,
    poll: null,
    botRetry: null,
    lastCount: 0,
    lastLevel: 1,
    shownResult: '',
    pulse: 0,
    ladder: null,
    menuNote: '',
    unlocked: 1,
    confirmLevel: 0,
    confirmTimer: null,
    lineAt: 0,
    scrolledTo: -1,
};

const art = {};
for (const [key, src] of Object.entries(config.art)) {
    const image = new Image();
    image.src = src;
    image.addEventListener('load', draw);
    art[key] = image;
}

function cssUrl(src) {
    return `url("${src}")`;
}

function setFace(el, kind, index) {
    el.style.backgroundImage = cssUrl(config.art[kind === 'bot' ? 'bot' : 'hs']);
    if (kind === 'bot') {
        el.style.backgroundSize = '500% 200%';
        el.style.backgroundPosition = `${(index % 5) * 25}% ${Math.floor(index / 5) * 100}%`;
    } else {
        el.style.backgroundSize = '300% 200%';
        el.style.backgroundPosition = `${(index % 3) * 50}% ${Math.floor(index / 3) * 100}%`;
    }
}

function showNotice(text) {
    $('notice').textContent = text || '';
    $('notice').hidden = !text;
}

const ranking = createArcadeLeaderboard({
    root: $('topView'), userId: config.userId,
    describe: entry => `Hạ ${format(entry.level)} đối thủ · ${format(entry.hits)} trận thắng${entry.hits > 10 ? ` (thắng Trùm cuối ${format(entry.hits - 9)} lần)` : ''}`,
    ownText: own => own ? `Kỷ lục: ${format(own.score)} điểm` : 'Leo tháp để có kỷ lục.',
});

function makeBot(level, mini) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cr-bot' + (mini ? ' cr-bot-mini' : '') + (level === BOSS ? ' is-boss' : '');
    button.dataset.level = String(level);
    if (mini) button.setAttribute('role', 'menuitem');
    const face = document.createElement('span');
    face.className = 'cr-bot-face';
    setFace(face, 'bot', level - 1);
    const name = document.createElement('b');
    name.textContent = config.bots[level];
    const tag = document.createElement('small');
    button.append(face, name, tag);
    button.addEventListener('click', event => {
        event.stopPropagation();
        pickLevel(level);
    });
    const item = document.createElement('li');
    item.append(button);
    return item;
}

function buildBots() {
    for (let level = 1; level <= BOSS; level++) {
        $('botList').append(makeBot(level, false));
        $('botMenuList').append(makeBot(level, true));
    }
    setFace(document.querySelector('.cr-kid-x'), 'hs', 0);
    setFace(document.querySelector('.cr-kid-o'), 'hs', 3);
}

function menuOpen() {
    return !$('botMenu').hidden;
}

function setMenu(open) {
    const can = state.game?.mode === 'bot';
    $('botMenu').hidden = !(open && can);
    $('player2').setAttribute('aria-expanded', String(open && can));
    if (open && can) {
        state.menuNote = '';
        renderLadder();
    }
}

function menuDefault() {
    const g = state.game;
    if (g?.mode === 'bot' && g.status === 'playing') return `Đang đấu với ${config.bots[g.level]}. Đánh xong hoặc nhận thua mới đổi được đối thủ.`;
    return 'Bấm đối thủ đã mở khoá để bắt đầu lượt leo từ cấp đó.';
}

function renderLadder() {
    const l = state.ladder;
    const active = !!l?.active;
    const next = active ? l.next : 0;
    const unlocked = Math.max(1, state.unlocked || 1);
    for (const button of document.querySelectorAll('.cr-bot')) {
        const level = Number(button.dataset.level);
        const open = level <= unlocked;
        button.classList.toggle('is-beaten', level < unlocked || (level === BOSS && !!l?.bossWins));
        button.classList.toggle('is-next', level === next);
        button.classList.toggle('is-open', open);
        button.classList.toggle('is-locked', !open);
        button.classList.toggle('is-confirm', state.confirmLevel === level);
        button.disabled = !open;
        button.title = open ? (level === next ? 'Đấu tiếp đối thủ này' : `Bắt đầu lượt leo từ cấp ${level}`) : `Chưa mở khoá: leo tới cấp ${level} để mở`;
        button.querySelector('small').textContent = open
            ? (level === BOSS ? '👑 Trùm cuối · +1.000' : `Cấp ${level} · +${level * 100}`)
            : `🔒 Cấp ${level}`;
    }
    $('ladderScore').textContent = format(active ? l.score : 0);
    const go = active ? next : 1;
    $('ladderButton').textContent = active
        ? (go === BOSS && l.bossWins > 0 ? '▶ Đấu tiếp Trùm cuối (+1.000)' : `▶ Đấu tiếp cấp ${go}: ${config.bots[go]}`)
        : '▶ Bắt đầu từ cấp 1';
    $('menuText').textContent = state.menuNote || menuDefault();
    if (state.confirmLevel) {
        $('menuText').textContent = `Bấm lần nữa vào ${config.bots[state.confirmLevel]} để bắt đầu lượt mới từ cấp ${state.confirmLevel}. Lượt đang leo (${format(l?.score || 0)} điểm, đã lưu) sẽ kết thúc.`;
        $('ladderText').textContent = `Bấm lần nữa vào ${config.bots[state.confirmLevel]} để bắt đầu lượt mới từ cấp ${state.confirmLevel}. Lượt đang leo (${format(l?.score || 0)} điểm, đã lưu) sẽ kết thúc.`;
        return;
    }
    const pick = unlocked > 1 ? ` Đã mở khoá tới cấp ${unlocked}: bấm vào đối thủ để bắt đầu từ cấp đó.` : '';
    $('ladderText').textContent = active
        ? (l.wins ? `Lượt này đã thắng ${format(l.wins)} trận${l.bossWins ? `, có ${format(l.bossWins)} lần hạ Trùm cuối` : ''}. Thua 1 ván là lượt leo kết thúc.` : `Đối thủ đang chờ: ${config.bots[go]}.`) + pick
        : (l ? `Lượt trước dừng ở cấp ${l.level} với ${format(l.score)} điểm.` : 'Bắt đầu từ Gà Con (cấp 1).') + pick;
}

function pickLevel(level) {
    const l = state.ladder;
    const active = !!l?.active;
    if (level > (state.unlocked || 1)) return;
    const g = state.game;
    if (g?.mode === 'bot' && g.status === 'playing') {
        if (level === g.level) setMenu(false);
        else {
            state.menuNote = menuDefault();
            renderLadder();
        }
        return;
    }
    if (active && level === l.next) {
        setMenu(false);
        startLadder();
        return;
    }
    if (active && l.wins > 0 && state.confirmLevel !== level) {
        state.confirmLevel = level;
        clearTimeout(state.confirmTimer);
        state.confirmTimer = setTimeout(() => { state.confirmLevel = 0; renderLadder(); }, 4000);
        renderLadder();
        return;
    }
    state.confirmLevel = 0;
    clearTimeout(state.confirmTimer);
    setMenu(false);
    startLadder(level);
}

async function loadStats() {
    if (config.guest) {
        $('myStats').textContent = 'Bạn đang chơi thử: kết quả không được lưu.';
        return;
    }
    try {
        const { stats } = await api('stats');
        if (!stats || !Object.keys(stats).length) {
            $('myStats').textContent = '';
            return;
        }
        const parts = [];
        if (stats.best_level) parts.push(`Cao nhất từng hạ: cấp ${stats.best_level}`);
        if (stats.boss_w || stats.boss_l) parts.push(`Trùm cuối: ${stats.boss_w} thắng · ${stats.boss_l} thua`);
        if (stats.solo_w || stats.solo_l) parts.push(`Solo: ${stats.solo_w} thắng · ${stats.solo_l} thua`);
        $('myStats').textContent = parts.join(' · ');
    } catch {}
}

function meSide() {
    return state.game?.me || 0;
}

function myTurn() {
    const g = state.game;
    return !!g && g.status === 'playing' && !state.busy && !g.botPending && g.turn === g.me;
}

function setMode(mode) {
    state.mode = mode;
    selectButton(document.querySelectorAll('[data-mode]'), document.querySelector(`[data-mode="${mode}"]`));
    render();
}

function render() {
    const g = state.game;
    const inGame = !!g && g.status !== 'waiting';
    const gameMode = g ? (g.mode === 'bot' ? 'ranked' : 'solo') : null;
    const showGame = inGame && gameMode === state.mode;
    $('gameView').hidden = !showGame;
    $('pickPanel').hidden = showGame || state.mode !== 'ranked';
    $('soloPanel').hidden = showGame || state.mode !== 'solo';
    const waiting = g && g.status === 'waiting';
    $('soloIdle').hidden = !!waiting;
    $('soloWait').hidden = !waiting;
    if (waiting) {
        $('waitText').textContent = g.public ? 'Đang tìm đối thủ… Ai bấm Ghép nhanh sẽ vào cùng bạn.' : 'Gửi mã này cho bạn của em để vào phòng:';
        $('waitCode').textContent = g.public ? '' : g.code;
    }
    ranking.setVisible(state.mode === 'ranked');
    if (showGame) {
        renderPlayers();
        resize();
    }
}

function glyph(side) {
    const g = state.game;
    return g?.mode === 'bot' ? (side === g.me ? 2 : 1) : side;
}

function symbol(side) {
    return glyph(side) === 1 ? 'X' : 'O';
}

function boxOf(side) {
    const left = state.game?.me || 1;
    return $(side === left ? 'player1' : 'player2');
}

function renderPlayers() {
    const g = state.game;
    for (const side of [1, 2]) {
        const box = boxOf(side);
        const p = g.players[side];
        const face = box.querySelector('.cr-face');
        const done = g.status === 'done';
        const won = done && g.winner === side;
        const lost = done && g.winner === 3 - side;
        if (p?.bot) {
            setFace(face, 'bot', p.bot - 1);
            face.classList.add('is-bot');
        } else {
            setFace(face, 'hs', (glyph(side) === 1 ? 0 : 3) + (won ? 1 : lost ? 2 : 0));
            face.classList.remove('is-bot');
        }
        box.querySelector('.cr-name').textContent = p ? (p.bot ? p.name : (p.id === config.userId && !config.guest ? 'Bạn' : p.name)) : '…';
        box.querySelector('.cr-tag').textContent = `${symbol(side)}${p?.bot ? ` · cấp ${p.bot}` : ''}${side === g.me ? ' · bạn' : ''}`;
        box.classList.toggle('is-turn', g.status === 'playing' && g.turn === side);
        box.classList.toggle('is-me', side === g.me);
        box.classList.toggle('is-thinking', g.status === 'playing' && g.turn === side && !!p?.bot);
        box.classList.toggle('is-won', won);
        box.classList.toggle('is-lost', lost);
        if (box.id === 'player2') {
            box.classList.toggle('is-menu', g.mode === 'bot');
            if (g.mode === 'bot') {
                box.tabIndex = 0;
                box.title = 'Chọn đối thủ khác';
            } else {
                box.removeAttribute('tabindex');
                box.removeAttribute('title');
            }
        }
        if (g.status !== 'playing') box.querySelector('.cr-time i').style.width = '0%';
    }
    const turnText = $('turnText');
    if (g.status === 'done') turnText.textContent = g.winner === 0 ? 'Hòa' : `${symbol(g.winner)} thắng`;
    else if (g.turn === g.me) turnText.textContent = 'Lượt bạn';
    else turnText.textContent = g.players[g.turn]?.bot ? 'Máy đang nghĩ…' : 'Lượt đối thủ';
    $('resignButton').hidden = g.status !== 'playing';
    $('hint').textContent = g.status !== 'playing' ? 'Ván đã kết thúc.'
        : g.turn === g.me ? `Lượt bạn (${symbol(g.me)}): ${window.matchMedia('(pointer: coarse)').matches ? 'chạm 1 lần để chọn ô (ô sáng vàng), chạm lần nữa để đặt quân.' : 'rà chuột tới ô sáng vàng rồi bấm để đặt quân.'}`
            : g.players[g.turn]?.bot ? `${g.players[g.turn].name} đang nghĩ…` : 'Chờ đối thủ đi…';
}

function boardMetrics() {
    const side = canvas.width;
    const pad = side * 0.062;
    const cell = (side - pad * 2) / SIZE;
    return { side, pad, cell };
}

function resize() {
    const stage = $('stage');
    const header = document.querySelector('.site-header')?.offsetHeight || 0;
    const players = document.querySelector('.cr-players')?.offsetHeight || 0;
    const controls = document.querySelector('#gameView .ba-controls')?.offsetHeight || 0;
    const full = $('playArea').classList.contains('is-full');
    const room = Math.max(260, window.innerHeight - (full ? 0 : header) - players - controls - (full ? 40 : 56));
    const fit = Math.floor(Math.min(stage.clientWidth || 600, room, 980));
    const minCell = window.matchMedia('(pointer: coarse)').matches ? 26 : 17;
    const size = Math.max(fit, Math.ceil(SIZE * minCell / 0.876));
    stage.style.maxHeight = size > room ? `${room + 12}px` : '';
    stage.classList.toggle('is-scroll', size > fit);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    if (canvas.width !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
    }
    draw();
    followLast();
}

function followLast() {
    const g = state.game;
    const stage = $('stage');
    if (!g || !stage.classList.contains('is-scroll') || !g.moves.length) return;
    const last = g.moves[g.moves.length - 1];
    if (state.scrolledTo === last) return;
    state.scrolledTo = last;
    const m = boardMetrics();
    const scale = canvas.clientWidth / canvas.width;
    const [cx, cy] = center(last, m).map(v => v * scale);
    const left = canvas.offsetLeft + cx, top = canvas.offsetTop + cy;
    const pad = 60;
    if (left < stage.scrollLeft + pad || left > stage.scrollLeft + stage.clientWidth - pad) stage.scrollLeft = left - stage.clientWidth / 2;
    if (top < stage.scrollTop + pad || top > stage.scrollTop + stage.clientHeight - pad) stage.scrollTop = top - stage.clientHeight / 2;
}

function center(idx, m) {
    return [m.pad + (idx % SIZE + 0.5) * m.cell, m.pad + (Math.floor(idx / SIZE) + 0.5) * m.cell];
}

function drawPiece(idx, side, m, alpha = 1, scale = 0.84) {
    const [cx, cy] = center(idx, m);
    const s = m.cell * scale;
    ctx.globalAlpha = alpha;
    if (art.quan.complete && art.quan.naturalWidth) {
        ctx.drawImage(art.quan, side === 1 ? 0 : 160, 0, 160, 160, cx - s / 2, cy - s / 2, s, s);
    } else {
        ctx.lineWidth = m.cell * 0.14;
        ctx.strokeStyle = side === 1 ? '#e53935' : '#1e88e5';
        ctx.beginPath();
        if (side === 1) {
            ctx.moveTo(cx - s / 3, cy - s / 3); ctx.lineTo(cx + s / 3, cy + s / 3);
            ctx.moveTo(cx + s / 3, cy - s / 3); ctx.lineTo(cx - s / 3, cy + s / 3);
        } else ctx.arc(cx, cy, s / 3, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
}

function draw() {
    if (!canvas.width) return;
    const m = boardMetrics();
    const { side, pad, cell } = m;
    ctx.clearRect(0, 0, side, side);
    const paper = side * 0.012;
    ctx.save();
    ctx.shadowColor = 'rgba(60,30,0,.35)';
    ctx.shadowBlur = side * 0.02;
    ctx.shadowOffsetY = side * 0.006;
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath();
    ctx.roundRect(paper, paper, side - paper * 2, side - paper * 2, side * 0.012);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#b9d3ee';
    ctx.lineWidth = Math.max(1, side / 700);
    ctx.beginPath();
    for (let i = 0; i <= SIZE; i++) {
        const v = pad + i * cell;
        ctx.moveTo(pad, v); ctx.lineTo(side - pad, v);
        ctx.moveTo(v, pad); ctx.lineTo(v, side - pad);
    }
    ctx.stroke();
    drawLabels(m, paper);
    ctx.fillStyle = '#9bb8d8';
    for (const [sx, sy] of [[7, 7], [24, 7], [15, 15], [7, 24], [24, 24]]) {
        const idx = sy * SIZE + sx;
        const [cx, cy] = center(idx, m);
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.07, 0, Math.PI * 2);
        ctx.fill();
    }
    const g = state.game;
    if (!g) return;
    const line = g.status === 'done' && g.line?.length ? new Set(g.line) : null;
    if (line) {
        ctx.fillStyle = 'rgba(255, 199, 44, .45)';
        for (const idx of line) {
            const [cx, cy] = center(idx, m);
            ctx.beginPath();
            ctx.arc(cx, cy, cell * (0.48 + 0.04 * Math.sin(state.pulse)), 0, Math.PI * 2);
            ctx.fill();
        }
    }
    g.moves.forEach((idx, n) => drawPiece(idx, glyph(n % 2 === 0 ? 1 : 2), m));
    const last = g.moves[g.moves.length - 1];
    if (last !== undefined && !line) {
        const [cx, cy] = center(last, m);
        ctx.strokeStyle = glyph(g.moves.length % 2 === 1 ? 1 : 2) === 1 ? '#e53935' : '#1e88e5';
        ctx.lineWidth = Math.max(2, cell * 0.08);
        ctx.beginPath();
        ctx.roundRect(cx - cell * 0.47, cy - cell * 0.47, cell * 0.94, cell * 0.94, cell * 0.18);
        ctx.stroke();
    }
    if (line) {
        const list = g.line;
        const [ax, ay] = center(list[0], m);
        const [bx, by] = center(list[list.length - 1], m);
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const ux = (bx - ax) / len, uy = (by - ay) / len;
        const ext = cell * 0.55;
        const sx = ax - ux * ext, sy = ay - uy * ext;
        const t = Math.min(1, (performance.now() - state.lineAt) / 650);
        const ease = 1 - (1 - t) ** 3;
        const total = len + ext * 2;
        const ex = sx + ux * total * ease, ey = sy + uy * total * ease;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 255, 255, .95)';
        ctx.lineWidth = cell * 0.34;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = glyph(g.winner) === 1 ? '#d32f2f' : '#1565c0';
        ctx.lineWidth = cell * 0.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
    }
    if (state.hover >= 0 && myTurn() && !g.moves.includes(state.hover)) drawAim(state.hover, glyph(g.me), m);
}

function drawLabels(m, paper) {
    const { side, pad, cell } = m;
    const gutter = pad - paper;
    const font = Math.max(8, Math.min(cell * 0.6, gutter * 0.52));
    const aim = state.hover >= 0 && myTurn() && !state.game?.moves.includes(state.hover) ? state.hover : -1;
    const ax = aim >= 0 ? aim % SIZE : -1, ay = aim >= 0 ? Math.floor(aim / SIZE) : -1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const near = paper + gutter / 2, far = side - near;
    for (let i = 0; i < SIZE; i++) {
        const v = pad + (i + 0.5) * cell;
        for (const [hot, x, y] of [[i === ax, v, near], [i === ax, v, far], [i === ay, near, v], [i === ay, far, v]]) {
            ctx.font = `${hot ? 800 : 600} ${hot ? font * 1.15 : font}px system-ui, sans-serif`;
            ctx.fillStyle = hot ? '#d84315' : (i + 1) % 5 === 0 ? '#5b7aa3' : '#93a9c6';
            ctx.fillText(String(i + 1), x, y);
        }
    }
}

function drawAim(idx, side, m) {
    const { pad, cell } = m;
    const x = idx % SIZE, y = Math.floor(idx / SIZE);
    const grid = cell * SIZE;
    const tint = side === 1 ? '229, 57, 53' : '30, 136, 229';
    ctx.fillStyle = `rgba(${tint}, .07)`;
    ctx.fillRect(pad, pad + y * cell, grid, cell);
    ctx.fillRect(pad + x * cell, pad, cell, grid);
    const armed = state.armed === idx;
    ctx.fillStyle = armed ? 'rgba(255, 193, 7, .55)' : 'rgba(255, 213, 79, .4)';
    ctx.strokeStyle = `rgb(${tint})`;
    ctx.lineWidth = Math.max(2, cell * (armed ? 0.12 : 0.08));
    ctx.beginPath();
    ctx.roundRect(pad + x * cell + 1, pad + y * cell + 1, cell - 2, cell - 2, cell * 0.2);
    ctx.fill();
    ctx.stroke();
    drawPiece(idx, side, m, armed ? 0.75 : 0.45);
}

function aimHint() {
    const g = state.game;
    if (!g || g.status !== 'playing' || state.armed < 0) return;
    $('hint').textContent = `Đã chọn ô cột ${state.armed % SIZE + 1}, hàng ${Math.floor(state.armed / SIZE) + 1}. Chạm lần nữa vào ô vàng để đặt quân, hoặc chạm ô khác để đổi.`;
}

let pulseTimer = null;
function startPulse() {
    clearInterval(pulseTimer);
    pulseTimer = setInterval(() => {
        state.pulse += 0.35;
        draw();
        if (!state.game || state.game.status !== 'done' || !state.game.line?.length) clearInterval(pulseTimer);
    }, 80);
}

function cellAt(event) {
    const rect = canvas.getBoundingClientRect();
    const m = boardMetrics();
    const scale = canvas.width / rect.width;
    const x = Math.floor(((event.clientX - rect.left) * scale - m.pad) / m.cell);
    const y = Math.floor(((event.clientY - rect.top) * scale - m.pad) / m.cell);
    return x >= 0 && y >= 0 && x < SIZE && y < SIZE ? y * SIZE + x : -1;
}

canvas.addEventListener('pointerdown', event => { state.pointer = event.pointerType || 'mouse'; });
canvas.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    state.pointer = 'mouse';
    const idx = cellAt(event);
    const free = idx >= 0 && myTurn() && !state.game.moves.includes(idx);
    canvas.style.cursor = idx >= 0 && !free && myTurn() ? 'not-allowed' : 'pointer';
    if (idx !== state.hover) {
        state.hover = idx;
        draw();
    }
});
canvas.addEventListener('pointerleave', () => {
    if (state.pointer !== 'mouse') return;
    state.hover = -1;
    draw();
});
canvas.addEventListener('click', event => {
    if (!event.isTrusted) return;
    const idx = cellAt(event);
    if (idx < 0 || !myTurn() || state.game.moves.includes(idx)) return;
    if (state.pointer === 'mouse') {
        play(idx);
        return;
    }
    if (state.armed === idx) {
        play(idx);
        return;
    }
    state.armed = idx;
    state.hover = idx;
    sound.tone(880, 40, 'sine', 0.04);
    draw();
    aimHint();
});

function playSounds(prev, next) {
    if (!next || next.moves.length <= prev) return;
    const n = next.moves.length;
    sound.tone((n - 1) % 2 === 0 ? 660 : 520, 90, 'triangle', 0.07);
}

function applyGame(game, extra = {}) {
    if (extra.ladder !== undefined) state.ladder = extra.ladder;
    if (extra.unlocked) state.unlocked = extra.unlocked;
    if (extra.result?.ladder) state.ladder = extra.result.ladder;
    renderLadder();
    const prevCount = state.game && game && state.game.id === game.id ? state.game.moves.length : 0;
    if (!game || !state.game || game.id !== state.game.id || game.moves.length !== state.game.moves.length) {
        state.armed = -1;
        if (state.pointer !== 'mouse') state.hover = -1;
    }
    state.game = game;
    state.receivedAt = performance.now();
    if (game) {
        playSounds(prevCount, game);
        if (game.mode === 'bot') state.lastLevel = game.level;
    }
    clearTimeout(state.botRetry);
    if (game?.botPending) {
        state.botRetry = setTimeout(async () => {
            try { applyGame((await api('bot', { id: game.id })).game); } catch (error) { showNotice(error.message); }
        }, 1500);
    }
    syncPolling();
    render();
    if (game?.status === 'done') finish(extra.result);
    else showResultBar(false);
    followLast();
}

function syncPolling() {
    const g = state.game;
    const need = g && g.mode === 'solo' && (g.status === 'waiting' || g.status === 'playing');
    if (need && !state.poll) {
        state.poll = setInterval(refreshState, 900);
    } else if (!need && state.poll) {
        clearInterval(state.poll);
        state.poll = null;
    }
}

let refreshing = false;
async function refreshState() {
    if (refreshing || state.busy || !state.game) return;
    refreshing = true;
    try {
        const result = await fetch(`api.php?action=state&id=${state.game.id}`, { credentials: 'same-origin', cache: 'no-store' }).then(r => r.json());
        if (!state.busy && result.ok) {
            const prev = state.game;
            if (!result.game) {
                state.game = null;
                syncPolling();
                render();
            } else if (!prev || prev.id !== result.game.id || prev.moves.length !== result.game.moves.length || prev.status !== result.game.status || result.game.turn !== prev.turn) {
                applyGame(result.game, result);
            } else {
                state.game.leftMs = result.game.leftMs;
                state.receivedAt = performance.now();
            }
        }
    } catch {} finally {
        refreshing = false;
    }
}

async function play(idx) {
    const g = state.game;
    state.busy = true;
    state.hover = -1;
    state.armed = -1;
    g.moves = [...g.moves, idx];
    g.turn = 3 - g.turn;
    sound.tone(g.me === 1 ? 660 : 520, 90, 'triangle', 0.07);
    renderPlayers();
    draw();
    try {
        const result = await api('move', { id: g.id, cell: idx });
        state.busy = false;
        applyGame(result.game, result);
    } catch (error) {
        state.busy = false;
        showNotice(error.message);
        await refreshState();
    }
}

async function startLadder(level = 0) {
    if (state.busy) return;
    showNotice('');
    state.busy = true;
    state.shownResult = '';
    try {
        const result = await api('start', level ? { level } : {});
        state.busy = false;
        setMode('ranked');
        applyGame(result.game, result);
        $('gameView').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (error) {
        state.busy = false;
        showNotice(error.message);
    }
}

async function soloAction(action, body = {}) {
    if (state.busy) return;
    showNotice('');
    state.busy = true;
    state.shownResult = '';
    try {
        const result = await api(action, body);
        state.busy = false;
        applyGame(result.game, result);
    } catch (error) {
        state.busy = false;
        showNotice(error.message);
    }
}

function finish(result) {
    const g = state.game;
    const key = `${g.mode}:${g.id}:${g.moves.length}:${g.reason}`;
    if (state.shownResult === key) return;
    state.shownResult = key;
    const me = g.me;
    const won = g.winner === me;
    const draw = g.winner === 0;
    const reason = REASONS[g.reason] || '';
    const opponent = g.players[3 - me];
    $('resultTitle').textContent = draw ? 'Hòa!' : won ? 'Bạn thắng!' : 'Thua rồi.';
    $('resultText').textContent = draw ? 'Bàn cờ đã kín.'
        : won ? `${reason === '5 quân liền' ? 'Có 5 quân liền' : `${opponent?.name || 'Đối thủ'} ${reason}`} · ${g.moves.length} nước.`
            : `${opponent?.name || 'Đối thủ'} thắng: ${reason} · ${g.moves.length} nước.`;
    const artEl = $('resultArt');
    artEl.className = 'cr-result-art';
    if (won) artEl.classList.add('is-cup');
    else if (!draw) artEl.classList.add('is-flag');
    artEl.style.backgroundImage = cssUrl(config.art.quan);
    const save = $('saveStatus');
    save.className = '';
    save.textContent = '';
    const l = result?.ladder || state.ladder;
    if (g.mode === 'bot') {
        if (result && won) {
            save.textContent = `+${format(result.gained)} điểm · lượt này ${format(result.score)}${config.guest ? ' (khách, không lưu)' : ` · tốt nhất ${format(result.best)}`}`;
            save.className = 'is-saved';
        } else if (result && !draw) {
            save.textContent = `Lượt leo tháp dừng ở cấp ${g.level}: ${format(result.score)} điểm${config.guest ? ' (khách, không lưu)' : ` · tốt nhất ${format(result.best)}`}.`;
        } else if (draw) {
            save.textContent = `Hòa thì đấu lại cấp ${g.level}.`;
        }
        if (result && !config.guest) ranking.afterSave(`caro-${g.id}-${result.score}`);
        if (result?.penaltyMessage) save.textContent += ' ' + result.penaltyMessage;
    }
    const next = l?.active ? l.next : 1;
    $('againButton').textContent = g.mode === 'bot'
        ? (l?.active ? (won ? `▶ Đấu tiếp: ${config.bots[next]}` : `↻ Đấu lại cấp ${next}`) : '↻ Leo lại từ cấp 1')
        : '↻ Trận mới';
    const ended = g.mode === 'bot' && !l?.active;
    $('retryButton').hidden = !(ended && g.level > 1);
    $('retryButton').textContent = `↻ Chơi lại cấp ${g.level}`;
    $('backButton').textContent = 'Về sảnh';
    $('backButton').hidden = g.mode === 'bot';
    state.lineAt = performance.now();
    showResultBar(true);
    if (won) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sound.tone(f, 180, 'triangle', 0.08), i * 130));
    else if (!draw) [392, 330, 262].forEach((f, i) => setTimeout(() => sound.tone(f, 220, 'sine', 0.07), i * 170));
    if (g.line?.length) startPulse();
    loadStats();
}

function showResultBar(on) {
    $('resultBar').hidden = !on;
    $('hint').hidden = on;
}

$('againButton').addEventListener('click', () => {
    const g = state.game;
    if (!g) return;
    if (g.mode === 'bot') startLadder(state.ladder?.active ? 0 : 1);
    else soloAction('room-quick');
});
$('retryButton').addEventListener('click', () => {
    const g = state.game;
    if (g?.mode === 'bot') startLadder(g.level);
});
$('backButton').addEventListener('click', () => {
    state.game = null;
    syncPolling();
    showResultBar(false);
    render();
});
setupConfirmButton($('resignButton'), async () => {
    const g = state.game;
    if (!g || g.status !== 'playing') return;
    try {
        const result = await api('resign', { id: g.id });
        applyGame(result.game, result);
    } catch (error) {
        showNotice(error.message);
    }
}, { confirmText: 'Chắc thua?' });
setupFullscreen($('playArea'), $('fullButton'), () => setTimeout(resize, 60));

$('player2').addEventListener('click', event => {
    event.stopPropagation();
    setMenu(!menuOpen());
});
$('player2').addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setMenu(!menuOpen());
    }
});
$('botMenu').addEventListener('click', event => event.stopPropagation());
document.addEventListener('click', () => { if (menuOpen()) setMenu(false); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && menuOpen()) setMenu(false); });
$('ladderButton').addEventListener('click', () => { state.confirmLevel = 0; startLadder(); });
$('quickButton').addEventListener('click', () => soloAction('room-quick'));
$('createButton').addEventListener('click', () => soloAction('room-create'));
$('joinForm').addEventListener('submit', event => {
    event.preventDefault();
    const code = $('joinCode').value.trim();
    if (!/^\d{4}$/.test(code)) {
        showNotice('Mã phòng gồm 4 chữ số.');
        return;
    }
    soloAction('room-join', { code });
});
$('cancelRoom').addEventListener('click', async () => {
    const g = state.game;
    if (!g) return;
    try { await api('room-leave', { id: g.id }); } catch {}
    state.game = null;
    syncPolling();
    render();
});

for (const button of document.querySelectorAll('[data-mode]')) {
    button.addEventListener('click', () => {
        if (button.dataset.mode === 'solo' && config.guest) return;
        setMode(button.dataset.mode);
    });
}
const soundButton = $('soundButton');
function soundLabel() {
    soundButton.textContent = sound.on ? 'Tắt tiếng' : 'Bật tiếng';
    soundButton.setAttribute('aria-pressed', String(sound.on));
}
soundButton.addEventListener('click', () => { sound.toggle(); soundLabel(); });
soundLabel();

setInterval(() => {
    const g = state.game;
    if (!g || g.status !== 'playing' || $('gameView').hidden) return;
    const left = Math.max(0, (g.leftMs ?? g.limitMs) - (performance.now() - state.receivedAt));
    for (const side of [1, 2]) {
        const bar = boxOf(side).querySelector('.cr-time i');
        const active = g.turn === side && !g.players[side]?.bot;
        bar.style.width = active ? `${(left / g.limitMs) * 100}%` : '0%';
        bar.parentElement.classList.toggle('is-low', active && left < 10000);
        bar.parentElement.dataset.left = active ? String(Math.ceil(left / 1000)) : '';
    }
    if (left <= 0 && !state.busy && g.mode === 'bot' && !refreshing) {
        g.leftMs = 5000;
        state.receivedAt = performance.now();
        setTimeout(refreshState, 1800);
    }
}, 200);

window.addEventListener('resize', () => { if (!$('gameView').hidden) resize(); });
window.TTLeaveGuard?.busy(() => state.game?.status === 'playing' && state.game.mode === 'bot' && state.game.moves.length > 1);

$('stage').style.backgroundImage = cssUrl(config.art.nen);
buildBots();
loadStats();
render();
(async () => {
    try {
        const result = await fetch('/teenschools-preview/api.html?action=state', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.json());
        if (result.ok && 'ladder' in result) { state.ladder = result.ladder; state.unlocked = result.unlocked || 1; renderLadder(); }
        if (result.ok && result.game && result.game.status !== 'done') {
            state.mode = result.game.mode === 'bot' ? 'ranked' : 'solo';
            selectButton(document.querySelectorAll('[data-mode]'), document.querySelector(`[data-mode="${state.mode}"]`));
            applyGame(result.game, result);
        }
    } catch {}
})();
