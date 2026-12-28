// Lõi Cá Mập Đu Đu Đu, không phụ thuộc DOM (dùng chung cho trình duyệt và test Node).
// scoreEvents() phải cho cùng kết quả với camap_score() trong score.php — sửa một bên thì sửa cả bên kia.

export const MAX_WAVES = 40;
export const KIND_MULTIPLIER = { n: 1, x: 2, g: 3, b: 1 }; // thường, cá mập đen, cá mập vàng, trùm
export const BOSS_BONUS = 500;

export function waveSize(wave) {
    return Math.min(4 + 2 * wave, 26);
}

export function maxWordLength(wave) {
    if (wave <= 2) return 4;
    if (wave <= 4) return 5;
    if (wave <= 7) return 7;
    return 40;
}

// Kế hoạch cả ván: mỗi con cá mập có đợt (v), loại (k) và các từ trên lưng (w; trùm mang 2–4 từ).
export function buildPlan(list, random = Math.random, waves = MAX_WAVES) {
    const byLength = new Map();
    const pick = wave => {
        const limit = maxWordLength(wave);
        if (!byLength.has(limit)) byLength.set(limit, list.filter(word => Array.from(word).length <= limit));
        const pool = byLength.get(limit);
        return pool[Math.floor(random() * pool.length)];
    };
    const plan = [];
    for (let wave = 1; wave <= waves; wave++) {
        const size = waveSize(wave);
        for (let index = 0; index < size; index++) {
            if (wave % 5 === 0 && index === size - 1) {
                const count = Math.min(2 + Math.floor(wave / 10), 4);
                plan.push({ v: wave, k: 'b', w: Array.from({ length: count }, () => pick(wave)) });
                continue;
            }
            const roll = random();
            const kind = wave >= 3 && roll < 0.08 ? 'g' : wave >= 4 && roll < 0.2 ? 'x' : 'n';
            plan.push({ v: wave, k: kind, w: [pick(wave)] });
        }
    }
    return plan;
}

export function wordPoints(length, kind, wave, combo) {
    const waveMultiplier = 1 + (wave - 1) * 0.1;
    const comboMultiplier = 1 + Math.min(combo, 20) * 0.05;
    return Math.round(length * 10 * KIND_MULTIPLIER[kind] * waveMultiplier * comboMultiplier);
}

export function bossBonus(wave) {
    return Math.round(BOSS_BONUS * (1 + (wave - 1) * 0.1));
}

// events: [chỉ số cá mập, chỉ số từ, mốc ms trong game] cho mỗi từ gõ xong, -1 cho mỗi lần gõ sai.
export function scoreEvents(plan, events) {
    let score = 0;
    let combo = 0;
    let correctChars = 0;
    let misses = 0;
    let kills = 0;
    let wave = 1;
    const progress = new Map();
    for (const event of events) {
        if (event === -1) {
            misses += 1;
            combo = 0;
            continue;
        }
        if (!Array.isArray(event) || (event.length !== 2 && event.length !== 3)) return null;
        const [index, part] = event;
        const shark = Number.isInteger(index) ? plan[index] : undefined;
        if (!shark || part !== (progress.get(index) ?? 0) || part >= shark.w.length) return null;
        const length = Array.from(shark.w[part]).length;
        combo += 1;
        score += wordPoints(length, shark.k, shark.v, combo);
        correctChars += length;
        progress.set(index, part + 1);
        wave = Math.max(wave, shark.v);
        if (part + 1 === shark.w.length) {
            kills += 1;
            if (shark.k === 'b') score += bossBonus(shark.v);
        }
    }
    const total = correctChars + misses;
    return { score, kills, wave, correctChars, misses, accuracy: total ? Math.round(correctChars / total * 10000) / 100 : 0 };
}

export function wordsPerMinute(correctChars, seconds) {
    return seconds > 0 ? Math.round(correctChars / 5 * 60 / seconds) : 0;
}

// ---------- Chọn con để ngắm khi nhiều con cùng chữ đầu ----------
// Danh sách từ tiếng Việt có nhiều nhóm chỉ khác dấu (có/cô/cỏ, cho/chờ/chó/chợ...), tiếng Anh có the/then/there.
// Các hàm dưới đây không dùng DOM; `rules` do app truyền vào: alive(s), word(s), matches(value, word), tracking(value, word).
const TONE_MARK = /[̣̀́̃̉]/g;

// Tách từng chữ: chữ gốc (bỏ hết dấu, đ → d), chữ giữ mũ/móc (â, ơ, đ...) và thanh điệu.
function splitLetters(text) {
    return Array.from(String(text ?? '').normalize('NFC').toLowerCase()).map(char => {
        const decomposed = char.normalize('NFD');
        const tone = (decomposed.match(TONE_MARK) || [''])[0];
        const shaped = decomposed.replace(TONE_MARK, '').normalize('NFC');
        const plain = shaped.normalize('NFD').replace(/[̀-ͯ]/g, '').replace('đ', 'd');
        return { plain, shaped, tone };
    });
}
const toneOf = letters => letters.map(letter => letter.tone).find(Boolean) || '';
const markCount = letters => letters.filter(letter => letter.shaped !== letter.plain).length + (toneOf(letters) ? 1 : 0);

// `value` có phải phần đầu của `word` mà không mâu thuẫn dấu: chữ gốc trùng, mũ/móc đã gõ phải giữ nguyên, thanh (nếu có) phải trùng.
function compatible(value, word) {
    const a = splitLetters(value), b = splitLetters(word);
    if (!a.length || a.length > b.length) return false;
    for (let index = 0; index < a.length; index++) {
        if (a[index].plain !== b[index].plain) return false;
        if (a[index].shaped !== a[index].plain && a[index].shaped !== b[index].shaped) return false;
    }
    const tone = toneOf(a);
    return !tone || tone === toneOf(b);
}

// Chữ đã gõ còn gõ tiếp được thành `word` (dài hơn hoặc nhiều dấu hơn) không. cho → chờ: có; thế → thể: không; then → the: không.
export function canExtend(value, word) {
    if (!compatible(value, word)) return false;
    const a = splitLetters(value), b = splitLetters(word);
    return b.length > a.length || markCount(b) > markCount(a);
}

// Con để ngắm, chạy lại ở mỗi phím. Ưu tiên: khớp đủ cả dấu → đầu chữ khớp đúng mũ/móc → giữ con đang ngắm → con gần thuyền nhất.
// Bỏ qua con đã chết và con mình vừa gửi từ lên máy chủ đang chờ xác nhận (pending === part).
export function chooseTarget(sharks, value, current, rules) {
    if (!value) return null;
    const live = sharks.filter(shark => rules.alive(shark) && shark.pending !== shark.part && rules.tracking(value, rules.word(shark)));
    if (!live.length) return null;
    const best = list => (list.includes(current) ? current : list.reduce((pick, shark) => (!pick || shark.x < pick.x ? shark : pick), null));
    const exact = live.filter(shark => rules.matches(value, rules.word(shark)));
    if (exact.length) return best(exact);
    const shaped = live.filter(shark => compatible(value, rules.word(shark)));
    return best(shaped.length ? shaped : live);
}

// Chữ đang gõ đã khớp đủ con đang ngắm: hạ ngay ('hit'), hoặc chờ ('hold') nếu còn con khác mà chữ này gõ tiếp thành được.
// Chưa khớp đủ: 'track' nếu vẫn đúng hướng, 'off' nếu lệch.
export function resolveTyping(sharks, value, target, rules) {
    if (!target || !rules.alive(target)) return 'off';
    const word = rules.word(target);
    if (rules.matches(value, word)) {
        const longer = sharks.some(shark => shark !== target && rules.alive(shark) && shark.pending !== shark.part && canExtend(value, rules.word(shark)));
        return longer ? 'hold' : 'hit';
    }
    return rules.tracking(value, word) ? 'track' : 'off';
}
