/**
 * assets/js/course_quiz_shuffle.js
 * Dung chung cho tat ca bai quiz/kiem tra khoa hoc online TEENSCHOOLS:
 * - Tron thu tu cau hoi & thu tu phuong an dap an A/B/C/D (Fisher-Yates + crypto PRNG)
 * - Giu nguyen thu tu dap an doi voi cau hoi co phuong an tu tham chieu ("Ca A va B", "Tat ca cac dap an tren"...)
 * - Cung cap cong cu doi chieu nhan A/B/C/D <-> index goc khi nop bai & xem lai bai lam
 */
(function (global) {
    'use strict';

    function cryptoRandInt(maxExclusive) {
        if (maxExclusive <= 1) return 0;
        if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
            const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
            const buf = new Uint32Array(1);
            let r;
            do {
                global.crypto.getRandomValues(buf);
                r = buf[0];
            } while (r >= limit);
            return r % maxExclusive;
        }
        return Math.floor(Math.random() * maxExclusive);
    }

    function cryptoShuffle(arr) {
        const copy = Array.isArray(arr) ? arr.slice() : [];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = cryptoRandInt(i + 1);
            if (i !== j) {
                const tmp = copy[i];
                copy[i] = copy[j];
                copy[j] = tmp;
            }
        }
        return copy;
    }

    function hasSelfRefMcqOptions(opts) {
        if (!Array.isArray(opts) || opts.length === 0) return false;
        const joined = opts.map(o => String(o || '').toLowerCase().trim()).join(' ');
        return /(cả\s*(hai|ba|bốn|2|3|4)|tất\s*cả\s*(các\s*)?(đáp\s*án|phương\s*án|ý|câu)|phương\s*án\s*trên|đáp\s*án\s*trên|câu\s*trên|\b[a-d]\s*(?:,|và|&)\s*[a-d]\s*(?:đều\s+)?(?:đúng|sai))/i.test(joined);
    }

    /**
     * Tao shuffle map chuan cho mang cau hoi trinh tu 0..N-1:
     * { version: 1, question_order: [...origQIdx], option_order: { [origQIdx]: [...origOptIdx] } }
     */
    function buildCourseQuizShuffleMap(questions, optionsGetter) {
        if (!Array.isArray(questions) || questions.length === 0) {
            return { version: 1, question_order: [], option_order: {} };
        }
        const indices = questions.map((_, idx) => idx);
        const qOrder = cryptoShuffle(indices);
        const optionOrder = {};
        const getOpts = typeof optionsGetter === 'function'
            ? optionsGetter
            : (q => (q && Array.isArray(q.options) ? q.options : []));

        questions.forEach((q, origIdx) => {
            const opts = getOpts(q);
            if (!Array.isArray(opts) || opts.length < 2) return;
            const optIndices = opts.map((_, oi) => oi);
            optionOrder[String(origIdx)] = hasSelfRefMcqOptions(opts) ? optIndices : cryptoShuffle(optIndices);
        });

        return {
            version: 1,
            question_order: qOrder,
            option_order: optionOrder
        };
    }

    /**
     * Kiem tra shuffle map tu ban nhap (F5 restore) co khop kich thuoc de hien tai khong
     */
    function isValidCourseShuffleMap(map, qCount) {
        if (!map || !Array.isArray(map.question_order)) return false;
        if (map.question_order.length !== qCount) return false;
        const seen = new Set(map.question_order.map(Number));
        if (seen.size !== qCount) return false;
        for (let i = 0; i < qCount; i++) {
            if (!seen.has(i)) return false;
        }
        return true;
    }

    /**
     * Tao danh sach da chuan hoa de render tu questions[] + shuffleMap
     */
    function materializeShuffledQuiz(questions, shuffleMap, optionsGetter) {
        if (!Array.isArray(questions) || questions.length === 0) return [];
        const map = isValidCourseShuffleMap(shuffleMap, questions.length)
            ? shuffleMap
            : buildCourseQuizShuffleMap(questions, optionsGetter);
        const optMap = map.option_order || {};
        const getOpts = typeof optionsGetter === 'function'
            ? optionsGetter
            : (q => (q && Array.isArray(q.options) ? q.options : []));

        return map.question_order.map((origQi, dispIdx) => {
            const origQ = questions[origQi] || {};
            const origOpts = getOpts(origQ);
            let optPerm = Array.isArray(optMap[String(origQi)]) ? optMap[String(origQi)] : null;
            if (!optPerm || optPerm.length !== origOpts.length) {
                optPerm = origOpts.map((_, oi) => oi);
            }
            const opts = optPerm.map((origOi, dispOi) => ({
                dispIdx: dispOi,
                origIdx: origOi,
                text: origOpts[origOi]
            }));
            return {
                dispIdx: dispIdx,
                origIdx: origQi,
                question: origQ,
                opts: opts,
                optPerm: optPerm
            };
        });
    }

    /**
     * Chuyen doi cau truc Toan 10 (3 phan: mcq_questions, true_false_questions, short_answer_questions)
     */
    function buildToan10ShuffleMap(examConfig) {
        const mcq = Array.isArray(examConfig && examConfig.mcq_questions) ? examConfig.mcq_questions : [];
        const tf = Array.isArray(examConfig && examConfig.true_false_questions) ? examConfig.true_false_questions : [];
        const sh = Array.isArray(examConfig && examConfig.short_answer_questions) ? examConfig.short_answer_questions : [];

        const mcqOrder = cryptoShuffle(mcq.map(q => q.id));
        const mcqOptOrder = {};
        mcq.forEach(q => {
            const opts = Array.isArray(q.options) ? q.options : [];
            const idxs = opts.map((_, oi) => oi);
            mcqOptOrder[String(q.id)] = hasSelfRefMcqOptions(opts) ? idxs : cryptoShuffle(idxs);
        });
        const tfOrder = cryptoShuffle(tf.map(q => q.id));
        const shortOrder = cryptoShuffle(sh.map(q => q.id));

        return {
            version: 1,
            mcq_order: mcqOrder,
            mcq_opt_order: mcqOptOrder,
            tf_order: tfOrder,
            short_order: shortOrder
        };
    }

    function isValidToan10ShuffleMap(map, examConfig) {
        if (!map || typeof map !== 'object') return false;
        const mcq = Array.isArray(examConfig && examConfig.mcq_questions) ? examConfig.mcq_questions : [];
        const tf = Array.isArray(examConfig && examConfig.true_false_questions) ? examConfig.true_false_questions : [];
        const sh = Array.isArray(examConfig && examConfig.short_answer_questions) ? examConfig.short_answer_questions : [];
        const sameSet = (orderArr, list) => {
            if (!Array.isArray(orderArr) || orderArr.length !== list.length) return false;
            const s1 = new Set(orderArr.map(String));
            const s2 = new Set(list.map(x => String(x.id)));
            if (s1.size !== s2.size) return false;
            for (const v of s2) { if (!s1.has(v)) return false; }
            return true;
        };
        return sameSet(map.mcq_order, mcq) && sameSet(map.tf_order, tf) && sameSet(map.short_order, sh);
    }

    global.TSCourseQuizShuffle = {
        cryptoShuffle: cryptoShuffle,
        hasSelfRefMcqOptions: hasSelfRefMcqOptions,
        buildCourseQuizShuffleMap: buildCourseQuizShuffleMap,
        isValidCourseShuffleMap: isValidCourseShuffleMap,
        materializeShuffledQuiz: materializeShuffledQuiz,
        buildToan10ShuffleMap: buildToan10ShuffleMap,
        isValidToan10ShuffleMap: isValidToan10ShuffleMap
    };
})(window);
