# Báo cáo đối chiếu bản 26/12/2026 so với bản 24/12/2026

So sánh giữa bản lưu 24/12/2026 08:26 và web thật `https://teenschools.edu.vn/` cập nhật lúc 17:05 ngày 26/12/2026.

## Rà soát sâu bổ sung (tối 26/12/2026, sau bản 22:06)

Quét lại toàn bộ link, mã JavaScript, CSS và dữ liệu API của bản 22:06 rồi đối chiếu web thật. Web không có thay đổi mới nào sau 17:05 (60 địa chỉ kiểm tra không có ngày sửa mới hơn; chỉ khác kích thước do bản lưu đã bỏ script thống kê).

- **Trang bị bỏ sót:** `luyenvatly.php` (Phòng Luyện Thi Vật Lý Mục Tiêu 8+) và 3 biến thể `?grade=10|11|12`; `scratch_embed.php` (khung Scratch 3.0 nhúng iframe); `camap-embed/index.html` (game Cá Mập bản nhúng).
- **Tệp tĩnh thiếu:** `assets/jszip.min.js`, `assets/docx-preview.min.js` (bản trang thi thử gọi trực tiếp), `assets/js/chess_app.js`, `chess_assets.js`, `chess_engine.js`, `assets/images/chess_desk_teenschools.jpg`, `assets/js/cpp_clang_worker.js`, `assets/js/pyodide_judge_worker.js`, 3 ảnh đại diện `assets/avatars/*.svg`, 8 ảnh bìa game `minigame/giai-tri/chung/the/*.jpg`, `tro24/puzzles.json`, 11 ảnh linh vật Cờ Tướng/Cờ Vua.
- **Bộ chạy Scratch/TurboWarp:** 6 gói JS `assets/scratch/tw/js/pentapod/*.js` (gồm gói 4,8 MB) và 147 tệp giao diện/âm thanh `assets/scratch/tw/static/assets/*` (svg, png, mp3, woff2).
- **Đề thi Word:** 13 tệp `.docx` trong `/uploads/exams/` dùng cho 14 đề thi thử cho khách.
- **API công khai mới:** 14 `api/exam_leaderboard.php?exam_id=<id>`, 4 `api_camap.php?action=get_leaderboard` (today/tuần/tháng/all_time), 16 bảng xếp hạng tuần/tháng của Toán và Vật lý, 4 của Luyện gõ, 8 file cấu hình Scratch (bài 3–10). `api_chess_game.php` trả dữ liệu tạm (bảng xếp hạng rỗng) và các action còn lại là POST.
- **Bài học trích đủ:** 17 bài Python (`api/lessons/python`), 10 bài Scratch (`api/lessons/scratch`) kèm 2 tệp SVG minh họa, 20 bài Python DSA (`api/lessons/python_dsa`, trang công khai `/hoc_python_dsa`). Nội dung không chứa tiến độ hay thông tin cá nhân.
- **Không tải (giữ nguyên quyết định cũ):** phim `.mp4`, trang `/student/*`, API tiến độ/bài nộp của tài khoản, file 404 (`thay_kiem.glb`, `/three/addons/*`, `/tu_luu.sb3`, worker TurboWarp 404).
- **Số lượng sau rà soát:** 36 trang gốc, 107 trang lọc, 148 tệp game mini, 275 tệp `api/`, 921 tệp `assets/`, 13 đề Word trong `uploads/exams/`, 1.465 khóa trong `docs/url-map.json`.

## Tổng quan số lượng

| Hạng mục | Bản 24/12 | Bản 26/12 | Thay đổi |
| --- | ---: | ---: | --- |
| Trang HTML (gốc + lọc) | 105 | 138 | +11 trang gốc, +19 trang lọc mới, +3 biến thể bảng vàng theo tuần/tháng; 13 nhóm trang đổi nội dung |
| Game mini tĩnh | 0 | 6 game + 114 file phụ trợ | `pages/minigame/giai-tri/` |
| File tĩnh `assets/` | 126 | 759 | +200 file thiếu (112 mp3 lab 3D, 41 font, 17 ảnh Python, JS/CSS khóa học, JSON quick-check, 2 CSS Tailwind, logo), +406 ảnh bài học, +19 phụ đề video, +8 file trích từ trang sau đăng nhập |
| File đổi nội dung | — | 3 | `assets/theme.css`, `assets/js/solar_system_3d.js`, `assets/js/vatly_teacher_exam_tools.js`; `?v=` đổi: `theme.css` lên 8.2, `solar_system_3d.js` lên 29 |
| Dữ liệu API JSON | 169 | 177 | 99 file đổi (91 bài Vật lý: 22 lớp 10, 32 lớp 11, 37 lớp 12; 8 bảng xếp hạng), 8 địa chỉ API mới, thêm 4 bài Python/Scratch + 2 cấu hình trích từ HTML |
| Tài liệu Word | 11 | 11 | Không đổi |
| Thư viện offline `vendor/` | 104 | 106 | Cập nhật `chart.umd.min.js`, `sweetalert2.all.min.js`; thêm `jszip`, `docx-preview` |

## Trang mới

- Trang gốc: `bang_vang.php`, `co_vua.php`, `giai_tri.php`, `camap.php`.
- Trang lọc: `bang_vang.php?game={camap,chess,math,physics,typing}&period={all,week,month}` và 14 đề thi thử cho khách `/student/take_exam.php?id=<N>&guest=1` (N = 116, 118, 120, 125, 140–145, 158, 159, 171, 172).
- Game mini trong `pages/minigame/giai-tri/`: `caro`, `cotuong`, `covay`, `muachu`, `trinho`, `tro24` cùng thư mục `chung/`.
- Mới: `/manifest.json` của web (xem ghi chú trong `docs/api-and-issues.md`; không lưu vào repo).

## Dữ liệu bài học

- 91 bài Vật lý đổi đề kiểm tra / bài tập về nhà; lý thuyết và media không đổi; tổng cộng thêm 60 câu trắc nghiệm.
- 8 bảng xếp hạng đổi số mục (Toán, Lý, Typing).
- API mới (dữ liệu khách): `api_vatly{10,11,12}_lesson.php?action=get_student_progress`, `action=get_my_submissions`, `api_course_exam_start.php?course=vatly10&lesson_id=4`, `api_scratch_lesson.php?action=get_student_progress&class_id=1`.
- 19 file `assets/videos/vatly10|vatly12/*_chapters.json`.

## Sau đăng nhập (tài khoản học sinh, 26/12/2026)

- Mở được: `/hoc_python`, `/hoc_toan10_online`, `/hoc_gophim`, `/scratch`.
- Python mở bài 1–2 (ngoài ra 4, 7, 11, 14); nội dung bài nằm sẵn trong HTML `/hoc_python`, không có action `get_lesson_content`.
- Scratch mở bài 1–2; nội dung nằm trong HTML `/hoc_scratch`, `api_scratch_lesson.php` chỉ có `get_lesson_settings`.
- Toán 10: khóa toàn bộ 27 bài (`unlocked_lessons: []`).

## Bản 24/12/2026 (so với 02/12/2026)


So sánh giữa bản lưu cũ trong `teenschools-local` (chụp ngày 02/12/2026) và web thật `https://teenschools.edu.vn/` kiểm tra ngày 24/12/2026.

## Tổng quan số lượng

| Hạng mục | Bản cũ (02/12) | Bản mới (24/12) | Thay đổi |
| --- | ---: | ---: | --- |
| Trang HTML (tính cả query lọc) | 44 | 105 | +61 trang (30 trang gốc, 75 trang lọc/khóa học) |
| Asset (ảnh, JS, CSS, logo) | 99 | 125 | +27 file mới, 0 file bị xóa |
| Tài liệu Word (`.docx`) | 11 | 11 | Đổi từ đuôi `.php` sang đúng tên `.docx` |
| Dữ liệu API JSON mở | 61 | 169 | +108 file (gồm 103 bài học mở Vật lý 10/11/12, `testimonial`, `python_progress`, `arena_status`) |
| Thư viện offline (`vendor/`) | 3 nhóm | 9 nhóm | Thêm MathJax 3, Chart.js, Ace Editor (`1.32.2` & `1.32.7`), SweetAlert2, `canvas-confetti`, Three.js `0.160.0` |

## Các nhóm trang mới phát hiện

Bản cũ chưa có những đường dẫn sau:

- `roadmap.php` (kèm `?level=tieuhoc`, `?level=thcs`, `?level=thpt`)
- `course_detail.php` (12 khóa: `vatly10`, `vatly11`, `vatly12`, `toan10`, `toan11`, `toan12`, `toan_thcs`, `khtn_thcs`, `toan_tuduy`, `python`, `python_dsa`, `scratch`)
- `hoc_toan10_online.php` (lưu ý: chưa đăng nhập sẽ chuyển về trang `login.php`)
- `hoc_hoahoc_online.php` (kèm `?grade=10`, `11`, `12`)
- `he_mat_troi.php` (mô phỏng Hệ Mặt Trời 3D bằng Three.js)
- `lab_vatly_3d.php`
- Các bộ lọc mới ở `luyen_thi.php` (`subject=1`, `subject=3`, `grade=10/11/12`), `mophong_vatly.php` (`grade=10/11/12`), `tai_lieu.php` (`cat=hoa_hoc`, các bộ lọc theo lớp 10/11/12), và `vatly_doisong.php` (`subject=vatly`).

## Asset mới bổ sung (27 file)

- 10 ảnh chân dung mới của thầy Kiểm: `assets/images/thay_kiem_poses/TK_01.png` đến `TK_10.png`
- 4 file JS trong `assets/js/`: `pyodide_judge_worker.js`, `quiz_stability_guard.js`, `short_answer_helper.js`, `vatly_teacher_exam_tools.js`
- Giao diện & thư viện: `assets/logo.png`, `assets/reward-banner.js`, `assets/scratchblocks.min.js`, `assets/scratchblocks-translations.js`
- 9 logo dự phòng theo khối ngành trong `assets/unis/`: `uni_econ.svg`, `uni_general.svg`, `uni_law.svg`, `uni_med.svg`, `uni_military.svg`, `uni_music.svg`, `uni_police.svg`, `uni_sports.svg`, `uni_tech.svg`

Ngoài ra, các file đã có ở bản cũ như `assets/js/solar_system_3d.js`, `assets/theme.css`, `assets/theme-guard.js`, `assets/js/physics_sim_*.js`, và logo trong suốt đều được tải lại bản mới nhất đang chạy trên web gốc.

## Vì sao không tải riêng hàng trăm trang `?bai=N`?

Khi kiểm tra thực tế, mỗi trang bài học Vật lý 10 (`hoc_vatly10_online.php?bai=4`, `?bai=5`, `?bai=70`) đều nặng ~607 KB và mỗi trang Toán 10 (`?bai=1`, `?bai=2`) nặng ~160 KB vì toàn bộ danh sách bài học đã nằm sẵn trong HTML của trang gốc. Tải riêng ~700 link `?bai=N` sẽ làm repo phình thêm khoảng 360 MB mà không có dữ liệu mới. Bản này giữ trang gốc của từng môn để đủ dữ liệu khi làm lại web.

## Dọn dẹp so với bản cũ

- Xóa bộ ảnh SVG trang trí `.github/atelier/`.
- Xóa các file `.php` nằm rời ở thư mục gốc, chuyển vào `pages/` và `pages/queries/`.
- Đổi 62 dữ liệu API sang thư mục `api/` với đuôi `.json` đúng định dạng.
- Đổi 11 file Word từ tên băm `.php` sang `documents/<tên_gốc>.docx`.
- Bỏ thư mục cũ trùng lặp (`_meta/`, `verification/`, `gate.yaml`, các script cũ).
