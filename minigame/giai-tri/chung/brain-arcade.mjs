import { createArcadeLeaderboard } from './arcade-leaderboard.mjs';
import { createInputGuard } from './input-guard.mjs';

const CHECKPOINT_MS = 5000;
import { createTypingRoom } from './typing-room.mjs';

export const formatNumber = value => Number(value || 0).toLocaleString('vi-VN');

export function createApi(csrf) {
    return async function api(action, body) {
        const options = { credentials: 'same-origin', cache: 'no-store' };
        if (body) {
            options.method = 'POST';
            options.headers = { 'X-CSRF-Token': csrf };
            options.body = new URLSearchParams(body);
        }
        const response = await fetch(`api.php?action=${action}`, options);
        const result = await response.json().catch(() => ({ ok: false }));
        if (!response.ok || !result.ok) throw new Error(result.message || 'Không kết nối được máy chủ. Hãy thử lại.');
        return result;
    };
}

export function selectButton(buttons, chosen) {
    for (const button of buttons) {
        button.classList.toggle('selected', button === chosen);
        button.setAttribute('aria-pressed', String(button === chosen));
    }
}

export function setupFullscreen(area, button, onChange = () => {}) {
    const nativeFull = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
    function set(on) {
        area.classList.toggle('is-full', on);
        document.body.classList.toggle('ba-full-open', on);
        button.setAttribute('aria-pressed', String(on));
        button.title = on ? 'Thoát toàn màn hình' : 'Toàn màn hình';
        button.setAttribute('aria-label', button.title);
        onChange(on);
    }
    button.addEventListener('click', async () => {
        const on = !area.classList.contains('is-full');
        if (on) {
            const request = area.requestFullscreen ?? area.webkitRequestFullscreen;
            try { if (request) await Promise.race([Promise.resolve(request.call(area)).catch(() => {}), new Promise((resolve) => setTimeout(resolve, 1500))]); } catch {}
        } else if (nativeFull()) {
            try { await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document); } catch {}
        }
        set(on);
    });
    for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
        document.addEventListener(type, () => { if (!nativeFull() && area.classList.contains('is-full')) set(false); });
    }
    return { set };
}

export function setupConfirmButton(button, onConfirm, { confirmText = 'Chắc chưa?' } = {}) {
    const label = button.textContent;
    let timer = null;
    function reset() {
        clearTimeout(timer);
        timer = null;
        button.classList.remove('is-confirm');
        button.textContent = label;
    }
    button.addEventListener('click', () => {
        if (timer) {
            reset();
            onConfirm();
            return;
        }
        button.classList.add('is-confirm');
        button.textContent = confirmText;
        timer = setTimeout(reset, 3000);
    });
    return { reset };
}

export function createSound(storageKey, defaultOn = false) {
    let on = defaultOn;
    let context = null;
    try {
        const saved = localStorage.getItem(storageKey);
        if (saved !== null) on = saved === '1';
    } catch {}
    function tone(frequency, ms, type = 'sine', volume = 0.08) {
        if (!on) return;
        try {
            context ??= new AudioContext();
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            oscillator.type = type;
            oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(volume, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + ms / 1000);
            oscillator.connect(gain).connect(context.destination);
            oscillator.start();
            oscillator.stop(context.currentTime + ms / 1000);
        } catch {}
    }
    return {
        get on() { return on; },
        toggle() {
            on = !on;
            try { localStorage.setItem(storageKey, on ? '1' : '0'); } catch {}
            return on;
        },
        tone,
    };
}

export const clock = ms => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export function createBrainGame({ config, soundKey, soundOn = false, intro, hooks, stats, rankDescribe, roomProgress, roomResult, countdownMs = 3000 }) {
    const element = id => document.getElementById(id);
    const api = createApi(config.csrf);
    const overlay = element('overlay');
    const banner = element('banner');
    const notice = element('notice');
    const startButton = element('startButton');
    const saveStatus = element('saveStatus');
    const resignButton = element('resignButton');
    const sound = createSound(soundKey, soundOn);
    const state = { mode: 'ranked', status: 'idle', runId: null, request: 0, t0: 0, limitMs: 0, endMs: 0, frame: 0, lastProgress: 0, horizon: Infinity };
    const inputGuard = createInputGuard(document);
    window.TTLeaveGuard?.busy(() => state.status === 'countdown' || state.status === 'running');
    let checkpointTimer = null;
    let syncing = null;
    let syncAgain = false;
    let lastNeed = 0;
    function stopCheckpoints() {
        clearInterval(checkpointTimer);
        checkpointTimer = null;
    }
    function sync() {
        const runId = state.runId;
        if (!runId || state.mode !== 'ranked' || !['countdown', 'running'].includes(state.status)) return Promise.resolve();
        if (syncing) {
            syncAgain = true;
            return syncing;
        }
        syncing = api('progress', { run: runId, events: JSON.stringify(hooks.events?.() || []) })
            .then(result => {
                if (state.runId !== runId || !result.plan || !['countdown', 'running'].includes(state.status)) return;
                state.horizon = result.horizon ?? Infinity;
                hooks.update?.(result.plan);
            })
            .catch(() => {})
            .finally(() => {
                syncing = null;
                if (syncAgain) {
                    syncAgain = false;
                    sync();
                }
            });
        return syncing;
    }
    function startCheckpoints(runId) {
        stopCheckpoints();
        inputGuard.reset();
        checkpointTimer = setInterval(() => {
            if (state.runId === runId) sync();
        }, CHECKPOINT_MS);
    }

    const ranking = createArcadeLeaderboard({
        root: element('topView'), userId: config.userId, describe: rankDescribe,
        ownText: own => own ? `Kỷ lục: ${formatNumber(own.score)} điểm` : 'Chơi một ván để có kỷ lục.',
    });
    const room = createTypingRoom({
        root: element('roomPanel'), csrf: config.csrf, getLang: () => 'vi', langName: () => '',
        describe: player => player.result?.invalid ? `Không hợp lệ · ${player.result.invalid}`
            : player.result ? roomResult(player.result)
            : player.progress ? roomProgress(player.progress) : 'Đang chơi…',
        onRound: startSoloRound,
        onState: soloState,
    });

    function showNotice(message) {
        notice.textContent = message;
        notice.hidden = !message;
    }

    function showBanner(text, pop = true) {
        banner.textContent = text;
        banner.hidden = !text;
        banner.classList.remove('is-show');
        if (text && pop) {
            void banner.offsetWidth;
            banner.classList.add('is-show');
        }
    }

    function showStats(result) {
        const list = element('overlayStats');
        list.replaceChildren(...stats(result).map(([label, value]) => {
            const item = document.createElement('div');
            const term = document.createElement('dt');
            const detail = document.createElement('dd');
            term.textContent = label;
            detail.textContent = value;
            item.append(term, detail);
            return item;
        }));
        list.hidden = false;
    }

    function showOverlay(title, text, result = null) {
        element('overlayTitle').textContent = title;
        element('overlayText').textContent = text;
        if (result) showStats(result);
        else element('overlayStats').hidden = true;
        startButton.textContent = result ? 'Chơi lại' : 'Bắt đầu';
        startButton.hidden = state.mode === 'solo';
        overlay.hidden = false;
    }

    function setSave(text, kind = '') {
        saveStatus.textContent = text;
        saveStatus.className = 'ba-save' + (kind ? ` is-${kind}` : '');
    }

    function stopLoop() {
        cancelAnimationFrame(state.frame);
        state.frame = 0;
    }

    function clearRound() {
        stopLoop();
        hooks.reset();
        resignButton.hidden = true;
        showBanner('', false);
        document.body.classList.remove('is-running');
    }

    function countdown() {
        state.frame = 0;
        if (state.status !== 'countdown') return;
        const now = performance.now() - state.t0;
        if (now < 0) {
            const count = String(Math.ceil(-now / 1000));
            if (banner.textContent !== count) showBanner(count);
            state.frame = requestAnimationFrame(countdown);
            return;
        }
        state.status = 'running';
        showBanner('Bắt đầu!');
        resignButton.hidden = false;
        hooks.run();
    }

    function begin(plan, t0, limitMs = 0, horizon = Infinity) {
        clearRound();
        state.t0 = t0;
        state.limitMs = limitMs;
        state.horizon = horizon;
        state.endMs = 0;
        state.lastProgress = 0;
        state.status = 'countdown';
        overlay.hidden = true;
        document.body.classList.add('is-running');
        hooks.begin(plan, limitMs);
        state.frame = requestAnimationFrame(countdown);
    }

    async function startRanked() {
        if (state.status === 'loading' || state.mode !== 'ranked') return;
        clearRound();
        showNotice('');
        state.status = 'loading';
        state.runId = null;
        startButton.disabled = true;
        setSave('Đang tải đề…');
        const request = ++state.request;
        try {
            const run = await api('start', {});
            if (request !== state.request || state.mode !== 'ranked') return;
            state.runId = run.run;
            setSave('');
            begin(run.plan, performance.now() + countdownMs, 0, run.horizon ?? Infinity);
            startCheckpoints(run.run);
        } catch (error) {
            if (request !== state.request) return;
            state.status = 'idle';
            setSave(error.message, 'failed');
        } finally {
            startButton.disabled = false;
        }
    }

    function end(endMs, body, local, title = 'Kết thúc') {
        if (state.status !== 'running' && state.status !== 'countdown') return;
        stopLoop();
        stopCheckpoints();
        state.status = 'done';
        state.endMs = Math.max(0, Math.round(endMs));
        document.body.classList.remove('is-running');
        resignButton.hidden = true;
        showBanner('', false);
        showOverlay(title, '', local);
        setSave('');
        if (state.mode === 'ranked') saveRanked(body, title);
        else {
            setSave('Đang chờ đối thủ…');
            room.finish(body);
        }
    }

    async function saveRanked(body, title) {
        setSave(config.guest ? 'Đang chấm điểm…' : 'Đang lưu kết quả…');
        try {
            const saved = await api('finish', { run: state.runId, ...body, input: inputGuard.snapshot() });
            showOverlay(title, '', saved.result);
            if (saved.guest) {
                setSave('Chơi thử nên điểm chưa được lưu. Đăng ký hoặc vào bằng Gmail để lưu điểm.', 'failed');
                return;
            }
            setSave(saved.penaltyMessage ? saved.penaltyMessage : saved.best === 0 ? 'Ván 0 điểm nên chưa tính kỷ lục'
                : saved.result.score >= saved.best ? `Kỷ lục mới: ${formatNumber(saved.best)} điểm` : `Đã lưu · Kỷ lục: ${formatNumber(saved.best)} điểm`, 'saved');
            ranking.afterSave(saved.run);
        } catch (error) {
            setSave(error.message, 'failed');
        }
    }

    function showIntro() {
        clearRound();
        state.status = state.mode === 'solo' ? 'lobby' : 'idle';
        showOverlay(state.mode === 'solo' ? 'Solo 1-1' : 'Sẵn sàng?', state.mode === 'solo' ? intro.solo : intro.ranked);
        setSave('');
        hooks.render?.();
    }

    function startSoloRound(roomState) {
        if (state.mode !== 'solo') return;
        const mine = roomState.players.find(player => player.id === roomState.you)?.result;
        if (mine) {
            clearRound();
            state.status = 'done';
            showOverlay('Kết thúc', '', mine.invalid ? null : mine);
            soloState(roomState);
            return;
        }
        begin(roomState.content, performance.now() + (roomState.startIn ?? 0), roomState.seconds * 1000);
    }

    function soloState(roomState) {
        if (state.mode !== 'solo') return;
        if (state.status === 'lobby' && roomState?.seconds && state.limitMs !== roomState.seconds * 1000) {
            state.limitMs = roomState.seconds * 1000;
            hooks.render?.();
        }
        if (roomState?.status !== 'playing' && (state.status === 'running' || state.status === 'countdown')) {
            showIntro();
            return;
        }
        const mine = roomState?.players.find(player => player.id === roomState.you)?.result;
        if (state.status === 'done' && mine) {
            if (!mine.invalid) showStats(mine);
            const verdict = roomState.status !== 'finished' ? 'Đang chờ đối thủ…'
                : roomState.winner === roomState.you ? 'Bạn thắng!' : roomState.winner === 0 ? 'Hòa!' : 'Bạn thua.';
            setSave(mine.invalid ? `${mine.invalid} ${verdict}` : verdict,
                roomState.status === 'finished' && roomState.winner === roomState.you ? 'saved' : mine.invalid ? 'failed' : '');
        }
    }

    function tick() {
        if (state.mode === 'solo' && state.status === 'running' && performance.now() - state.lastProgress > 1000) {
            state.lastProgress = performance.now();
            room.progress(hooks.progress());
        }
    }

    const modeButtons = document.querySelectorAll('button[data-mode]');
    for (const button of modeButtons) {
        button.addEventListener('click', () => {
            if (state.mode === button.dataset.mode) return;
            state.request += 1;
            state.mode = button.dataset.mode;
            state.limitMs = 0;
            selectButton(modeButtons, button);
            document.body.classList.toggle('is-solo', state.mode === 'solo');
            ranking.setVisible(state.mode !== 'solo');
            if (state.mode === 'solo') room.open();
            else room.close();
            showIntro();
        });
    }
    startButton.addEventListener('click', startRanked);
    setupConfirmButton(resignButton, () => { if (state.status === 'running') hooks.resign(); });
    const soundButton = element('soundButton');
    const renderSound = () => {
        soundButton.textContent = sound.on ? 'Tắt tiếng' : 'Bật tiếng';
        soundButton.setAttribute('aria-pressed', String(sound.on));
    };
    soundButton.addEventListener('click', () => { sound.toggle(); renderSound(); hooks.sound?.(sound.on); });
    renderSound();
    setupFullscreen(element('playArea'), element('fullButton'), () => requestAnimationFrame(() => hooks.relayout?.()));
    window.addEventListener('resize', () => hooks.relayout?.());

    const ctl = {
        state, sound, end, tick, startRanked, sync,
        now: () => performance.now() - state.t0,
        get horizon() { return state.horizon; },
        need(now) {
            if (now < state.horizon - 3000 || performance.now() - lastNeed < 1000) return;
            lastNeed = performance.now();
            sync();
        },
        get running() { return state.status === 'running'; },
        banner: showBanner,
        hurt() {
            const stage = element('stage');
            stage.classList.remove('is-hurt');
            void stage.offsetWidth;
            stage.classList.add('is-hurt');
        },
        init() {
            ranking.setVisible(true);
            showIntro();
            if (new URLSearchParams(location.search).has('room')) document.querySelector('button[data-mode="solo"]').click();
        },
    };
    return ctl;
}
