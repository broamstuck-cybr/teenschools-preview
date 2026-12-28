const OS_TEXT = /[^\x00-\x7F]/;
const QUIET_MS = 15000;

export const IME_DOUBLE = '⚠ Bạn đang dùng 2 bộ gõ cùng lúc: bộ gõ của máy (Unikey, EVKey…) và bộ gõ V của game. Hãy tắt bộ gõ của máy, hoặc bấm nút V để chuyển sang E.';
export const imeMissing = (raw, word) => `⚠ Máy bạn chưa bật bộ gõ tiếng Việt: gõ “${raw}” không ra “${word}”. Bấm nút E để chuyển sang V — game sẽ tự gõ dấu cho bạn.`;

export function createImeHint({ input, button, notice, builtin, vietnamese }) {
    let kind = '';
    let message = '';
    let timer = 0;

    function set(next, text = '') {
        clearTimeout(timer);
        if (next) timer = setTimeout(() => set(''), QUIET_MS);
        kind = next;
        button.classList.toggle('is-ime-alert', Boolean(next));
        if (next) {
            if (notice.textContent !== text) notice.textContent = text;
            notice.hidden = false;
        } else if (message && notice.textContent === message) {
            notice.textContent = '';
            notice.hidden = true;
        }
        message = text;
    }

    function trace(text) {
        if (!text || !OS_TEXT.test(text) || !vietnamese()) return;
        if (builtin()) set('double', IME_DOUBLE);
        else if (kind) set('');
    }

    input.addEventListener('input', event => { if (event.isTrusted) trace(event.data || ''); }, true);
    for (const type of ['compositionupdate', 'compositionend']) {
        input.addEventListener(type, event => trace(event.data || ''), true);
    }

    return {
        missing(raw, word) {
            if (builtin() || !vietnamese() || !raw || !word) return;
            set('missing', imeMissing(raw, word));
        },
        reset: () => set(''),
        get kind() { return kind; },
    };
}
