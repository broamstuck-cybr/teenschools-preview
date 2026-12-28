import { createApi, selectButton, setupFullscreen, setupConfirmButton, createSound, formatNumber as format } from './brain-arcade.mjs';
import { createArcadeLeaderboard } from './arcade-leaderboard.mjs';

const BOSS = 10;
const BASE_REASONS = { resign: 'nhận thua', timeout: 'hết giờ', abandon: 'bỏ ván' };

export function createBoardGame(R) {
    const config = JSON.parse(document.getElementById('gameConfig').textContent);
    const $ = id => document.getElementById(id);
    const api = createApi(config.csrf);
    const sound = createSound(`${config.game}.sound`, true);
    const canvas = $('board');
    const ctx = canvas.getContext('2d');
    const REASONS = { ...BASE_REASONS, ...(R.reasons || {}) };
    const coarse = () => window.matchMedia('(pointer: coarse)').matches;

    const state = {
        mode: 'ranked', game: null, busy: false, hover: -1, armed: -1, select: -1, pointer: 'mouse',
        receivedAt: 0, poll: null, botRetry: null, shownResult: '', ladder: null, menuNote: '',
        unlocked: 1, confirmLevel: 0, confirmTimer: null, endAt: 0, view: null,
    };

    const art = {};
    for (const [key, src] of Object.entries(config.art)) {
        const image = new Image();
        image.src = src;
        image.addEventListener('load', () => draw());
        art[key] = image;
    }

    const cssUrl = src => `url("${src}")`;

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

    const menuOpen = () => !$('botMenu').hidden;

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
            const text = `Bấm lần nữa vào ${config.bots[state.confirmLevel]} để bắt đầu lượt mới từ cấp ${state.confirmLevel}. Lượt đang leo (${format(l?.score || 0)} điểm, đã lưu) sẽ kết thúc.`;
            $('menuText').textContent = text;
            $('ladderText').textContent = text;
            return;
        }
        const pick = unlocked > 1 ? ` Đã mở khoá tới cấp ${unlocked}: bấm vào đối thủ để bắt đầu từ cấp đó.` : '';
        $('ladderText').textContent = active
            ? (l.wins ? `Lượt này đã thắng ${format(l.wins)} trận${l.bossWins ? `, có ${format(l.bossWins)} lần hạ Trùm cuối` : ''}. Thua 1 ván là lượt leo kết thúc.` : `Đối thủ đang chờ: ${config.bots[go]}.`) + pick
            : (l ? `Lượt trước dừng ở cấp ${l.level} với ${format(l.score)} điểm.` : `Bắt đầu từ ${config.bots[1]} (cấp 1).`) + pick;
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

    function boxOf(side) {
        const left = state.game?.me || 1;
        return $(side === left ? 'player1' : 'player2');
    }

    function hintText() {
        const g = state.game;
        if (g.status !== 'playing') return 'Ván đã kết thúc.';
        if (g.turn === g.me) return `Lượt bạn (${R.sideName(g.me)}): ${R.idleHint(view(), coarse())}`;
        return g.players[g.turn]?.bot ? `${g.players[g.turn].name} đang nghĩ…` : 'Chờ đối thủ đi…';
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
                setFace(face, 'hs', (side === (g.me || 1) ? 3 : 0) + (won ? 1 : lost ? 2 : 0));
                face.classList.remove('is-bot');
            }
            box.querySelector('.cr-name').textContent = p ? (p.bot ? p.name : (p.id === config.userId && !config.guest ? 'Bạn' : p.name)) : '…';
            box.querySelector('.cr-tag').textContent = `${R.sideName(side)}${side === 1 ? ' (đi trước)' : ''}${p?.bot ? ` · cấp ${p.bot}` : ''}${side === g.me ? ' · bạn' : ''}`;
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
        if (g.status === 'done') turnText.textContent = g.winner === 0 ? 'Hòa' : `${R.sideName(g.winner)} thắng`;
        else if (g.turn === g.me) turnText.textContent = 'Lượt bạn';
        else turnText.textContent = g.players[g.turn]?.bot ? 'Máy đang nghĩ…' : 'Lượt đối thủ';
        $('resignButton').hidden = g.status !== 'playing';
        for (const el of document.querySelectorAll('[data-game-control]')) el.hidden = g.status !== 'playing';
        if (state.select < 0 && state.armed < 0) $('hint').textContent = hintText();
    }

    function view() {
        const g = state.game;
        return {
            game: g, me: g?.me || 1, myTurn: myTurn(), hover: state.hover, armed: state.armed, select: state.select,
            endAt: state.endAt, art, w: canvas.width, h: canvas.height, coarse: coarse(), pointer: state.pointer,
        };
    }

    function resize() {
        const stage = $('stage');
        const header = document.querySelector('.site-header')?.offsetHeight || 0;
        const players = document.querySelector('.cr-players')?.offsetHeight || 0;
        const controls = document.querySelector('#gameView .ba-controls')?.offsetHeight || 0;
        const full = $('playArea').classList.contains('is-full');
        const room = Math.max(260, window.innerHeight - (full ? 0 : header) - players - controls - (full ? 40 : 56));
        const aspect = R.aspect || 1;
        const fitW = Math.floor(Math.min(stage.clientWidth || 600, room * aspect, 900));
        const minW = coarse() ? (R.minTouch || 320) : (R.minMouse || 300);
        const w = Math.max(fitW, minW);
        const h = Math.round(w / aspect);
        stage.style.maxHeight = h > room ? `${room + 12}px` : '';
        stage.classList.toggle('is-scroll', w > fitW);
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
        }
        draw();
    }

    function draw() {
        if (!canvas.width) return;
        R.draw(ctx, view());
    }

    let animTimer = null;
    function animateEnd() {
        clearInterval(animTimer);
        animTimer = setInterval(() => {
            draw();
            if (!state.game || state.game.status !== 'done' || performance.now() - state.endAt > 1500) clearInterval(animTimer);
        }, 40);
    }

    function hitAt(event) {
        const rect = canvas.getBoundingClientRect();
        const scale = canvas.width / rect.width;
        return R.hit((event.clientX - rect.left) * scale, (event.clientY - rect.top) * scale, view());
    }

    canvas.addEventListener('pointerdown', event => { state.pointer = event.pointerType || 'mouse'; });
    canvas.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        state.pointer = 'mouse';
        const t = hitAt(event);
        const ok = t >= 0 && myTurn() && R.canAim(t, view());
        canvas.style.cursor = t >= 0 && myTurn() && !ok ? 'not-allowed' : 'pointer';
        if (t !== state.hover) {
            state.hover = t;
            draw();
        }
    });
    canvas.addEventListener('pointerleave', () => {
        if (state.pointer !== 'mouse') return;
        state.hover = -1;
        draw();
    });
    canvas.addEventListener('click', event => {
        if (!event.isTrusted || !myTurn()) return;
        const t = hitAt(event);
        if (t < 0) return;
        const res = R.click(t, view());
        if (!res) return;
        if (res.play !== undefined) {
            state.select = -1;
            state.armed = -1;
            play(res.play);
            return;
        }
        if (res.select !== undefined) {
            state.select = res.select;
            state.armed = -1;
            sound.tone(880, 40, 'sine', 0.04);
            $('hint').textContent = res.hint || hintText();
            draw();
            return;
        }
        if (res.arm !== undefined) {
            state.armed = res.arm;
            state.hover = res.arm;
            sound.tone(880, 40, 'sine', 0.04);
            $('hint').textContent = res.hint || hintText();
            draw();
        }
    });

    function applyGame(game, extra = {}) {
        if (extra.ladder !== undefined) state.ladder = extra.ladder;
        if (extra.unlocked) state.unlocked = extra.unlocked;
        if (extra.result?.ladder) state.ladder = extra.result.ladder;
        renderLadder();
        const prevCount = state.game && game && state.game.id === game.id ? state.game.moves.length : 0;
        if (!game || !state.game || game.id !== state.game.id || game.moves.length !== state.game.moves.length) {
            state.armed = -1;
            state.select = -1;
            if (state.pointer !== 'mouse') state.hover = -1;
        }
        state.game = game;
        state.receivedAt = performance.now();
        if (game && game.moves.length > prevCount) sound.tone(game.moves.length % 2 === 1 ? 660 : 520, 90, 'triangle', 0.07);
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
    }

    function syncPolling() {
        const g = state.game;
        const need = g && g.mode === 'solo' && (g.status === 'waiting' || g.status === 'playing');
        if (need && !state.poll) state.poll = setInterval(refreshState, 900);
        else if (!need && state.poll) {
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

    async function play(move) {
        const g = state.game;
        if (!g || !myTurn()) return;
        state.busy = true;
        state.hover = -1;
        state.armed = -1;
        state.select = -1;
        g.moves = [...g.moves, move];
        g.turn = 3 - g.turn;
        sound.tone(g.me === 1 ? 660 : 520, 90, 'triangle', 0.07);
        renderPlayers();
        draw();
        try {
            const result = await api('move', { id: g.id, move: String(move) });
            state.busy = false;
            applyGame(result.game, result);
        } catch (error) {
            state.busy = false;
            showNotice(error.message);
            g.moves = g.moves.slice(0, -1);
            g.turn = 3 - g.turn;
            await refreshState();
            render();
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
        const drawn = g.winner === 0;
        const reason = REASONS[g.reason] || '';
        const opponent = g.players[3 - me];
        const detail = R.resultDetail ? R.resultDetail(g) : '';
        $('resultTitle').textContent = drawn ? 'Hòa!' : won ? 'Bạn thắng!' : 'Thua rồi.';
        $('resultText').textContent = drawn ? `${reason || 'Hòa cờ'}${detail ? ' · ' + detail : ''}.`
            : won ? `${BASE_REASONS[g.reason] ? `${opponent?.name || 'Đối thủ'} ${reason}` : reason}${detail ? ' · ' + detail : ''}.`
                : `${opponent?.name || 'Đối thủ'} thắng: ${reason}${detail ? ' · ' + detail : ''}.`;
        const artEl = $('resultArt');
        artEl.className = 'cr-result-art';
        if (won) artEl.classList.add('is-cup');
        else if (!drawn) artEl.classList.add('is-flag');
        artEl.style.backgroundImage = cssUrl(config.art.quan);
        const save = $('saveStatus');
        save.className = '';
        save.textContent = '';
        const l = result?.ladder || state.ladder;
        if (g.mode === 'bot') {
            if (result && won) {
                save.textContent = `+${format(result.gained)} điểm · lượt này ${format(result.score)}${config.guest ? ' (khách, không lưu)' : ` · tốt nhất ${format(result.best)}`}`;
                save.className = 'is-saved';
            } else if (result && !drawn) {
                save.textContent = `Lượt leo tháp dừng ở cấp ${g.level}: ${format(result.score)} điểm${config.guest ? ' (khách, không lưu)' : ` · tốt nhất ${format(result.best)}`}.`;
            } else if (drawn) {
                save.textContent = `Hòa thì đấu lại cấp ${g.level}.`;
            }
            if (result && !config.guest) ranking.afterSave(`${config.game}-${g.id}-${result.score}`);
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
        state.endAt = performance.now();
        showResultBar(true);
        animateEnd();
        if (won) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sound.tone(f, 180, 'triangle', 0.08), i * 130));
        else if (!drawn) [392, 330, 262].forEach((f, i) => setTimeout(() => sound.tone(f, 220, 'sine', 0.07), i * 170));
        loadStats();
    }

    function showResultBar(on) {
        $('resultBar').hidden = !on;
        $('hint').hidden = on;
    }

    for (const c of R.controls || []) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tg-chip cr-extra';
        button.textContent = c.label;
        button.dataset.gameControl = '1';
        button.addEventListener('click', () => { if (myTurn()) c.onClick({ play, view, confirm: button }); });
        $('resignButton').before(button);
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
            const result = await fetch('api.php?action=state', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.json());
            if (result.ok && 'ladder' in result) { state.ladder = result.ladder; state.unlocked = result.unlocked || 1; renderLadder(); }
            if (result.ok && result.game && result.game.status !== 'done') {
                state.mode = result.game.mode === 'bot' ? 'ranked' : 'solo';
                selectButton(document.querySelectorAll('[data-mode]'), document.querySelector(`[data-mode="${state.mode}"]`));
                applyGame(result.game, result);
            }
        } catch {}
    })();

    return { redraw: draw, state };
}
