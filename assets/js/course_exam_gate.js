/**
 * Cổng bắt đầu Bài kiểm tra kết thúc bài học (dùng chung cho các khóa online):
 * hỏi máy chủ xem đã được làm lại chưa, lấy đề của lượt hiện tại và ghi nhớ số lượt để gửi kèm khi nộp.
 */
(function () {
    'use strict';
    var attempts = {};
    var busy = false;
    var key = function (course, lessonId) { return course + ':' + lessonId; };

    function notify(text) {
        if (window.Swal && typeof window.Swal.fire === 'function') {
            window.Swal.fire({ icon: 'info', title: 'Chưa thể làm bài', text: text, background: '#0f172a', color: '#fff', confirmButtonText: 'Đã hiểu' });
        } else {
            window.alert(text);
        }
    }

    // Bản nháp của lượt trước chứa câu hỏi cũ: bỏ đi khi sang lượt mới
    function dropStaleDraft(course, lessonId, attempt, draftUser, draftId) {
        var mark = 'ts_exam_attempt_' + draftUser + '_' + key(course, lessonId);
        try {
            if (attempt > 0 && localStorage.getItem(mark) !== String(attempt) && window.TSQuizStability) {
                window.TSQuizStability.clearDraft(draftUser, draftId);
            }
            localStorage.setItem(mark, String(attempt));
        } catch (e) { /* trình duyệt chặn localStorage: bỏ qua */ }
    }

    window.TSExamGate = {
        /** onReady(exam|null): exam là đề mới của lượt này, null = dùng đề có sẵn trên trang. */
        start: async function (opts, onReady) {
            if (busy) return;
            busy = true;
            var d = null;
            try {
                var res = await fetch('api_course_exam_start.php?course=' + encodeURIComponent(opts.course) + '&lesson_id=' + encodeURIComponent(opts.lessonId), { cache: 'no-store' });
                d = await res.json();
            } catch (e) {
                notify('Không kết nối được máy chủ. Em kiểm tra mạng rồi thử lại.');
                return;
            } finally {
                busy = false;
            }
            if (!d || !d.success) {
                notify((d && d.message) || 'Chưa thể bắt đầu bài kiểm tra. Em thử lại sau.');
                return;
            }
            attempts[key(opts.course, opts.lessonId)] = d.attempt;
            dropStaleDraft(opts.course, opts.lessonId, d.attempt, opts.draftUser, opts.draftId);
            onReady(d.exam || null);
        },
        attempt: function (course, lessonId) {
            return String(attempts[key(course, lessonId)] || 0);
        }
    };
})();
