import { LIVES, timeline, fallMs, letters, points, simulate, stormLevel } from './engine.js';
import { wordMatches, isOnTrack, hasInvisible, COMMIT_SPACE } from '../../chung/go-chu/engine.js';
import { createImeHint } from '../../chung/ime-hint.mjs';
import { createBrainGame, formatNumber as format, clock } from '../../chung/brain-arcade.mjs';

const config = JSON.parse(document.getElementById('gameConfig').textContent);
const element = id => document.getElementById(id);
const sky = element('sky');
const stage = element('stage');
const bolts = element('bolts');
const input = element('typeInput');
const ART_V = '20261129a';
const game = { plan: [], spawn: [], events: [], lastEvent: 0, frame: 0, drops: new Map(), done: new Set(), landed: new Set(), score: 0, lives: LIVES, chars: 0, storm: 0, nextBolt: 9000, seen: -1 };
let builtin = true;
try { builtin = (localStorage.getItem('muachu-ime') || 'V') === 'V'; } catch {}

const artUrl = new URL(`./hinh/o.webp?v=${ART_V}`, import.meta.url).href;
const probe = new Image();
probe.onload = () => { document.documentElement.style.setProperty('--mc-art', `url("${artUrl}")`); sky.classList.add('has-art'); };
probe.src = artUrl;

const ctl = createBrainGame({
    config, soundKey: 'muachu-sound', soundOn: true,
    intro: {
        ranked: 'Các từ tiếng Việt rơi như mưa. Gõ đúng từ (có dấu) rồi bấm cách để phá giọt mưa trước khi nó chạm đất. Từ chạm đất mất 1 mạng, hết 5 mạng là hết ván.',
        solo: 'Tạo phòng hoặc nhập mã phòng ở trên, rồi cả hai bấm Sẵn sàng. Hai người nhận cùng một cơn mưa chữ; ai nhiều điểm hơn thắng.',
    },
    stats: r => [['Điểm', format(r.score)], ['Từ đúng', format(r.hits)], ['Chữ cái', format(r.level)], ['Phá kịp', `${Number(r.accuracy || 0).toLocaleString('vi-VN')}%`], ['Thời gian', clock(ctl.state.endMs)]],
    rankDescribe: e => `${format(e.hits)} từ · ${format(e.level)} chữ cái`,
    roomProgress: p => `${format(p.s)} điểm · ${format(p.h)} từ · ${'♥'.repeat(Math.max(0, Number(p.l) || 0)) || 'hết mạng'}`,
    roomResult: r => `${format(r.score)} điểm · ${format(r.hits)} từ`,
    hooks: {
        events: () => game.events,
        reset,
        begin(plan) { game.plan = plan; game.spawn = timeline(plan); input.value = ''; },
        update() {},
        run() { input.focus({ preventScroll: true }); game.frame = requestAnimationFrame(frame); },
        resign: () => finish(ctl.now()),
        progress: () => ({ s: game.score, h: game.done.size, l: game.lives }),
        render: renderHud,
        relayout: () => {},
    },
});
const { sound } = ctl;

function renderHud() {
    element('scoreLabel').textContent = format(game.score);
    element('levelLabel').textContent = format(game.done.size);
    element('livesLabel').textContent = '♥'.repeat(Math.max(0, game.lives)) || '—';
    const { state } = ctl;
    if (state.mode === 'solo' && state.limitMs) {
        element('hitsLabelTitle').textContent = 'Còn lại';
        const used = state.status === 'running' ? ctl.now() : state.status === 'done' ? state.endMs : 0;
        element('hitsLabel').textContent = clock(state.limitMs - Math.max(0, used));
    } else {
        element('hitsLabelTitle').textContent = 'Chữ cái';
        element('hitsLabel').textContent = format(game.chars);
    }
}

let thunderContext = null;
function rumble(big) {
    if (!sound.on) return;
    try {
        thunderContext ??= new AudioContext();
        const ctx = thunderContext;
        const seconds = big ? 2.4 : 1.6;
        const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < data.length; i += 1) {
            last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
            data[i] = last * 3.2;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = big ? 520 : 360;
        const gain = ctx.createGain();
        const at = ctx.currentTime + (big ? 0.12 : 0.35 + Math.random() * 0.4);
        const peak = big ? 0.9 : 0.5;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(peak, at + 0.06);
        gain.gain.exponentialRampToValueAtTime(peak * 0.35, at + 0.5);
        gain.gain.exponentialRampToValueAtTime(peak * 0.6, at + 0.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
        source.connect(filter).connect(gain).connect(ctx.destination);
        source.start(at);
    } catch {}
}

function boltPath(x) {
    let y = 0;
    let px = x;
    const points = [`${px},0`];
    while (y < 100) {
        y += 8 + Math.random() * 10;
        px += (Math.random() - 0.5) * 14;
        points.push(`${px.toFixed(1)},${Math.min(100, y).toFixed(1)}`);
    }
    return points.join(' ');
}

function lightning(big) {
    stage.classList.remove('is-flash', 'is-flash-big');
    void stage.offsetWidth;
    stage.classList.add(big ? 'is-flash-big' : 'is-flash');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.classList.add('mc-bolt');
    const x = 12 + Math.random() * 76;
    for (const [cls, path] of [['mc-bolt-main', boltPath(x)], ['mc-bolt-fork', boltPath(x + (Math.random() - 0.5) * 10)]]) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        line.setAttribute('points', path);
        line.setAttribute('class', cls);
        svg.append(line);
    }
    if (!big) svg.lastChild.remove();
    bolts.append(svg);
    setTimeout(() => svg.remove(), 700);
    rumble(big);
}

function weather(now) {
    let newest = game.seen;
    while (newest + 1 < game.plan.length && game.spawn[newest + 1] <= now) newest += 1;
    game.seen = newest;
    const level = stormLevel(Math.max(0, newest));
    if (level > game.storm) {
        game.storm = level;
        stage.style.setProperty('--storm', String(level));
        lightning(true);
        ctl.banner(level >= 5 ? 'Bão lớn!' : 'Mưa nặng hạt hơn!');
        game.nextBolt = now + 5000 + Math.random() * 4000;
        return;
    }
    if (now >= game.nextBolt) {
        lightning(false);
        game.nextBolt = now + Math.max(4500, 13000 - game.storm * 1600) + Math.random() * 6000;
    }
}

function makeDrop(k) {
    const node = document.createElement('div');
    node.className = 'mc-drop';
    node.style.left = `${game.plan[k][1]}%`;
    const label = document.createElement('b');
    label.textContent = game.plan[k][0];
    node.append(document.createElement('i'), label);
    sky.append(node);
    game.drops.set(k, node);
    return node;
}

function burst(node, good) {
    node.classList.add(good ? 'is-pop' : 'is-splash');
    game.drops.forEach((n, k) => { if (n === node) game.drops.delete(k); });
    setTimeout(() => node.remove(), 420);
}

function frame() {
    game.frame = 0;
    if (!ctl.running) return;
    const now = ctl.now();
    if (ctl.state.limitMs && now >= ctl.state.limitMs) { finish(ctl.state.limitMs); return; }
    weather(now);
    const height = sky.clientHeight;
    for (let k = 0; k < game.plan.length && game.spawn[k] <= now; k += 1) {
        if (game.done.has(k) || game.landed.has(k)) continue;
        const progress = (now - game.spawn[k]) / fallMs(k);
        if (progress >= 1) {
            game.landed.add(k);
            game.lives -= 1;
            const node = game.drops.get(k);
            if (node) burst(node, false);
            sound.tone(160, 200, 'sawtooth', 0.05);
            ctl.hurt();
            if (game.lives <= 0) { finish(game.spawn[k] + fallMs(k)); return; }
            continue;
        }
        const node = game.drops.get(k) ?? makeDrop(k);
        node.style.transform = `translate(-50%, ${Math.round(progress * (height - 56))}px)`;
        node.classList.toggle('is-low', progress > 0.75);
    }
    if (game.done.size + game.landed.size >= game.plan.length) { finish(now); return; }
    renderHud();
    ctl.tick();
    game.frame = requestAnimationFrame(frame);
}

function active() {
    const now = ctl.now();
    const list = [];
    for (const k of game.drops.keys()) if (!game.done.has(k) && !game.landed.has(k) && game.spawn[k] <= now) list.push(k);
    return list.sort((a, b) => (game.spawn[a] + fallMs(a)) - (game.spawn[b] + fallMs(b)));
}

function tryHit(raw) {
    if (!ctl.running) return false;
    const typed = String(raw).trim();
    if (!typed) return false;
    for (const k of active()) {
        const word = game.plan[k][0];
        if (!wordMatches(typed, word, 'vi', builtin)) continue;
        const now = Math.max(Math.ceil(ctl.now()), game.lastEvent);
        if (now < game.spawn[k] + 200 + letters(word) * 30 || now >= game.spawn[k] + fallMs(k)) continue;
        game.events.push([k, now]);
        game.lastEvent = now;
        game.done.add(k);
        const gained = points(word, game.spawn[k] + fallMs(k) - now, fallMs(k));
        game.score += gained;
        game.chars += letters(word);
        const node = game.drops.get(k);
        if (node) burst(node, true);
        sound.tone(660 + Math.min(10, letters(word)) * 40, 90, 'triangle', 0.07);
        ctl.banner(`+${gained}`);
        renderHud();
        return true;
    }
    return false;
}

function highlight() {
    const typed = input.value.trim();
    for (const [k, node] of game.drops) node.classList.toggle('is-target', !!typed && isOnTrack(typed, game.plan[k][0], 'vi', builtin));
}

input.addEventListener('input', () => {
    if (hasInvisible(input.value)) return;
    const value = input.value;
    if (COMMIT_SPACE.test(value.slice(-1))) {
        if (!tryHit(value)) {
            input.classList.remove('is-miss');
            void input.offsetWidth;
            input.classList.add('is-miss');
            sound.tone(220, 60, 'square', 0.03);
        }
        input.value = '';
        highlight();
        return;
    }
    highlight();
});
input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();
        if (!hasInvisible(input.value)) {
            tryHit(input.value);
            input.value = '';
            highlight();
        }
    }
});

const imeButton = element('imeButton');
createImeHint({ input, button: imeButton, notice: element('notice'), builtin: () => builtin, vietnamese: () => true });
function renderIme() {
    imeButton.textContent = builtin ? 'V' : 'E';
    imeButton.classList.toggle('is-vi', builtin);
    imeButton.setAttribute('aria-pressed', String(builtin));
    imeButton.title = builtin ? 'V: game tự gõ Telex (cas → cá). Hãy tắt Unikey. Bấm để chuyển sang E.' : 'E: game không tự chuyển dấu, hãy bật Unikey/bộ gõ của máy. Bấm để chuyển sang V.';
}
imeButton.addEventListener('click', () => {
    builtin = !builtin;
    try { localStorage.setItem('muachu-ime', builtin ? 'V' : 'E'); } catch {}
    renderIme();
    input.value = '';
    input.focus({ preventScroll: true });
});
renderIme();

function reset() {
    cancelAnimationFrame(game.frame);
    for (const node of game.drops.values()) node.remove();
    sky.querySelectorAll('.mc-drop').forEach(n => n.remove());
    Object.assign(game, { events: [], lastEvent: 0, frame: 0, drops: new Map(), done: new Set(), landed: new Set(), score: 0, lives: LIVES, chars: 0, storm: 0, nextBolt: 9000, seen: -1 });
    stage.style.setProperty('--storm', '0');
    stage.classList.remove('is-flash', 'is-flash-big');
    bolts.replaceChildren();
    input.value = '';
    renderHud();
}

function finish(endMs) {
    if (!ctl.running) return;
    cancelAnimationFrame(game.frame);
    game.frame = 0;
    endMs = Math.max(Math.round(endMs), game.lastEvent);
    let local = simulate(game.plan, game.events, endMs);
    if (typeof local === 'string') local = { score: game.score, hits: game.done.size, level: game.chars, accuracy: 0 };
    const title = game.lives <= 0 ? 'Hết mạng!' : ctl.state.limitMs && endMs >= ctl.state.limitMs ? 'Hết giờ!' : 'Kết thúc';
    ctl.end(endMs, { events: JSON.stringify(game.events), duration: String(endMs) }, local, title);
}

ctl.init();
