export const TARGET = 36;
export const PUZZLE_MS = 120000;
export const TIER_POINTS = { 1: 100, 2: 150, 3: 250 };
export const SKIP_PENALTY = 50;
export const MIN_SOLVE_MS = 1200;

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export function fraction(numerator, denominator = 1) {
    if (denominator < 0) [numerator, denominator] = [-numerator, -denominator];
    const divisor = gcd(numerator, denominator) || 1;
    return [numerator / divisor, denominator / divisor];
}

export function apply(a, op, b) {
    switch (op) {
        case '+': return fraction(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
        case '-': return fraction(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
        case '*': return fraction(a[0] * b[0], a[1] * b[1]);
        case '/': return b[0] === 0 ? null : fraction(a[0] * b[1], a[1] * b[0]);
        default: return null;
    }
}

export function step(cards, [i, op, j]) {
    if (i === j || !cards[i] || !cards[j]) return null;
    const value = apply(cards[i], op, cards[j]);
    if (!value) return null;
    const next = cards.slice();
    next[j] = value;
    next.splice(i, 1);
    return next;
}

export function replay(numbers, steps) {
    if (!Array.isArray(steps) || steps.length !== 3) return null;
    let cards = numbers.map(n => [n, 1]);
    for (const entry of steps) {
        if (!Array.isArray(entry) || entry.length !== 3 || !Number.isInteger(entry[0]) || !Number.isInteger(entry[2]) || typeof entry[1] !== 'string') return null;
        cards = step(cards, entry);
        if (!cards) return null;
    }
    return cards[0];
}

export const pointsFor = (tier, solveMs) => TIER_POINTS[tier] + Math.max(0, 100 - Math.trunc(solveMs / 200));

const round2 = value => Math.round(value * 100) / 100;

export function simulate(plan, events, endMs) {
    if (!Number.isInteger(endMs) || endMs < 0) return null;
    let score = 0;
    let solved = 0;
    let skipped = 0;
    let hardest = 0;
    let start = 0;
    for (const [order, event] of events.entries()) {
        if (!Array.isArray(event) || event.length !== 3 || event[0] !== order || !Number.isInteger(event[2])) return null;
        const [, answer, time] = event;
        const puzzle = plan[order];
        if (!puzzle || time < start || time > endMs || time > start + PUZZLE_MS) return null;
        if (answer === 'skip') {
            skipped += 1;
            score = Math.max(0, score - SKIP_PENALTY);
        } else {
            const result = time - start >= MIN_SOLVE_MS ? replay(puzzle.n, answer) : null;
            if (!result || result[0] !== TARGET || result[1] !== 1) return null;
            solved += 1;
            hardest = Math.max(hardest, puzzle.t);
            score += pointsFor(puzzle.t, time - start);
        }
        start = time;
    }
    if (endMs > start + PUZZLE_MS) return null;
    const total = solved + skipped;
    return { score, hits: solved, level: solved, skipped, hardest, accuracy: total ? round2(solved / total * 100) : 0 };
}

export const label = ([n, d]) => (d === 1 ? String(n) : `${n}/${d}`);

const SYMBOLS = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const PRECEDENCE = { '+': 1, '-': 1, '*': 2, '/': 2 };

function join(a, op, b) {
    const level = PRECEDENCE[op];
    const left = a.level < level ? `(${a.text})` : a.text;
    const right = b.level < level || (b.level === level && (op === '-' || op === '/')) ? `(${b.text})` : b.text;
    const keys = op === '+' || op === '*' ? [a.key, b.key].sort() : [a.key, b.key];
    return { text: `${left} ${SYMBOLS[op]} ${right}`, level, key: `(${keys[0]}${op}${keys[1]})` };
}

export function solutions(numbers, target = TARGET) {
    const found = new Map();
    const walk = items => {
        if (items.length === 1) {
            const [item] = items;
            if (item.value[0] === target && item.value[1] === 1) {
                const known = found.get(item.key);
                if (!known || item.cost < known.cost || (item.cost === known.cost && item.text.length < known.text.length)) found.set(item.key, item);
            }
            return;
        }
        for (let i = 0; i < items.length; i++) {
            for (let j = 0; j < items.length; j++) {
                if (i === j) continue;
                for (const op of ['+', '-', '*', '/']) {
                    const value = apply(items[i].value, op, items[j].value);
                    if (!value) continue;
                    const cost = items[i].cost + items[j].cost + (op === '/' ? 1 : 0) + (value[0] < 0 ? 1 : 0) + (value[1] !== 1 ? 2 : 0);
                    const merged = { ...join(items[i], op, items[j]), value, cost };
                    walk([...items.filter((_, k) => k !== i && k !== j), merged]);
                }
            }
        }
    };
    walk(numbers.map(n => ({ text: String(n), level: 3, key: String(n), value: [n, 1], cost: 0 })));
    return [...found.values()].sort((a, b) => a.cost - b.cost || a.text.length - b.text.length);
}

export const bestSolution = (numbers, target = TARGET) => solutions(numbers, target)[0]?.text ?? null;
