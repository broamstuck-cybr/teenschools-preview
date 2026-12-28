// Cá Mập Đu Đu Đu — bản nhúng độc lập: chỉ chơi đơn, đàn cá mập sinh ngay trên trình duyệt,
// không cần đăng nhập, máy chủ hay cơ sở dữ liệu. Kỷ lục lưu trong localStorage của trình duyệt.
// Tuỳ chọn qua URL: ?lang=vi|en  &theme=light|dark|auto  &compact=1 (ẩn tiêu đề)  &ime=V|E
// Hết ván, trang gửi window.parent.postMessage({ type: 'camap:gameover', lang, score, wave, kills, wpm, accuracy }, '*').
import { typeWord, wordMatches, isOnTrack, hasInvisible, COMMIT_SPACE } from './typing.js';
import { scoreEvents, wordsPerMinute, wordPoints, bossBonus, MAX_WAVES, chooseTarget, resolveTyping, buildPlan } from './engine.js';
import { createScene } from './scene.js';
import WORDS from './words.js';

const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.setAttribute('data-theme', 'dark');
if (params.has('fit')) document.body.classList.add('embed-fit');
if (params.has('compact')) document.body.classList.add('embed-compact');

// Kiểu gõ (giống biểu tượng của Unikey): "E" = game không tự chuyển Telex, người chơi bật bộ gõ của máy nếu muốn
// (mặc định, tránh xung đột hai bộ gõ); "V" = game tự chuyển Telex ("cas" → "cá"), không cần cài bộ gõ.
let builtinTelex = false; // mặc định E: dùng bộ gõ của máy
try { builtinTelex = localStorage.getItem('camap-ime') === 'V'; } catch {}
if (params.has('ime')) builtinTelex = params.get('ime').toUpperCase() === 'V';
const convert = (raw, lang) => typeWord(raw, lang, builtinTelex);
const matches = (typed, word, lang) => wordMatches(typed, word, lang, builtinTelex);
const tracking = (typed, word, lang) => isOnTrack(typed, word, lang, builtinTelex);

const element = id => document.getElementById(id);
const canvas = element('sea');
const context = canvas.getContext('2d');
const stage = element('stage');
const playArea = element('playArea');
const input = element('typeInput');
const overlay = element('overlay');
const banner = element('banner');
const format = value => Number(value || 0).toLocaleString('vi-VN');
const FONT = '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif';
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

const BOAT = { x: 0.08, y: 0.52 };
// Thuyền luôn cách mép trái ít nhất 54px để không bị cắt trên điện thoại.
const boatX = () => Math.max(BOAT.x, 62 / game.width);
const KIND_SPEED = { n: 1, x: 1.55, g: 1.2, b: 0.55 };
const MAX_LIVES = 5;

const game = {
    lang: 'vi', status: 'menu', // menu → countdown → playing ⇄ break → over
    plan: [], cursor: 0, wave: 1, queue: 0, spawnTimer: 0, sharks: [], lives: 3, events: [],
    score: 0, combo: 0, correctChars: 0, misses: 0, kills: 0, elapsed: 0, timer: 0,
    target: null, composing: false, lastProgress: 0, request: 0,
    harpoons: [], particles: [], popups: [], splashes: [], recoil: 0, shake: 0, width: 960, height: 540, best: { vi: null, en: null },
};

// ---------- Âm thanh tự tổng hợp (mặc định tắt) ----------
let audio = null;
let soundOn = false;
function tone(frequency, duration, type = 'sine', volume = 0.08, slide = 0) {
    if (!soundOn) return;
    audio ??= new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
}
const sounds = {
    key: () => tone(880, 0.04, 'square', 0.025),
    launch: () => tone(520, 0.12, 'triangle', 0.07, 380),
    kill: () => { tone(240, 0.35, 'sawtooth', 0.05, -180); tone(120, 0.4, 'sine', 0.08, -60); },
    miss: () => tone(140, 0.12, 'square', 0.05),
    bite: () => { tone(90, 0.35, 'sawtooth', 0.12, -40); tone(60, 0.5, 'sine', 0.1); },
    wave: () => { tone(523, 0.12, 'triangle', 0.06); setTimeout(() => tone(784, 0.18, 'triangle', 0.06), 120); },
    heal: () => { tone(660, 0.1, 'sine', 0.06); setTimeout(() => tone(990, 0.16, 'sine', 0.06), 100); },
};

// ---------- Kích thước khung biển ----------
function resize() {
    const width = Math.max(280, stage.clientWidth);
    // Toàn màn hình: biển cao bằng phần còn lại của màn hình (CSS giãn khung), bình thường theo tỉ lệ 4:3.
    const full = playArea.classList.contains('is-full') || params.has('fit');
    const height = full ? Math.max(240, stage.clientHeight) : Math.round(Math.min(640, Math.max(380, width * 0.75)));
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    game.width = width;
    game.height = height;
    game.ratio = ratio;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.height = full ? '' : `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

// ---------- Đợt và cá mập ----------
// Tốc độ bơi và nhịp thả cá theo đợt (giống bản gốc trên ADCODE).
const speedFor = wave => Math.min(0.18 + 0.02 * wave, 0.56);
const spawnGap = wave => Math.max(0.55, 2.3 - wave * 0.1);

function beginWave(wave) {
    game.wave = wave;
    game.queue = game.plan.filter(shark => shark.v === wave).length;
    game.spawnTimer = 0.6;
    game.status = 'playing';
    renderHud();
}

function spawn() {
    const index = game.cursor++;
    const spec = game.plan[index];
    // Chọn làn ít cá mập mới xuất hiện nhất để chữ không chồng lên nhau.
    let best = 0.5;
    let bestGap = -1;
    for (let attempt = 0; attempt < 10; attempt++) {
        const y = 0.14 + Math.random() * 0.74;
        const gap = Math.min(1, ...game.sharks.filter(shark => !shark.dead && shark.x > 0.7).map(shark => Math.abs(shark.y - y)));
        if (gap > bestGap) {
            best = y;
            bestGap = gap;
        }
    }
    game.sharks.push({
        index, kind: spec.k, words: spec.w, wave: spec.v, part: 0, typed: '',
        x: 1.08, y: best, aim: BOAT.y + (Math.random() - 0.5) * 0.24,
        speed: speedFor(spec.v) * KIND_SPEED[spec.k] * (0.9 + Math.random() * 0.2),
        scale: spec.k === 'b' ? 1.55 : 1, phase: Math.random() * 6, dead: false, dying: 0, flash: 0, angle: 0, open: 0,
    });
    game.queue -= 1;
}

const currentWord = shark => shark.words[shark.part];
const alive = shark => shark && !shark.dead;

function update(dt) {
    game.elapsed += dt;
    if (game.status === 'break') {
        game.timer -= dt;
        if (game.timer <= 0) beginWave(game.wave + 1);
    } else {
        game.spawnTimer -= dt;
        if (game.queue > 0 && game.spawnTimer <= 0) {
            spawn();
            game.spawnTimer += spawnGap(game.wave); // cộng dồn để không trôi lịch thả cá
        }
    }
    for (const shark of game.sharks) {
        shark.phase += dt * (shark.kind === 'x' ? 9 : 5);
        shark.flash = Math.max(0, shark.flash - dt);
        if (shark.dead) {
            shark.dying += dt;
            continue;
        }
        const step = shark.speed * dt;
        // Bơi thẳng về điểm cắn trên thuyền: chạm thuyền đúng lúc tới đích; đầu cá quay theo hướng bơi.
        const dy = (shark.aim - shark.y) * Math.min(1, step / Math.max(shark.x - boatX(), 0.02));
        shark.y += dy;
        shark.x -= step;
        const heading = Math.atan2(dy * game.height, step * game.width);
        shark.angle += (-heading - shark.angle) * Math.min(1, dt * 8);
        shark.open = Math.min(1, Math.max(0, 1 - (shark.x - boatX()) / 0.3));
        if (shark.x <= boatX() + 0.045) bite(shark);
    }
    game.sharks = game.sharks.filter(shark => !shark.dead || shark.dying < 1.2);
    updateEffects(dt);
    if (game.status === 'playing' && game.queue === 0 && !game.sharks.some(alive)) {
        if (game.wave >= MAX_WAVES) {
            endGame(true);
        } else {
            game.status = 'break';
            game.timer = 2.2;
            showBanner(`Đợt ${game.wave + 1}`, 1800);
            sounds.wave();
        }
    }
    renderHud();
}

function updateEffects(dt) {
    for (const harpoon of game.harpoons) harpoon.t += dt / 0.16;
    game.harpoons = game.harpoons.filter(harpoon => harpoon.t < 1);
    for (const particle of game.particles) {
        particle.life -= dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += particle.gravity * dt;
    }
    game.particles = game.particles.filter(particle => particle.life > 0);
    for (const popup of game.popups) popup.life -= dt;
    for (const ring of game.splashes) ring.t += dt / 0.7;
    game.splashes = game.splashes.filter(ring => ring.t < 1);
    game.recoil = Math.max(0, game.recoil - dt * 4);
    game.popups = game.popups.filter(popup => popup.life > 0);
    game.shake = Math.max(0, game.shake - dt * 30);
}

function bite(shark) {
    shark.dead = true;
    shark.dying = 0.6; // biến mất nhanh hơn cá bị hạ
    if (game.target === shark) clearTarget();
    game.lives -= 1;
    game.combo = 0;
    game.shake = 14;
    game.splashes.push({ x: shark.x, y: shark.y, t: 0, size: 70 });
    burst(shark.x, shark.y, '#ffffff', 22, 260);
    sounds.bite();
    if (game.lives <= 0) endGame(false);
}

function burst(x, y, color, count, power) {
    for (let index = 0; index < count; index++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = power * (0.3 + Math.random() * 0.7);
        game.particles.push({ x: x * game.width, y: y * game.height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - power * 0.3, gravity: power * 1.6, life: 0.5 + Math.random() * 0.5, color, size: 2 + Math.random() * 3 });
    }
}

function bubbles(x, y) {
    for (let index = 0; index < 14; index++) {
        game.particles.push({ x: x * game.width + (Math.random() - 0.5) * 50, y: y * game.height + Math.random() * 20, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 60, gravity: 0, life: 0.8 + Math.random() * 0.8, color: 'bubble', size: 2 + Math.random() * 4 });
    }
}

// ---------- Gõ phím ----------
// Luật ngắm truyền cho engine.js (chooseTarget / resolveTyping).
const rules = {
    alive: shark => alive(shark),
    word: shark => currentWord(shark),
    matches: (value, word) => matches(value, word, game.lang),
    tracking: (value, word) => tracking(value, word, game.lang),
};
// Chữ vừa khớp đủ một con nhưng còn gõ tiếp thành từ dài hơn được (cho/chờ, the/then): chờ phím tiếp theo.
const HOLD_MS = 600;
function holdMatch(shark, value) {
    if (game.hold && game.hold.shark === shark && game.hold.value === value) return;
    dropHold();
    const hold = { shark, part: shark.part, value, raw: input.value };
    hold.timer = setTimeout(() => {
        if (game.hold !== hold || game.composing) return;
        if (convert(input.value, game.lang) === hold.value) fireHold();
    }, HOLD_MS);
    game.hold = hold;
}
function dropHold() {
    if (game.hold) clearTimeout(game.hold.timer);
    game.hold = null;
}
// Hạ con đang chờ (bấm cách, ngừng gõ, hoặc gõ sang từ không khớp con nào).
function fireHold() {
    const hold = game.hold;
    dropHold();
    if (!hold || !alive(hold.shark) || hold.shark.part !== hold.part) return false;
    game.target = hold.shark;
    input.classList.remove('is-off');
    complete(hold.shark);
    return true;
}
function clearTarget() {
    if (game.hold && game.hold.shark === game.target) dropHold();
    if (game.target) game.target.typed = '';
    game.target = null;
    renderTarget();
}

function pickTarget(value) {
    return chooseTarget(game.sharks, value, game.target, rules);
}

function miss() {
    game.events.push(-1);
    game.misses += 1;
    game.combo = 0;
    input.classList.remove('is-miss');
    void input.offsetWidth;
    input.classList.add('is-miss');
    sounds.miss();
}

function complete(shark) {
    const part = shark.part;
    const word = currentWord(shark);
    game.combo += 1;
    let points = wordPoints(Array.from(word).length, shark.kind, shark.wave, game.combo);
    game.events.push([shark.index, part, Math.round(game.elapsed * 1000)]);
    game.correctChars += Array.from(word).length;
    shark.part += 1;
    shark.typed = '';
    shark.flash = 0.25;
    game.harpoons.push({ shark, t: 0 });
    game.recoil = 1;
    game.splashes.push({ x: shark.x, y: shark.y, t: 0, size: 34 });
    sounds.launch();
    if (shark.part >= shark.words.length) {
        shark.dead = true;
        game.kills += 1;
        if (shark.kind === 'b') points += bossBonus(shark.wave);
        if (shark.kind === 'g' && game.lives < MAX_LIVES) {
            game.lives += 1;
            sounds.heal();
        }
        setTimeout(() => sounds.kill(), 140);
        bubbles(shark.x, shark.y);
        clearTarget();
    }
    game.score += points;
    game.popups.push({ x: shark.x, y: shark.y, text: `+${format(points)}`, life: 1 });
    input.value = '';
    renderTarget();
}

// Gõ tự do: không chặn chữ cái nào. Tiếng Việt gõ Telex trực tiếp ("cas" → "cá") hoặc bằng bộ gõ của máy.
// Từ khớp con đang ngắm là hạ ngay; bấm cách/Enter với từ chưa khớp mới tính là gõ sai.
function processInput() {
    if (game.status !== 'playing' && game.status !== 'break') {
        input.value = '';
        return;
    }
    // Unikey/EVKey trên macOS đang thay chữ (còn ký tự tạm): chờ bộ gõ xong, không chốt và không sửa ô gõ,
    // nếu không phím lùi của bộ gõ sẽ xoá nhầm chữ thật.
    if (hasInvisible(input.value)) return;
    const committed = COMMIT_SPACE.test(input.value);
    let value = convert(input.value, game.lang);
    // Chế độ E: không sửa ô gõ, để bộ gõ của máy tự quản lý chữ đang gõ.
    if (builtinTelex && !committed && input.value !== value) input.value = value;
    if (!alive(game.target)) game.target = null;
    // Con đang chờ bị hạ (đối thủ) hoặc đã sang từ khác (trùm): huỷ chờ, không bắn nhầm từ khác.
    if (game.hold && (!alive(game.hold.shark) || game.hold.shark.part !== game.hold.part)) dropHold();
    if (game.hold) {
        if (committed && value === game.hold.value) { fireHold(); return; } // Space/Enter: hạ con đang chờ
        if (value !== game.hold.value) {
            if (!pickTarget(value)) {
                // Gõ sang từ mới mà không còn khớp con nào (cho + b): hạ con đang chờ, giữ phần gõ thêm để ngắm con tiếp theo.
                const rest = input.value.startsWith(game.hold.raw) ? input.value.slice(game.hold.raw.length).replace(/^[ \t\n\u00A0]+/, '') : '';
                if (fireHold()) {
                    input.value = rest;
                    if (rest) processInput();
                    return;
                }
            }
            dropHold(); // gõ tiếp thành chữ dài hơn (cho + w + f → chờ)
        }
    }
    if (value === '') {
        input.value = '';
        if (game.target) game.target.typed = '';
        input.classList.remove('is-off');
        renderTarget();
        return;
    }
    {
        // Chọn lại mục tiêu ở mỗi phím: con khớp đủ chữ (cả dấu) được ưu tiên dù ở xa hơn (gõ "thế" thì bắn "thế", không kẹt ở "thể").
        let other = pickTarget(value);
        // Không con nào khớp: bỏ phần đầu gõ thừa, ngắm theo phần cuối nếu nó khớp đầu chữ của một con cá mập.
        const letters = Array.from(value);
        for (let start = 1; !other && !committed && start < letters.length; start++) {
            const rest = letters.slice(start).join('');
            other = pickTarget(rest);
            if (other) {
                value = rest;
                input.value = rest;
            }
        }
        if (other && other !== game.target) {
            if (game.target) game.target.typed = '';
            game.target = other;
        }
    }
    const target = game.target;
    const state = resolveTyping(game.sharks, value, target, rules);
    if (state === 'hit' || (state === 'hold' && committed)) {
        dropHold();
        input.classList.remove('is-off');
        complete(target);
        return;
    }
    if (state === 'hold') {
        if (Array.from(value).length > Array.from(target.typed).length) shootLetter(target);
        target.typed = value;
        holdMatch(target, value);
        input.classList.remove('is-off');
        renderTarget();
        return;
    }
    if (committed) {
        miss();
        input.value = '';
        input.classList.remove('is-off');
        if (target) target.typed = '';
        renderTarget();
        return;
    }
    const onTrack = Boolean(target) && tracking(value, currentWord(target), game.lang);
    if (onTrack) {
        if (Array.from(value).length > Array.from(target.typed).length) shootLetter(target);
        target.typed = value;
    }
    input.classList.toggle('is-off', !onTrack);
    renderTarget();
}

// Gõ tới đâu bắn tới đó: mỗi chữ cái đúng phóng một mũi lao nhỏ vào con đang ngắm.
function shootLetter(shark) {
    game.harpoons.push({ shark, t: 0, small: true });
    shark.flash = 0.06;
    sounds.key();
}

// Bộ gõ của máy (macOS, Unikey...) đang ghép dấu: cập nhật phần đã gõ, và nếu đã khớp đủ từ thì hạ cá ngay
// (không cần bấm cách để bộ gõ chốt chữ), rồi kết thúc phiên ghép để chữ cũ không bị chèn lại vào ô gõ.
function previewComposition() {
    const value = convert(input.value, game.lang);
    if (!value || (game.status !== 'playing' && game.status !== 'break')) return;
    const other = pickTarget(value);
    if (other && other !== game.target) {
        if (alive(game.target)) game.target.typed = '';
        game.target = other;
    }
    const target = game.target;
    if (alive(target) && resolveTyping(game.sharks, value, target, rules) === 'hit') {
        game.dropComposition = true;
        complete(target);
        // Bỏ chọn rồi chọn lại ngay để bộ gõ kết thúc phiên ghép, không để hở khoảng nào làm mất phím gõ tiếp theo.
        input.blur();
        input.focus({ preventScroll: true });
        return;
    }
    if (alive(target) && tracking(value, currentWord(target), game.lang)) {
        if (Array.from(value).length > Array.from(target.typed).length) shootLetter(target);
        target.typed = value;
    }
    renderTarget();
}

function renderTarget() {
    const label = element('targetLabel');
    if (alive(game.target)) {
        const rest = game.target.words.length - game.target.part;
        label.textContent = `Ngắm: ${currentWord(game.target)}${rest > 1 ? ` (+${rest - 1} từ)` : ''}`;
        label.classList.add('is-locked');
    } else {
        label.textContent = 'Chưa ngắm';
        label.classList.remove('is-locked');
    }
}

// ---------- Vẽ (assets/scene.js) ----------
const scene = createScene(context);
const sizeFactor = () => Math.min(1, game.width / 700 + 0.25);
const gunX = () => boatX() * game.width + 34 * sizeFactor();
const gunY = () => BOAT.y * game.height;

function drawShark(shark) {
    scene.shark({
        x: shark.x * game.width, y: shark.y * game.height, angle: shark.angle, scale: shark.scale * sizeFactor() * 0.85,
        kind: shark.kind, phase: shark.phase, open: shark.open, dying: shark.dead ? Math.max(shark.dying, 0.001) : 0, flash: shark.flash,
    }, performance.now() / 1000);
}

// Nhãn chữ được vẽ sẵn vào canvas phụ (chỉ vẽ lại khi chữ/trạng thái đổi) rồi dán ở toạ độ làm tròn theo
// pixel thật của màn hình: vẽ fillText ở toạ độ lẻ mỗi khung hình làm chữ nhòe, lăn tăn khi cá bơi nhanh.
const labelCache = new WeakMap();
document.fonts?.addEventListener?.('loadingdone', () => { for (const shark of game.sharks) labelCache.delete(shark); });

function labelImage(shark, done, rest, suffix, border) {
    const ratio = game.ratio || 1;
    const key = `${done}|${rest}|${suffix}|${shark.kind}|${border}|${ratio}`;
    const cached = labelCache.get(shark);
    if (cached?.key === key) return cached;
    const size = 15;
    const pad = 2; // chừa chỗ cho viền
    const font = `600 ${size}px ${FONT}`;
    context.font = font;
    const width = Math.ceil(context.measureText(done + rest + suffix).width + 16);
    const height = size + 10;
    const image = cached?.image ?? document.createElement('canvas');
    image.width = Math.ceil((width + pad * 2) * ratio);
    image.height = Math.ceil((height + pad * 2) * ratio);
    const draw = image.getContext('2d');
    draw.setTransform(ratio, 0, 0, ratio, pad * ratio, pad * ratio);
    draw.fillStyle = shark.kind === 'g' ? '#fff6d6' : shark.kind === 'x' ? '#1f2730' : '#ffffff';
    draw.beginPath();
    draw.roundRect(0, 0, width, height, 7);
    draw.fill();
    if (border === 'locked') {
        draw.strokeStyle = '#ff4d5e';
        draw.lineWidth = 2.5;
        draw.stroke();
    } else if (border === 'mine') {
        draw.strokeStyle = '#ff8c1a';
        draw.lineWidth = 1.5;
        draw.stroke();
    }
    draw.font = font;
    draw.textBaseline = 'middle';
    const textY = height / 2 + 1;
    let cursor = 8;
    draw.fillStyle = '#ff8c1a';
    draw.fillText(done, cursor, textY);
    cursor += draw.measureText(done).width;
    draw.fillStyle = shark.kind === 'x' ? '#f3f6fa' : '#0d2235';
    draw.fillText(rest, cursor, textY);
    cursor += draw.measureText(rest).width;
    if (suffix) {
        draw.fillStyle = '#8b97a8';
        draw.fillText(suffix, cursor, textY);
    }
    const entry = { key, image, width, height, pad };
    labelCache.set(shark, entry);
    return entry;
}

function drawLabel(shark) {
    if (shark.dead) return;
    const word = currentWord(shark);
    const letters = Array.from(word);
    const typedLength = Math.min(Array.from(shark.typed).length, letters.length);
    const done = letters.slice(0, typedLength).join('');
    const rest = letters.slice(typedLength).join('');
    const extra = shark.words.length - shark.part - 1;
    const suffix = extra > 0 ? ` +${extra}` : '';
    const locked = shark === game.target;
    const border = locked ? 'locked' : '';
    const label = labelImage(shark, done, rest, suffix, border);
    const scale = shark.scale * Math.min(1, game.width / 700 + 0.25);
    const ratio = game.ratio || 1;
    const snap = value => Math.round(value * ratio) / ratio;
    const x = snap(Math.min(Math.max(shark.x * game.width - label.width / 2, 4), game.width - label.width - 4) - label.pad);
    const y = snap(shark.y * game.height - 46 * scale - 15 - label.pad);
    context.globalAlpha = locked || shark.x < 0.95 ? 1 : 0.85;
    context.drawImage(label.image, x, y, label.image.width / ratio, label.image.height / ratio);
    context.globalAlpha = 1;
}

function draw(time) {
    context.save();
    if (game.shake > 0) context.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    scene.water(game.width, game.height, time, isDark());
    const ordered = [...game.sharks].sort((a, b) => a.y - b.y);
    for (const shark of ordered) drawShark(shark);
    const aim = alive(game.target) ? Math.atan2(game.target.y * game.height - gunY(), game.target.x * game.width - gunX()) : 0;
    scene.boat(boatX() * game.width, BOAT.y * game.height, time, aim, sizeFactor(), game.recoil);
    if (alive(game.target)) {
        context.setLineDash([4, 10]);
        context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(gunX(), gunY());
        context.lineTo(game.target.x * game.width, game.target.y * game.height);
        context.stroke();
        context.setLineDash([]);
    }
    for (const harpoon of game.harpoons) {
        scene.harpoon(gunX(), gunY(), harpoon.shark.x * game.width, harpoon.shark.y * game.height, Math.min(1, harpoon.t), harpoon.small);
    }
    for (const ring of game.splashes) scene.splash(ring.x * game.width, ring.y * game.height, ring.t, ring.size * sizeFactor());
    for (const particle of game.particles) {
        if (particle.color === 'bubble') {
            context.strokeStyle = 'rgba(220, 248, 255, 0.8)';
            context.lineWidth = 1.5;
            context.beginPath();
            context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            context.stroke();
        } else {
            context.fillStyle = particle.color;
            context.globalAlpha = Math.max(0, Math.min(1, particle.life));
            context.beginPath();
            context.arc(particle.x, particle.y, particle.size * 0.7, 0, Math.PI * 2);
            context.fill();
            context.globalAlpha = 1;
        }
    }
    context.restore();
    // Nhãn chữ vẽ ngoài phần rung màn hình để chữ luôn đứng yên, dễ đọc.
    context.save();
    for (const shark of ordered) drawLabel(shark);
    context.font = `700 15px ${FONT}`;
    context.textBaseline = 'middle';
    for (const popup of game.popups) {
        context.globalAlpha = Math.max(0, popup.life);
        context.fillStyle = '#ffd166';
        context.fillText(popup.text, popup.x * game.width, popup.y * game.height - 70 + popup.life * 30);
    }
    context.globalAlpha = 1;
    context.restore();
}

let lastFrame = performance.now();
function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (game.status === 'playing' || game.status === 'break') update(dt);
    else if (game.status === 'over' || game.status === 'menu') {
        // Hiệu ứng vẫn chạy nốt sau khi thua.
        for (const shark of game.sharks) if (shark.dead) shark.dying += dt;
        game.shake = Math.max(0, game.shake - dt * 30);
    }
    draw(now / 1000);
    renderResign();
    requestAnimationFrame(frame);
}

// ---------- HUD, màn phủ, vòng chơi ----------
function renderHud() {
    element('scoreLabel').textContent = format(game.score);
    element('waveLabel').textContent = format(game.wave);
    element('livesLabel').textContent = game.lives;
    element('comboLabel').textContent = format(game.combo);
    element('wpmLabel').textContent = format(wordsPerMinute(game.correctChars, Math.max(game.elapsed, 1)));
}

let bannerTimeout = null;
function showBanner(text, duration) {
    banner.textContent = text;
    banner.hidden = false;
    banner.classList.remove('is-show');
    void banner.offsetWidth;
    banner.classList.add('is-show');
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => { banner.hidden = true; }, duration);
}

function showOverlay({ title, text = '', button, stats = false }) {
    element('overlayTitle').textContent = title;
    element('overlayText').textContent = text;
    element('startButton').textContent = button;
    element('startButton').hidden = !button;
    element('overlayStats').hidden = !stats;
    overlay.hidden = false;
}

function showMenu() {
    game.status = 'menu';
    element('saveStatus').textContent = '';
    const best = loadBest();
    showOverlay({ title: 'Sẵn sàng?', text: 'Gõ chữ trên lưng cá mập trước khi nó chạm thuyền.' + (best ? `\nKỷ lục của bạn: ${format(best)} điểm` : ''), button: 'Bắt đầu' });
}

function resetRun() {
    Object.assign(game, { cursor: 0, wave: 1, queue: 0, sharks: [], lives: 3, events: [], score: 0, combo: 0, correctChars: 0, misses: 0, kills: 0, elapsed: 0, target: null, harpoons: [], particles: [], popups: [], splashes: [] });
    input.value = '';
    renderTarget();
    renderHud();
}

function showNotice(message) {
    element('notice').textContent = message;
    element('notice').hidden = !message;
}

// Kỷ lục từng ngôn ngữ lưu trong trình duyệt của người chơi.
const bestKey = () => `camap-best-${game.lang}`;
function loadBest() {
    try { return Number(localStorage.getItem(bestKey())) || 0; } catch { return 0; }
}
function saveBest(score) {
    try { localStorage.setItem(bestKey(), String(score)); } catch {}
}

function startGame() {
    showNotice('');
    resetRun();
    const request = ++game.request;
    game.plan = buildPlan(WORDS[game.lang]);
    countdown(request, 2700);
}

// Đếm ngược 3-2-1 rồi thả đợt 1.
function countdown(request, delay) {
    overlay.hidden = true;
    game.status = 'countdown';
    input.focus({ preventScroll: true });
    for (const [index, text] of ['3', '2', '1'].entries()) {
        const at = delay - (3 - index) * 900;
        if (at < 0) continue;
        setTimeout(() => { if (request === game.request && game.status === 'countdown') { showBanner(text, 900); sounds.key(); } }, at);
    }
    setTimeout(() => {
        if (request !== game.request || game.status !== 'countdown') return;
        showBanner('Đợt 1', 1400);
        sounds.wave();
        beginWave(1);
    }, Math.max(0, delay));
}

function endGame(cleared, resigned = false) {
    if (game.status === 'over') return;
    game.status = 'over';
    clearTarget();
    input.value = '';
    const result = scoreEvents(game.plan, game.events) ?? { score: game.score, kills: game.kills, wave: game.wave, accuracy: 0 };
    const seconds = Math.max(1, Math.ceil(game.elapsed));
    showStats({ ...result, wave: Math.max(result.wave, game.wave), wpm: wordsPerMinute(result.correctChars ?? game.correctChars, seconds) });
    showOverlay({ title: resigned ? 'Bạn đã nhận thua' : cleared ? 'Bạn đã dọn sạch biển!' : 'Cá mập đã lật thuyền!', button: 'Chơi lại', stats: true });
    const status = element('saveStatus');
    status.className = 'cm-save';
    status.textContent = '';
    const best = loadBest();
    const wpm = wordsPerMinute(result.correctChars ?? game.correctChars, seconds);
    if (result.score > best) saveBest(result.score);
    if (result.score > best && best > 0) {
        status.textContent = `Kỷ lục mới: ${format(result.score)} điểm!`;
        status.classList.add('is-saved');
    } else if (best) {
        status.textContent = `Kỷ lục của bạn: ${format(best)} điểm`;
    }
    try {
        window.parent?.postMessage({ type: 'camap:gameover', lang: game.lang, score: result.score, wave: Math.max(result.wave, game.wave), kills: result.kills, wpm, accuracy: result.accuracy }, '*');
    } catch {}
}

function showStats(result) {
    element('statScore').textContent = format(result.score);
    element('statWave').textContent = format(result.wave);
    element('statKills').textContent = format(result.kills);
    element('statWpm').textContent = format(result.wpm);
    element('statAccuracy').textContent = `${Number(result.accuracy || 0).toLocaleString('vi-VN')}%`;
}

// ---------- Sự kiện ----------
function select(buttons, chosen) {
    for (const button of buttons) {
        button.classList.toggle('selected', button === chosen);
        button.setAttribute('aria-pressed', String(button === chosen));
    }
}

function abandonRun() {
    game.request += 1;
    resetRun();
    showMenu();
}

const langButtons = document.querySelectorAll('button[data-game-lang]');
function setLang(lang) {
    if (game.lang === lang) return;
    game.lang = lang;
    select(langButtons, [...langButtons].find(button => button.dataset.gameLang === lang));
}

for (const button of langButtons) {
    button.addEventListener('click', () => {
        if (game.lang === button.dataset.gameLang || ['countdown', 'playing', 'break'].includes(game.status)) return;
        setLang(button.dataset.gameLang);
        abandonRun();
    });
}

element('startButton').addEventListener('click', startGame);
const imeButton = element('imeButton');
function renderIme() {
    imeButton.textContent = builtinTelex ? 'V' : 'E';
    imeButton.classList.toggle('is-vi', builtinTelex);
    imeButton.setAttribute('aria-pressed', String(builtinTelex));
    imeButton.title = builtinTelex
        ? 'V: game tự gõ Telex (cas → cá). Hãy tắt Unikey/bộ gõ của máy. Bấm để chuyển sang E.'
        : 'E: game không tự chuyển dấu. Muốn gõ tiếng Việt hãy bật Unikey/bộ gõ của máy. Bấm để chuyển sang V.';
    imeButton.setAttribute('aria-label', imeButton.title);
}
imeButton.addEventListener('click', () => {
    builtinTelex = !builtinTelex;
    try { localStorage.setItem('camap-ime', builtinTelex ? 'V' : 'E'); } catch {}
    renderIme();
    input.value = '';
    showNotice(builtinTelex ? 'Kiểu gõ V: game tự chuyển Telex — hãy tắt Unikey của máy.' : 'Kiểu gõ E: game không tự chuyển dấu — gõ tiếng Việt bằng Unikey của máy.');
    input.focus({ preventScroll: true });
});
renderIme();

element('soundButton').addEventListener('click', event => {
    soundOn = !soundOn;
    event.currentTarget.title = soundOn ? 'Tắt tiếng' : 'Bật tiếng';
    event.currentTarget.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) {
        audio ??= new AudioContext();
        audio.resume();
    }
});

input.addEventListener('compositionstart', () => {
    game.composing = true;
    game.dropComposition = false; // phiên ghép mới: không bỏ chữ của từ tiếp theo
});
input.addEventListener('compositionend', event => {
    game.composing = false;
    if (game.dropComposition) {
        // Từ đã được chấm lúc đang ghép: chỉ bỏ đúng phần chữ bộ gõ chốt lại, giữ phím người chơi vừa gõ tiếp.
        game.dropComposition = false;
        const stale = event.data || '';
        setTimeout(() => {
            input.value = stale && input.value.startsWith(stale) ? input.value.slice(stale.length) : input.value === stale ? '' : input.value;
            if (input.value) processInput();
        });
        return;
    }
    setTimeout(processInput);
});
input.addEventListener('input', event => {
    if (event.isComposing || game.composing) previewComposition();
    else processInput();
});
input.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        event.preventDefault();
        if (!overlay.hidden && (game.status === 'menu' || game.status === 'over')) overlay.hidden = true;
        input.value = '';
        clearTarget();
    } else if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        if (overlay.hidden) {
            input.value += ' ';
            processInput();
        } else {
            element('startButton').click();
        }
    }
});
// ---------- Nhận thua: bấm hai lần (lần đầu hỏi lại) để không lỡ tay bỏ ván ----------
const resignButton = element('resignButton');
let resignTimer = null;
function canResign() {
    return ['countdown', 'playing', 'break'].includes(game.status);
}
function resetResign() {
    clearTimeout(resignTimer);
    resignButton.classList.remove('is-confirm');
    resignButton.textContent = 'Nhận thua';
}
function renderResign() {
    const hidden = !canResign();
    if (resignButton.hidden === hidden) return;
    resignButton.hidden = hidden;
    if (hidden) resetResign();
}
resignButton.addEventListener('click', () => {
    if (!canResign()) return;
    if (!resignButton.classList.contains('is-confirm')) {
        resignButton.classList.add('is-confirm');
        resignButton.textContent = 'Chắc chắn?';
        resignTimer = setTimeout(resetResign, 3000);
        input.focus({ preventScroll: true });
        return;
    }
    resetResign();
    game.request += 1; // huỷ đếm ngược còn treo
    endGame(false, true);
});

// ---------- Toàn màn hình: dùng Fullscreen API, máy không hỗ trợ (iPhone) thì phủ kín bằng CSS ----------
const fullButton = element('fullButton');
const nativeFull = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
function setFull(on) {
    playArea.classList.toggle('is-full', on);
    document.body.classList.toggle('cm-full-open', on);
    fullButton.setAttribute('aria-pressed', String(on));
    fullButton.title = on ? 'Thoát toàn màn hình' : 'Toàn màn hình';
    fullButton.setAttribute('aria-label', fullButton.title);
    resize();
}
fullButton.addEventListener('click', async () => {
    const on = !playArea.classList.contains('is-full');
    if (on) {
        const request = playArea.requestFullscreen ?? playArea.webkitRequestFullscreen;
        try { if (request) await request.call(playArea); } catch {}
    } else if (nativeFull()) {
        try { await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document); } catch {}
    }
    setFull(on);
    input.focus({ preventScroll: true });
});
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
    // Thoát bằng Esc/cử chỉ của trình duyệt thì bỏ luôn chế độ phủ kín.
    document.addEventListener(type, () => { if (!nativeFull() && playArea.classList.contains('is-full')) setFull(false); });
}

for (const type of ['paste', 'drop']) input.addEventListener(type, event => event.preventDefault());
// Nút × (hoặc Esc) đóng bảng thông báo để xem mặt biển; bấm vào biển khi chưa chơi thì bảng hiện lại.
element('overlayClose').addEventListener('click', () => {
    overlay.hidden = true;
    input.focus({ preventScroll: true });
});
stage.addEventListener('click', event => {
    if (event.target !== canvas) return;
    if (overlay.hidden && (game.status === 'menu' || game.status === 'over')) overlay.hidden = false;
    else input.focus({ preventScroll: true });
});
new ResizeObserver(resize).observe(stage);

if (params.get('lang') === 'en') setLang('en');
resize();
showMenu();
renderHud();
requestAnimationFrame(frame);
document.fonts?.load(`600 15px ${FONT}`);
