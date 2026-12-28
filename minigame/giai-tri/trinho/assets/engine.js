export const COLS = 8;
export const ROWS = 5;
export const FIRST_LEVEL = 4;
export const LAST_LEVEL = 40;
export const STRIKES = 3;
export const BREAK_MS = 900;
export const FIRST_CLICK_MS = 200;
export const PICK_MS = 10000;

export const viewMs = level => level * 1000;
export const points = (level, solveMs) => level * 10 + Math.max(0, Math.trunc((level * 800 - solveMs) / 40));

const round2 = value => Math.round(value * 100) / 100;

export function simulate(plan, events, endMs) {
    if (!Number.isInteger(endMs) || endMs < 0) return null;
    let level = FIRST_LEVEL;
    let attempt = 0;
    let strikes = 0;
    let next = 0;
    let roundStart = 0;
    let hiddenAt = 0;
    let score = 0;
    let cleared = 0;
    let correct = 0;
    let best = 0;
    let overAt = null;
    let last = 0;
    const expire = time => {
        while (overAt === null && level <= LAST_LEVEL) {
            const deadline = (next === 0 ? roundStart + viewMs(level) : hiddenAt) + PICK_MS;
            if (time < deadline) return;
            strikes += 1;
            next = 0;
            roundStart = deadline + BREAK_MS;
            if (strikes >= STRIKES) overAt = deadline;
            else attempt += 1;
        }
    };
    for (const event of events) {
        if (!Array.isArray(event) || event.length !== 2 || !Number.isInteger(event[0]) || !Number.isInteger(event[1])) return null;
        const [cell, time] = event;
        if (time < last || time > endMs || cell < 0 || cell >= COLS * ROWS) return null;
        last = time;
        expire(time);
        if (overAt !== null || level > LAST_LEVEL) return null;
        const layout = plan.L[level]?.[attempt];
        if (!Array.isArray(layout)) return null;
        if (!layout.includes(cell)) continue;
        if (time < roundStart + (next === 0 ? FIRST_CLICK_MS : 0)) return null;
        if (layout[next] === cell) {
            if (next === 0) hiddenAt = Math.min(time, roundStart + viewMs(level));
            next += 1;
            correct += 1;
            if (next === level) {
                score += points(level, time - hiddenAt);
                cleared += 1;
                best = level;
                level += 1;
                attempt = 0;
                next = 0;
                roundStart = time + BREAK_MS;
            }
            continue;
        }
        if (layout.slice(0, next).includes(cell)) return null;
        strikes += 1;
        next = 0;
        roundStart = time + BREAK_MS;
        if (strikes >= STRIKES) overAt = time;
        else attempt += 1;
    }
    expire(endMs);
    if (overAt !== null && endMs > overAt + 1000) return null;
    const total = correct + strikes;
    return {
        score, hits: cleared, level: best, strikes, lives: STRIKES - strikes,
        accuracy: total ? round2(correct / total * 100) : 0, over: overAt !== null,
    };
}
