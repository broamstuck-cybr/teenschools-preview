import { simulate, step, label, pointsFor, TARGET, PUZZLE_MS, MIN_SOLVE_MS, SKIP_PENALTY } from './engine.js';
import { createBrainGame, formatNumber as format, clock } from '../../chung/brain-arcade.mjs';

const config = JSON.parse(document.getElementById('gameConfig').textContent);
const element = id => document.getElementById(id);
const cardsBox = element('cards');
const opButtons = [...document.querySelectorAll('[data-op]')];
const TONES = ['pink', 'lemon', 'mint', 'sky'];
const bearSvg = crowned => `<svg viewBox="0 0 120 104" aria-hidden="true">
    <circle class="fur line" cx="28" cy="30" r="17"/><circle class="fur line" cx="92" cy="30" r="17"/>
    <circle class="ear" cx="28" cy="31" r="8.5"/><circle class="ear" cx="92" cy="31" r="8.5"/>
    <path class="fur line" d="M49 27 q5 -12 11 -3 q6 -9 11 3"/>
    <ellipse class="fur line" cx="60" cy="62" rx="46" ry="40"/>
    <ellipse class="shade" cx="60" cy="82" rx="40" ry="18"/>
    ${crowned
        ? '<path class="crown" d="M44 30 l5 -14 l7 9 l4 -12 l4 12 l7 -9 l5 14 z"/>'
        : '<path class="bolt" d="M64 26 l-10 14 h7 l-4 12 l12 -16 h-7 l4 -10 z"/>'}
    <ellipse class="eye" cx="43" cy="62" rx="7" ry="8.5"/><ellipse class="eye" cx="77" cy="62" rx="7" ry="8.5"/>
    <circle class="shine" cx="40.5" cy="58.5" r="2.8"/><circle class="shine" cx="74.5" cy="58.5" r="2.8"/>
    <circle class="shine" cx="45" cy="65" r="1.3"/><circle class="shine" cx="79" cy="65" r="1.3"/>
    <ellipse class="blush" cx="29" cy="74" rx="8" ry="4.5"/><ellipse class="blush" cx="91" cy="74" rx="8" ry="4.5"/>
    <ellipse class="muzzle" cx="60" cy="78" rx="15" ry="11"/>
    <path class="nose" d="M54 72 q6 -4 12 0 q-2 5 -6 6 q-4 -1 -6 -6 z"/>
    <path class="mouth" d="M53 82 q3.5 4 7 0 q3.5 4 7 0"/>
</svg>`;
const TIER_NAMES = { 1: 'Dễ', 2: 'Vừa', 3: 'Khó ★' };
const ART = new URL('./chibi/', import.meta.url).href;
const artUrl = name => `${ART}${name}.webp?v=20261104a`;
const POSES = { cheer: 2, think: 3, sad: 4, wow: 5 };
for (const name of ['gau0', 'gau1', ...Object.values(POSES).map(index => `gau${index}`)]) new Image().src = artUrl(name);
const mascot = document.createElement('img');
mascot.className = 't24-mascot';
mascot.alt = '';
mascot.decoding = 'async';
element('stage').append(mascot);
let mascotPose = '';
let mascotHold = 0;
function pose(name, hold = 0) {
    const now = performance.now();
    if (!hold && now < mascotHold) return;
    if (hold) {
        mascotHold = now + hold;
        setTimeout(() => pose('think'), hold + 20);
    }
    if (name === mascotPose) return;
    mascotPose = name;
    mascot.src = artUrl(`gau${POSES[name]}`);
    mascot.classList.remove('is-pop');
    void mascot.offsetWidth;
    mascot.classList.add('is-pop');
}
pose('think');

const game = {
    plan: [], frame: 0, events: [], index: 0, start: 0, lastEvent: 0, locked: false, nextTimer: 0, waiting: null,
    cards: [], steps: [], history: [], pick: -1, op: '', score: 0, solved: 0, skipped: 0,
};

const ctl = createBrainGame({
    config, soundKey: 'tro24-sound', soundOn: true,
    intro: {
        ranked: 'Dùng + − × ÷ gộp 4 thẻ số thành 36. Chọn một thẻ, chọn phép tính, rồi chọn thẻ thứ hai: hai thẻ gộp làm một. Còn một thẻ bằng 36 là giải xong, sang bài mới. Mỗi bài có 2 phút, hết 2 phút chưa giải là hết ván; không giới hạn tổng thời gian. Giải càng nhanh càng nhiều điểm; bài khó (ít cách giải) được nhiều điểm hơn. Bài nào cũng có đáp án; bí thì Bỏ qua (−50 điểm).',
        solo: 'Tạo phòng hoặc nhập mã phòng ở trên, rồi cả hai bấm Sẵn sàng. Hai người nhận cùng dãy bài, mỗi bài vẫn 2 phút; hết giờ phòng, ai nhiều điểm hơn thắng.',
    },
    stats: result => [
        ['Điểm', format(result.score)], ['Đã giải', format(result.hits)], ['Bỏ qua', format(result.skipped)],
        ['Bài khó nhất', TIER_NAMES[result.hardest] ?? '—'], ['Thời gian', clock(ctl.state.endMs)],
    ],
    rankDescribe: entry => `${format(entry.hits)} bài đã giải`,
    roomProgress: progress => `${format(progress.s)} điểm · ${format(progress.h)} bài`,
    roomResult: result => `${format(result.score)} điểm · ${format(result.hits)} bài · bỏ qua ${format(result.skipped)}`,
    hooks: {
        events: () => game.events,
        reset,
        begin(plan) {
            game.plan = plan;
            deal(0);
        },
        update(plan) {
            plan.forEach((puzzle, index) => { if (puzzle && !game.plan[index]) game.plan[index] = puzzle; });
            if (game.waiting !== null) nextPuzzle(game.waiting);
        },
        run() {
            game.locked = false;
            render();
            game.frame = requestAnimationFrame(frame);
        },
        resign: () => finish(ctl.now()),
        progress: () => ({ s: game.score, h: game.solved }),
        render: renderHud,
    },
});
const { sound } = ctl;
const total = () => ctl.state.limitMs || Infinity;
const deadline = () => Math.min(total(), game.start + PUZZLE_MS);

function renderHud() {
    element('scoreLabel').textContent = format(game.score);
    element('hitsLabel').textContent = format(game.solved);
    element('skipLabel').textContent = format(game.skipped);
    const { status, endMs } = ctl.state;
    const used = status === 'running' ? ctl.now() : status === 'done' ? endMs : 0;
    const left = status === 'idle' || status === 'lobby' ? Math.min(total(), PUZZLE_MS) : deadline() - Math.max(0, used);
    element('clockLabel').textContent = clock(left);
    element('clockLabel').classList.toggle('is-low', status === 'running' && left < 15000);
}

function deal(index) {
    game.index = index;
    const puzzle = game.plan[index];
    game.cards = puzzle ? puzzle.n.map((n, position) => ({ value: [n, 1], tone: TONES[(position + index) % TONES.length] })) : [];
    game.steps = [];
    game.history = [];
    game.pick = -1;
    game.op = '';
    element('tierLabel').textContent = puzzle ? `Bài ${index + 1} · ${TIER_NAMES[puzzle.t]}` : '';
    render();
}

function render() {
    const nodes = game.cards.map((card, position) => {
        const node = document.createElement('button');
        node.type = 'button';
        const result = !card.tone;
        node.className = 't24-card' + (result ? ' is-result' : '') + (position === game.pick ? ' is-picked' : '');
        node.dataset.tone = card.tone ?? 'gold';
        node.dataset.position = String(position);
        node.style.setProperty('--float-delay', `${position * -0.6}s`);
        node.disabled = !ctl.running || game.locked;
        const critter = document.createElement('span');
        critter.className = 't24-critter is-img';
        const bear = document.createElement('img');
        bear.alt = '';
        bear.src = artUrl(result ? 'gau1' : 'gau0');
        bear.addEventListener('error', () => {
            critter.className = 't24-critter';
            critter.innerHTML = bearSvg(result);
        }, { once: true });
        critter.append(bear);
        const face = document.createElement('span');
        face.className = 't24-face';
        const paws = document.createElement('i');
        paws.className = 't24-paws';
        const value = document.createElement('strong');
        value.textContent = label(card.value);
        if (value.textContent.length > 3) value.classList.add('is-long');
        face.append(value);
        node.append(critter, face, paws);
        node.setAttribute('aria-label', `Thẻ ${position + 1}: ${label(card.value)}`);
        return node;
    });
    cardsBox.replaceChildren(...nodes);
    cardsBox.dataset.count = String(game.cards.length);
    for (const button of opButtons) {
        button.classList.toggle('is-picked', button.dataset.op === game.op);
        button.disabled = !ctl.running || game.locked;
    }
    for (const id of ['undoButton', 'resetButton', 'skipButton']) element(id).disabled = !ctl.running || game.locked;
    element('undoButton').disabled ||= game.history.length === 0;
}

function frame() {
    game.frame = 0;
    if (!ctl.running) return;
    const now = ctl.now();
    if (now >= deadline()) {
        finish(deadline());
        return;
    }
    renderHud();
    ctl.tick();
    game.frame = requestAnimationFrame(frame);
}

function pickCard(position) {
    if (!ctl.running || game.locked || !game.cards[position]) return;
    if (game.pick >= 0 && game.op && position !== game.pick) {
        combine(game.pick, game.op, position);
        return;
    }
    game.pick = game.pick === position ? -1 : position;
    game.op = '';
    sound.tone(660, 40, 'sine', 0.04);
    render();
}

function pickOp(op) {
    if (!ctl.running || game.locked || game.pick < 0) return;
    game.op = game.op === op ? '' : op;
    sound.tone(520, 40, 'sine', 0.04);
    render();
}

function combine(i, op, j) {
    const values = step(game.cards.map(card => card.value), [i, op, j]);
    if (!values) {
        sound.tone(160, 160, 'sawtooth', 0.06);
        ctl.hurt();
        game.op = '';
        render();
        return;
    }
    game.history.push(game.cards);
    game.steps.push([i, op, j]);
    const cards = game.cards.slice();
    cards[j] = { value: values[j > i ? j - 1 : j] };
    cards.splice(i, 1);
    game.cards = cards;
    game.pick = -1;
    game.op = '';
    sound.tone(760, 60, 'triangle', 0.06);
    if (cards.length === 1) {
        const [result] = cards;
        if (result.value[0] === TARGET && result.value[1] === 1) solved();
        else {
            sound.tone(180, 200, 'sawtooth', 0.06);
            ctl.hurt();
            pose('sad', 1400);
            render();
            setTimeout(() => { if (ctl.running && game.cards.length === 1 && !game.locked) undo(); }, 700);
            return;
        }
    }
    render();
}

function undo() {
    if (!game.history.length || game.locked) return;
    game.cards = game.history.pop();
    game.steps.pop();
    game.pick = -1;
    game.op = '';
    render();
}

function restart() {
    if (game.locked) return;
    while (game.history.length) undo();
}

function submit(answer, gained, text) {
    const now = ctl.now();
    const time = Math.max(Math.ceil(now), game.lastEvent, answer === 'skip' ? 0 : game.start + MIN_SOLVE_MS);
    if (time > deadline()) {
        finish(deadline());
        return false;
    }
    game.events.push([game.index, answer, time]);
    ctl.sync();
    game.lastEvent = time;
    game.start = time;
    game.score = Math.max(0, game.score + gained);
    ctl.banner(text);
    pose(answer === 'skip' ? 'wow' : 'cheer', 1500);
    game.locked = true;
    render();
    renderHud();
    game.nextTimer = setTimeout(() => nextPuzzle(time), Math.max(350, time - now));
    return true;
}

function nextPuzzle(time) {
    clearTimeout(game.nextTimer);
    if (!ctl.running || !game.locked) return;
    if (game.index + 1 >= game.plan.length) {
        game.locked = false;
        finish(Math.max(ctl.now(), time));
        return;
    }
    if (!game.plan[game.index + 1]) {
        game.waiting = time;
        game.nextTimer = setTimeout(() => { if (game.waiting !== null) ctl.banner('Đang tải bài…', false); }, 800);
        return;
    }
    game.waiting = null;
    game.locked = false;
    deal(game.index + 1);
}

function solved() {
    const puzzle = game.plan[game.index];
    const now = Math.max(Math.ceil(ctl.now()), game.start + MIN_SOLVE_MS);
    const gained = pointsFor(puzzle.t, now - game.start);
    if (!submit(game.steps.map(entry => [...entry]), gained, `${TARGET}! +${gained}`)) return;
    game.solved += 1;
    renderHud();
    for (const [index, note] of [523, 659, 784, 1047].entries()) setTimeout(() => sound.tone(note, 120, 'triangle', 0.08), index * 70);
}

function skip() {
    if (!ctl.running || game.locked) return;
    if (!submit('skip', -SKIP_PENALTY, 'Bỏ qua')) return;
    game.skipped += 1;
    renderHud();
    sound.tone(240, 140, 'square', 0.05);
}

function reset() {
    cancelAnimationFrame(game.frame);
    clearTimeout(game.nextTimer);
    Object.assign(game, {
        frame: 0, events: [], index: 0, start: 0, lastEvent: 0, locked: false, nextTimer: 0, waiting: null, cards: [], steps: [], history: [], pick: -1, op: '',
        score: 0, solved: 0, skipped: 0,
    });
    element('tierLabel').textContent = '';
    element('stage').classList.remove('is-hurt');
    render();
    renderHud();
}

function finish(endMs) {
    if (!ctl.running) return;
    cancelAnimationFrame(game.frame);
    clearTimeout(game.nextTimer);
    game.frame = 0;
    endMs = Math.min(Math.max(Math.round(endMs), game.lastEvent), deadline());
    const local = simulate(game.plan, game.events, endMs)
        ?? { score: game.score, hits: game.solved, skipped: game.skipped, hardest: 0 };
    const title = endMs >= deadline() ? (endMs >= total() ? 'Hết giờ!' : 'Hết 2 phút!') : game.events.length >= game.plan.length ? 'Phá đảo!' : 'Kết thúc';
    ctl.end(endMs, { events: JSON.stringify(game.events), duration: String(endMs) }, local, title);
    render();
    renderHud();
}

cardsBox.addEventListener('click', event => {
    const card = event.target.closest('[data-position]');
    if (card) pickCard(Number(card.dataset.position));
});
for (const button of opButtons) button.addEventListener('click', () => pickOp(button.dataset.op));
element('undoButton').addEventListener('click', undo);
element('resetButton').addEventListener('click', restart);
element('skipButton').addEventListener('click', skip);
document.addEventListener('keydown', event => {
    if (!ctl.running || event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.('input, textarea, select')) return;
    const key = event.key.toLowerCase();
    const ops = { '+': '+', '-': '-', '*': '*', x: '*', '/': '/', ':': '/' };
    if (/^[1-4]$/.test(key)) pickCard(Number(key) - 1);
    else if (ops[key]) pickOp(ops[key]);
    else if (key === 'backspace') undo();
    else if (key === 'escape') restart();
    else if (key === 's') skip();
    else return;
    event.preventDefault();
});

ctl.init();
