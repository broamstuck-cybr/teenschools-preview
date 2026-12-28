# Ghi nhận khu vực học sinh sau đăng nhập

Thông tin khảo sát ngày 24/12/2026 ở chế độ chỉ đọc (không lưu tên, email, số điện thoại, ID cá nhân, cookie hay token phiên đăng nhập).

## 1. Các trang trong `/student/*`

- `/student/dashboard.php` — Tổng quan học tập (thẻ thống kê, tiến độ, lịch sử luyện đề, bài thi đang chờ)
- `/student/classroom.php` và `/student/class_exams.php?id=<class_id>` — Lớp học và đề thi theo lớp
- `/student/courses.php` — Danh sách khóa học
- `/student/exams.php`, `/student/exam_waiting.php?id=<exam_id>`, `/student/review_exam.php?id=<attempt_id>` — Bài thi, phòng chờ và xem lại bài
- `/student/grades.php` — Bảng điểm
- `/student/rewards.php` — Ví thưởng TeenCoin
- `/student/profile.php` — Hồ sơ cá nhân
- `/student/join_class.php` — Vào lớp bằng mã
- `/auth/logout.php` — Đăng xuất

## 2. Trang `hoc_toan10_online.php` (Toán 10 — Kết Nối Tri Thức)

- Khi đã đăng nhập: trả HTTP 200 (khách chưa đăng nhập sẽ bị chuyển về `/login`).
- Có **27 bài học** chia làm **9 chương** (`Ch.1: 2, Ch.2: 2, Ch.3: 2, Ch.4: 5, Ch.5: 3, Ch.6: 4, Ch.7: 4, Ch.8: 3, Ch.9: 2`).
- Trên tài khoản học sinh đã kiểm tra: `unlocked_lessons: []` (chưa mở bài nào; nội dung bài học trả `locked: true`).
- Tài nguyên mới phát hiện và đã bổ sung vào repo:
  - `assets/js/course_quiz_shuffle.js` (7.502 byte)
  - `vendor/mathlive/mathlive.min.js` (803.865 byte)
- API mới phát hiện:
  - `api_toan10_lesson.php?action=get_progress`
  - `api_toan10_lesson.php?action=get_lesson_content&lesson_id=<id>`

## 3. Trạng thái mở khóa & cấu trúc API bài học

| API | Trạng thái trên tài khoản học sinh | Cấu trúc dữ liệu chính |
| --- | --- | --- |
| `api_vatly10_lesson.php` | Đang mở 32 bài (đã lưu ở `api/lessons/vatly10/`); bài 1–2 vẫn khóa (`7.5/10`) | `lesson` (`theory_sections`, `method_types`, `sample_exercises`, `practice_exercises`, `exam`, `homework`), `media` |
| `api_vatly11_lesson.php` | Đang mở 34 bài (đã lưu ở `api/lessons/vatly11/`) | Tương tự Vật lý 10 |
| `api_vatly12_lesson.php` | Đang mở 37 bài (đã lưu ở `api/lessons/vatly12/`) | Tương tự Vật lý 10, kèm `media.video_url` |
| `api_toan10_lesson.php` | 0/27 bài mở trên tài khoản kiểm tra | `get_progress`, `get_lesson_content` |
| `api_python_lesson.php` | 17 bài tổng cộng, tài khoản mở 6 bài (2 bài học thử) | `get_progress` |
| `api_scratch_lesson.php` | Đã đăng nhập lấy được `get_lesson_settings` (không bị chặn giới hạn 3 lần như khách) | `pass_score`, `teacher_custom_theory`, `teacher_custom_exercises` |

## 4. 19 video bài học MP4 phát hiện từ `api/lessons/`

Đã đóng gói nguyên cấu trúc thư mục (`assets/videos/vatly10/` và `assets/videos/vatly12/`) và lưu tại [GitHub Release `media-assets`](https://github.com/broamstuck-cybr/teenschools-local/releases/tag/media-assets) dưới tên `teenschools-lesson-videos.tar` (`87,603,200` byte, ~83,5 MB, SHA-256 `2a29f491ab20e7088e44ccfeadd1caec8d7ac3affa78db1b351f7c96ab3d936f`):

- Vật lý 10 (2 video): `bai_04.mp4`, `bai_05.mp4`
- Vật lý 12 (17 video): `bai_01.mp4` đến `bai_15.mp4`, `bai_26.mp4`, `bai_27.mp4`

Lệnh tải và giải nén vào đúng vị trí:

```bash
gh release download media-assets --repo broamstuck-cybr/teenschools-local --pattern teenschools-lesson-videos.tar
tar -xf teenschools-lesson-videos.tar
rm -f teenschools-lesson-videos.tar
```


## Cập nhật 26/12/2026 (tài khoản học sinh)

- Mở được các trang `/hoc_python` (khách cũng mở được), `/hoc_toan10_online`, `/hoc_gophim`, `/scratch`.
- Python: 17 bài, tài khoản mở bài 1, 2, 4, 7, 11, 14; nội dung bài nằm trong biến `__TSD_hoc_python[0]` của HTML `/hoc_python` (không có action `get_lesson_content`). Đã trích bài 1–2 vào `api/lessons/python/lesson_001.json`, `lesson_002.json`.
- Scratch: 10 bài trong `__TSD_hoc_scratch[1]` của HTML `/hoc_scratch`; tài khoản mở bài 1–2. Đã trích bài 1–2 vào `api/lessons/scratch/lesson_001.json`, `lesson_002.json` và lưu cấu hình `get_lesson_settings` thành `lesson_00N_settings.json`.
- Toán 10: vẫn khóa toàn bộ 27 bài (`unlocked_lessons: []`); `api_toan10_lesson.php?action=get_lesson_content` trả `locked: true`.
- Vật lý 10/11/12: số bài mở không đổi (32/34/37); 97 bài còn lại vẫn khóa.
- Luyện gõ `/hoc_gophim`: `api_typing_lesson.php` có 15 bài; tài khoản chưa mở thêm bài nào.
- Không lưu trang `/student/*`, không lưu file tiến độ hay bài nộp của tài khoản.
