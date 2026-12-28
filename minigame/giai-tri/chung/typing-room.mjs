export function createTypingRoom({ root, csrf, getLang, describe, onRound, onState, langName = lang => lang }) {
    const find = name => root.querySelector(`[data-room-${name}]`);
    const lobby = find('lobby');
    const active = find('active');
    const codeInput = find('code');
    const players = find('players');
    const status = find('status');
    const readyButton = find('ready');
    const duration = find('duration');
    let state = null;
    let timer = null;
    let open = false;
    let round = 0;
    let busy = false;
    let lastPoll = 0;
    let flash = '';
    let flashUntil = 0;

    function say(message, ms = 6000) {
        flash = message;
        flashUntil = Date.now() + ms;
        status.textContent = message;
        status.className = 'tg-room-status';
    }

    async function call(action, body) {
        const options = { credentials: 'same-origin', cache: 'no-store' };
        if (body) {
            options.method = 'POST';
            options.headers = { 'X-CSRF-Token': csrf };
            options.body = new URLSearchParams(body);
        }
        const response = await fetch(`api.php?action=${action}`, options);
        const result = await response.json().catch(() => ({ ok: false }));
        if (!response.ok || !result.ok) throw new Error(result.message || 'Không kết nối được máy chủ.');
        return result.room;
    }

    function render() {
        lobby.hidden = Boolean(state);
        active.hidden = !state;
        if (!state) {
            players.replaceChildren();
            return;
        }
        find('label').textContent = [state.code, langName(state.lang)].filter(Boolean).join(' · ');
        const me = state.players.find(player => player.id === state.you);
        if (duration) {
            duration.hidden = !state.seconds;
            const owner = me?.seat === 1 && state.status !== 'playing';
            for (const button of duration.querySelectorAll('[data-seconds]')) {
                const chosen = Number(button.dataset.seconds) === state.seconds;
                button.classList.toggle('selected', chosen);
                button.setAttribute('aria-pressed', String(chosen));
                button.disabled = !owner;
                button.title = owner ? '' : 'Chỉ chủ phòng được chọn thời gian';
            }
        }
        readyButton.hidden = state.status === 'playing' || state.players.length < 2;
        readyButton.textContent = me?.ready ? 'Huỷ sẵn sàng' : state.status === 'finished' ? 'Đấu lại' : 'Sẵn sàng';
        players.replaceChildren(...state.players.map(player => {
            const row = document.createElement('div');
            row.className = 'tg-room-player' + (player.id === state.you ? ' is-you' : '') + (state.winner === player.id ? ' is-winner' : '');
            const name = document.createElement('strong');
            name.textContent = (player.id === state.you ? `${player.name} (bạn)` : player.name) + (player.seat === 1 ? ' · chủ phòng' : '');
            const detail = document.createElement('span');
            detail.textContent = !player.online ? 'Mất kết nối' : state.status === 'waiting' || (state.status === 'finished' && !player.result) ? (player.ready ? 'Sẵn sàng' : 'Chưa sẵn sàng') : describe(player);
            if (state.status === 'finished' && player.result && player.ready) detail.textContent += ' · Sẵn sàng';
            row.append(name, detail);
            return row;
        }));
        let message = '';
        if (state.players.length < 2) message = 'Gửi mã phòng hoặc lời mời cho bạn bè.';
        else if (state.status === 'waiting') message = 'Cả hai bấm Sẵn sàng để bắt đầu.';
        else if (state.status === 'finished') message = state.winner === state.you ? 'Bạn thắng!' : state.winner === 0 ? 'Hòa!' : state.winner ? 'Bạn thua.' : '';
        if (Date.now() < flashUntil) return;
        status.textContent = message;
        status.className = 'tg-room-status' + (state.status === 'finished' && state.winner === state.you ? ' is-win' : '');
    }

    async function apply(next) {
        const previous = state;
        state = next;
        if (state && state.status === 'playing' && state.round !== round) {
            round = state.round;
            const full = state.content ? state : await call('room-state&content=1');
            if (full) {
                state = full;
                onRound(full);
            }
        }
        render();
        if (previous?.status === 'playing' && state && state.status === 'waiting' && state.players.length < 2) {
            say('Đối thủ đã rời phòng.');
        }
        onState(state);
    }

    async function poll() {
        if (!open || busy || (document.hidden && Date.now() - lastPoll < 10000)) return;
        busy = true;
        lastPoll = Date.now();
        try {
            await apply(await call('room-state'));
        } catch (error) {
            say(error.message);
        } finally {
            busy = false;
        }
    }

    async function act(action, body, retries = 0) {
        busy = true;
        try {
            await apply(await call(action, body));
            return true;
        } catch (error) {
            if (retries > 0 && error instanceof TypeError) {
                busy = false;
                await new Promise(resolve => setTimeout(resolve, 1500));
                return act(action, body, retries - 1);
            }
            say(error.message);
            return false;
        } finally {
            busy = false;
        }
    }

    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    find('create').addEventListener('click', () => act('room-create', { lang: getLang() }));
    find('join').addEventListener('click', () => act('room-join', { code: codeInput.value }));
    codeInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') act('room-join', { code: codeInput.value });
    });
    readyButton.addEventListener('click', () => act('room-ready', {}));
    duration?.addEventListener('click', event => {
        const button = event.target.closest('[data-seconds]');
        if (button && !button.disabled && Number(button.dataset.seconds) !== state?.seconds) act('room-duration', { seconds: button.dataset.seconds });
    });
    find('leave').addEventListener('click', () => act('room-leave', {}));
    find('copy').addEventListener('click', async () => {
        const link = `${location.origin}${location.pathname}?room=${state?.code ?? ''}`;
        try {
            await navigator.clipboard.writeText(link);
            say('Đã sao chép lời mời.', 3000);
        } catch {
            say(link, 15000);
        }
    });

    return {
        get state() { return state; },
        async open() {
            if (open) return;
            open = true;
            root.hidden = false;
            const invite = new URLSearchParams(location.search).get('room');
            if (invite) {
                history.replaceState(null, '', location.pathname);
                await act('room-join', { code: invite });
            } else {
                await poll();
            }
            timer = setInterval(poll, 1000);
        },
        close() {
            open = false;
            root.hidden = true;
            clearInterval(timer);
        },
        progress(values) {
            if (state?.status !== 'playing') return Promise.resolve();
            return call('room-progress', { progress: JSON.stringify(values) }).then(next => { if (next) { state = next; render(); onState(state); } }).catch(() => {});
        },
        finish(body) {
            return act('room-finish', body, 3);
        },
        setLang(lang) {
            return act('room-lang', { lang });
        },
    };
}
