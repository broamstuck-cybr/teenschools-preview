/**
 * assets/js/short_answer_helper.js
 * Bộ hàm chuẩn hóa & so sánh câu hỏi Trả lời ngắn (Short Answer) dùng chung Frontend toàn hệ thống TEENSCHOOLS.
 * Đồng bộ 100% logic với includes/exam_scoring_helper.php:
 *  - Chấp nhận cả dấu chấm (.) và dấu phẩy (,) làm dấu thập phân.
 *  - Chuẩn hóa dấu trừ Unicode (−, –, —) -> '-', dấu '+' và dấu thập phân toàn chiều rộng.
 *  - Loại bỏ khoảng trắng thừa trong cụm số và giữa số với đơn vị.
 *  - So sánh giá trị số học sai số < 1e-6 (VD: 1,5 == 1.5 == 1.50 == +1,5; -0 == 0).
 *  - Hỗ trợ đáp án kèm đơn vị/chữ (VD: "2,5 cm" == "2.5cm", "2,50 m/s" == "2.5 m/s").
 *  - Hỗ trợ nhiều đáp án đúng phân tách bởi '|' hoặc ';' hoặc mảng.
 */
(function (global) {
    'use strict';

    function normalizeShortAnswer(input) {
        if (input === null || input === undefined || typeof input === 'object') {
            return '';
        }
        var s = String(input);
        // Loại bỏ ký tự zero-width / BOM
        s = s.replace(/[\u200B-\u200D\uFEFF]+/g, '').trim();
        if (!s) return '';

        // Chuẩn hóa các ký tự dấu trừ, dấu cộng, dấu thập phân Unicode -> ASCII
        s = s.replace(/[\u2212\u2013\u2014\u2012\u2015\uFE63\uFF0D]/g, '-');
        s = s.replace(/\uFF0B/g, '+');
        s = s.replace(/\uFF0C/g, ',');
        s = s.replace(/\uFF0E/g, '.');

        // Gom khoảng trắng (kể cả NBSP) thành 1 dấu cách
        s = s.replace(/[\s\u00A0]+/g, ' ').trim();

        // Xóa khoảng trắng sau dấu +/- đầu chuỗi ("- 0,25" -> "-0,25")
        s = s.replace(/^([+-])\s+(?=[\d.,])/, '$1');
        // Xóa khoảng trắng quanh dấu phẩy/chấm thập phân giữa chữ số ("2 , 5" -> "2,5")
        s = s.replace(/(\d)\s*([,.])\s*(\d)/g, '$1$2$3');
        // Xóa khoảng trắng quanh dấu phân số ("3 / 2" -> "3/2")
        s = s.replace(/(\d)\s*\/\s*(\d)/g, '$1/$2');

        // Đổi dấu phẩy thập phân -> dấu chấm
        s = s.replace(/,/g, '.');

        // Loại bỏ khoảng trắng thừa giữa số và đơn vị / trong chuỗi ngắn
        s = s.replace(/\s+/g, '');

        // Bỏ dấu chấm thừa ở cuối số thuần (VD: "15." hoặc "15," -> "15")
        if (/^[+-]?\d+\.$/.test(s)) {
            s = s.slice(0, -1);
        }

        return s.toLowerCase();
    }

    function parseNumberAndUnit(norm) {
        if (!norm) return { isNum: false, val: 0, unit: '' };
        if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(norm)) {
            var v = parseFloat(norm);
            if (!isNaN(v)) {
                if (v === 0) v = 0; // Chuẩn hóa -0 -> 0
                return { isNum: true, val: v, unit: '' };
            }
        }
        var m = norm.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))([^\d.,/].*)$/);
        if (m) {
            var vn = parseFloat(m[1]);
            if (!isNaN(vn)) {
                if (vn === 0) vn = 0;
                return { isNum: true, val: vn, unit: m[2] };
            }
        }
        return { isNum: false, val: 0, unit: norm };
    }

    function splitAcceptedAnswers(expected) {
        if (expected === null || expected === undefined) return [];
        var arr = Array.isArray(expected) ? expected : [String(expected)];
        var out = [];
        for (var i = 0; i < arr.length; i++) {
            var item = arr[i];
            if (item === null || item === undefined || typeof item === 'object') continue;
            var parts = String(item).split(/[|;]+/);
            for (var j = 0; j < parts.length; j++) {
                var p = parts[j].trim();
                if (p) out.push(p);
            }
        }
        return out;
    }

    function compareSingle(expectedStr, actualStr) {
        var a = normalizeShortAnswer(expectedStr);
        var b = normalizeShortAnswer(actualStr);
        if (!a || !b) return false;
        if (a === b) return true;
        var pa = parseNumberAndUnit(a);
        var pb = parseNumberAndUnit(b);
        if (pa.isNum && pa.unit === '') {
            return (pb.isNum && pb.unit === '') ? (Math.abs(pa.val - pb.val) < 1e-6) : false;
        }
        if (pa.isNum && pb.isNum && pa.unit === pb.unit) {
            return Math.abs(pa.val - pb.val) < 1e-6;
        }
        return false;
    }

    function compareShortAnswers(expected, actual) {
        if (!normalizeShortAnswer(actual)) return false;
        var candidates = splitAcceptedAnswers(expected);
        for (var i = 0; i < candidates.length; i++) {
            if (compareSingle(candidates[i], actual)) return true;
        }
        return false;
    }

    /**
     * Lọc nghiêm ngặt giá trị nhập cho câu hỏi Trả lời ngắn (SA):
     * - CHỈ cho phép: dấu âm '-' (tối đa 1 dấu ở ngay đầu chuỗi), chữ số 0-9,
     *   và tối đa 1 dấu thập phân là dấu chấm '.' hoặc dấu phẩy ','.
     * - Chuẩn hóa dấu trừ Unicode (−, –, —) -> '-', dấu phẩy/chấm toàn chiều rộng -> ',' / '.'.
     * - Tự động loại bỏ mọi chữ cái, khoảng trắng và ký tự đặc biệt khác.
     */
    function sanitizeShortAnswerInput(val, maxLen) {
        if (val === null || val === undefined) return '';
        var limit = (typeof maxLen === 'number' && maxLen > 0) ? maxLen : 20;
        var s = String(val)
            .replace(/[\u200B-\u200D\uFEFF]+/g, '')
            .replace(/[\u2212\u2013\u2014\u2012\u2015\uFE63\uFF0D]/g, '-')
            .replace(/\uFF0C/g, ',')
            .replace(/\uFF0E/g, '.');

        var out = '';
        var hasSep = false;
        for (var i = 0; i < s.length; i++) {
            var ch = s.charAt(i);
            if (ch >= '0' && ch <= '9') {
                out += ch;
            } else if (ch === '-' && out.length === 0) {
                out = '-';
            } else if ((ch === '.' || ch === ',') && !hasSep) {
                out += ch;
                hasSep = true;
            }
            if (out.length >= limit) break;
        }
        return out;
    }

    /**
     * Kiểm tra chuỗi trả lời ngắn có chứa ít nhất 1 chữ số hợp lệ (không phải chỉ '-' hoặc ',' hoặc '.').
     */
    function hasNumericShortAnswerDigit(val) {
        return /\d/.test(sanitizeShortAnswerInput(val, 20));
    }

    /**
     * Chuẩn hóa hoàn chỉnh khi rời ô nhập (blur) hoặc chuẩn bị nộp bài:
     * - Xóa dấu thập phân thừa ở cuối (VD: "15," -> "15").
     * - Trả về chuỗi rỗng nếu không có chữ số nào (VD: "-", ",", ".").
     */
    function finalizeShortAnswerInput(val, maxLen) {
        var clean = sanitizeShortAnswerInput(val, maxLen || 20);
        if (/^-?\d+[.,]$/.test(clean)) {
            clean = clean.slice(0, -1);
        }
        return /\d/.test(clean) ? clean : '';
    }

    /**
     * Chặn gõ ký tự không phải số ngay từ sự kiện keydown.
     * Cho phép: phím điều hướng/chỉnh sửa, chữ số 0-9, dấu '-' ở đầu chuỗi, và tối đa 1 dấu '.' hoặc ','.
     * Trả về false nếu phím bị chặn (để caller có thể hiện nhắc nhẹ cho học sinh).
     */
    function handleShortAnswerKeydown(e) {
        if (!e || e.ctrlKey || e.metaKey || e.altKey) return true;
        var key = e.key;
        if (!key || key.length > 1) return true; // Backspace, Delete, Tab, Arrow*, Enter, Home, End, Process (IME)

        var target = e.target;
        var val = target ? String(target.value || '') : '';
        var start = (target && typeof target.selectionStart === 'number') ? target.selectionStart : val.length;
        var end = (target && typeof target.selectionEnd === 'number') ? target.selectionEnd : val.length;
        var remaining = val.slice(0, start) + val.slice(end);

        if (key >= '0' && key <= '9') return true;

        if (key === '-' || key === '\u2212' || key === '\u2013' || key === '\u2014') {
            if (start === 0 && remaining.indexOf('-') === -1) return true;
            e.preventDefault();
            return false;
        }

        if (key === '.' || key === ',' || key === '\uFF0E' || key === '\uFF0C') {
            if (remaining.indexOf('.') === -1 && remaining.indexOf(',') === -1) return true;
            e.preventDefault();
            return false;
        }

        e.preventDefault();
        return false;
    }

    global.normalizeShortAnswer = normalizeShortAnswer;
    global.compareShortAnswers = compareShortAnswers;
    global.sanitizeShortAnswerInput = sanitizeShortAnswerInput;
    global.hasNumericShortAnswerDigit = hasNumericShortAnswerDigit;
    global.finalizeShortAnswerInput = finalizeShortAnswerInput;
    global.handleShortAnswerKeydown = handleShortAnswerKeydown;
    global.TsShortAnswer = {
        normalize: normalizeShortAnswer,
        compare: compareShortAnswers,
        sanitizeInput: sanitizeShortAnswerInput,
        hasDigit: hasNumericShortAnswerDigit,
        finalizeInput: finalizeShortAnswerInput,
        handleKeydown: handleShortAnswerKeydown,
        splitAccepted: splitAcceptedAnswers
    };
})(typeof window !== 'undefined' ? window : globalThis);
