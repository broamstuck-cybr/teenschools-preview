import { simulate, points, viewMs, COLS, ROWS, FIRST_LEVEL, LAST_LEVEL, STRIKES, BREAK_MS, FIRST_CLICK_MS, PICK_MS } from './engine.js';
import { createBrainGame, formatNumber as format, clock } from '../../chung/brain-arcade.mjs';

const config = JSON.parse(document.getElementById('gameConfig').textContent);
const element = id => document.getElementById(id);
const board = element('board');
const viewBar = element('viewBar');
const cells = Array.from({ length: COLS * ROWS }, (_, index) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'tm-cell';
    cell.dataset.cell = String(index);
    cell.setAttribute('aria-label', `Ô ${index + 1}`);
    board.append(cell);
    return cell;
});

const MASCOT = { think: 0, cheer: 1, sad: 2, shock: 3, wave: 4, point: 5 };
const mascotBase = new URL('./chibi/', import.meta.url).href;
const mascot = document.createElement('img');
mascot.className = 'tm-mascot';
mascot.alt = '';
mascot.decoding = 'async';
element('stage').append(mascot);
for (const index of Object.values(MASCOT)) new Image().src = `${mascotBase}tinhtinh${index}.webp?v=20261104a`;
let mascotPose = '';
let mascotHold = 0;
function pose(name, hold = 0) {
    const now = performance.now();
    if (!hold && now < mascotHold) return;
    if (hold) mascotHold = now + hold;
    if (name === mascotPose) return;
    mascotPose = name;
    mascot.src = `${mascotBase}tinhtinh${MASCOT[name]}.webp?v=20261104a`;
    mascot.classList.remove('is-pop');
    void mascot.offsetWidth;
    mascot.classList.add('is-pop');
}
pose('wave');

const game = {
    plan: null, frame: 0, events: [], lastEvent: 0,
    level: FIRST_LEVEL, attempt: 0, strikes: 0, next: 0, roundStart: 0, hiddenAt: 0, timedOut: false,
    phase: 'break', reveal: null, score: 0, cleared: 0, correct: 0, best: 0,
};

const ctl = createBrainGame({
    config, soundKey: 'trinho-sound', soundOn: true,
    intro: {
        ranked: 'Các số 1, 2, 3… hiện trên các phiến đá trong chốc lát rồi úp thành lá (bấm số 1 cũng làm chúng úp ngay). Bấm lại các lá đúng thứ tự. Mỗi số được nhìn 1 giây (4 số 4 giây, 10 số 10 giây); số úp xuống rồi thì có 10 giây để bấm hết các lá, hết 10 giây chưa xong là mất một mạng. Qua màn thì thêm một số; bấm nhầm lá (sai thứ tự) mất một mạng và chơi lại màn đó với cách xếp khác, còn bấm ra ô trống chỉ được nhắc, không sao. Hết 3 mạng là hết ván. Sau khi số úp xuống, bấm càng nhanh càng nhiều điểm.',
        solo: 'Tạo phòng hoặc nhập mã phòng ở trên, rồi cả hai bấm Sẵn sàng. Hai người nhận cùng một đề; hết giờ hoặc hết mạng, ai nhiều điểm hơn thắng.',
    },
    stats: result => [
        ['Điểm', format(result.score)], ['Màn cao nhất', format(result.level)], ['Đã qua', format(result.hits)],
        ['Chính xác', `${Number(result.accuracy || 0).toLocaleString('vi-VN')}%`], ['Thời gian', clock(ctl.state.endMs)],
    ],
    rankDescribe: entry => `Qua màn ${format(entry.level)} · ${format(entry.hits)} màn`,
    roomProgress: progress => `${format(progress.s)} điểm · màn ${format(progress.m)} · ${'♥'.repeat(Math.max(0, Number(progress.l) || 0)) || 'hết mạng'}`,
    roomResult: result => `${format(result.score)} điểm · qua màn ${format(result.level)}`,
    hooks: {
        events: () => game.events,
        reset,
        begin(plan) {
            game.plan = plan;
            render();
        },
        update(plan) {
            Object.assign(game.plan.L, plan.L);
        },
        run() {
            game.frame = requestAnimationFrame(frame);
        },
        resign: () => finish(ctl.now()),
        progress: () => ({ s: game.score, m: game.level, l: STRIKES - game.strikes }),
        render: renderHud,
    },
});
const { sound } = ctl;

const layout = () => game.plan?.L[game.level]?.[game.attempt] ?? [];
const deadline = () => (game.next === 0 ? game.roundStart + viewMs(game.level) : game.hiddenAt) + PICK_MS;

function renderHud() {
    const { state } = ctl;
    element('scoreLabel').textContent = format(game.score);
    element('levelLabel').textContent = format(Math.min(game.level, LAST_LEVEL));
    element('livesLabel').textContent = '♥'.repeat(Math.max(STRIKES - game.strikes, 0)) || '—';
    if (state.mode === 'solo' && state.limitMs) {
        element('hitsLabelTitle').textContent = 'Còn lại';
        const used = state.status === 'running' ? ctl.now() : state.status === 'done' ? state.endMs : 0;
        element('hitsLabel').textContent = clock(state.limitMs - Math.max(0, used));
    } else {
        element('hitsLabelTitle').textContent = 'Đã qua';
        element('hitsLabel').textContent = format(game.cleared);
    }
}

function render() {
    const reveal = game.phase === 'break' ? game.reveal : null;
    const shown = reveal ? reveal.cells : layout();
    const done = reveal ? reveal.done : game.next;
    const order = new Map(shown.map((cell, index) => [cell, index]));
    for (const [index, cell] of cells.entries()) {
        const position = order.get(index);
        let text = '';
        let kind = 'empty';
        if (position !== undefined) {
            if (position < done) kind = 'done';
            else if (reveal || game.phase === 'view') {
                kind = 'number';
                text = String(position + 1);
            } else if (game.phase === 'hidden') kind = 'covered';
        }
        if (reveal && index === reveal.wrong) kind = 'wrong';
        if (cell.dataset.kind !== kind || cell.textContent !== text) {
            cell.dataset.kind = kind;
            cell.textContent = text;
        }
    }
}

function frame() {
    game.frame = 0;
    if (!ctl.running) return;
    const now = ctl.now();
    if (ctl.state.limitMs && now >= ctl.state.limitMs) {
        finish(ctl.state.limitMs);
        return;
    }
    expire(now);
    if (!ctl.running) return;
    if (game.phase === 'break' && now >= game.roundStart && game.plan.L[game.level]) {
        game.phase = 'view';
        game.reveal = null;
        sound.tone(520, 80, 'sine', 0.05);
        render();
    }
    if (game.phase === 'view' && now >= game.roundStart + viewMs(game.level)) {
        game.phase = 'hidden';
        render();
    }
    const left = game.phase === 'view' ? 1 - (now - game.roundStart) / viewMs(game.level)
        : game.phase === 'hidden' ? (deadline() - now) / PICK_MS : 0;
    viewBar.style.transform = `scaleX(${Math.max(0, left)})`;
    pose(game.phase === 'view' ? 'think' : game.phase === 'hidden' ? (deadline() - now < 3000 ? 'shock' : 'point') : 'think');
    viewBar.classList.toggle('is-pick', game.phase === 'hidden');
    viewBar.classList.toggle('is-low', game.phase === 'hidden' && deadline() - now < 3000);
    renderHud();
    ctl.tick();
    game.frame = requestAnimationFrame(frame);
}

const hint = element('hint');
const HINT_TEXT = hint.textContent;
let hintTimer = 0;
function nudge(index) {
    const cell = cells[index];
    cell.classList.remove('is-nudge');
    void cell.offsetWidth;
    cell.classList.add('is-nudge');
    sound.tone(320, 60, 'sine', 0.04);
    hint.textContent = 'Ô trống, không sao — chỉ cần bấm đúng thứ tự các lá.';
    hint.classList.add('is-warn');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
        hint.textContent = HINT_TEXT;
        hint.classList.remove('is-warn');
    }, 1600);
}

function press(index) {
    if (!ctl.running) return;
    const time = Math.max(Math.ceil(ctl.now()), game.lastEvent);
    expire(time);
    if (!ctl.running || game.phase === 'break' || time < game.roundStart + (game.next === 0 ? FIRST_CLICK_MS : 0)) return;
    const cellsOfRound = layout();
    if (!cellsOfRound.includes(index)) {
        nudge(index);
        return;
    }
    if (cellsOfRound.slice(0, game.next).includes(index)) return;
    game.lastEvent = time;
    game.events.push([index, time]);
    if (cellsOfRound[game.next] === index) {
        if (game.next === 0) game.hiddenAt = Math.min(time, game.roundStart + viewMs(game.level));
        game.next += 1;
        game.correct += 1;
        if (game.phase === 'view') game.phase = 'hidden';
        sound.tone(440 + game.next * 40, 70, 'triangle', 0.08);
        if (game.next === game.level) {
            const gained = points(game.level, time - game.hiddenAt);
            game.score += gained;
            game.cleared += 1;
            game.best = game.level;
            ctl.banner(`+${gained}`);
            pose('cheer', 1400);
            for (const [step, note] of [660, 880, 1100].entries()) setTimeout(() => sound.tone(note, 120, 'triangle', 0.08), step * 90);
            game.level += 1;
            game.attempt = 0;
            game.next = 0;
            game.phase = 'break';
            game.roundStart = time + BREAK_MS;
            if (game.level > LAST_LEVEL) {
                finish(time);
                return;
            }
            ctl.sync();
        }
        render();
        renderHud();
        return;
    }
    strike(time, index);
}

function expire(time) {
    while (ctl.running && game.level <= LAST_LEVEL && time >= deadline()) strike(deadline(), -1);
}

function strike(time, cell) {
    game.strikes += 1;
    game.timedOut = cell < 0;
    game.reveal = { cells: layout(), done: game.next, wrong: cell };
    game.next = 0;
    game.phase = 'break';
    game.roundStart = time + BREAK_MS;
    sound.tone(150, 260, 'sawtooth', 0.08);
    ctl.hurt();
    pose('sad', 1600);
    if (game.strikes >= STRIKES) {
        render();
        finish(time);
        return;
    }
    game.attempt += 1;
    if (game.timedOut) ctl.banner('Hết giờ!');
    render();
    renderHud();
}

function reset() {
    cancelAnimationFrame(game.frame);
    Object.assign(game, {
        frame: 0, events: [], lastEvent: 0, level: FIRST_LEVEL, attempt: 0, strikes: 0, next: 0, roundStart: 0, hiddenAt: 0,
        timedOut: false, phase: 'break', reveal: null, score: 0, cleared: 0, correct: 0, best: 0,
    });
    viewBar.style.transform = 'scaleX(0)';
    viewBar.classList.remove('is-pick', 'is-low');
    element('stage').classList.remove('is-hurt');
    mascotHold = 0;
    pose('wave');
    render();
    renderHud();
}

function finish(endMs) {
    if (!ctl.running) return;
    cancelAnimationFrame(game.frame);
    game.frame = 0;
    endMs = Math.max(Math.round(endMs), game.lastEvent);
    const local = simulate(game.plan, game.events, endMs)
        ?? { score: game.score, hits: game.cleared, level: game.best, accuracy: 0 };
    const title = game.strikes >= STRIKES ? (game.timedOut ? 'Hết giờ!' : 'Hết mạng!') : game.level > LAST_LEVEL ? 'Phá đảo!' : ctl.state.limitMs && endMs >= ctl.state.limitMs ? 'Hết giờ!' : 'Kết thúc';
    ctl.end(endMs, { events: JSON.stringify(game.events), duration: String(endMs) }, local, title);
    game.reveal ??= { cells: layout(), done: game.next, wrong: -1 };
    game.phase = 'break';
    render();
    renderHud();
}

board.addEventListener('pointerdown', event => {
    const cell = event.target.closest('[data-cell]');
    if (!cell) return;
    event.preventDefault();
    press(Number(cell.dataset.cell));
});

ctl.init();
