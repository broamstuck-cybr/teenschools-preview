/**
 * TeenSchools Chess Visual Assets:
 * - Bộ quân cờ SVG hiện đại ánh kim 3D-shaded (Trắng ngà viền vàng kim / Đen obsidian viền vàng kim)
 * - 10 Đại Kiện Tướng STEM TeenSchools (tháp 10 cấp) với avatar SVG minh họa riêng & câu thoại
 * - 12 Chương Luật Chơi Cờ Vua Có Bàn Cờ Minh Họa Tương Tác
 */
(function (global) {
  'use strict';

  // =========================================================================
  // 1. BỘ QUÂN CỜ HIỆN ĐẠI VECTOR SVG (Sắc nét tuyệt đối ở mọi độ phân giải)
  // =========================================================================
  function buildPieceSvg(pieceInt) {
    const isWhite = pieceInt > 0;
    const type = Math.abs(pieceInt);
    const gid = (isWhite ? 'w' : 'b') + type;

    const fillMain = isWhite ? `url(#ts-grad-w)` : `url(#ts-grad-b)`;
    const strokeCol = isWhite ? '#1e293b' : '#fbbf24';
    const strokeAccent = isWhite ? '#b45309' : '#f59e0b';
    const innerLine = isWhite ? '#475569' : '#fde68a';
    const baseRim = isWhite ? '#f59e0b' : '#f59e0b';

    const defs = `
      <defs>
        <linearGradient id="ts-grad-w" x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="52%" stop-color="#f8fafc"/>
          <stop offset="100%" stop-color="#cbd5e1"/>
        </linearGradient>
        <linearGradient id="ts-grad-b" x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stop-color="#475569"/>
          <stop offset="42%" stop-color="#1e293b"/>
          <stop offset="100%" stop-color="#020617"/>
        </linearGradient>
        <filter id="ts-pshadow" x="-20%" y="-15%" width="140%" height="145%">
          <feDropShadow dx="0" dy="2.2" stdDeviation="1.6" flood-color="#000000" flood-opacity="0.48"/>
        </filter>
      </defs>`;

    let body = '';
    if (type === 1) {
      // TỐT (Pawn)
      body = `
        <g filter="url(#ts-pshadow)" stroke="${strokeCol}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
          <circle cx="22.5" cy="13.5" r="5.3" fill="${fillMain}"/>
          <path d="M16.5 21.5c1.5-2.2 10.5-2.2 12 0l-1.5 2.5h-9z" fill="${fillMain}"/>
          <path d="M18.2 24c0 4.5-3.7 8.5-5.7 11.5h20c-2-3-5.7-7-5.7-11.5z" fill="${fillMain}"/>
          <rect x="10.5" y="35.5" width="24" height="4" rx="2" fill="${fillMain}"/>
          <line x1="12.5" y1="35.5" x2="32.5" y2="35.5" stroke="${baseRim}" stroke-width="1.4"/>
        </g>`;
    } else if (type === 2) {
      // MÃ (Knight)
      body = `
        <g filter="url(#ts-pshadow)" stroke="${strokeCol}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
          <path d="M13 35.5c.8-5.5 4.2-8.2 5.4-12.3-2.6.8-5.8 1.5-7.4.2-1.4-1.1-.8-3.8 1.5-6.1 2.2-2.2 4.3-4.6 5.6-7.6.8-1.9 2.4-2.8 4.4-2.6l1.7-2.2c.6 1.3.7 2.8.4 3.9 5.3 2.1 8.9 7.8 8.9 16.5 0 4.2-.8 7.5-1.9 10.2z" fill="${fillMain}"/>
          <circle cx="19.8" cy="15.2" r="1.2" fill="${innerLine}" stroke="none"/>
          <path d="M14.3 20.6c.8-.5 1.7-.7 2.4-.5" stroke="${innerLine}" fill="none"/>
          <path d="M26 11.5c3.5 3.2 4.8 8.4 4.3 15.8" stroke="${strokeAccent}" stroke-width="1.3" fill="none"/>
          <rect x="9.5" y="35.5" width="26" height="4.2" rx="2" fill="${fillMain}"/>
          <line x1="11.5" y1="35.5" x2="33.5" y2="35.5" stroke="${baseRim}" stroke-width="1.5"/>
        </g>`;
    } else if (type === 3) {
      // TƯỢNG (Bishop)
      body = `
        <g filter="url(#ts-pshadow)" stroke="${strokeCol}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
          <circle cx="22.5" cy="7.5" r="2.6" fill="${baseRim}" stroke="${strokeCol}" stroke-width="1.3"/>
          <path d="M15.2 26.2c-2.6-4.2-1.6-10.7 7.3-15.8 8.9 5.1 9.9 11.6 7.3 15.8z" fill="${fillMain}"/>
          <path d="M19.5 18.5h6M22.5 15.5v6" stroke="${innerLine}" stroke-width="1.6"/>
          <path d="M15 26.2h15l-1.5 3.5h-12z" fill="${fillMain}"/>
          <path d="M16.8 29.7c-.8 2.4-3.3 4.3-5.3 5.8h22c-2-1.5-4.5-3.4-5.3-5.8z" fill="${fillMain}"/>
          <rect x="9.8" y="35.5" width="25.4" height="4.2" rx="2" fill="${fillMain}"/>
          <line x1="11.8" y1="35.5" x2="33.2" y2="35.5" stroke="${baseRim}" stroke-width="1.5"/>
        </g>`;
    } else if (type === 4) {
      // XE (Rook)
      body = `
        <g filter="url(#ts-pshadow)" stroke="${strokeCol}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
          <path d="M11.5 9.5h4.5v3.5h4.2V9.5h4.6v3.5H29V9.5h4.5v7.8l-3.2 2.4H14.7l-3.2-2.4z" fill="${fillMain}"/>
          <path d="M15.2 19.7h14.6l1.8 11.8H13.4z" fill="${fillMain}"/>
          <path d="M13.4 31.5h18.2l2.4 4H11z" fill="${fillMain}"/>
          <line x1="15.2" y1="19.7" x2="29.8" y2="19.7" stroke="${strokeAccent}" stroke-width="1.3"/>
          <rect x="9.5" y="35.5" width="26" height="4.2" rx="2" fill="${fillMain}"/>
          <line x1="11.5" y1="35.5" x2="33.5" y2="35.5" stroke="${baseRim}" stroke-width="1.5"/>
        </g>`;
    } else if (type === 5) {
      // HẬU (Queen)
      body = `
        <g filter="url(#ts-pshadow)" stroke="${strokeCol}" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">
          <circle cx="8" cy="13.5" r="2.2" fill="${baseRim}"/>
          <circle cx="14.8" cy="9.2" r="2.2" fill="${baseRim}"/>
          <circle cx="22.5" cy="7.5" r="2.5" fill="${baseRim}"/>
          <circle cx="30.2" cy="9.2" r="2.2" fill="${baseRim}"/>
          <circle cx="37" cy="13.5" r="2.2" fill="${baseRim}"/>
          <path d="M9.5 16l4.6 14.5h16.8L35.5 16l-6.3 7.8-6.7-12.8-6.7 12.8z" fill="${fillMain}"/>
          <path d="M14.1 30.5c4.5 1.8 12.3 1.8 16.8 0l2.1 5H12z" fill="${fillMain}"/>
          <path d="M14.8 31.3c4.2 1.5 11.2 1.5 15.4 0" stroke="${baseRim}" stroke-width="1.3" fill="none"/>
          <rect x="9.5" y="35.5" width="26" height="4.2" rx="2" fill="${fillMain}"/>
        </g>`;
    } else if (type === 6) {
      // VUA (King)
      body = `
        <g filter="url(#ts-pshadow)" stroke="${strokeCol}" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">
          <path d="M22.5 5.2v6.6M19.3 8.2h6.4" stroke="${baseRim}" stroke-width="2.4"/>
          <path d="M22.5 13c-3.2 0-4.6 2.1-4.6 4.4h9.2c0-2.3-1.4-4.4-4.6-4.4z" fill="${fillMain}"/>
          <path d="M12.5 30.5C7 22.8 9.2 16 14.5 16c3.2 0 6.2 2.2 8 5.2 1.8-3 4.8-5.2 8-5.2 5.3 0 7.5 6.8 2 14.5z" fill="${fillMain}"/>
          <line x1="22.5" y1="21" x2="22.5" y2="30.5" stroke="${innerLine}" stroke-width="1.4"/>
          <path d="M12.5 30.5c5 2 15 2 20 0l1.5 5H11z" fill="${fillMain}"/>
          <path d="M13.5 32.5c4.5 1.4 13.5 1.4 18 0" stroke="${baseRim}" stroke-width="1.4" fill="none"/>
          <rect x="9.5" y="35.5" width="26" height="4.2" rx="2" fill="${fillMain}"/>
        </g>`;
    }

    return `<svg class="ts-piece-svg" viewBox="0 0 45 45" aria-hidden="true" data-piece="${gid}">${defs}${body}</svg>`;
  }

  // Inline SVG IDs share the page namespace. A hidden lobby or avatar must
  // never supply the gradient or filter for a visible piece on the board.
  let svgSerial = 0;
  function svgInstance(markup) {
    const prefix = 'chess-' + (++svgSerial) + '-';
    return markup.replaceAll('id="', 'id="' + prefix).replaceAll('url(#', 'url(#' + prefix);
  }

  const PIECE_SVG_CACHE = {};
  function getPieceSvg(pieceInt) {
    if (!pieceInt) return '';
    if (!PIECE_SVG_CACHE[pieceInt]) {
      PIECE_SVG_CACHE[pieceInt] = buildPieceSvg(pieceInt);
    }
    return svgInstance(PIECE_SVG_CACHE[pieceInt]);
  }

  // =========================================================================
  // 2. 10 CẤP ĐỘ THƯƠNG HIỆU TEENSCHOOLS (HÀNH TRÌNH CHINH PHỤC ĐỈNH THÁP)
  // =========================================================================
  const TOWER_BOTS = [
    {
      level: 1, name: 'Học sinh TeenSchools', title: 'Gõ phím 10 ngón', elo: 600, points: 100,
      accent: '#38bdf8', bg: 'from-sky-500/25 to-blue-600/20', badge: 'Cấp 1',
      quoteStart: 'Chào mừng Học sinh TeenSchools! Cùng khởi động bàn cờ với những nước đi cơ bản nhé!',
      quoteWin: 'Khởi đầu thật mượt! Tiến thẳng lên Cấp 2 — Khám phá TeenSchools!',
      quoteLose: 'Chưa sao đâu, thử lại ván nữa là bạn vượt qua ngay!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b1)"/><rect x="11" y="19" width="42" height="26" rx="6" fill="#0f172a" stroke="#bae6fd" stroke-width="2"/><rect x="16" y="24" width="6" height="5" rx="1.5" fill="#38bdf8"/><rect x="24" y="24" width="6" height="5" rx="1.5" fill="#38bdf8"/><rect x="32" y="24" width="6" height="5" rx="1.5" fill="#fbbf24"/><rect x="40" y="24" width="8" height="5" rx="1.5" fill="#38bdf8"/><rect x="18" y="33" width="28" height="5" rx="2" fill="#e2e8f0"/><text x="32" y="57" text-anchor="middle" fill="#e0f2fe" font-size="9" font-weight="800" font-family="sans-serif">TS · LV1</text></svg>`,
    },
    {
      level: 2, name: 'Khám phá TeenSchools', title: 'Scratch 3.0', elo: 800, points: 200,
      accent: '#f59e0b', bg: 'from-amber-500/25 to-orange-600/20', badge: 'Cấp 2',
      quoteStart: 'Mình ghép từng khối lệnh Scratch 3.0 để tính nước ăn quân — bạn đỡ được không?',
      quoteWin: 'Tư duy khám phá quá bén! Mở khóa ngay Cấp 3 — Tốc độ TeenSchools!',
      quoteLose: 'Khối lệnh phản công Scratch 3.0 vừa chạy đúng kịch bản!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#ea580c"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b2)"/><path d="M14 17h11l3 4h8l3-4h11v13H14z" fill="#0f172a" stroke="#fef3c7" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 33h11l3 4h8l3-4h11v13H14z" fill="#1e293b" stroke="#fde68a" stroke-width="1.8" stroke-linejoin="round"/><circle cx="23" cy="24" r="2.2" fill="#fbbf24"/><circle cx="41" cy="24" r="2.2" fill="#fbbf24"/><rect x="22" y="39" width="20" height="3.2" rx="1.6" fill="#38bdf8"/><text x="32" y="57" text-anchor="middle" fill="#fffbeb" font-size="8.5" font-weight="800" font-family="sans-serif">SCRATCH</text></svg>`,
    },
    {
      level: 3, name: 'Tốc độ TeenSchools', title: 'Phản xạ bàn phím', elo: 1000, points: 300,
      accent: '#06b6d4', bg: 'from-cyan-500/25 to-sky-700/20', badge: 'Cấp 3',
      quoteStart: 'Phản xạ bàn phím siêu tốc kết hợp cờ vua! Nhớ để ý đồng hồ 60 giây nhé!',
      quoteWin: 'Nhanh và chuẩn xác! Chào đón bạn lên Cấp 4 — Kỹ sư trẻ TeenSchools!',
      quoteLose: 'Nhịp độ tấn công chớp nhoáng đã tạo nên sự khác biệt!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#22d3ee"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b3)"/><polygon points="35,10 19,34 31,34 28,51 45,27 33,27" fill="#fde047" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/><text x="32" y="58" text-anchor="middle" fill="#ecfeff" font-size="8.5" font-weight="800" font-family="sans-serif">SPEED TS</text></svg>`,
    },
    {
      level: 4, name: 'Kỹ sư trẻ TeenSchools', title: 'Python 3', elo: 1200, points: 400,
      accent: '#3b82f6', bg: 'from-blue-500/25 to-indigo-600/25', badge: 'Cấp 4',
      quoteStart: 'def best_move(): Mình sẽ dùng Python 3 để kiểm soát trung tâm bàn cờ ngay!',
      quoteWin: 'Tư duy kỹ sư xuất sắc! 100% test case passed — lên Cấp 5 thôi!',
      quoteLose: 'Thuật toán Python 3 vừa tìm ra nước chiếu bất ngờ!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b4)"/><rect x="11" y="13" width="42" height="34" rx="8" fill="#0b1120" stroke="#60a5fa" stroke-width="2"/><path d="M23 24l-6 6 6 6M41 24l6 6-6 6M34 22l-4 16" stroke="#fbbf24" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="32" y="57" text-anchor="middle" fill="#dbeafe" font-size="8.5" font-weight="800" font-family="sans-serif">PYTHON 3</text></svg>`,
    },
    {
      level: 5, name: 'Thuật toán TeenSchools', title: 'DSA & Tư duy cấu trúc', elo: 1400, points: 500,
      accent: '#10b981', bg: 'from-emerald-500/25 to-teal-700/25', badge: 'Cấp 5',
      quoteStart: 'Mình dùng cây tìm kiếm và tư duy cấu trúc DSA — cẩn thận bẫy chiến thuật nhé!',
      quoteWin: 'Tối ưu tuyệt đối! Bạn đã phá giải trọn vẹn cây chiến thuật DSA!',
      quoteLose: 'Nhánh tìm kiếm tối ưu đã khóa chặt mọi lối thoát của Vua!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#0f766e"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b5)"/><line x1="32" y1="18" x2="19" y2="33" stroke="#d1fae5" stroke-width="2.5"/><line x1="32" y1="18" x2="45" y2="33" stroke="#d1fae5" stroke-width="2.5"/><line x1="19" y1="33" x2="14" y2="45" stroke="#a7f3d0" stroke-width="2"/><line x1="19" y1="33" x2="25" y2="45" stroke="#a7f3d0" stroke-width="2"/><line x1="45" y1="33" x2="39" y2="45" stroke="#a7f3d0" stroke-width="2"/><line x1="45" y1="33" x2="50" y2="45" stroke="#a7f3d0" stroke-width="2"/><circle cx="32" cy="18" r="6" fill="#fbbf24" stroke="#0f172a" stroke-width="1.8"/><circle cx="19" cy="33" r="5" fill="#0f172a" stroke="#6ee7b7" stroke-width="2"/><circle cx="45" cy="33" r="5" fill="#0f172a" stroke="#6ee7b7" stroke-width="2"/><circle cx="14" cy="45" r="3.5" fill="#ecfdf5"/><circle cx="25" cy="45" r="3.5" fill="#ecfdf5"/><circle cx="39" cy="45" r="3.5" fill="#ecfdf5"/><circle cx="50" cy="45" r="3.5" fill="#ecfdf5"/><text x="32" y="58" text-anchor="middle" fill="#d1fae5" font-size="8.5" font-weight="800" font-family="sans-serif">DSA PRO</text></svg>`,
    },
    {
      level: 6, name: 'Thủ lĩnh tư duy TeenSchools', title: 'Toán học', elo: 1600, points: 600,
      accent: '#ec4899', bg: 'from-pink-500/25 to-purple-700/25', badge: 'Cấp 6',
      quoteStart: 'Mỗi thế cờ là một bài toán tối ưu. Hãy thể hiện bản lĩnh Thủ lĩnh tư duy!',
      quoteWin: 'Hoàn mỹ! Tư duy Toán học và logic bàn cờ đạt điểm 10 tuyệt đối!',
      quoteLose: 'Một chuỗi tính toán phối hợp đã khép lại ván đấu!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b6" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ec4899"/><stop offset="100%" stop-color="#7e22ce"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b6)"/><path d="M14 40l4-18 10 9 4-14 4 14 10-9 4 18z" fill="#fde047" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/><rect x="15" y="42" width="34" height="5" rx="2.5" fill="#fef08a" stroke="#0f172a" stroke-width="1.6"/><text x="32" y="58" text-anchor="middle" fill="#fce7f3" font-size="8.5" font-weight="800" font-family="sans-serif">MATH TS</text></svg>`,
    },
    {
      level: 7, name: 'Mô phỏng TeenSchools', title: 'Lab 3D', elo: 1800, points: 700,
      accent: '#0ea5e9', bg: 'from-sky-500/25 to-cyan-700/25', badge: 'Cấp 7',
      quoteStart: 'Mình đã mở Sách Khai Cuộc và quan sát toàn bàn cờ từ không gian Lab 3D!',
      quoteWin: 'Quá bản lĩnh! Bạn đã vượt qua quỹ đạo và tiến vào Top 3 tầng đỉnh cao!',
      quoteLose: 'Mọi sơ hở phòng ngự đều hiện rõ dưới góc nhìn mô phỏng 3D!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b7" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b7)"/><ellipse cx="32" cy="30" rx="22" ry="9" transform="rotate(-22 32 30)" fill="none" stroke="#38bdf8" stroke-width="2.4"/><circle cx="32" cy="30" r="10" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.5"/><circle cx="49" cy="22" r="3.8" fill="#22d3ee"/><circle cx="15" cy="38" r="2.8" fill="#f472b6"/><text x="32" y="57" text-anchor="middle" fill="#bae6fd" font-size="8.5" font-weight="800" font-family="sans-serif">LAB 3D</text></svg>`,
    },
    {
      level: 8, name: 'Vật Lý Vương TeenSchools', title: 'Đấu trường & Mục tiêu điểm cao', elo: 2000, points: 800,
      accent: '#eab308', bg: 'from-amber-500/25 to-blue-800/30', badge: 'Cấp 8',
      quoteStart: 'Áp lực Đấu trường Vật Lý Vương! Mọi sai lầm nhỏ đều sẽ bị trừng phạt ngay!',
      quoteWin: 'Đẳng cấp mục tiêu điểm cao! Chỉ còn 2 đỉnh cao cuối cùng của TeenSchools!',
      quoteLose: 'Cú phản công tốc độ ánh sáng của Vật Lý Vương đã định đoạt ván cờ!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b8" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b8)"/><ellipse cx="32" cy="29" rx="18" ry="7.5" transform="rotate(35 32 29)" fill="none" stroke="#fef08a" stroke-width="2.2"/><ellipse cx="32" cy="29" rx="18" ry="7.5" transform="rotate(-35 32 29)" fill="none" stroke="#38bdf8" stroke-width="2.2"/><circle cx="32" cy="29" r="4.5" fill="#ffffff"/><text x="32" y="57" text-anchor="middle" fill="#fef9c3" font-size="8.5" font-weight="800" font-family="sans-serif">VẬT LÝ 10+</text></svg>`,
    },
    {
      level: 9, name: 'Chiến lược TeenSchools', title: 'EduFit AI', elo: 2200, points: 900,
      accent: '#8b5cf6', bg: 'from-violet-500/30 to-indigo-800/30', badge: 'Cấp 9',
      quoteStart: 'EduFit AI đang dự phóng toàn bộ kịch bản trung – tàn cuộc. Hãy thể hiện bản lĩnh!',
      quoteWin: 'Xuất chúng! Cánh cổng gặp Quán quân TeenSchools đã chính thức mở ra!',
      quoteLose: 'Phân tích chiến lược EduFit AI đã khóa chặt mọi lối thoát!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b9" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#312e81"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b9)"/><circle cx="32" cy="29" r="16" fill="#0f172a" stroke="#c4b5fd" stroke-width="2"/><polygon points="32,15 36,26 46,29 36,32 32,43 28,32 18,29 28,26" fill="#fbbf24"/><circle cx="32" cy="29" r="3" fill="#0f172a"/><text x="32" y="57" text-anchor="middle" fill="#ede9fe" font-size="8.5" font-weight="800" font-family="sans-serif">EDUFIT AI</text></svg>`,
    },
    {
      level: 10, name: 'Quán quân TeenSchools', title: 'Tinh hoa toàn diện', elo: 2400, points: 1000,
      accent: '#fbbf24', bg: 'from-amber-400/35 via-yellow-500/20 to-indigo-700/35', badge: 'Cấp 10',
      quoteStart: 'Đỉnh Tháp Quán quân TeenSchools! Thắng ta để xưng Vương và cộng +1.000 điểm mỗi ván!',
      quoteWin: 'HUYỀN THOẠI! Bạn đã chinh phục Quán quân TeenSchools — Tinh hoa toàn diện!',
      quoteLose: 'Ngôi vị Quán quân TeenSchools luôn đầy thử thách. Rèn luyện thêm và quay lại chinh phục nhé!',
      avatar: `<svg viewBox="0 0 64 64" class="w-full h-full"><defs><linearGradient id="b10" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b10)"/><path d="M12 16l20-7 20 7v15c0 12-8.5 21-20 25-11.5-4-20-13-20-25z" fill="#091124" stroke="#fde047" stroke-width="2.4"/><path d="M21 22l5 5 6-7 6 7 5-5-2 9H23z" fill="#fbbf24"/><text x="32" y="45" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="900" font-family="sans-serif" letter-spacing="0.5">TS</text></svg>`,
    },
  ];

  // =========================================================================
  // 3. 12 CHƯƠNG LUẬT CHƠI CỜ VUA MINH HỌA TƯƠNG TÁC (MINI-BOARD SVG)
  // =========================================================================
  function renderMiniBoardSvg(cfg) {
    // cfg: { size: 5|8, pieces: [{r,c,p}], greens: [[r,c]], reds: [[r,c]], arrows: [[r1,c1,r2,c2]] }
    const N = cfg.size || 5;
    const cell = 160 / N;
    let rects = '';
    const greenSet = new Set((cfg.greens || []).map(([r, c]) => r + ',' + c));
    const redSet = new Set((cfg.reds || []).map(([r, c]) => r + ',' + c));

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const isDark = (r + c) % 2 === 1;
        let fill = isDark ? '#546b94' : '#e2e8f0';
        const key = r + ',' + c;
        if (greenSet.has(key)) fill = isDark ? '#059669' : '#34d399';
        if (redSet.has(key)) fill = '#ef4444';
        rects += `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="${fill}"/>`;
        if (greenSet.has(key) && !(cfg.pieces || []).some((x) => x.r === r && x.c === c)) {
          rects += `<circle cx="${c * cell + cell / 2}" cy="${r * cell + cell / 2}" r="${cell * 0.17}" fill="#ecfdf5" opacity="0.9"/>`;
        }
      }
    }

    let arrows = '';
    if (cfg.arrows && cfg.arrows.length) {
      arrows += `<defs><marker id="ts-arr" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#fbbf24"/></marker></defs>`;
      for (const [r1, c1, r2, c2] of cfg.arrows) {
        const x1 = c1 * cell + cell / 2, y1 = r1 * cell + cell / 2;
        const x2 = c2 * cell + cell / 2, y2 = r2 * cell + cell / 2;
        arrows += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round" marker-end="url(#ts-arr)" opacity="0.92"/>`;
      }
    }

    let pieces = '';
    for (const item of (cfg.pieces || [])) {
      const svgInner = getPieceSvg(item.p)
        .replace(/^<svg[^>]*>/, '')
        .replace(/<\/svg>$/, '');
      const pad = cell * 0.06;
      const sz = cell - pad * 2;
      pieces += `<svg x="${item.c * cell + pad}" y="${item.r * cell + pad}" width="${sz}" height="${sz}" viewBox="0 0 45 45">${svgInner}</svg>`;
    }

    return `<svg viewBox="0 0 160 160" class="w-full h-full rounded-xl overflow-hidden border border-slate-700/80 shadow-inner">${rects}${svgInstance(arrows)}${pieces}</svg>`;
  }

  const RULES_CHAPTERS = [
    {
      id: 1,
      title: '1. Bàn cờ & Cách xếp quân',
      short: '64 ô, mỗi bên 16 quân. Trắng luôn đi trước.',
      bullets: [
        'Bàn cờ gồm 8×8 = 64 ô xen kẽ sáng – tối. Góc dưới cùng bên phải luôn là ô sáng (h1 với Trắng).',
        'Mỗi bên có 16 quân: 1 Vua, 1 Hậu, 2 Xe, 2 Tượng, 2 Mã và 8 Tốt.',
        'Mẹo nhớ nhanh: "Hậu trắng ô trắng, Hậu đen ô đen" — Hậu luôn đứng ở cột d cùng màu với quân của nó.',
        'Quân Trắng luôn là người thực hiện nước đi đầu tiên của ván đấu.',
      ],
      board: {
        size: 8,
        pieces: [
          { r: 0, c: 0, p: -4 }, { r: 0, c: 1, p: -2 }, { r: 0, c: 2, p: -3 }, { r: 0, c: 3, p: -5 },
          { r: 0, c: 4, p: -6 }, { r: 0, c: 5, p: -3 }, { r: 0, c: 6, p: -2 }, { r: 0, c: 7, p: -4 },
          { r: 1, c: 0, p: -1 }, { r: 1, c: 1, p: -1 }, { r: 1, c: 2, p: -1 }, { r: 1, c: 3, p: -1 },
          { r: 1, c: 4, p: -1 }, { r: 1, c: 5, p: -1 }, { r: 1, c: 6, p: -1 }, { r: 1, c: 7, p: -1 },
          { r: 6, c: 0, p: 1 }, { r: 6, c: 1, p: 1 }, { r: 6, c: 2, p: 1 }, { r: 6, c: 3, p: 1 },
          { r: 6, c: 4, p: 1 }, { r: 6, c: 5, p: 1 }, { r: 6, c: 6, p: 1 }, { r: 6, c: 7, p: 1 },
          { r: 7, c: 0, p: 4 }, { r: 7, c: 1, p: 2 }, { r: 7, c: 2, p: 3 }, { r: 7, c: 3, p: 5 },
          { r: 7, c: 4, p: 6 }, { r: 7, c: 5, p: 3 }, { r: 7, c: 6, p: 2 }, { r: 7, c: 7, p: 4 },
        ],
      },
    },
    {
      id: 2,
      title: '2. Quân Vua (King)',
      short: 'Đi 1 ô theo mọi hướng. Mất Vua (chiếu hết) là thua.',
      bullets: [
        'Vua là quân quan trọng nhất: có thể đi 1 ô theo 8 hướng (ngang, dọc, chéo).',
        'Vua KHÔNG bao giờ được đi vào ô đang bị quân đối phương khống chế (bị chiếu).',
        'Hai quân Vua không bao giờ được đứng sát cạnh nhau.',
        'Trong tàn cuộc khi còn ít quân, hãy đưa Vua lên trung tâm để hỗ trợ Tốt phong cấp!',
      ],
      board: {
        size: 5,
        pieces: [{ r: 2, c: 2, p: 6 }],
        greens: [[1, 1], [1, 2], [1, 3], [2, 1], [2, 3], [3, 1], [3, 2], [3, 3]],
      },
    },
    {
      id: 3,
      title: '3. Quân Hậu (Queen)',
      short: 'Mạnh nhất bàn cờ (9 điểm): ngang, dọc và chéo.',
      bullets: [
        'Hậu kết hợp toàn bộ sức mạnh của Xe và Tượng: đi thẳng ngang, dọc hoặc chéo bao nhiêu ô tùy thích.',
        'Hậu không thể nhảy qua đầu quân khác.',
        'Tránh đưa Hậu ra quá sớm ở khai cuộc vì dễ bị quân nhẹ đối phương truy đuổi mất nhịp.',
      ],
      board: {
        size: 5,
        pieces: [{ r: 2, c: 2, p: 5 }],
        greens: [[0, 2], [1, 2], [3, 2], [4, 2], [2, 0], [2, 1], [2, 3], [2, 4], [0, 0], [1, 1], [3, 3], [4, 4], [0, 4], [1, 3], [3, 1], [4, 0]],
        arrows: [[2, 2, 0, 2], [2, 2, 2, 4], [2, 2, 0, 4], [2, 2, 4, 0]],
      },
    },
    {
      id: 4,
      title: '4. Quân Xe (Rook)',
      short: 'Đi ngang hoặc dọc không giới hạn ô (5 điểm).',
      bullets: [
        'Xe di chuyển theo hàng ngang hoặc cột dọc bao nhiêu ô trống tùy thích.',
        'Xe đặc biệt mạnh khi kiểm soát cột mở (cột không có Tốt) hoặc xâm nhập hàng 7 của đối thủ.',
        'Kết hợp cùng Vua để thực hiện nước đi đặc biệt Nhập thành.',
      ],
      board: {
        size: 5,
        pieces: [{ r: 2, c: 2, p: 4 }],
        greens: [[0, 2], [1, 2], [3, 2], [4, 2], [2, 0], [2, 1], [2, 3], [2, 4]],
        arrows: [[2, 2, 0, 2], [2, 2, 4, 2], [2, 2, 2, 0], [2, 2, 2, 4]],
      },
    },
    {
      id: 5,
      title: '5. Quân Tượng (Bishop)',
      short: 'Đi chéo không giới hạn ô, giữ nguyên màu ô (3 điểm).',
      bullets: [
        'Tượng đi chéo theo đường mở bao nhiêu ô tùy thích.',
        'Mỗi bên có 1 Tượng ô sáng và 1 Tượng ô tối; cặp đôi Tượng phối hợp cực mạnh ở thế cờ thoáng.',
      ],
      board: {
        size: 5,
        pieces: [{ r: 2, c: 2, p: 3 }],
        greens: [[0, 0], [1, 1], [3, 3], [4, 4], [0, 4], [1, 3], [3, 1], [4, 0]],
        arrows: [[2, 2, 0, 0], [2, 2, 0, 4], [2, 2, 4, 0], [2, 2, 4, 4]],
      },
    },
    {
      id: 6,
      title: '6. Quân Mã (Knight)',
      short: 'Đi hình chữ L, nhảy qua được mọi quân (3 điểm).',
      bullets: [
        'Mã đi theo hình chữ L: 2 ô theo một chiều + 1 ô vuông góc.',
        'Mã là quân DUY NHẤT có thể nhảy qua đầu quân mình lẫn quân địch.',
        'Mẹo chiến thuật: Mã cực mạnh khi tạo đòn "bắt đôi" (Fork) tấn công đồng thời Vua và Hậu/Xe!',
      ],
      board: {
        size: 5,
        pieces: [{ r: 2, c: 2, p: 2 }],
        greens: [[0, 1], [0, 3], [1, 0], [1, 4], [3, 0], [3, 4], [4, 1], [4, 3]],
        arrows: [[2, 2, 0, 3], [2, 2, 1, 0]],
      },
    },
    {
      id: 7,
      title: '7. Quân Tốt (Pawn)',
      short: 'Đi thẳng 1 ô (lượt đầu 2 ô), ăn chéo 1 ô (1 điểm).',
      bullets: [
        'Tốt chỉ tiến lên phía trước (không bao giờ lùi), mỗi lần 1 ô; ở vị trí xuất phát được phép đi 2 ô.',
        'Khác với cách di chuyển, Tốt ăn quân đối phương ở 2 ô chéo ngay phía trước nó.',
        'Tuy nhỏ bé nhất (1 điểm), Tốt lại là "linh hồn của cờ vua" vì có thể Phong cấp thành Hậu!',
      ],
      board: {
        size: 5,
        pieces: [{ r: 3, c: 2, p: 1 }, { r: 2, c: 1, p: -1 }, { r: 2, c: 3, p: -2 }],
        greens: [[2, 2], [1, 2], [2, 1], [2, 3]],
        arrows: [[3, 2, 1, 2], [3, 2, 2, 3]],
      },
    },
    {
      id: 8,
      title: '8. Phong cấp & Bắt tốt qua đường',
      short: 'Tốt chạm hàng cuối hóa Hậu/Xe/Tượng/Mã & luật En Passant.',
      bullets: [
        'Phong cấp (Promotion): Khi Tốt chạm hàng ngang cuối cùng (hàng 8 với Trắng, hàng 1 với Đen), nó được đổi ngay thành Hậu, Xe, Tượng hoặc Mã.',
        'Bắt tốt qua đường (En Passant): Nếu Tốt đối phương từ ô xuất phát nhảy 2 ô sang đứng ngang hàng cạnh Tốt bạn, bạn có quyền ăn chéo vào ô nó vừa lướt qua — nhưng phải ăn NGAY ở lượt kế tiếp!',
      ],
      board: {
        size: 5,
        pieces: [{ r: 1, c: 1, p: 1 }, { r: 2, c: 3, p: 1 }, { r: 2, c: 4, p: -1 }],
        greens: [[0, 1], [1, 4]],
        arrows: [[1, 1, 0, 1], [2, 3, 1, 4]],
      },
    },
    {
      id: 9,
      title: '9. Nhập thành (Castling)',
      short: 'Vua dịch 2 ô về phía Xe để ẩn nấp an toàn.',
      bullets: [
        'Nhập thành là nước đi duy nhất di chuyển 2 quân cùng lúc: Vua đi 2 ô về phía Xe, và Xe nhảy qua đầu Vua đứng ngay sát bên.',
        'Điều kiện: Vua và Xe đó chưa từng di chuyển, giữa chúng không có quân cản, Vua hiện KHÔNG bị chiếu và không đi qua ô đang bị tấn công.',
      ],
      board: {
        size: 5,
        pieces: [{ r: 4, c: 1, p: 6 }, { r: 4, c: 4, p: 4 }],
        greens: [[4, 3], [4, 2]],
        arrows: [[4, 1, 4, 3], [4, 4, 4, 2]],
      },
    },
    {
      id: 10,
      title: '10. Chiếu & Chiếu hết',
      short: 'Vua bị tấn công không còn lối thoát = Thắng ván!',
      bullets: [
        'Chiếu (Check): Khi Vua đang bị đe dọa ăn (viền đỏ cảnh báo trên bàn cờ), bạn BẮT BUỘC phải giải chiếu bằng 1 trong 3 cách: Chạy Vua, Che chắn, hoặc Ăn quân đang chiếu.',
        'Chiếu hết (Checkmate): Vua bị chiếu và không có bất kỳ nước đi hợp lệ nào để thoát — ván đấu kết thúc ngay lập tức!',
      ],
      board: {
        size: 5,
        pieces: [{ r: 0, c: 4, p: -6 }, { r: 1, c: 3, p: -1 }, { r: 1, c: 4, p: -1 }, { r: 0, c: 0, p: 4 }],
        reds: [[0, 4]],
        arrows: [[0, 0, 0, 3]],
      },
    },
    {
      id: 11,
      title: '11. Các trường hợp Hòa cờ',
      short: 'Hòa Pat, Lặp thế cờ 3 lần, Luật 50 nước, Thiếu quân.',
      bullets: [
        'Hòa Pat (Stalemate): Đến lượt đi, Vua KHÔNG bị chiếu nhưng toàn bộ quân đều không còn nước đi hợp lệ nào.',
        'Hòa lặp 3 lần: Cùng một thế cờ giống hệt nhau lặp lại 3 lần trong ván.',
        'Luật 50 nước: 50 lượt liên tiếp của cả hai bên không có nước đi Tốt hay ăn quân nào.',
        'Không đủ lực lượng: Ví dụ chỉ còn Vua đấu Vua, hoặc Vua + Mã đấu Vua.',
      ],
      board: {
        size: 5,
        pieces: [{ r: 0, c: 0, p: -6 }, { r: 2, c: 1, p: 5 }, { r: 2, c: 2, p: 6 }],
        reds: [[0, 1], [1, 0], [1, 1]],
      },
    },
    {
      id: 12,
      title: '12. Quy tắc Leo Tháp TeenSchools',
      short: 'Vượt 10 cấp thương hiệu TeenSchools, tích tới 5.500+ điểm!',
      bullets: [
        'Mỗi lượt leo tháp gồm 10 cấp thương hiệu TeenSchools từ Cấp 1 (Học sinh TeenSchools) đến Cấp 10 (Quán quân TeenSchools – Tinh hoa toàn diện).',
        'Vượt qua Cấp n nhận ngay n × 100 điểm. Phá đảo đủ 10 cấp nhận tổng 5.500 điểm; thắng lặp lại Trùm Cuối Cấp 10 cộng thêm +1.000 điểm mỗi ván!',
        'Mỗi nước đi trong chế độ Leo Tháp có 60 giây. Hòa sẽ đánh lại đúng cấp đó; thua, nhận thua hoặc hết giờ sẽ kết thúc lượt leo tháp.',
        'Đăng nhập tài khoản TeenSchools để lưu mãi mãi cấp mở khóa cao nhất và ghi danh Top 50 Bảng Vàng!',
      ],
      board: {
        size: 5,
        pieces: [{ r: 2, c: 2, p: 6 }, { r: 0, c: 2, p: -6 }, { r: 3, c: 1, p: 5 }, { r: 3, c: 3, p: 4 }],
        greens: [[1, 2], [2, 1], [2, 3]],
        arrows: [[3, 1, 1, 3]],
      },
    },
  ];

  global.TSChessAssets = {
    getPieceSvg,
    getBotAvatar: bot => svgInstance(bot.avatar),
    TOWER_BOTS,
    RULES_CHAPTERS,
    renderMiniBoardSvg,
  };
})(window);
