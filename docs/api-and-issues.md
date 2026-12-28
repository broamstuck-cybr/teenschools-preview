# Ghi chú API backend và lỗi nhỏ trên web gốc

## 1. Các phần chỉ chạy khi có source PHP + MySQL

Repo này chỉ lưu phần HTML, CSS, JS, tài nguyên và dữ liệu GET mở từ web thật. Những chức năng sau nằm ở phía server nên không có mã nguồn trong repo:

- Đăng nhập / đăng ký (`/auth/*`) và khu vực học sinh sau đăng nhập (`/student/*`, `/teacher/*`, `/admin/*`).
- Trang `hoc_toan10_online.php` hiện chuyển hướng người chưa đăng nhập sang `/login?from=toan10&redirect=hoc_toan10_online.php`.
- Các thao tác gửi dữ liệu (POST) hoặc gọi AI:
  - `api_register_consult.php` (gửi form đăng ký tư vấn)
  - `api_assistant.php` (trợ lý chat nổi)
  - `api_math_game.php?action=save_score`
  - `api_physics_game.php?action=save_score`, `arena_start`, `arena_answer`, `arena_status`, `arena_get_stage`
  - `api_typing_game.php?action=save_score` và `use_ai=1`
  - `api_course_anticheat.php`
  - `api_vatly10_lesson.php`, `api_vatly11_lesson.php`, `api_vatly12_lesson.php`
  - `api_python_lesson.php`, `api_python_dsa_lesson.php`, `api_scratch_lesson.php`
  - `/api/exam_leaderboard.php?exam_id=...`
  - `teacher/api_target_room.php`

## 2. Lỗi nhỏ phát hiện trên web gốc (nên tránh khi làm lại)

- **Link bị mã hóa lặp `&amp;` trên `scratch.php`:** trang gốc sinh ra các đường dẫn như `scratch.php?lesson=1&amp;amp;ex=1` và `scratch.php?lesson=1&amp;amp;hw=1` lặp nhiều lớp. Repo đã bỏ qua các link lỗi này.
- **Link escape `\u0026` trong JS ở `luyen_thi.php`:** một số chuỗi JS chứa `/luyen_thi.php?grade=10\u0026subject=toan` thay vì `&`.
- **Link rỗng `lab_vatly_3d.php?lab=`:** xuất hiện trong HTML mà chưa truyền giá trị tham số `lab`.
- **Đánh giá phụ huynh/học sinh đang trống:** `api_testimonial.php?page=1` trả về `items: []`, `total: 0`, nên khối `#verifiedTestimonialsGrid` ở trang chủ hiện chưa có dữ liệu.
- **Tài liệu Word bị trùng nội dung thật sự trên server gốc:** trong 11 file `.docx` ở `documents/`, 9 file `id=1..9` có **cùng mã kiểm tra SHA-256 (`eef012b677b7`, 23.393 byte)**. Chỉ có `id=10` (`Bo_Cau_Hoi_RIASEC_Chuan_Hoa_60.docx`) và `id=11` (`Kich_Ban_Phat_Trien_EduFit_AI_Antigravity.docx`) là file riêng. Nên xin thầy lại 9 file gốc khi làm lại web.
- **Video hero 149 MB:** `Multi/Video_EduFitAI.mp4` vượt giới hạn 100 MB/file của GitHub nên được đưa vào `.gitignore`.


## Cập nhật 26/12/2026

- Endpoint JSON công khai mới (lưu dữ liệu khách): `api_vatly{10,11,12}_lesson.php?action=get_student_progress`, `api_vatly{10,11,12}_lesson.php?action=get_my_submissions&lesson_id=<id>`, `api_course_exam_start.php?course=vatly10&lesson_id=4`, `api_scratch_lesson.php?action=get_student_progress&class_id=1`.
- `api_python_dsa_lesson.php` yêu cầu đăng nhập (401); `api_vatly*_lesson.php?action=get_progress` cũng yêu cầu đăng nhập.
- `/manifest.json` có trên web (727 byte) nhưng hai ảnh icon nó nhắc tới (`/assets/images/icon-192.png`, `/assets/images/icon-512.png`) trả 404.
- `assets/models/thay_kiem.glb` được `lab_vatly_3d.php` nhắc tới nhưng 404 (trang đang tắt cờ dùng file này).
- Trang chủ gọi SweetAlert2 qua CDN `cdn.jsdelivr.net/npm/sweetalert2@11`; bản lưu dùng `/vendor/sweetalert2/sweetalert2.all.min.js`.
- Hai link Facebook trên trang chủ: `facebook.com/teenschoolsvn`, `facebook.com/thaykiem.vatlyvadoisong`.


## Rà soát sâu tối 26/12/2026

- `api/exam_leaderboard.php?exam_id=<id>` công khai cho 14 đề khách (116, 118, 120, 125, 140–145, 158, 159, 171, 172).
- `api_camap.php?action=get_leaderboard&timeframe={today,week,month,all_time}` công khai, hiện rỗng.
- Bảng xếp hạng tuần/tháng: `api_math_game.php`, `api_physics_game.php` (grade 10/11/12/all), `api_typing_game.php` (scope class/school).
- `api_chess_game.php`: trả `offline_db: true` (CSDL tạm ngoại tuyến, bảng xếp hạng rỗng); các action còn lại (`create_room`, `join_room`, `quick_match`, `record_move`, `record_match`, …) là POST.
- `api_typing_lesson.php` trả 401 với khách và rỗng khi gọi GET bằng tài khoản; `api_python_lesson.php?action=get_lesson_content` / `get_hw_sample_code` yêu cầu đăng nhập (bài 4 bị khóa xem code mẫu); `api_toan10_lesson.php?action=get_class_course_matrix` chỉ giáo viên.
- `/hoc_python_dsa` là trang công khai, chứa đủ 20 bài trong `__TSD_hoc_python_dsa[0]`; `api_python_dsa_lesson.php` vẫn cần đăng nhập.
- `/register.php` chuyển về `/login?tab=register` (cùng trang đăng nhập đã lưu); `/auth/login.php` trả 404.
- `/luyenvatly.php` và `?grade=10|11|12` dùng `teacher/api_target_room.php` (POST) và `api/exam_leaderboard.php`.
