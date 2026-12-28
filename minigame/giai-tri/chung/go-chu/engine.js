
export const MAX_WORD_LENGTH = 40;

const INVISIBLE = /[\u00AD\u180E\u200B-\u200F\u202A-\u202F\u2060-\u2064\uFEFF]/g;

export function hasInvisible(value) {
    return /[\u00AD\u180E\u200B-\u200F\u202A-\u202F\u2060-\u2064\uFEFF]/.test(String(value ?? ''));
}

export const COMMIT_SPACE = /[ \t\n\u00A0]/;

export function normalizeWord(value) {
    return String(value ?? '').replace(INVISIBLE, '').normalize('NFC').trim();
}

export function foldWord(value) {
    return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

const TONE_MARKS = ['', '́', '̀', '̉', '̃', '̣'];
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
                tone = 0;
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
            const last = letters.length - 1;
            if (last > 0 && letters[last] === 'a' && vowels.includes(last - 1) && 'uư'.includes(letters[last - 1])) {
                if (letters[last - 1] === 'u') letters[last - 1] = 'ư';
                else {
                    letters[last - 1] = 'u';
                    letters.push('w');
                }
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
        if (char === 'd' && vowels.length && 'dđ'.includes(letters[0])) {
            if (letters[0] === 'd') letters[0] = 'đ';
            else {
                letters[0] = 'd';
                letters.push('d');
            }
            continue;
        }
        letters.push(char);
    }
    for (let index = 0; index + 2 < letters.length; index++) {
        if (index > 0 && letters[index - 1] === 'q') continue;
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

export function typeWord(raw, lang = 'vi', builtin = true) {
    const value = normalizeWord(raw);
    return lang === 'vi' && builtin ? compose(telex(value)) : value.toLowerCase();
}

const imeForm = word => compose(telex(word));

export function wordMatches(typed, word, lang = 'vi', builtin = true) {
    const value = typeWord(typed, lang, builtin);
    if (lang === 'vi') return canonical(value) === canonical(word);
    return value === word || canonical(value) === canonical(imeForm(word));
}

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
