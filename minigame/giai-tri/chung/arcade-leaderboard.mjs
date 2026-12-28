export function createArcadeLeaderboard({ root, userId, query = '', describe = null, ownText = null, document = globalThis.document, fetcher = globalThis.fetch, timers = globalThis }) {
    const body = root.querySelector('[data-ranking-body]');
    const ownRank = root.querySelector('[data-ranking-own]');
    const status = root.querySelector('[data-ranking-status]');
    const refreshButton = root.querySelector('[data-ranking-refresh]');
    let visible = false;
    let disposed = false;
    let interval = null;
    let pending = null;
    let signature = '';
    let savedRun = null;
    const format = value => Number(value || 0).toLocaleString('vi-VN');

    function render(result) {
        const nextSignature = JSON.stringify([result.entries, result.own]);
        if (signature === nextSignature) return;
        const rows = result.entries.map(entry => {
            const row = document.createElement('tr');
            const position = Number(entry.position);
            row.className = 'arcade-ranking-row';
            if (position <= 3) row.classList.add(`podium-${position}`);
            if (Number(entry.id) === Number(userId)) row.classList.add('is-own');
            row.title = describe ? describe(entry) : `Màn ${format(entry.level)}${entry.lines != null ? ` · ${format(entry.lines)} hàng` : ''}${entry.duration != null ? ` · ${format(Math.floor(entry.duration / 60))} phút` : ''}`;
            const rank = document.createElement('td');
            rank.className = 'arcade-ranking-position';
            rank.textContent = String(position).padStart(2, '0');
            const person = document.createElement('td');
            const player = document.createElement('div');
            player.className = 'arcade-ranking-player';
            const avatar = document.createElement('span');
            avatar.className = 'arcade-ranking-avatar';
            avatar.textContent = (Array.from(String(entry.name || '?').trim().normalize('NFC'))[0] || '?').toLocaleUpperCase('vi');
            const image = document.createElement('img');
            image.alt = '';
            image.loading = 'lazy';
            image.hidden = true;
            image.addEventListener('load', () => { image.hidden = false; }, { once: true });
            image.addEventListener('error', () => { image.hidden = true; });
            image.src = entry.avatar || 'data:,';
            avatar.append(image);
            const name = document.createElement('span');
            name.className = 'arcade-ranking-name';
            const penalty = Number(entry.penalty || 0);
            if (penalty === 1 || penalty === 2) {
                const mark = document.createElement(penalty === 1 ? 'del' : 'ins');
                mark.className = 'arcade-ranking-cheat';
                mark.textContent = String(entry.name || 'Người chơi');
                name.append(mark);
                name.title = `${mark.textContent} · ${penalty === 1 ? 'Đang bị phạt vì gian lận' : 'Tài khoản từng gian lận'}`;
            } else {
                name.textContent = String(entry.name || 'Người chơi');
                name.title = name.textContent;
            }
            player.append(avatar, name);
            person.append(player);
            const score = document.createElement('td');
            score.className = 'arcade-ranking-score';
            score.textContent = format(entry.score);
            row.append(rank, person, score);
            return row;
        });
        if (!rows.length) {
            const row = document.createElement('tr');
            const empty = document.createElement('td');
            empty.colSpan = 3;
            empty.className = 'arcade-ranking-empty';
            empty.textContent = 'Chưa có kỷ lục nào. Chơi một ván để ghi kỷ lục đầu tiên!';
            row.append(empty);
            rows.push(row);
        }
        const scroll = root.querySelector('[data-ranking-scroll]');
        const scrollTop = scroll.scrollTop;
        body.replaceChildren(...rows);
        scroll.scrollTop = scrollTop;
        ownRank.textContent = ownText ? ownText(result.own) : result.own ? `Bạn: #${result.own.position} · ${format(result.own.score)} điểm` : 'Chọn Cày top để ghi tên lên bảng!';
        signature = nextSignature;
    }

    function refresh() {
        if (disposed || !visible || document.hidden) return Promise.resolve();
        if (pending) return pending.promise;
        const request = { controller: new AbortController() };
        pending = request;
        root.setAttribute('aria-busy', 'true');
        status.textContent = signature ? 'Đang cập nhật…' : 'Đang đọc kỷ lục…';
        refreshButton.disabled = true;
        const timeout = timers.setTimeout(() => request.controller.abort(), 10000);
        request.promise = (async () => {
            try {
                const response = await fetcher(`api.php?action=leaderboard${query ? `&${query}` : ''}`, { credentials: 'same-origin', cache: 'no-store', signal: request.controller.signal });
                const result = await response.json();
                if (pending !== request || disposed) return;
                if (!response.ok || !result.ok || !Array.isArray(result.entries)) throw new Error(result.message || 'Không đọc được kỷ lục.');
                render(result);
                status.textContent = 'Lưu trên máy này';
            } catch (error) {
                if (pending === request && !disposed) {
                    status.textContent = error.name === 'AbortError' ? 'Kết nối chậm. Bấm ↻ để thử lại.' : 'Chưa cập nhật được. Bấm ↻ để thử lại.';
                }
            } finally {
                timers.clearTimeout(timeout);
                if (pending === request) {
                    pending = null;
                    refreshButton.disabled = false;
                    root.setAttribute('aria-busy', 'false');
                }
            }
        })();
        return request.promise;
    }

    function setVisible(nextVisible) {
        root.hidden = !nextVisible;
        if (visible === nextVisible || disposed) return;
        visible = nextVisible;
        if (visible) {
            refresh();
            interval = timers.setInterval(refresh, 30000);
        } else {
            timers.clearInterval(interval);
            interval = null;
            pending?.controller.abort();
            pending = null;
            refreshButton.disabled = false;
            root.setAttribute('aria-busy', 'false');
        }
    }

    function focus() {
        if (!visible) return;
        root.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        root.querySelector('[data-ranking-scroll]').focus({ preventScroll: true });
        refresh();
    }

    function afterSave(runId) {
        if (!runId || savedRun === runId) return;
        savedRun = runId;
        if (pending) {
            pending.controller.abort();
            pending = null;
        }
        refresh();
    }

    function setQuery(nextQuery) {
        if (disposed || query === nextQuery) return;
        query = nextQuery;
        signature = '';
        pending?.controller.abort();
        pending = null;
        body.replaceChildren();
        ownRank.textContent = '';
        refresh();
    }

    function onVisibility() { if (!document.hidden) refresh(); }
    function dispose() {
        disposed = true;
        timers.clearInterval(interval);
        pending?.controller.abort();
        refreshButton.removeEventListener('click', refresh);
        document.removeEventListener('visibilitychange', onVisibility);
    }
    refreshButton.addEventListener('click', refresh);
    document.addEventListener('visibilitychange', onVisibility);
    return { refresh, setVisible, focus, afterSave, setQuery, dispose };
}
