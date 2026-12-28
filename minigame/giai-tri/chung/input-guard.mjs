const MAX_ACTS = 6000;
const WATCHED = ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'beforeinput', 'input'];

export function createInputGuard(root = document) {
    let log = null;
    let started = 0;
    const now = () => Math.round(performance.now() - started);

    function reset() {
        started = performance.now();
        log = { v: 2, acts: [], keys: 0, pointers: 0, untrusted: 0, types: {} };
    }
    function act(kind) {
        if (log.acts.length < MAX_ACTS) log.acts.push([now(), kind]);
    }

    for (const type of WATCHED) {
        root.addEventListener(type, event => {
            if (event.isTrusted) return;
            log.untrusted += 1;
            log.types[type] = (log.types[type] || 0) + 1;
        }, true);
    }
    root.addEventListener('keydown', event => {
        if (!event.isTrusted || event.repeat) return;
        log.keys += 1;
        act('k');
    }, true);
    root.addEventListener('pointerdown', event => {
        if (!event.isTrusted) return;
        log.pointers += 1;
        act(event.pointerType === 'touch' ? 't' : event.pointerType === 'pen' ? 'p' : 'm');
    }, true);

    reset();
    return { reset, snapshot: () => JSON.stringify({ ...log, ms: now() }) };
}
