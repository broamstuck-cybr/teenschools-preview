/**
 * assets/reward-banner.js
 * Hiển thị hộp thông báo Điểm thưởng / Lời động viên sau khi nộp bài thuộc phạm vi tính Điểm thưởng
 * (Phần 3, Phần 4, Kiểm tra chương, Giữa kỳ, Cuối kỳ & Đề thi thử) trên toàn bộ 9 khóa học.
 */
(function (global) {
    'use strict';

    function fmtPts(points) {
        return Number(points || 0).toLocaleString('vi-VN') + ' Điểm';
    }

    /**
     * Tạo HTML hộp thông báo tương ứng 3 trường hợp:
     *  1) current_points > previous_best_points => Chúc mừng nhận Điểm thưởng mới
     *  2) current_points > 0 && current_points <= previous_best_points => Bảo toàn mức cao nhất
     *  3) current_points === 0 => Lời động viên + gợi ý cơ hội lần làm tiếp theo (>= 8.0đ)
     */
    global.tsBuildRewardBannerHtml = function tsBuildRewardBannerHtml(rw, opts) {
        if (!rw || rw.is_teacher) return '';

        const options = opts || {};
        const isCsTheme = (options.theme === 'cs');
        const currentPoints = Math.max(0, Number(rw.reward_points_now ?? 0));
        const prevBestPoints = Math.max(0, Number(rw.previous_best_points ?? 0));
        const bestPoints = Math.max(0, Number(rw.reward_points_best ?? 0));

        // Trường hợp 1: Đạt điểm thưởng mới cao hơn mức cũ
        if (currentPoints > prevBestPoints) {
            if (isCsTheme) {
                return `<div class="rounded-2xl p-4 space-y-1.5 text-left" style="background:linear-gradient(135deg,rgba(245,158,11,0.16),rgba(16,185,129,0.14));border:1.5px solid rgba(245,158,11,0.45);">
                    <div class="text-sm sm:text-base font-extrabold" style="color:var(--cs-green);">
                        🎉 Chúc mừng em! Em vừa nhận được <strong style="color:var(--cs-amber);">+${fmtPts(currentPoints)} thưởng</strong> vào Ví!
                    </div>
                    <div class="text-xs cs-muted">
                        Mức điểm thưởng cao nhất hiện tại của bài này: <strong class="cs-text">${fmtPts(bestPoints)}</strong> — <a href="student/rewards.php" target="_blank" class="font-bold underline" style="color:var(--cs-green);">Xem chi tiết tại mục Ví thưởng.</a>
                    </div>
                </div>`;
            }
            return `<div class="mt-2.5 p-3.5 rounded-xl bg-gradient-to-r from-amber-500/15 to-emerald-500/15 border border-amber-400/45 text-left space-y-1">
                <div class="text-xs sm:text-sm font-extrabold text-emerald-300">
                    🎉 Chúc mừng em! Em vừa nhận được <strong class="text-amber-300">+${fmtPts(currentPoints)} thưởng</strong> vào Ví!
                </div>
                <div class="text-[11px] text-slate-300">
                    Mức điểm thưởng cao nhất hiện tại của bài này: <strong class="text-white">${fmtPts(bestPoints)}</strong> — <a href="student/rewards.php" target="_blank" class="font-bold text-amber-300 underline">Xem chi tiết tại mục Ví thưởng.</a>
                </div>
            </div>`;
        }

        // Trường hợp 2: Có điểm thưởng nhưng không vượt mức cũ
        if (currentPoints > 0) {
            if (isCsTheme) {
                return `<div class="rounded-2xl p-3.5 text-left space-y-1" style="background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);">
                    <div class="text-xs sm:text-sm font-bold cs-accent">
                        👏 Làm tốt lắm! Kết quả lần này tương ứng <strong>+${fmtPts(currentPoints)}</strong> (Bài này đã bảo toàn mức cao nhất trước đó là <strong>${fmtPts(prevBestPoints)}</strong>).
                    </div>
                    <div class="text-[11px] cs-muted">
                        <a href="student/rewards.php" target="_blank" class="font-bold underline cs-accent">Xem Ví thưởng →</a>
                    </div>
                </div>`;
            }
            return `<div class="mt-2.5 p-3 rounded-xl bg-sky-500/12 border border-sky-400/35 text-left space-y-1">
                <div class="text-xs font-bold text-sky-300">
                    👏 Làm tốt lắm! Kết quả lần này tương ứng <strong class="text-white">+${fmtPts(currentPoints)}</strong> (Bài này đã bảo toàn mức cao nhất trước đó là <strong class="text-amber-300">${fmtPts(prevBestPoints)}</strong>).
                </div>
            </div>`;
        }

        // Trường hợp 3: Không đạt thưởng (current_points == 0, tức điểm < 8.0)
        const prevNote = prevBestPoints > 0
            ? ` (Mức cao nhất bài này đang giữ: <strong>${fmtPts(prevBestPoints)}</strong>).`
            : '';
        if (isCsTheme) {
            return `<div class="rounded-2xl p-3.5 text-left space-y-1" style="background:rgba(245,158,11,0.10);border:1px solid rgba(245,158,11,0.30);">
                <div class="text-xs sm:text-sm font-extrabold" style="color:var(--cs-amber);">
                    💪 Cố lên nhé! Nhất định em sẽ làm được.
                </div>
                <div class="text-xs cs-muted">
                    Em vẫn còn cơ hội nhận Điểm thưởng ở các lần làm bài tiếp theo nếu đạt từ 8.0 điểm trở lên!${prevNote}
                </div>
            </div>`;
        }
        return `<div class="mt-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-left space-y-1">
            <div class="text-xs sm:text-sm font-extrabold text-amber-300">
                💪 Cố lên nhé! Nhất định em sẽ làm được.
            </div>
            <div class="text-[11px] text-slate-300">
                Em vẫn còn cơ hội nhận Điểm thưởng ở các lần làm bài tiếp theo nếu đạt từ 8.0 điểm trở lên!${prevNote}
            </div>
        </div>`;
    };
})(window);
