// Lõi Vua Tốc Độ, không phụ thuộc DOM (dùng chung cho trình duyệt và test Node).
// Cách tính giống 10fastfingers: mỗi từ đúng được (số ký tự + 1 dấu cách) phím đúng, WPM = phím đúng / 5 trong 60 giây.
// Hàm vtd_score() trong common.php phải cho cùng kết quả — sửa một bên thì sửa cả bên kia.

export const MAX_WORD_LENGTH = 40;

// Ký tự vô hình mà Unikey/EVKey trên macOS chèn tạm (rồi xoá bằng phím lùi) để tránh trình duyệt tự hoàn thành.
const INVISIBLE = /[\u00AD\u180E\u200B-\u200F\u202A-\u202F\u2060-\u2064\uFEFF]/g;

// Bộ gõ đang thay chữ (còn ký tự tạm trong ô gõ): chưa được chấm hay sửa ô gõ, chờ bộ gõ xoá xong.
export function hasInvisible(value) {
    return /[\u00AD\u180E\u200B-\u200F\u202A-\u202F\u2060-\u2064\uFEFF]/.test(String(value ?? ''));
}

// Chỉ phím cách thật, Enter (và dấu cách không ngắt của bàn phím điện thoại) mới là chốt từ.
export const COMMIT_SPACE = /[ \t\n\u00A0]/;

export function normalizeWord(value) {
    return String(value ?? '').replace(INVISIBLE, '').normalize('NFC').trim();
}

// Bỏ dấu tiếng Việt để so tạm trong lúc đang gõ (bộ gõ Telex/VNI đi qua các bước trung gian như "viê" → "viết").
export function foldWord(value) {
    return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

// ---------- Gõ Telex có sẵn (không cần bật bộ gõ tiếng Việt) ----------
// Mỗi từ tách thành các chữ cái (giữ mũ/móc như â, ơ, đ) và một thanh điệu riêng; vị trí đặt dấu không quan trọng khi so
// ("hòa" = "hoà"). Chữ đã có dấu do bộ gõ của máy tạo ra đi qua nguyên vẹn, nên dùng chung được với Unikey/EVKey/macOS.
const TONE_MARKS = ['', '́', '̀', '̉', '̃', '̣']; // thanh: sắc, huyền, hỏi, ngã, nặng
const TONE_KEYS = { s: 1, f: 2, r: 3, x: 4, j: 5 };
const VOWELS = 'aăâeêioôơuưy';
const HAT = { a: 'â', e: 'ê', o: 'ô' };
const HORN = { a: 'ă', o: 'ơ', u: 'ư' };
const MODIFIED = 'ăâêôơư';

function splitLetter(char) {
    const parts = char.normalize('NFD');
    const tone = TONE_MARKS.findIndex((mark, index) => index > 0 && parts.includes(mark));
    const letter = (tone > 0 ? parts.replace(TONE_MARKS[tone], '') : parts).normalize('NFC');
    return { letter, tone: Math.max(tone, 0) };
}

// Chỉ số các nguyên âm của vần (bỏ "u" trong "qu", "i" trong "gi" đứng trước nguyên âm khác).
function nucleus(letters) {
    let start = 0;
    if (letters[0] === 'q' && letters[1] === 'u') start = 2;
    else if (letters[0] === 'g' && letters[1] === 'i' && VOWELS.includes(letters[2] ?? '-')) start = 2;
    let run = [];
    let last = [];
    for (let index = start; index < letters.length; index++) {
        if (VOWELS.includes(letters[index])) run.push(index);
        else if (run.length) {
            last = run;
            run = [];
        }
    }
    return run.length ? run : last;
}

function telex(raw) {
    const letters = [];
    let tone = 0;
    for (const char of Array.from(String(raw).normalize('NFC').toLowerCase())) {
        const split = splitLetter(char);
        if (split.tone) {
            tone = split.tone;
            letters.push(split.letter);
            continue;
        }
        const vowels = nucleus(letters);
        if (TONE_KEYS[char] && vowels.length) {
            if (tone === TONE_KEYS[char]) {
                tone = 0; // gõ lại phím thanh để bỏ dấu, giữ chữ cái đó
                letters.push(char);
            } else {
                tone = TONE_KEYS[char];
            }
            continue;
        }
        if (char === 'z' && tone && vowels.length) {
            tone = 0;
            continue;
        }
        if (HAT[char] && vowels.length) {
            const index = [...vowels].reverse().find(position => letters[position] === char || letters[position] === HAT[char]);
            if (index !== undefined) {
                if (letters[index] === char) letters[index] = HAT[char];
                else {
                    letters[index] = char;
                    letters.push(char);
                }
                continue;
            }
        }
        if (char === 'w') {
            const pair = vowels.find(position => 'uư'.includes(letters[position]) && 'oơ'.includes(letters[position + 1] ?? '-'));
            if (pair !== undefined) {
                letters[pair] = 'ư';
                letters[pair + 1] = 'ơ';
                continue;
            }
            const index = [...vowels].reverse().find(position => HORN[letters[position]] || 'ăơư'.includes(letters[position]));
            if (index !== undefined) {
                if (HORN[letters[index]]) letters[index] = HORN[letters[index]];
                else {
                    letters[index] = Object.keys(HORN).find(key => HORN[key] === letters[index]);
                    letters.push('w');
                }
                continue;
            }
            letters.push(vowels.length ? 'w' : 'ư');
            continue;
        }
        if (char === 'd' && letters.length === 1 && letters[0] === 'd') {
            letters[0] = 'đ';
            continue;
        }
        letters.push(char);
    }
    // Như Unikey: "ưo" / "uơ" có phụ âm cuối thành "ươ" ("uwocs" → "ước", "huowng" → "hương").
    for (let index = 0; index + 2 < letters.length; index++) {
        if (VOWELS.includes(letters[index + 2]) || (index > 0 && letters[index - 1] === 'q')) continue;
        if (letters[index] === 'ư' && letters[index + 1] === 'o') letters[index + 1] = 'ơ';
        if (letters[index] === 'u' && letters[index + 1] === 'ơ') letters[index] = 'ư';
    }
    return { letters, tone };
}

function compose({ letters, tone }) {
    const vowels = nucleus(letters);
    if (!tone || !vowels.length) return letters.join('');
    const modified = vowels.filter(index => MODIFIED.includes(letters[index]));
    let target;
    if (modified.length) target = modified[modified.length - 1];
    else if (vowels.length === 1) target = vowels[0];
    else if (vowels[vowels.length - 1] < letters.length - 1) target = vowels[vowels.length - 1];
    else if (vowels.length >= 3) target = vowels[1];
    else target = ['oa', 'oe', 'uy'].includes(letters[vowels[0]] + letters[vowels[1]]) ? vowels[1] : vowels[0];
    const output = [...letters];
    output[target] = (output[target] + TONE_MARKS[tone]).normalize('NFC');
    return output.join('');
}

function canonical(word) {
    let tone = 0;
    const letters = Array.from(String(word).normalize('NFC').toLowerCase()).map(char => {
        const split = splitLetter(char);
        if (split.tone) tone = split.tone;
        return split.letter;
    });
    return `${letters.join('')}|${tone}`;
}

// Chữ hiển thị trong ô gõ: tiếng Việt được chuyển Telex ("vieets" → "viết"), tiếng Anh giữ nguyên (chữ thường).
// builtin = false: không tự chuyển Telex (người chơi dùng bộ gõ của máy, ví dụ chế độ "E" của Cá Mập).
export function typeWord(raw, lang = 'vi', builtin = true) {
    const value = normalizeWord(raw);
    return lang === 'vi' && builtin ? compose(telex(value)) : value.toLowerCase();
}

// Tiếng Anh mà máy vẫn bật bộ gõ tiếng Việt: bộ gõ biến phím s/f/r/x/j/w thành dấu ("this" → "thí", "off" → "of").
// Chấp nhận cả dạng đó bằng cách so với chính từ tiếng Anh sau khi qua Telex.
const imeForm = word => compose(telex(word));

export function wordMatches(typed, word, lang = 'vi', builtin = true) {
    const value = typeWord(typed, lang, builtin);
    if (lang === 'vi') return canonical(value) === canonical(word);
    return value === word || canonical(value) === canonical(imeForm(word));
}

// Từ đang gõ còn có thể đúng không (để tô đỏ ngay khi gõ sai). So bỏ dấu vì Telex đi qua các bước trung gian.
export function isOnTrack(typed, word, lang = 'vi', builtin = true) {
    const value = typeWord(typed, lang, builtin);
    if (value === '' || foldWord(word).startsWith(foldWord(value))) return true;
    return lang !== 'vi' && foldWord(imeForm(word)).startsWith(foldWord(value));
}

export function scoreRun(words, typed, seconds = 60) {
    let correctChars = 0;
    let wrongChars = 0;
    let correctWords = 0;
    let wrongWords = 0;
    const mistakes = [];
    typed.slice(0, words.length).forEach((entry, index) => {
        const value = normalizeWord(entry).slice(0, MAX_WORD_LENGTH);
        const length = Array.from(value).length;
        if (value === words[index]) {
            correctWords += 1;
            correctChars += length + 1;
        } else {
            wrongWords += 1;
            wrongChars += Math.max(length, 1);
            mistakes.push({ index, expected: words[index], typed: value });
        }
    });
    const total = correctChars + wrongChars;
    return {
        wpm: Math.round(correctChars / 5 * 60 / seconds),
        accuracy: total ? Math.round(correctChars / total * 10000) / 100 : 0,
        correctChars, wrongChars, correctWords, wrongWords, mistakes,
    };
}

// Chuỗi từ ngẫu nhiên cho chế độ tập luyện, không lặp lại cùng một từ hai lần liền nhau.
export function pickWords(list, count, random = Math.random) {
    const words = [];
    while (words.length < count) {
        const word = list[Math.floor(random() * list.length)];
        if (list.length > 1 && word === words[words.length - 1]) continue;
        words.push(word);
    }
    return words;
}

export function formatClock(seconds) {
    const value = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}
