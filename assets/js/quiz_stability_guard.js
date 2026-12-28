/**
 * TEENSCHOOLS — QUIZ STABILITY, AUTO-SAVE & 2-WAY OMR GUARD
 * - Chặn overscroll-behavior-y gây reload vô ý trên trackpad / mobile.
 * - Đảm bảo watermark & lớp nền không bao giờ che chắn click/touch (pointer-events: none).
 * - Chuẩn hóa touch-action: manipulation & vùng bấm đáp án + highlight đồng bộ 2 chiều.
 * - Lưu nháp tự động theo thời gian thực vào localStorage (quiz_draft_[user_id]_[quiz_id]).
 * - Cảnh báo beforeunload khi đang thi dở chưa nộp bài.
 */
(function (global) {
    'use strict';

    if (global.TSQuizStability) return;

    let _examActive = false;

    // 1. Inject CSS bảo vệ toàn cục ngay khi tải script
    function injectStabilityCss() {
        if (document.getElementById('tsQuizStabilityStyle')) return;
        const style = document.createElement('style');
        style.id = 'tsQuizStabilityStyle';
        style.textContent = `
            html, body,
            #csQuizFullscreenOverlay,
            #csQuizFullscreenOverlay .overflow-y-auto,
            #examSuiteModal,
            #examOverlay,
            #docxViewer,
            #sheetQuestionList {
                overscroll-behavior-y: contain !important;
            }
            #tsForensicWmLayer,
            [id*="watermark" i],
            [class*="watermark" i],
            .exam-watermark,
            .ts-bg-decor {
                pointer-events: none !important;
                user-select: none !important;
                -webkit-user-select: none !important;
            }
            .ts-quiz-opt-label,
            .opt-inline,
            .tf-btn,
            [data-omr-mcq],
            [data-sheet-mcq-q],
            [data-dsa-sheet-mcq],
            #csQuizFullscreenOverlay label,
            #examSuiteModal label {
                cursor: pointer !important;
                touch-action: manipulation !important;
            }
            .ts-quiz-opt-label.ts-opt-selected {
                border-color: #38bdf8 !important;
                background-color: rgba(14, 165, 233, 0.16) !important;
                box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.55) !important;
            }
            .ts-tf-opt-label.ts-tf-selected-true {
                border-color: #10b981 !important;
                background-color: rgba(16, 185, 129, 0.2) !important;
                color: #6ee7b7 !important;
            }
            .ts-tf-opt-label.ts-tf-selected-false {
                border-color: #f43f5e !important;
                background-color: rgba(244, 63, 94, 0.2) !important;
                color: #fda4af !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    if (document.head || document.documentElement) {
        injectStabilityCss();
    } else {
        document.addEventListener('DOMContentLoaded', injectStabilityCss);
    }

    // 2. Cảnh báo beforeunload khi đang thi dở
    global.addEventListener('beforeunload', function (e) {
        if (!_examActive) return;
        e.preventDefault();
        e.returnValue = 'Bạn đang làm bài kiểm tra chưa nộp. Nếu rời trang, bài làm có thể bị gián đoạn.';
        return e.returnValue;
    });

    function buildKey(userId, quizId) {
        const uid = (userId !== undefined && userId !== null && String(userId).trim() !== '') ? String(userId).trim() : 'guest';
        const qid = String(quizId || 'default').replace(/[^a-zA-Z0-9_\-:.]/g, '_');
        return `quiz_draft_${uid}_${qid}`;
    }

    global.TSQuizStability = {
        setExamActive: function (active) {
            _examActive = !!active;
        },
        isExamActive: function () {
            return _examActive;
        },
        getDraftKey: buildKey,
        saveDraft: function (userId, quizId, payload) {
            try {
                const key = buildKey(userId, quizId);
                const data = Object.assign({}, payload || {}, { savedAt: Date.now() });
                localStorage.setItem(key, JSON.stringify(data));
                return true;
            } catch (e) {
                return false;
            }
        },
        loadDraft: function (userId, quizId, maxAgeMs) {
            try {
                const key = buildKey(userId, quizId);
                const raw = localStorage.getItem(key);
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                if (!parsed || typeof parsed !== 'object') return null;
                const ttl = (typeof maxAgeMs === 'number' && maxAgeMs > 0) ? maxAgeMs : (6 * 3600 * 1000);
                if (parsed.savedAt && (Date.now() - Number(parsed.savedAt)) > ttl) {
                    localStorage.removeItem(key);
                    return null;
                }
                return parsed;
            } catch (e) {
                return null;
            }
        },
        clearDraft: function (userId, quizId) {
            try {
                localStorage.removeItem(buildKey(userId, quizId));
            } catch (e) {}
        }
    };
})(window);
