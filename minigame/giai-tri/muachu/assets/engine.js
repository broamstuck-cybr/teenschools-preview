export const LIVES = 5;
export const PLAN_LENGTH = 400;
export const MAX_EVENTS = 450;

export function gapMs(k) {
    return Math.max(600, 2000 - k * 16);
}

export function fallMs(k) {
    return Math.max(2800, 8000 - k * 45);
}

export function stormLevel(k) {
    return Math.min(5, Math.floor(k / 15));
}

export function letters(word) {
    return Array.from(String(word).normalize('NFC').replace(/ /g, '')).length;
}

export function timeline(plan) {
    const spawn = [];
    let t = 0;
    for (let k = 0; k < plan.length; k += 1) {
        spawn.push(t);
        t += gapMs(k);
    }
    return spawn;
}

export function points(word, left, fall) {
    return letters(word) * 10 + Math.floor(20 * Math.max(0, left) / fall);
}

export function simulate(plan, events, endMs) {
    if (!Array.isArray(plan) || endMs < 0 || events.length > MAX_EVENTS) return 'Dữ liệu ván chơi không hợp lệ.';
    const spawn = timeline(plan);
    const done = new Map();
    let last = 0;
    for (const event of events) {
        if (!Array.isArray(event) || event.length !== 2 || !Number.isInteger(event[0]) || !Number.isInteger(event[1])) return 'Dữ liệu ván chơi không hợp lệ.';
        const [k, time] = event;
        if (time < last || time > endMs || k < 0 || k >= plan.length || done.has(k)) return 'Nhật ký ván chơi sai thời gian nên không được lưu.';
        last = time;
        const word = plan[k][0];
        if (time < spawn[k] + 200 + letters(word) * 30) return 'Gõ nhanh bất thường (giống phần mềm) nên ván không được lưu.';
        if (time >= spawn[k] + fallMs(k)) return 'Nhật ký có từ đã rơi xuống đất nên ván không được lưu.';
        done.set(k, time);
    }
    const landed = [];
    for (let k = 0; k < plan.length; k += 1) {
        const land = spawn[k] + fallMs(k);
        if (!done.has(k) && land <= endMs) landed.push(land);
    }
    landed.sort((a, b) => a - b);
    const overAt = landed.length >= LIVES ? landed[LIVES - 1] : null;
    if (overAt !== null && last > overAt) return 'Có thao tác sau khi ván đã kết thúc nên không được lưu.';
    if (overAt !== null && endMs > overAt + 1500) return 'Ván chơi tiếp sau khi đã hết mạng nên không được lưu.';
    let score = 0;
    let chars = 0;
    for (const [k, time] of done) {
        score += points(plan[k][0], spawn[k] + fallMs(k) - time, fallMs(k));
        chars += letters(plan[k][0]);
    }
    const lost = Math.min(LIVES, landed.length);
    const resolved = done.size + landed.length;
    return {
        score, hits: done.size, level: chars, lives: LIVES - lost,
        accuracy: resolved ? Math.round(done.size / resolved * 10000) / 100 : 0,
        over: overAt !== null || resolved >= plan.length,
    };
}
