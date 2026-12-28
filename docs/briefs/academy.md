# TeenSchools Academy · Đợt 1

## Mục tiêu
Bản duyệt Đợt 1 giữ đường dẫn, logo, mô hình hành tinh 3D và ảnh thật. Chủ dự án muốn nhận ra trang gốc ngay cả khi thay kiểu trình bày. Đã cân nhắc trang giới thiệu toàn màn hình, các thẻ chức năng và cách đọc như mục lục sách. Chọn hai cách trình bày cho hai công việc cụ thể.

- Đầu trang theo phong cách áp phích thiên văn. Màn rộng đặt tiêu đề bên trái và hoạt cảnh thật bên phải. Hai thông báo nằm chung một hàng. Sáu đường vào bài luôn nằm dưới cảnh chính. Montserrat dành cho phần đọc, Dancing Script dành cho nét chữ ngay bên tên trường và chữ ký.
- Phần học theo phong cách sách bài tập. Mục lục, bảng điểm hai cột, các dòng tên bài và tên tác giả dùng chữ xanh đậm trên giấy sáng. Một thí nghiệm con lắc nằm giữa chương trình học và danh sách bài miễn phí. Nền kẻ ô gợi giấy vẽ đồ thị. Ở 390 px, hai cột chuyển thành một, nút tìm đặt ngay cạnh tên mục.

## Source coverage
Tra studio-search 'hero' lần lượt với pinui, threeui, motionsites, lucianlabs, codefronts, getlayers. Tra 'planet' cho ThreeUI và 'space' cho MotionSites. Chỉ mục tại `$STUDIO_ROOT/source/index.sqlite`. Thư mục mẫu rời trên máy thiếu, đọc trực tiếp tệp thật qua GitHub. Bản đồ điều chỉnh cho trang này gồm 8 chi tiết, 6 chi tiết đầu kế thừa cấu trúc hoặc hành vi từ các mẫu sau.

1. [Pin UI Orbit Hero](https://github.com/broamstuck-cybr/SOURCEOFKNOWLEDGFORAI/tree/main/sources/pinui/blocx/orbit-hero) · lề 5,56vw, sân khấu tràn khung, menu đóng khi nhấn Esc.
2. OrbitHero.tsx và orbit-hero.css · chuyển động chạy trong vùng nhìn, cubic-bezier(.16,1,.3,1).
3. [Pin UI Storybook Hero](https://github.com/shadcn-labs/Pin-UI/blob/main/components/blocks/demo/StorybookHero.tsx) · hai dòng, chữ xuất hiện theo nhóm, ba hành động, ánh sao lệch nhịp.
4. [ThreeUI Orbital Dust](https://github.com/broamstuck-cybr/SOURCEOFKNOWLEDGFORAI/blob/main/sources/threeui/items/backgrounds/orbital-dust.md) · tham khảo phân lớp ánh sao quanh trục nghiêng. Quỹ đạo và camera dùng nguyên bản của thầy.
5. [MotionSites Space Voyage](https://github.com/broamstuck-cybr/SOURCEOFKNOWLEDGFORAI/blob/main/sources/motionsites/prompts/creative/space-voyage.md) · chuyển cảnh từ phim sang không gian, đi giữa các hành tinh.
6. [Nebula Hero](https://github.com/broamstuck-cybr/SOURCEOFKNOWLEDGFORAI/blob/main/sources/motionsites/prompts/space/nebula-hero.md) · xếp tầng cảnh và tách phần trời trên điện thoại.
7. Chọn cấp học bên mục lục môn, danh mục 109 bài từ bản lưu của trường.
8. Hai chân dung lệch tỷ lệ, chó Shiba của chủ dự án và trang trí theo lịch Việt Nam.

## Điều hướng sau lượt xem thử
Bỏ ba cụm tròn của mẫu Floating Island. Dùng thanh liền với dấu sao trượt theo vị trí chọn từ [Animated Underline Tabs](https://codefronts.com/navigation/css-responsive-navbar/css-animated-underline-tabs-navbar/), cách ghép biểu tượng và nhãn của [Icon Dot Indicator](https://codefronts.com/navigation/css-responsive-navbar/css-icon-dot-indicator-navbar/) và liên kết con của [Mega Menu Dropdown](https://codefronts.com/navigation/css-responsive-navbar/css-mega-menu-dropdown-navbar/). Sáu nhóm theo thanh điều hướng gốc. Dùng biểu tượng ở bên trong menu con. Áp dụng cách tính vị trí mục đang chọn và chuyển bằng phím mũi tên từ [Pin UI Liquid Tabs](https://github.com/broamstuck-cybr/SOURCEOFKNOWLEDGFORAI/blob/main/sources/pinui/registry/liquid-tabs/LiquidTabs.tsx). Phím trái, phải cũng chuyển cấp học.

## Design & Technical Contract
HTML giữ tại pages/index.php, mô đun trong assets/academy, Three.js 0.169 từ vendor. Nền trời #040818, xanh lam #1e4994, nhấn vàng #ffcf69. Phần đọc dùng chữ #0b1b39 trên nền #f7f8fc. Montserrat và Dancing Script tự lưu. Tách cảnh, hiệu ứng tuyết, hành tinh và chữ để giữ độ tương phản. Cho qua phim, giới hạn độ phân giải, dừng chuyển động mô hình khi tắt hiệu ứng và cho thu thú cưng. Kiểm tra 1440, 768 và 390 px. Khu vực khác giữ bản lưu, chưa kết nối dữ liệu cá nhân hay xác thực.
