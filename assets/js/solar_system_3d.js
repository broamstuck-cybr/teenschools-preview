/**
 * TEENSCHOOLS — HỆ MẶT TRỜI 3D WEBGL2 PHOTOREALISTIC (THREE.JS) ĐỒNG BỘ NỀN TRANG CHỦ
 * - Nền trong suốt (alpha: true) nổi khối trực tiếp trên nền Dark Tech / Light Mode của trang chủ.
 * - Mặt Trời GLSL Animated Plasma Shader (lửa mặt trời chuyển động sống động) + hào quang 2 lớp.
 * - Trái Đất 1024x512 (lục địa nhiều tầng, núi tuyết, đại dương phản chiếu specular, bumpMap địa hình nổi 3D,
 *   lớp mây 3D xoay độc lập, vầng khí quyển xanh Fresnel rực sáng, Mặt Trăng quay quanh).
 * - Sao Mộc 1024x512 với dải mây cuộn & Vết Đỏ Lớn; Sao Thổ với vành đai 1024px có khoảng trống Cassini
 *   và hiệu ứng đổ bóng hành tinh lên vành đai.
 * - Tương tác: Kéo xoay 3D, bấm vào hành tinh bay lại gần, chế độ "🌅 Cận cảnh" sát khí quyển Trái Đất,
 *   và "⛶ Toàn màn hình" khám phá Vũ trụ 3D.
 */

const THREE_CDN = '/teenschools-preview/vendor/three-0.169.0/build/three.module.min.js';

const SOLAR_SVG_PATHS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
    orbit: '<circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M10.4 21.9a10 10 0 0 0 9.941-15.416M13.5 2.1a10 10 0 0 0-9.841 15.416"/>',
    puzzle: '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"/>',
    sigma: '<path d="M18 7V4H6l6 8-6 8h12v-3"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    code: '<path d="m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    gamepad: '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    maximize: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>'
};
function solarSvg(key, cls = 'w-3.5 h-3.5') {
    const body = SOLAR_SVG_PATHS[key] || SOLAR_SVG_PATHS.orbit;
    return `<svg class="${cls}" style="display:inline-block;vertical-align:-2px;flex-shrink:0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const SUN_SPEC = {
    id: 'sun',
    name: 'Mặt Trời',
    icon: 'sun',
    hud: 'Mặt Trời · Chiếm 99,86% khối lượng Hệ Mặt Trời (~5.778 K)',
    ecoName: 'TEENSCHOOLS',
    ecoIcon: 'sun',
    ecoColor: '#fbbf24',
    ecoDesc: 'Hạt nhân Hệ sinh thái Giáo dục & Khảo thí chuẩn GDPT 2018 — kết nối 8 trụ cột học tập.',
    ecoCta: 'Khám phá khóa học',
    ecoUrl: '#chuong-trinh',
    ecoNavType: 'anchor'
};

const PLANET_SPECS = [
    {
        id: 'mercury', name: 'Sao Thủy', icon: 'orbit',
        radius: 0.58, orbitR: 4.4, speed: 1.50, rotSpeed: 0.35, tilt: 0.03,
        angle0: 0.9, type: 'mercury',
        hud: 'Sao Thủy · 0,39 AU · Chu kỳ: 88 ngày · g = 3,7 m/s²',
        ecoName: 'Scratch', ecoIcon: 'puzzle', ecoColor: '#fb923c',
        ecoDesc: 'Lập trình kéo thả Scratch 3.0 trực quan, khơi mở tư duy sáng tạo & logic.',
        ecoCta: 'Vào học Scratch', ecoUrl: 'hoc_scratch', ecoNavType: 'scratch'
    },
    {
        id: 'venus', name: 'Sao Kim', icon: 'sparkles',
        radius: 0.84, orbitR: 6.0, speed: 1.08, rotSpeed: -0.18, tilt: 3.09,
        angle0: 2.5, type: 'venus',
        hud: 'Sao Kim · 0,72 AU · Chu kỳ: 225 ngày (nghịch hành) · g = 8,87 m/s²',
        ecoName: 'Toán học', ecoIcon: 'sigma', ecoColor: '#f472b6',
        ecoDesc: 'Luyện thi Toán THPT 10–11–12 theo mục tiêu điểm số & phản hồi AI tức thì.',
        ecoCta: 'Vào luyện Toán', ecoUrl: '/teenschools-preview/luyentoan.html?grade=12', ecoNavType: 'toan'
    },
    {
        id: 'earth', name: 'Trái Đất', icon: 'globe',
        radius: 1.12, orbitR: 8.1, speed: 0.78, rotSpeed: 1.05, tilt: 0.41,
        angle0: 4.3, type: 'earth', hasMoon: true, hasAtmosphere: true, highlight: true,
        hud: 'Trái Đất · 1,00 AU · Chu kỳ: 365,25 ngày · g = 9,81 m/s²',
        ecoName: 'Vật lý', ecoIcon: 'zap', ecoColor: '#38bdf8',
        ecoDesc: 'Vật lý & Đời sống · Mô phỏng trực quan 3D, học online & luyện thi THPT.',
        ecoCta: 'Vào học Vật lý', ecoUrl: '/teenschools-preview/hoc_vatly12_online.html', ecoNavType: 'vatly'
    },
    {
        id: 'mars', name: 'Sao Hỏa', icon: 'orbit',
        radius: 0.78, orbitR: 10.1, speed: 0.58, rotSpeed: 0.78, tilt: 0.44,
        angle0: 1.5, type: 'mars',
        hud: 'Sao Hỏa · 1,52 AU · Chu kỳ: 1,88 năm · g = 3,72 m/s²',
        ecoName: 'Tin học', ecoIcon: 'code', ecoColor: '#818cf8',
        ecoDesc: 'Phòng khảo thí Tin học THPT, Gõ phím chuẩn 10 ngón & kỹ năng số thực chiến.',
        ecoCta: 'Vào luyện Tin học', ecoUrl: '/teenschools-preview/luyen_thi.html', ecoNavType: 'tinhoc'
    },
    {
        id: 'jupiter', name: 'Sao Mộc', icon: 'orbit',
        radius: 2.02, orbitR: 13.4, speed: 0.32, rotSpeed: 1.35, tilt: 0.05,
        angle0: 5.4, type: 'jupiter',
        hud: 'Sao Mộc · 5,20 AU · Chu kỳ: 11,86 năm · g = 24,79 m/s² (Lớn nhất)',
        ecoName: 'Python', ecoIcon: 'terminal', ecoColor: '#34d399',
        ecoDesc: 'Python cơ bản 5 chương · 17 bài thực hành chạy trực tiếp Pyodide trên trình duyệt.',
        ecoCta: 'Vào học Python', ecoUrl: '/teenschools-preview/hoc_python.html', ecoNavType: 'python'
    },
    {
        id: 'saturn', name: 'Sao Thổ', icon: 'orbit',
        radius: 1.66, orbitR: 17.2, speed: 0.22, rotSpeed: 1.25, tilt: 0.47,
        angle0: 0.35, type: 'saturn', hasRing: 'saturn',
        hud: 'Sao Thổ · 9,58 AU · Chu kỳ: 29,46 năm · Vành đai băng nghiêng 26,7°',
        ecoName: 'Thuật toán', ecoIcon: 'cpu', ecoColor: '#22d3ee',
        ecoDesc: 'Cấu trúc dữ liệu & Thuật toán Python · 20 bài học · 33 bài tập Auto-Judge tự chấm.',
        ecoCta: 'Vào học Thuật toán', ecoUrl: '/teenschools-preview/hoc_python_dsa.html', ecoNavType: 'python_dsa'
    },
    {
        id: 'uranus', name: 'Sao Thiên Vương', icon: 'orbit',
        radius: 1.20, orbitR: 20.4, speed: 0.18, rotSpeed: -1.15, tilt: 1.71,
        angle0: 3.1, type: 'uranus', hasRing: 'uranus',
        hud: 'Sao Thiên Vương · 19,2 AU · Chu kỳ: 84 năm · Trục nghiêng 98°',
        ecoName: 'EduFit AI', ecoIcon: 'sparkles', ecoColor: '#c084fc',
        ecoDesc: 'Trợ lý AI Hướng nghiệp phân tích năng lực Holland/MBTI & gợi ý lộ trình tương lai.',
        ecoCta: 'Mở EduFit AI', ecoUrl: 'edufit', ecoNavType: 'edufit'
    },
    {
        id: 'neptune', name: 'Sao Hải Vương', icon: 'orbit',
        radius: 1.16, orbitR: 23.0, speed: 0.14, rotSpeed: 1.38, tilt: 0.49,
        angle0: 4.88, type: 'neptune',
        hud: 'Sao Hải Vương · 30,0 AU · Chu kỳ: 164,8 năm · Tự quay 16h06p · Gió > 2.000 km/h',
        ecoName: 'Giải trí', ecoIcon: 'gamepad', ecoColor: '#fbbf24',
        ecoDesc: 'Học qua trò chơi & giải trí trí tuệ: Đấu trường Vật lý, Nữ hoàng Toán học & Vua Bàn Phím.',
        ecoCta: 'Vào khu Giải trí', ecoUrl: '/teenschools-preview/dau_truong_vat_ly.html', ecoNavType: 'game'
    }
];

function makeNoise2D(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = p[i]; p[i] = p[j]; p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const lerp = (a, b, t) => a + t * (b - a);
    const hash = (ix, iy) => perm[(perm[ix & 255] + (iy & 255)) & 255] / 255;
    return function fbm(x, y, octaves = 5) {
        let val = 0, amp = 0.5, freq = 1, norm = 0;
        for (let o = 0; o < octaves; o++) {
            const fx = x * freq, fy = y * freq;
            const ix = Math.floor(fx), iy = Math.floor(fy);
            const tx = fade(fx - ix), ty = fade(fy - iy);
            const n00 = hash(ix, iy), n10 = hash(ix + 1, iy);
            const n01 = hash(ix, iy + 1), n11 = hash(ix + 1, iy + 1);
            const nx0 = lerp(n00, n10, tx), nx1 = lerp(n01, n11, tx);
            val += lerp(nx0, nx1, ty) * amp;
            norm += amp;
            amp *= 0.5;
            freq *= 2.04;
        }
        return val / norm;
    };
}

/**
 * Tạo đồng thời Color Map + Bump Map (+ Roughness Map cho Trái Đất) độ phân giải cao
 */
function createPlanetTextureBundle(THREE, type, w = 512, h = 256) {
    const colCanvas = document.createElement('canvas');
    colCanvas.width = w; colCanvas.height = h;
    const colCtx = colCanvas.getContext('2d');
    const colImg = colCtx.createImageData(w, h);
    const cd = colImg.data;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w; bumpCanvas.height = h;
    const bumpCtx = bumpCanvas.getContext('2d');
    const bumpImg = bumpCtx.createImageData(w, h);
    const bd = bumpImg.data;

    let roughCanvas = null, roughCtx = null, roughImg = null, rd = null;
    if (type === 'earth') {
        roughCanvas = document.createElement('canvas');
        roughCanvas.width = w; roughCanvas.height = h;
        roughCtx = roughCanvas.getContext('2d');
        roughImg = roughCtx.createImageData(w, h);
        rd = roughImg.data;
    }

    if (type === 'earth') {
        const nLand = makeNoise2D(313);
        const nDetail = makeNoise2D(977);
        const nArid = makeNoise2D(541);
        for (let y = 0; y < h; y++) {
            const v = y / h;
            const lat = Math.abs(v - 0.5) * 2;
            for (let x = 0; x < w; x++) {
                const u = x / w;
                // Seamless horizontal wrapping bằng sin/cos góc kinh độ
                const ang = u * Math.PI * 2;
                const wx = Math.cos(ang) * 1.9 + 3.2;
                const wz = Math.sin(ang) * 1.9 + 3.2;
                const n = nLand(wx + wz * 0.45, v * 3.9 + wz * 0.35, 6);
                const det = nDetail(wx * 2.8, v * 9.5 + wz * 1.6, 4);
                const aridN = nArid(wx * 1.7 + 2, v * 4.5, 3);
                const idx = (y * w + x) * 4;

                let r, g, b, bumpVal = 40, roughVal = 190;
                if (lat > 0.85 - n * 0.09) {
                    // Băng 2 cực
                    r = 236; g = 246; b = 255;
                    bumpVal = 150; roughVal = 165;
                } else if (n > 0.515) {
                    const elev = Math.min(1, (n - 0.515) * 4.5);
                    const arid = Math.max(0, 1 - Math.abs(lat - 0.27) * 3.1) * aridN;
                    if (elev > 0.72) {
                        // Đỉnh núi tuyết & đá cao
                        r = Math.round(165 + elev * 75);
                        g = Math.round(158 + elev * 75);
                        b = Math.round(152 + elev * 78);
                    } else if (arid > 0.34) {
                        // Sa mạc cam nâu rực rỡ giống ảnh vệ tinh NASA
                        const f = Math.min(1, (arid - 0.34) * 2.4);
                        r = Math.round(115 + f * 108 + det * 24);
                        g = Math.round(112 + f * 48 + det * 16);
                        b = Math.round(52 + f * 24);
                    } else {
                        // Rừng nhiệt đới & thảo nguyên xanh tươi
                        r = Math.round(28 + det * 48 + elev * 42);
                        g = Math.round(98 + det * 64 + elev * 22);
                        b = Math.round(38 + det * 24);
                    }
                    bumpVal = Math.min(255, Math.round(115 + elev * 135 + det * 20));
                    roughVal = 225; // Lục địa mờ nhám
                } else {
                    // Đại dương xanh sâu -> bờ biển xanh ngọc lam sáng
                    const coast = Math.pow(Math.max(0, n / 0.515), 5.5);
                    r = Math.round(8 + coast * 34);
                    g = Math.round(48 + coast * 132);
                    b = Math.round(128 + coast * 96);
                    bumpVal = 18;
                    roughVal = 52; // Đại dương bóng mịn phản chiếu ánh sáng Mặt Trời!
                }
                cd[idx] = r; cd[idx + 1] = g; cd[idx + 2] = b; cd[idx + 3] = 255;
                bd[idx] = bumpVal; bd[idx + 1] = bumpVal; bd[idx + 2] = bumpVal; bd[idx + 3] = 255;
                rd[idx] = roughVal; rd[idx + 1] = roughVal; rd[idx + 2] = roughVal; rd[idx + 3] = 255;
            }
        }
    } else if (type === 'jupiter') {
        const nSwirl = makeNoise2D(509);
        const nFine = makeNoise2D(821);
        const bands = [
            [212, 194, 166], [176, 114, 72], [244, 232, 206], [192, 128, 80],
            [148, 84, 52], [236, 218, 186], [202, 134, 78], [246, 236, 212],
            [168, 102, 62], [218, 196, 166], [142, 92, 66]
        ];
        for (let y = 0; y < h; y++) {
            const v = y / h;
            for (let x = 0; x < w; x++) {
                const u = x / w;
                const ang = u * Math.PI * 2;
                const swirl = (nSwirl(Math.cos(ang) * 2.5 + 4, v * 14 + Math.sin(ang) * 1.4, 4) - 0.5) * 0.065;
                const fine = (nFine(u * 18, v * 28, 3) - 0.5) * 16;
                const bv = Math.max(0, Math.min(0.999, v + swirl)) * (bands.length - 1);
                const b0 = Math.floor(bv), t = bv - b0;
                const c0 = bands[b0], c1 = bands[Math.min(bands.length - 1, b0 + 1)];
                let r = c0[0] + (c1[0] - c0[0]) * t + fine;
                let g = c0[1] + (c1[1] - c0[1]) * t + fine * 0.85;
                let b = c0[2] + (c1[2] - c0[2]) * t + fine * 0.65;

                // Vết Đỏ Lớn (Great Red Spot) có vòng xoáy ngoài
                const dx = (u - 0.58) / 0.088, dy = (v - 0.63) / 0.064;
                const spot = dx * dx + dy * dy;
                if (spot < 1.0) {
                    const ring = Math.sin(Math.sqrt(spot) * Math.PI * 2.5) * 14;
                    const f = Math.pow(1 - spot, 1.35);
                    r = r * (1 - f) + (216 + ring) * f;
                    g = g * (1 - f) + (82 + ring * 0.4) * f;
                    b = b * (1 - f) + (48 + ring * 0.2) * f;
                }
                const idx = (y * w + x) * 4;
                cd[idx] = Math.max(0, Math.min(255, r));
                cd[idx + 1] = Math.max(0, Math.min(255, g));
                cd[idx + 2] = Math.max(0, Math.min(255, b));
                cd[idx + 3] = 255;
                const bv8 = Math.max(0, Math.min(255, Math.round(128 + swirl * 900 + fine * 2)));
                bd[idx] = bv8; bd[idx + 1] = bv8; bd[idx + 2] = bv8; bd[idx + 3] = 255;
            }
        }
    } else if (type === 'saturn') {
        const noise = makeNoise2D(607);
        for (let y = 0; y < h; y++) {
            const v = y / h;
            const band = Math.sin(v * Math.PI * 12) * 16 + Math.cos(v * Math.PI * 26) * 7 + Math.sin(v * Math.PI * 5) * 10;
            for (let x = 0; x < w; x++) {
                const n = (noise((x / w) * 6, v * 14, 3) - 0.5) * 14;
                const idx = (y * w + x) * 4;
                cd[idx] = Math.min(255, Math.max(0, 232 + band + n));
                cd[idx + 1] = Math.min(255, Math.max(0, 206 + band * 0.88 + n));
                cd[idx + 2] = Math.min(255, Math.max(0, 152 + band * 0.58 + n));
                cd[idx + 3] = 255;
                const bv8 = Math.min(255, Math.max(0, Math.round(128 + band * 2)));
                bd[idx] = bv8; bd[idx + 1] = bv8; bd[idx + 2] = bv8; bd[idx + 3] = 255;
            }
        }
    } else if (type === 'mars') {
        const noise = makeNoise2D(409);
        const crat = makeNoise2D(443);
        for (let y = 0; y < h; y++) {
            const lat = Math.abs((y / h) - 0.5) * 2;
            for (let x = 0; x < w; x++) {
                const n = noise((x / w) * 8, (y / h) * 5, 5);
                const c = crat((x / w) * 20, (y / h) * 12, 3);
                const idx = (y * w + x) * 4;
                if (lat > 0.89) {
                    cd[idx] = 242; cd[idx + 1] = 238; cd[idx + 2] = 234;
                    bd[idx] = bd[idx + 1] = bd[idx + 2] = 175;
                } else {
                    cd[idx] = Math.round(158 + n * 92 - (1 - c) * 20);
                    cd[idx + 1] = Math.round(62 + n * 62);
                    cd[idx + 2] = Math.round(32 + n * 34);
                    const bv8 = Math.round(80 + n * 120 + c * 45);
                    bd[idx] = bd[idx + 1] = bd[idx + 2] = Math.min(255, bv8);
                }
                cd[idx + 3] = 255; bd[idx + 3] = 255;
            }
        }
    } else if (type === 'venus') {
        const noise = makeNoise2D(211);
        for (let y = 0; y < h; y++) {
            const v = y / h;
            for (let x = 0; x < w; x++) {
                const n = noise((x / w) * 7 + Math.sin(v * 7) * 0.65, v * 8, 5);
                const idx = (y * w + x) * 4;
                cd[idx] = Math.round(212 + n * 42);
                cd[idx + 1] = Math.round(155 + n * 68);
                cd[idx + 2] = Math.round(65 + n * 68);
                cd[idx + 3] = 255;
                const bv8 = Math.round(110 + n * 70);
                bd[idx] = bd[idx + 1] = bd[idx + 2] = bv8; bd[idx + 3] = 255;
            }
        }
    } else if (type === 'uranus') {
        const noise = makeNoise2D(719);
        for (let y = 0; y < h; y++) {
            const v = y / h;
            const bnd = Math.sin(v * Math.PI * 6) * 14;
            for (let x = 0; x < w; x++) {
                const n = noise((x / w) * 5, v * 7, 3) * 14;
                const idx = (y * w + x) * 4;
                cd[idx] = Math.min(255, Math.max(0, 122 + bnd + n));
                cd[idx + 1] = Math.min(255, Math.max(0, 224 + bnd * 0.7 + n));
                cd[idx + 2] = Math.min(255, Math.max(0, 238 + bnd * 0.5));
                cd[idx + 3] = 255;
                bd[idx] = bd[idx + 1] = bd[idx + 2] = 128; bd[idx + 3] = 255;
            }
        }
    } else if (type === 'neptune') {
        const noise = makeNoise2D(823);
        const cirrusNoise = makeNoise2D(857);
        for (let y = 0; y < h; y++) {
            const v = y / h;
            const band = Math.sin(v * Math.PI * 9) * 20 + Math.cos(v * Math.PI * 19) * 9;
            for (let x = 0; x < w; x++) {
                const u = x / w;
                const n = noise(u * 8, v * 10, 4) * 32;

                // Vết Tối Lớn (Great Dark Spot) ở bán cầu Nam + xoáy nhỏ D2 giúp thấy rõ tự quay quanh trục
                const dx1 = (u - 0.34) / 0.085;
                const dy1 = (v - 0.58) / 0.055;
                const gds = Math.exp(-(dx1 * dx1 + dy1 * dy1) * 1.45);

                const dx2 = (u - 0.72) / 0.048;
                const dy2 = (v - 0.68) / 0.035;
                const ds2 = Math.exp(-(dx2 * dx2 + dy2 * dy2) * 1.6);

                // Dải mây trắng băng metan sáng (Scooter & mây ti tầng cao quanh Vết Tối Lớn)
                const dxW = (u - 0.39) / 0.095;
                const dyW = (v - 0.53) / 0.022;
                const companionCloud = Math.exp(-(dxW * dxW + dyW * dyW) * 1.8) * 155;

                const cn = cirrusNoise(u * 14, v * 28, 3);
                const streak = (cn > 0.66 && Math.abs(v - 0.52) < 0.30) ? (cn - 0.66) * 420 : 0;
                const whiteCloud = Math.min(185, companionCloud + streak);

                const darkFactor = 1 - Math.min(0.68, gds * 0.68 + ds2 * 0.48);
                const idx = (y * w + x) * 4;
                cd[idx] = Math.min(255, Math.max(0, Math.round((32 + n * 0.85) * darkFactor + whiteCloud * 0.92)));
                cd[idx + 1] = Math.min(255, Math.max(0, Math.round((102 + band + n) * darkFactor + whiteCloud * 0.95)));
                cd[idx + 2] = Math.min(255, Math.max(0, Math.round((228 + band * 0.55) * darkFactor + whiteCloud * 0.65)));
                cd[idx + 3] = 255;
                const bv8 = Math.min(255, Math.max(0, Math.round(118 + band * 1.8 + whiteCloud * 0.6 - gds * 42)));
                bd[idx] = bd[idx + 1] = bd[idx + 2] = bv8; bd[idx + 3] = 255;
            }
        }
    } else {
        // Mercury / Moon craters nổi khối
        const n1 = makeNoise2D(type === 'moon' ? 919 : 131);
        const n2 = makeNoise2D(type === 'moon' ? 947 : 157);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const base = n1((x / w) * 9, (y / h) * 5, 5);
                const cr = n2((x / w) * 24, (y / h) * 14, 3);
                const c = Math.round(105 + base * 110 + (cr - 0.5) * 38);
                const idx = (y * w + x) * 4;
                cd[idx] = Math.max(50, Math.min(245, c));
                cd[idx + 1] = Math.max(50, Math.min(245, c));
                cd[idx + 2] = Math.max(55, Math.min(252, c + 6));
                cd[idx + 3] = 255;
                bd[idx] = bd[idx + 1] = bd[idx + 2] = Math.max(0, Math.min(255, Math.round(base * 180 + cr * 75)));
                bd[idx + 3] = 255;
            }
        }
    }

    colCtx.putImageData(colImg, 0, 0);
    bumpCtx.putImageData(bumpImg, 0, 0);
    const map = new THREE.CanvasTexture(colCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;

    let roughnessMap = null;
    if (roughCanvas) {
        roughCtx.putImageData(roughImg, 0, 0);
        roughnessMap = new THREE.CanvasTexture(roughCanvas);
        roughnessMap.wrapS = THREE.RepeatWrapping;
    }

    return { map, bumpMap, roughnessMap };
}

function createEarthCloudTexture(THREE, w = 1024, h = 512) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const n1 = makeNoise2D(733);
    const n2 = makeNoise2D(769);
    for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
            const ang = (x / w) * Math.PI * 2;
            const wx = Math.cos(ang) * 2.4 + 4;
            const wz = Math.sin(ang) * 2.4 + 4;
            const n = n1(wx + wz * 0.5, v * 5.2, 5) * 0.7 + n2(wx * 2.6, v * 12, 3) * 0.3;
            const alpha = n > 0.52 ? Math.min(235, Math.round(Math.pow((n - 0.52) / 0.48, 0.85) * 320)) : 0;
            const i = (y * w + x) * 4;
            d[i] = 248; d[i + 1] = 252; d[i + 2] = 255; d[i + 3] = alpha;
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
}

function createGlowSpriteTexture(THREE, stops) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    stops.forEach(([pos, col]) => g.addColorStop(pos, col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function createSaturnRingTexture(THREE, isUranus = false) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 16;
    const ctx = c.getContext('2d');
    for (let x = 0; x < 1024; x++) {
        const u = x / 1024;
        let alpha = 0;
        let col = isUranus ? [165, 243, 252] : [236, 218, 182];
        if (isUranus) {
            alpha = (u > 0.22 && u < 0.86) ? (0.32 + Math.sin(u * 55) * 0.14) : 0;
        } else {
            const fine = Math.sin(u * 260) * 0.08 + Math.cos(u * 95) * 0.09;
            if (u > 0.05 && u < 0.20) {
                alpha = 0.28 + fine; col = [175, 162, 144];
            } else if (u >= 0.20 && u < 0.57) {
                alpha = 0.86 + fine; col = [244, 228, 194];
            } else if (u >= 0.57 && u < 0.635) {
                // Khoảng trống Cassini rõ nét
                alpha = 0.05;
            } else if (u >= 0.635 && u < 0.84) {
                alpha = 0.68 + fine; col = [220, 202, 168];
            } else if (u >= 0.84 && u < 0.865) {
                // Khe Encke
                alpha = 0.10;
            } else if (u >= 0.865 && u < 0.96) {
                alpha = 0.48 + fine; col = [204, 188, 160];
            }
        }
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${Math.max(0, Math.min(1, alpha))})`;
        ctx.fillRect(x, 0, 1, 16);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

/**
 * Custom GLSL Animated Sun Plasma Material (Lửa mặt trời sôi động thực tế)
 */
function createAnimatedSunMaterial(THREE) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 }
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vPos;
            varying vec3 vViewPos;
            void main() {
                vPos = normalize(position);
                vNormal = normalize(normalMatrix * normal);
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vViewPos = -mv.xyz;
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            varying vec3 vNormal;
            varying vec3 vPos;
            varying vec3 vViewPos;

            float hash(vec3 p) {
                p = fract(p * 0.3183099 + 0.1);
                p *= 17.0;
                return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
            }
            float noise(vec3 x) {
                vec3 i = floor(x);
                vec3 f = fract(x);
                f = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
                    f.z
                );
            }
            float fbm(vec3 p) {
                float v = 0.0, a = 0.5;
                for (int i = 0; i < 4; i++) {
                    v += a * noise(p);
                    p = p * 2.08 + vec3(0.4, -0.3, 0.2);
                    a *= 0.5;
                }
                return v;
            }
            void main() {
                vec3 p = vPos * 4.2 + vec3(uTime * 0.18, -uTime * 0.12, uTime * 0.15);
                float n1 = fbm(p);
                float n2 = fbm(p * 1.9 - vec3(uTime * 0.22));
                float plasma = clamp(n1 * 0.65 + n2 * 0.45, 0.0, 1.0);

                vec3 colDark = vec3(0.82, 0.22, 0.02);
                vec3 colMid  = vec3(0.99, 0.58, 0.08);
                vec3 colHot  = vec3(1.00, 0.94, 0.68);
                vec3 col = mix(colDark, colMid, smoothstep(0.22, 0.62, plasma));
                col = mix(col, colHot, smoothstep(0.62, 0.92, plasma));

                float rim = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPos)));
                col += vec3(1.0, 0.55, 0.12) * pow(rim, 2.2) * 0.9;
                gl_FragColor = vec4(col, 1.0);
            }
        `
    });
}

function startFallbackCanvas2D(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = {
        mercury: '#cbd5e1',
        venus: '#fde68a',
        earth: '#38bdf8',
        mars: '#f87171',
        jupiter: '#fbbf24',
        saturn: '#fde047',
        uranus: '#67e8f9',
        neptune: '#60a5fa'
    };

    const stars = Array.from({ length: 110 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.4,
        a: 0.3 + Math.random() * 0.65,
        p: Math.random() * Math.PI * 2
    }));

    const planets = PLANET_SPECS.map((s) => ({
        spec: s,
        angle: s.angle0,
        color: palette[s.type] || '#93c5fd'
    }));

    function resize() {
        const parent = canvas.parentElement;
        const w = Math.max(320, Math.round(canvas.clientWidth || (parent ? parent.clientWidth : 0) || window.innerWidth || 1200));
        const h = Math.max(360, Math.round(canvas.clientHeight || (parent ? parent.clientHeight : 0) || 520));
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { w, h };
    }

    let dim = resize();
    window.addEventListener('resize', () => { dim = resize(); });
    if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => { dim = resize(); });
        ro.observe(canvas);
        if (canvas.parentElement) ro.observe(canvas.parentElement);
    }

    let last = performance.now();
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        const w = dim.w;
        const h = dim.h;
        ctx.clearRect(0, 0, w, h);

        // Ngôi sao nền lấp lánh
        for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            const alpha = st.a * (0.65 + 0.35 * Math.sin(now * 0.0018 + st.p));
            ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
            ctx.fill();
        }

        const cx = w * 0.5;
        const cy = h * 0.5;
        const scale = Math.min(w * 0.48, h * 0.92) / 24;

        // Mặt Trời phát sáng ở tâm (nâng độ phát sáng rõ nét)
        const sunR = Math.max(21, 2.8 * scale);
        const corona = ctx.createRadialGradient(cx, cy, sunR * 0.25, cx, cy, sunR * 4.8);
        corona.addColorStop(0, 'rgba(255, 253, 232, 1)');
        corona.addColorStop(0.28, 'rgba(251, 191, 36, 0.82)');
        corona.addColorStop(0.62, 'rgba(249, 115, 22, 0.30)');
        corona.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR * 4.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cx, cy, sunR * 0.88, 0, Math.PI * 2);
        ctx.fill();

        // Quỹ đạo elip nghiêng 3D + 8 hành tinh
        const tiltY = 0.42;
        planets.forEach((p) => {
            p.angle += dt * p.spec.speed * 0.28;
            const rx = p.spec.orbitR * scale;
            const ry = rx * tiltY;

            ctx.strokeStyle = p.spec.id === 'earth' ? 'rgba(56, 189, 248, 0.72)' : 'rgba(125, 211, 252, 0.38)';
            ctx.lineWidth = p.spec.id === 'earth' ? 1.6 : 1.1;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, -0.08, 0, Math.PI * 2);
            ctx.stroke();

            const px = cx + Math.cos(p.angle) * rx;
            const py = cy + Math.sin(p.angle) * ry;
            const pr = Math.max(3.5, p.spec.radius * scale * 0.58);

            if (p.spec.hasRing) {
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
                ctx.lineWidth = p.spec.hasRing === 'saturn' ? 3 : 1.5;
                ctx.beginPath();
                ctx.ellipse(px, py, pr * 2.1, pr * 0.72, 0.35, 0, Math.PI * 2);
                ctx.stroke();
            }

            const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.15, px, py, pr);
            pg.addColorStop(0, '#ffffff');
            pg.addColorStop(0.38, p.color);
            pg.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
        });
    }
    requestAnimationFrame(frame);
}

async function initTeenSchoolsSolar3D() {
    const directCanvas = document.getElementById('solar-bg');
    const mount = directCanvas || document.getElementById('tsSolar3DMount');
    if (!mount || mount.dataset.initialized === '1') return;
    const isCanvasMount = mount.tagName === 'CANVAS';

    const showFallback2D = () => {
        if (isCanvasMount) {
            mount.dataset.initialized = '1';
            startFallbackCanvas2D(mount);
            return;
        }
        const fb = document.getElementById('tsSolarCssFallback');
        if (fb) fb.style.display = 'block';
    };

    try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!gl) { showFallback2D(); return; }
    } catch (e) {
        showFallback2D();
        return;
    }

    let THREE;
    try {
        THREE = await import(THREE_CDN);
    } catch (e) {
        showFallback2D();
        return;
    }

    mount.dataset.initialized = '1';
    mount.style.background = 'transparent';
    const isAmbientMode = mount.dataset.ambient === '1' || isCanvasMount;
    const isCenteredStandalone = mount.dataset.centered === '1';
    const heroScale = Math.max(0.5, parseFloat(mount.dataset.heroScale || '1') || 1);
    const isReducedMotion = mount.dataset.reducedMotion === '1';
    const isCompactViewport = (window.innerWidth || 1200) < 768;
    const heroSection = document.getElementById('tsHeroSection');
    const fallbackEl = document.getElementById('tsSolarCssFallback');
    const labelsLayer = isAmbientMode ? null : document.getElementById('tsSolar3DLabels');

    const scene = new THREE.Scene();
    scene.background = null;

    const getSize = () => {
        const parentEl = mount.parentElement;
        const rawW = mount.clientWidth || (parentEl ? parentEl.clientWidth : 0) || window.innerWidth || 1200;
        const rawH = mount.clientHeight || (parentEl ? parentEl.clientHeight : 0) || 520;
        return {
            w: Math.max(320, Math.round(rawW)),
            h: Math.max(360, Math.round(rawH))
        };
    };
    const sz = getSize();

    const camera = new THREE.PerspectiveCamera(40, sz.w / sz.h, 0.1, 450);

    const rendererOpts = {
        antialias: !isCompactViewport,
        alpha: true,
        powerPreference: isCompactViewport ? 'low-power' : 'high-performance'
    };
    if (isCanvasMount) rendererOpts.canvas = mount;
    const renderer = new THREE.WebGLRenderer(rendererOpts);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompactViewport ? 1.25 : 1.5));
    renderer.setSize(sz.w, sz.h, !isCanvasMount);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isAmbientMode ? 1.85 : 1.22;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.background = 'transparent';
    if (!isCanvasMount) {
        mount.innerHTML = '';
        mount.appendChild(renderer.domElement);
    }

    // Ánh sáng điện ảnh: Mặt Trời phát sáng mạnh + fill light mềm theo hướng nhìn để hành tinh mặt trước luôn sáng đẹp có khối!
    const ambient = new THREE.AmbientLight(0xb8d4f4, isAmbientMode ? 1.05 : 0.95);
    scene.add(ambient);

    const sunLight = new THREE.PointLight(0xfff1cc, isAmbientMode ? 5.6 : 4.2, 240, 0.12);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const keyFillLight = new THREE.DirectionalLight(0xe6f4ff, isAmbientMode ? 1.55 : 1.35);
    keyFillLight.position.set(-16, 22, 30);
    scene.add(keyFillLight);

    const backRimLight = new THREE.DirectionalLight(0x56ccf2, isAmbientMode ? 0.95 : 0.95);
    backRimLight.position.set(-22, 12, -25);
    scene.add(backRimLight);

    // Nền sao 3D lung linh đa màu (giảm mật độ trên mobile để tối ưu FPS)
    const starCount = isCompactViewport ? 140 : (isAmbientMode ? 460 : 900);
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starPalette = [[0.88, 0.95, 1], [1, 0.96, 0.85], [0.68, 0.85, 1], [1, 0.88, 0.72]];
    for (let i = 0; i < starCount; i++) {
        const r = 75 + Math.random() * 110;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPos[i * 3 + 1] = r * Math.cos(phi);
        starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        const c = starPalette[i % starPalette.length];
        starCol[i * 3] = c[0]; starCol[i * 3 + 1] = c[1]; starCol[i * 3 + 2] = c[2];
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starsMesh = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ size: isAmbientMode ? 0.65 : 0.5, vertexColors: true, transparent: true, opacity: isAmbientMode ? 0.85 : 0.65 })
    );
    scene.add(starsMesh);

    const systemGroup = new THREE.Group();
    scene.add(systemGroup);

    // 1. MẶT TRỜI 3D ANIMATED PLASMA + HÀO QUANG
    const sunMat = createAnimatedSunMaterial(THREE);
    const sunSeg = isCompactViewport ? 28 : 56;
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(3.1, sunSeg, sunSeg), sunMat);
    sunMesh.userData = SUN_SPEC;
    systemGroup.add(sunMesh);

    const sunInnerGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createGlowSpriteTexture(THREE, isAmbientMode ? [
                [0.0, 'rgba(255, 253, 228, 1.0)'],
                [0.30, 'rgba(251, 191, 36, 0.78)'],
                [0.65, 'rgba(234, 88, 12, 0.28)'],
                [1.0, 'rgba(0, 0, 0, 0)']
            ] : [
                [0.0, 'rgba(255, 252, 220, 0.98)'],
                [0.30, 'rgba(251, 191, 36, 0.65)'],
                [0.65, 'rgba(234, 88, 12, 0.22)'],
                [1.0, 'rgba(0, 0, 0, 0)']
            ]),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );
    const sunInnerScale = isAmbientMode ? 13.8 : 11.8;
    sunInnerGlow.scale.set(sunInnerScale, sunInnerScale, 1);
    sunMesh.add(sunInnerGlow);

    const sunOuterGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createGlowSpriteTexture(THREE, isAmbientMode ? [
                [0.0, 'rgba(251, 146, 60, 0.46)'],
                [0.5, 'rgba(249, 115, 22, 0.16)'],
                [1.0, 'rgba(0, 0, 0, 0)']
            ] : [
                [0.0, 'rgba(251, 146, 60, 0.35)'],
                [0.5, 'rgba(249, 115, 22, 0.12)'],
                [1.0, 'rgba(0, 0, 0, 0)']
            ]),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );
    const sunOuterScale = isAmbientMode ? 23.0 : 19.5;
    sunOuterGlow.scale.set(sunOuterScale, sunOuterScale, 1);
    sunMesh.add(sunOuterGlow);

    // 2. VÀNH ĐAI TIỂU HÀNH TINH 3D (giảm số lượng hạt trên điện thoại)
    const astCount = isCompactViewport ? 90 : (isAmbientMode ? 280 : 520);
    const astPos = new Float32Array(astCount * 3);
    for (let i = 0; i < astCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 11.6 + (Math.random() - 0.5) * 1.1;
        astPos[i * 3] = Math.cos(a) * r;
        astPos[i * 3 + 1] = (Math.random() - 0.5) * 0.45;
        astPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const astGeo = new THREE.BufferGeometry();
    astGeo.setAttribute('position', new THREE.BufferAttribute(astPos, 3));
    const astBelt = new THREE.Points(
        astGeo,
        new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.13, transparent: true, opacity: 0.65 })
    );
    systemGroup.add(astBelt);

    // 3. TẠO 8 HÀNH TINH 3D SIÊU NÉT
    const planets = [];
    const clickableMeshes = [sunMesh];

    function buildOrbitLine(radius, isEarth) {
        const pts = [];
        const segs = 160;
        for (let i = 0; i <= segs; i++) {
            const a = (i / segs) * Math.PI * 2;
            pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({
            color: isEarth ? 0x38bdf8 : (isAmbientMode ? 0x7dd3fc : 0x64748b),
            transparent: true,
            opacity: isEarth ? (isAmbientMode ? 0.96 : 0.58) : (isAmbientMode ? 0.66 : 0.30)
        });
        return new THREE.LineLoop(geo, mat);
    }

    if (labelsLayer) labelsLayer.innerHTML = '';

    PLANET_SPECS.forEach((spec) => {
        systemGroup.add(buildOrbitLine(spec.orbitR, spec.id === 'earth'));

        const pivot = new THREE.Group();
        // Chiều quay quỹ đạo chuẩn thực tế: ngược chiều kim đồng hồ khi nhìn từ Cực Bắc (+Y)
        pivot.position.set(
            Math.cos(spec.angle0) * spec.orbitR,
            0,
            -Math.sin(spec.angle0) * spec.orbitR
        );
        systemGroup.add(pivot);

        const isHiRes = !isCompactViewport && (spec.id === 'earth' || spec.id === 'jupiter');
        const texW = isCompactViewport ? 256 : (isHiRes ? 1024 : 512);
        const texH = isCompactViewport ? 128 : (isHiRes ? 512 : 256);
        const texBundle = createPlanetTextureBundle(THREE, spec.type, texW, texH);

        const matOpts = {
            map: texBundle.map,
            bumpMap: texBundle.bumpMap,
            bumpScale: spec.id === 'earth' ? 0.08 : (spec.id === 'mars' || spec.id === 'mercury' ? 0.12 : 0.04),
            roughness: spec.id === 'earth' ? 0.72 : 0.76,
            metalness: 0.06
        };
        if (texBundle.roughnessMap) {
            matOpts.roughnessMap = texBundle.roughnessMap;
            matOpts.roughness = 0.88;
        }

        const sphereSeg = isCompactViewport ? 24 : (isHiRes ? 48 : 36);
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(spec.radius, sphereSeg, sphereSeg),
            new THREE.MeshStandardMaterial(matOpts)
        );
        mesh.rotation.z = spec.tilt;
        mesh.userData = spec;
        pivot.add(mesh);
        clickableMeshes.push(mesh);

        let cloudMesh = null;
        if (spec.hasAtmosphere && !isCompactViewport) {
            cloudMesh = new THREE.Mesh(
                new THREE.SphereGeometry(spec.radius * 1.024, 56, 56),
                new THREE.MeshStandardMaterial({
                    map: createEarthCloudTexture(THREE, 1024, 512),
                    transparent: true,
                    opacity: 0.84,
                    roughness: 0.9,
                    depthWrite: false
                })
            );
            mesh.add(cloudMesh);

            // Lớp tán xạ khí quyển Rayleigh chuẩn vật lý: mỏng (~6.5% bán kính), tan mượt ra không gian
            // và chỉ rực sáng phía được Mặt Trời chiếu sáng (có ranh giới Ngày – Đêm thực tế)
            const atmoInner = new THREE.Mesh(
                new THREE.SphereGeometry(spec.radius * 1.026, 56, 56),
                new THREE.ShaderMaterial({
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    side: THREE.FrontSide,
                    depthWrite: false,
                    vertexShader: `
                        varying vec3 vNormalView;
                        varying vec3 vViewDir;
                        varying vec3 vWorldNormal;
                        varying vec3 vWorldPos;
                        void main() {
                            vec4 worldPos = modelMatrix * vec4(position, 1.0);
                            vWorldPos = worldPos.xyz;
                            vWorldNormal = normalize(mat3(modelMatrix) * normal);
                            vec4 mvPos = viewMatrix * worldPos;
                            vNormalView = normalize(normalMatrix * normal);
                            vViewDir = normalize(-mvPos.xyz);
                            gl_Position = projectionMatrix * mvPos;
                        }
                    `,
                    fragmentShader: `
                        varying vec3 vNormalView;
                        varying vec3 vViewDir;
                        varying vec3 vWorldNormal;
                        varying vec3 vWorldPos;
                        void main() {
                            float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);
                            float fresnel = pow(1.0 - ndotv, 3.4);
                            vec3 toSun = normalize(-vWorldPos);
                            float sunLit = smoothstep(-0.22, 0.50, dot(normalize(vWorldNormal), toSun));
                            float dayFactor = 0.07 + 0.93 * sunLit;
                            vec3 skyCol = mix(vec3(0.18, 0.56, 0.98), vec3(0.45, 0.82, 1.0), fresnel);
                            gl_FragColor = vec4(skyCol * fresnel * dayFactor * 0.95, 1.0);
                        }
                    `
                })
            );
            mesh.add(atmoInner);

            const atmoOuter = new THREE.Mesh(
                new THREE.SphereGeometry(spec.radius * 1.072, 56, 56),
                new THREE.ShaderMaterial({
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    side: THREE.BackSide,
                    depthWrite: false,
                    vertexShader: `
                        varying vec3 vNormalView;
                        varying vec3 vViewDir;
                        varying vec3 vWorldNormal;
                        varying vec3 vWorldPos;
                        void main() {
                            vec4 worldPos = modelMatrix * vec4(position, 1.0);
                            vWorldPos = worldPos.xyz;
                            vWorldNormal = normalize(mat3(modelMatrix) * normal);
                            vec4 mvPos = viewMatrix * worldPos;
                            vNormalView = normalize(normalMatrix * normal);
                            vViewDir = normalize(-mvPos.xyz);
                            gl_Position = projectionMatrix * mvPos;
                        }
                    `,
                    fragmentShader: `
                        varying vec3 vNormalView;
                        varying vec3 vViewDir;
                        varying vec3 vWorldNormal;
                        varying vec3 vWorldPos;
                        void main() {
                            // BackSide (R = 1.072): ở mép ngoài cùng edge = 0, sát đường chân trời Trái Đất edge ≈ 0.36
                            float edge = clamp(dot(normalize(-vNormalView), normalize(vViewDir)), 0.0, 1.0);
                            float t = clamp(edge / 0.36, 0.0, 1.0);
                            float halo = pow(t, 2.2) * 0.85;
                            vec3 toSun = normalize(-vWorldPos);
                            float sunLit = smoothstep(-0.28, 0.48, dot(normalize(vWorldNormal), toSun));
                            float dayFactor = 0.06 + 0.94 * sunLit;
                            gl_FragColor = vec4(vec3(0.24, 0.70, 1.0) * halo * dayFactor, 1.0);
                        }
                    `
                })
            );
            mesh.add(atmoOuter);
        }

        let moonPivot = null;
        let moonMesh = null;
        let moonLabelEl = null;
        if (spec.hasMoon) {
            // Quỹ đạo Mặt Trăng nghiêng đúng 5,14° (~0.09 rad) so với mặt phẳng hoàng đạo
            const moonOrbitR = 2.35;
            const moonPlane = new THREE.Group();
            moonPlane.rotation.z = 0.09;
            pivot.add(moonPlane);

            // Đường quỹ đạo mờ mảnh của Mặt Trăng quanh Trái Đất
            const mPts = [];
            for (let mi = 0; mi <= 72; mi++) {
                const ma = (mi / 72) * Math.PI * 2;
                mPts.push(new THREE.Vector3(Math.cos(ma) * moonOrbitR, 0, -Math.sin(ma) * moonOrbitR));
            }
            const moonOrbitLine = new THREE.LineLoop(
                new THREE.BufferGeometry().setFromPoints(mPts),
                new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.24 })
            );
            moonPlane.add(moonOrbitLine);

            moonPivot = new THREE.Group();
            moonPivot.rotation.y = 0.65;
            const moonTex = createPlanetTextureBundle(THREE, 'moon', 256, 128);
            moonMesh = new THREE.Mesh(
                new THREE.SphereGeometry(0.27, 28, 28),
                new THREE.MeshStandardMaterial({ map: moonTex.map, bumpMap: moonTex.bumpMap, bumpScale: 0.08, roughness: 0.92 })
            );
            // Đặt cố định trên moonPivot -> tự động khóa thủy triều (luôn quay 1 mặt về Trái Đất)
            moonMesh.position.set(moonOrbitR, 0, 0);
            moonPivot.add(moonMesh);
            moonPlane.add(moonPivot);

            if (labelsLayer) {
                moonLabelEl = document.createElement('button');
                moonLabelEl.type = 'button';
                moonLabelEl.className = 'ts-solar3d-label ts-solar3d-moon-label';
                moonLabelEl.style.setProperty('--eco-accent', '#cbd5e1');
                moonLabelEl.textContent = 'Mặt Trăng';
                moonLabelEl.title = 'Mặt Trăng · Vệ tinh tự nhiên của Trái Đất · Chu kỳ 27,3 ngày';
                moonLabelEl.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    focusBody('horizon');
                });
                labelsLayer.appendChild(moonLabelEl);
            }
        }

        if (spec.hasRing) {
            const isU = (spec.hasRing === 'uranus');
            const innerR = spec.radius * (isU ? 1.35 : 1.30);
            const outerR = spec.radius * (isU ? 1.72 : 2.42);
            const ringGeo = new THREE.RingGeometry(innerR, outerR, 120);
            const pos = ringGeo.attributes.position;
            const uv = ringGeo.attributes.uv;
            const v3 = new THREE.Vector3();
            for (let i = 0; i < pos.count; i++) {
                v3.fromBufferAttribute(pos, i);
                const r = v3.length();
                uv.setXY(i, (r - innerR) / (outerR - innerR), 0.5);
            }
            const ringMat = new THREE.MeshBasicMaterial({
                map: createSaturnRingTexture(THREE, isU),
                side: THREE.DoubleSide,
                transparent: true,
                opacity: isU ? 0.58 : 0.96,
                depthWrite: false
            });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            ringMesh.rotation.x = Math.PI / 2;
            mesh.add(ringMesh);
        }

        let labelEl = null;
        if (labelsLayer) {
            labelEl = document.createElement('button');
            labelEl.type = 'button';
            labelEl.className = 'ts-solar3d-label' + (spec.highlight ? ' is-earth' : '');
            labelEl.style.setProperty('--eco-accent', spec.ecoColor || '#38bdf8');
            labelEl.textContent = spec.name;
            labelEl.title = spec.hud;
            labelEl.addEventListener('click', (ev) => {
                ev.stopPropagation();
                focusBody(spec.id);
            });
            labelEl.addEventListener('mouseenter', () => {
                if (typeof window.setSolarHud === 'function') {
                    window.setSolarHud(getBodyHudText(spec));
                }
            });
            labelEl.addEventListener('mouseleave', () => {
                if (!focusedId && typeof window.resetSolarHud === 'function') window.resetSolarHud();
            });
            labelsLayer.appendChild(labelEl);
        }

        planets.push({
            spec, pivot, mesh, cloudMesh, moonPivot, moonMesh, moonLabelEl, labelEl, angle: spec.angle0
        });
    });

    if (fallbackEl) fallbackEl.style.display = 'none';

    // =========================================================================
    // 3.5 CHẾ ĐỘ HIỂN THỊ NHÃN: THIÊN VĂN <-> VỆ TINH HỆ SINH THÁI
    // =========================================================================
    let labelMode = (mount.dataset.defaultMode === 'ecosystem') ? 'ecosystem' : 'astronomy';

    function getBodySpecById(id) {
        if (id === 'sun') return SUN_SPEC;
        const p = planets.find((item) => item.spec.id === id);
        return p ? p.spec : null;
    }

    function getBodyHudText(spec) {
        if (!spec) return '';
        if (labelMode === 'ecosystem') {
            return `${spec.ecoName} (${spec.name}) · ${spec.ecoDesc}`;
        }
        if (spec.ecoName && spec.id !== 'sun') {
            return `${spec.name} · ${spec.ecoName} · ${spec.hud.split(' · ').slice(1, 2).join('')}`;
        }
        return spec.hud;
    }

    function navigateTopic(ev, spec) {
        if (!spec || !spec.ecoUrl) return;
        if (spec.ecoNavType === 'anchor') {
            focusBody('all');
            const targetEl = document.querySelector(spec.ecoUrl);
            if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
            return;
        }
        if (spec.ecoNavType === 'edufit') {
            if (typeof window.openEdufitChoiceModal === 'function') {
                window.openEdufitChoiceModal();
            } else {
                window.location.href = '/teenschools-preview/edufit_assessment.html';
            }
            return;
        }
        if (typeof window.handleSliderNavClick === 'function') {
            const allowed = window.handleSliderNavClick(ev, spec.ecoUrl, spec.ecoNavType, spec.ecoName);
            if (allowed === false) return;
        }
        window.location.href = spec.ecoUrl;
    }

    function updateTopicCardUI() {
        const card = document.getElementById('tsSolarTopicCard');
        if (!card) return;
        const spec = (focusedId && focusedId !== 'horizon') ? getBodySpecById(focusedId) : null;
        if (!spec) {
            card.classList.add('hidden');
            return;
        }

        const badgeEl = document.getElementById('tsTopicCardBadge');
        const titleEl = document.getElementById('tsTopicCardTitle');
        const descEl = document.getElementById('tsTopicCardDesc');
        const ctaBtn = document.getElementById('tsTopicCardCta');

        card.style.setProperty('--card-accent', spec.ecoColor || '#38bdf8');
        if (badgeEl) {
            badgeEl.innerHTML = labelMode === 'ecosystem'
                ? `${solarSvg(spec.icon, 'w-3 h-3')} <span>Quỹ đạo ${spec.name}</span>`
                : `${solarSvg(spec.ecoIcon, 'w-3 h-3')} <span>Trụ cột ${spec.ecoName}</span>`;
        }
        if (titleEl) {
            titleEl.innerHTML = labelMode === 'ecosystem'
                ? `<span style="display:inline-flex;align-items:center;gap:6px;">${solarSvg(spec.ecoIcon, 'w-4 h-4')}<span>${spec.ecoName}</span></span>`
                : `<span style="display:inline-flex;align-items:center;gap:6px;">${solarSvg(spec.icon, 'w-4 h-4')}<span>${spec.name}</span></span>`;
        }
        if (descEl) {
            descEl.textContent = labelMode === 'ecosystem' ? spec.ecoDesc : spec.hud;
        }
        if (ctaBtn) {
            ctaBtn.textContent = `${spec.ecoCta} →`;
            ctaBtn.onclick = (ev) => navigateTopic(ev, spec);
        }
        card.classList.remove('hidden');
    }

    function updateModeUI() {
        const isEco = (labelMode === 'ecosystem');
        planets.forEach((p) => {
            if (!p.labelEl) return;
            p.labelEl.classList.toggle('is-eco-mode', isEco);
            p.labelEl.innerHTML = isEco ? `<span style="display:inline-flex;align-items:center;gap:4px;">${solarSvg(p.spec.ecoIcon, 'w-3 h-3')}<span>${p.spec.ecoName}</span></span>` : p.spec.name;
            p.labelEl.title = isEco
                ? `${p.spec.ecoName} (${p.spec.name}) — Bấm để phóng cận cảnh & vào học`
                : p.spec.hud;
        });
        const dock = document.getElementById('tsSolar3DFullDock');
        if (dock) {
            dock.querySelectorAll('[data-body-id]').forEach((btn) => {
                const bid = btn.dataset.bodyId;
                const sp = getBodySpecById(bid);
                if (!sp) return;
                btn.innerHTML = isEco ? `${solarSvg(sp.ecoIcon, 'w-3 h-3')}<span>${sp.ecoName}</span>` : `${solarSvg(sp.icon, 'w-3 h-3')}<span>${sp.name}</span>`;
            });
        }
        const btnEco = document.getElementById('tsTabBtnOrbit');
        const btnAstro = document.getElementById('tsTabBtnSolar');
        if (btnEco) btnEco.classList.toggle('is-active', isEco);
        if (btnAstro) btnAstro.classList.toggle('is-active', !isEco);

        updateTopicCardUI();
    }

    window.tsSolar3DSetMode = function (mode) {
        labelMode = (mode === 'astronomy') ? 'astronomy' : 'ecosystem';
        updateModeUI();
        if (focusedId && focusedId !== 'horizon' && typeof window.setSolarHud === 'function') {
            window.setSolarHud(getBodyHudText(getBodySpecById(focusedId)));
        }
    };

    // =========================================================================
    // 4. CAMERA FULL-HERO (LỆCH PHẢI KHI HIỆN NHÃN, CHÍNH GIỮA KHI CẬN CẢNH 30S)
    // =========================================================================
    let isFullscreen = false;
    let isCloseupMode = false;
    let closeupRemainSec = 0;
    let closeupInterval = null;

    // Trạng thái màn mở đầu điện ảnh (bỏ qua nếu đang chạy chế độ nền Ambient)
    let isIntroPlaying = isAmbientMode ? false : !!window.__TS_SHOULD_PLAY_INTRO;
    let introElapsed = 0;
    let introLabelsDropped = false;
    let introStartYaw = 0.45;
    const INTRO_HOLD_SEC = 0.65;
    const INTRO_PULL_SEC = 2.25;
    const INTRO_DROP_AT = 1.9;
    const originVec = new THREE.Vector3(0, 0, 0);
    const introEarthFocus = new THREE.Vector3();

    let lastHeroViewBlend = -1;
    let currentFramingBlend = isIntroPlaying ? 0 : 1;
    let targetFramingBlend = 1;
    function applyCameraFramingOffset(offsetProgress = 1) {
        const s = getSize();
        const p = Math.max(0, Math.min(1, offsetProgress));
        lastHeroViewBlend = p;
        const useHeroRightFraming = isCenteredStandalone && mount.dataset.framing !== 'centered' && !isFullscreen && !isCloseupMode;
        if (isAmbientMode) {
            if (s.w >= 1024) {
                camera.setViewOffset(s.w, s.h, -s.w * 0.22 * p, -s.h * 0.03 * p, s.w, s.h);
            } else {
                camera.clearViewOffset();
            }
        } else if (useHeroRightFraming && s.w >= 1024 && p > 0.002) {
            camera.setViewOffset(s.w, s.h, -s.w * 0.20 * p, -s.h * 0.02 * p, s.w, s.h);
        } else if (!isCenteredStandalone && !isFullscreen && !isCloseupMode && s.w >= 1024 && p > 0.001) {
            camera.setViewOffset(s.w, s.h, -s.w * 0.16 * p, 0, s.w, s.h);
        } else {
            camera.clearViewOffset();
        }
        camera.aspect = s.w / s.h;
        camera.updateProjectionMatrix();
    }

    function computeOverviewDist() {
        const maxOrbitR = 23.8;
        const vFov = (camera.fov * Math.PI) / 180;
        const s = getSize();
        const aspect = Math.max(0.8, s.w / s.h);
        const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
        const shiftRatio = (!isAmbientMode && !isCenteredStandalone && !isFullscreen && !isCloseupMode && s.w >= 1024) ? 0.16 : 0;
        const rightHalfFrac = (1 - 2 * shiftRatio) * 0.90;
        const distW = (maxOrbitR / (Math.tan(hFov / 2) * rightHalfFrac)) + maxOrbitR * 0.34;
        const distH = ((maxOrbitR * Math.sin(0.45) + 4.8) / Math.tan(vFov / 2)) + maxOrbitR * 0.50;
        const base = Math.max(distW, distH);
        if (isAmbientMode) return base * (isCompactViewport ? 0.80 : 0.78);
        if (isCenteredStandalone) return (base * (isCompactViewport ? 0.98 : 0.86)) / heroScale;
        return base * (isFullscreen ? 0.88 : 1.0);
    }

    let camYaw = isAmbientMode ? 0.35 : 0.45;
    let camPitch = isAmbientMode ? 0.34 : 0.46;
    let camDist = computeOverviewDist();
    let targetYaw = camYaw;
    let targetPitch = camPitch;
    let targetDist = camDist;
    const lookCurrent = new THREE.Vector3(0, 0, 0);
    const lookTarget = new THREE.Vector3(0, 0, 0);

    let focusedId = null; // null | 'sun' | planet.id | 'horizon'
    let isPaused = false;
    let isVisible = true;
    let scrollJourneyActive = false;
    let scrollPose = {
        heroBlend: 1,
        bodyId: 'all',
        yawOffset: 0.72,
        pitch: 0.46,
        distScale: 1.0,
        yawDrift: 0
    };
    let hintedPlanetId = null;

    window.tsSolar3DHintPlanet = function (id) {
        hintedPlanetId = (id && id !== 'all') ? String(id) : null;
    };

    window.tsSolar3DSetScrollPose = function (poseOrProgress, legacyActive) {
        let next;
        if (poseOrProgress && typeof poseOrProgress === 'object') {
            next = poseOrProgress;
        } else {
            const p = Math.max(0, Math.min(1, Number(poseOrProgress) || 0));
            next = {
                active: !!legacyActive,
                heroBlend: legacyActive ? 0 : 1,
                bodyId: 'all',
                yawOffset: 0.72,
                pitch: 0.24 + Math.sin(p * Math.PI) * 0.28,
                distScale: 0.94 + Math.sin(p * Math.PI * 1.5) * 0.14,
                yawDrift: p * 4.4
            };
        }
        const nextActive = !!next.active;
        if (nextActive) {
            if (!scrollJourneyActive) {
                focusedId = null;
                exitCloseupMode();
            }
            scrollJourneyActive = true;
            scrollPose = {
                heroBlend: Math.max(0, Math.min(1, Number(next.heroBlend ?? 0))),
                bodyId: String(next.bodyId || 'all'),
                yawOffset: Number(next.yawOffset ?? 0.72),
                pitch: Number(next.pitch ?? 0.3),
                distScale: Number(next.distScale ?? 1.0),
                yawDrift: Number(next.yawDrift ?? 0)
            };
            isVisible = true;
        } else {
            if (scrollJourneyActive) {
                scrollJourneyActive = false;
                targetYaw = 0.45;
                targetPitch = 0.46;
                targetDist = computeOverviewDist();
                lookTarget.set(0, 0, 0);
            }
            const hb = Math.max(0, Math.min(1, Number(next.heroBlend ?? 1)));
            if (Math.abs(hb - lastHeroViewBlend) > 0.002) {
                applyCameraFramingOffset(hb);
            }
        }
    };

    function triggerCosmicLabelDrop() {
        if (introLabelsDropped) return;
        introLabelsDropped = true;
        if (window.__TS_INTRO_FALLBACK_TIMER) {
            clearTimeout(window.__TS_INTRO_FALLBACK_TIMER);
            window.__TS_INTRO_FALLBACK_TIMER = null;
        }
        if (heroSection) {
            heroSection.classList.remove('is-intro-stage');
            heroSection.classList.add('is-intro-landing');
            setTimeout(() => {
                if (heroSection) heroSection.classList.remove('is-intro-landing');
            }, 1950);
        }
    }

    function finishIntro(immediate = false, notify = true) {
        if (!isIntroPlaying) return;
        isIntroPlaying = false;
        triggerCosmicLabelDrop();
        const ovDist = computeOverviewDist();
        targetPitch = 0.46;
        targetDist = ovDist;
        targetFramingBlend = 1;
        if (immediate) {
            camYaw = 0.45;
            targetYaw = 0.45;
            camPitch = 0.46;
            camDist = ovDist;
            lookCurrent.set(0, 0, 0);
            lookTarget.set(0, 0, 0);
            currentFramingBlend = 1;
            applyCameraFramingOffset(1);
        } else {
            // Keep smooth glide from current camera pose without snapping framing offset
            targetYaw = 0.45;
            lookTarget.set(0, 0, 0);
        }
        if (notify) {
            window.dispatchEvent(new CustomEvent('ts:introcomplete'));
        }
    }
    window.tsSolar3DEndIntro = function () { finishIntro(false, false); };

    if (isIntroPlaying) {
        if (window.__TS_INTRO_FALLBACK_TIMER) {
            clearTimeout(window.__TS_INTRO_FALLBACK_TIMER);
            window.__TS_INTRO_FALLBACK_TIMER = null;
        }
        const earthInit = planets.find((p) => p.spec.id === 'earth');
        if (earthInit) {
            lookCurrent.copy(earthInit.pivot.position);
            lookCurrent.y += 0.16;
            introStartYaw = Math.atan2(earthInit.pivot.position.x, earthInit.pivot.position.z) + 1.08;
            camYaw = introStartYaw;
            targetYaw = 0.45;
            camPitch = 0.14;
            camDist = 3.25;
            ambient.intensity = 0.78;
            keyFillLight.intensity = 1.05;
            backRimLight.intensity = 0.85;
            sunLight.intensity = 4.8;
        } else {
            finishIntro(true);
        }
    }

    function stopCloseupTimer() {
        if (closeupInterval) {
            clearInterval(closeupInterval);
            closeupInterval = null;
        }
        closeupRemainSec = 0;
    }

    function exitCloseupMode() {
        stopCloseupTimer();
        isCloseupMode = false;
        if (heroSection) heroSection.classList.remove('is-closeup-mode');
        applyCameraFramingOffset();
        updateControlsUI();
    }

    function enterCloseupMode30s() {
        stopCloseupTimer();
        isCloseupMode = true;
        closeupRemainSec = 30;
        if (heroSection) {
            heroSection.classList.remove('is-orbit-tab');
            heroSection.classList.add('is-closeup-mode');
        }
        applyCameraFramingOffset();
        updateControlsUI();

        closeupInterval = setInterval(() => {
            closeupRemainSec--;
            if (closeupRemainSec <= 0) {
                focusBody('all');
            } else {
                updateControlsUI();
            }
        }, 1000);
    }

    function updateControlsUI() {
        const btnReset = document.getElementById('tsSolar3DResetBtn');
        const btnHorizon = document.getElementById('tsSolar3DHorizonBtn');
        const btnPause = document.getElementById('tsSolar3DPauseBtn');
        const dock = document.getElementById('tsSolar3DFullDock');

        if (btnReset) {
            const showReset = !!(focusedId || isCloseupMode);
            btnReset.classList.toggle('hidden', !showReset);
            btnReset.innerHTML = isCloseupMode && closeupRemainSec > 0
                ? `${solarSvg('globe', 'w-3.5 h-3.5')}<span>Hiện lại thông tin (${closeupRemainSec}s)</span>`
                : `${solarSvg('globe', 'w-3.5 h-3.5')}<span>Toàn cảnh</span>`;
        }
        if (btnHorizon) {
            btnHorizon.classList.toggle('is-active', focusedId === 'horizon');
        }
        if (btnPause) btnPause.innerHTML = isPaused ? solarSvg('play', 'w-3.5 h-3.5') : solarSvg('pause', 'w-3.5 h-3.5');
        if (dock) {
            dock.classList.toggle('hidden', !isCenteredStandalone && !isFullscreen && !isCloseupMode);
            dock.querySelectorAll('[data-body-id]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.bodyId === (focusedId || 'all'));
            });
        }
        updateTopicCardUI();
    }

    function focusBody(id) {
        if (isIntroPlaying) finishIntro(false);
        if (!id || id === 'all') {
            focusedId = null;
            exitCloseupMode();
            targetPitch = 0.46;
            targetDist = computeOverviewDist();
            if (typeof window.resetSolarHud === 'function') window.resetSolarHud();
        } else if (id === 'horizon') {
            focusedId = 'horizon';
            targetPitch = 0.16;
            targetDist = 3.55;
            enterCloseupMode30s();
            if (typeof window.setSolarHud === 'function') {
                window.setSolarHud('Cận cảnh Trái Đất & Mặt Trăng (chuẩn chiều quay ngược kim đồng hồ) · Tự quay lại sau 30s');
            }
        } else if (id === 'sun') {
            focusedId = 'sun';
            targetPitch = 0.22;
            targetDist = 10.2;
            enterCloseupMode30s();
            if (typeof window.resetSolarHud === 'function') window.resetSolarHud();
        } else {
            const found = planets.find((p) => p.spec.id === id);
            if (!found) return;
            focusedId = id;
            targetPitch = 0.20;
            targetDist = Math.max(3.4, found.spec.radius * (found.spec.hasRing ? 4.9 : 3.7));
            enterCloseupMode30s();
            if (typeof window.resetSolarHud === 'function') window.resetSolarHud();
        }
        updateControlsUI();
    }

    window.tsSolar3DFocus = focusBody;
    window.tsSolar3DTogglePause = function () {
        isPaused = !isPaused;
        updateControlsUI();
    };
    window.tsSolar3DToggleFullscreen = function () {
        if (!heroSection) return;
        isFullscreen = !isFullscreen;
        heroSection.classList.toggle('is-3d-fullscreen', isFullscreen);
        document.body.style.overflow = isFullscreen ? 'hidden' : '';
        const btnFs = document.getElementById('tsSolar3DFsBtn');
        if (btnFs) btnFs.innerHTML = isFullscreen ? solarSvg('x', 'w-3.5 h-3.5') : solarSvg('maximize', 'w-3.5 h-3.5');
        onResize();
        if (!focusedId) targetDist = computeOverviewDist();
        updateControlsUI();
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false, dragMoved = false, lastX = 0, lastY = 0;

    if (!isAmbientMode) {
        renderer.domElement.addEventListener('pointerdown', (e) => {
            if (isIntroPlaying) finishIntro(false);
            dragging = true; dragMoved = false; lastX = e.clientX; lastY = e.clientY;
            renderer.domElement.setPointerCapture(e.pointerId);
        });
        renderer.domElement.addEventListener('pointermove', (e) => {
            if (dragging) {
                const dx = e.clientX - lastX, dy = e.clientY - lastY;
                if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
                lastX = e.clientX; lastY = e.clientY;
                targetYaw -= dx * 0.007;
                targetPitch = Math.max(0.06, Math.min(1.38, targetPitch + dy * 0.006));
                return;
            }
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObjects(clickableMeshes, false);
            renderer.domElement.style.cursor = hits.length ? 'pointer' : 'grab';
            if (hits.length && !focusedId && typeof window.setSolarHud === 'function') {
                window.setSolarHud(getBodyHudText(hits[0].object.userData));
            }
        });
        renderer.domElement.addEventListener('pointerup', (e) => {
            if (!dragging) return;
            dragging = false;
            try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (err) {}
            if (!dragMoved) {
                const rect = renderer.domElement.getBoundingClientRect();
                pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
                raycaster.setFromCamera(pointer, camera);
                const hits = raycaster.intersectObjects(clickableMeshes, false);
                if (hits.length) focusBody(hits[0].object.userData.id);
                else if (focusedId) focusBody('all');
            }
        });
        renderer.domElement.addEventListener('wheel', (e) => {
            if (!isCenteredStandalone && !isFullscreen && !focusedId) return;
            e.preventDefault();
            targetDist = Math.max(2.3, Math.min(68, targetDist + e.deltaY * 0.02));
        }, { passive: false });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (isIntroPlaying) finishIntro(true);
                else if (isFullscreen) window.tsSolar3DToggleFullscreen();
                else if (isCloseupMode) focusBody('all');
            }
        });

        window.addEventListener('scroll', () => {
            if (isIntroPlaying && window.scrollY > 45) finishIntro(true);
        }, { passive: true });
    } else {
        applyCameraFramingOffset(1);
    }

    function onResize() {
        const s = getSize();
        renderer.setSize(s.w, s.h, !isCanvasMount);
        if (!isIntroPlaying) {
            applyCameraFramingOffset(1);
            if (!focusedId) targetDist = computeOverviewDist();
        } else {
            applyCameraFramingOffset(0);
        }
    }
    window.addEventListener('resize', onResize);

    if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => onResize());
        ro.observe(mount);
        if (mount.parentElement) ro.observe(mount.parentElement);
    }
    setTimeout(onResize, 250);

    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            if (!entries[0]) return;
            const rect = entries[0].boundingClientRect;
            if (rect.height > 0) {
                isVisible = entries[0].isIntersecting;
            }
        }, { threshold: 0.01 });
        io.observe(mount);
    }

    let lastTime = performance.now();
    let lastRenderAt = 0;
    const minFrameInterval = isCompactViewport ? 32 : 0; // Giới hạn ~30fps trên điện thoại để mượt & tiết kiệm pin
    const motionScale = isReducedMotion ? 0.25 : 1;
    const tmpVec = new THREE.Vector3();

    function animate(now) {
        requestAnimationFrame(animate);
        if (minFrameInterval > 0 && (now - lastRenderAt) < minFrameInterval) return;
        lastRenderAt = now;
        const dt = Math.min(0.05, (now - lastTime) / 1000) * motionScale;
        lastTime = now;

        const slideSolar = document.getElementById('tsHeroSlideSolar');
        const slideActive = !slideSolar || slideSolar.classList.contains('is-active');
        if (!isFullscreen && !isCloseupMode && !isIntroPlaying && !scrollJourneyActive && (!isVisible || !slideActive || document.hidden)) return;

        sunMat.uniforms.uTime.value += dt;

        if (!isPaused) {
            sunMesh.rotation.y += dt * 0.12;
            astBelt.rotation.y += dt * 0.03;
            starsMesh.rotation.y += dt * 0.005;

            planets.forEach((p) => {
                // Quay ngược chiều kim đồng hồ khi nhìn từ Cực Bắc (+Y) — chuẩn thực tế Hệ Mặt Trời
                p.angle += dt * p.spec.speed * 0.26;
                p.pivot.position.set(
                    Math.cos(p.angle) * p.spec.orbitR,
                    0,
                    -Math.sin(p.angle) * p.spec.orbitR
                );
                p.mesh.rotation.y += dt * p.spec.rotSpeed;
                if (p.cloudMesh) p.cloudMesh.rotation.y += dt * 0.08;
                // Mặt Trăng quay ngược chiều kim đồng hồ, chậm hơn hẳn tốc độ tự quay Trái Đất (khóa thủy triều)
                if (p.moonPivot) p.moonPivot.rotation.y += dt * 0.16;
            });
            // Giữ hệ quy chiếu nhật tâm cố định (camera chỉ xoay khi người dùng kéo chuột)
            // để cả 8 hành tinh (kể cả Sao Hải Vương ở quỹ đạo ngoài cùng) đều thấy rõ đang quay quanh Mặt Trời
        }

        let introLabelAlpha = 1;

        if (isIntroPlaying) {
            introElapsed += dt;
            const earth = planets.find((p) => p.spec.id === 'earth');
            const rawT = Math.max(0, Math.min(1, (introElapsed - INTRO_HOLD_SEC) / INTRO_PULL_SEC));
            const ease = rawT < 0.5
                ? 4 * rawT * rawT * rawT
                : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
            const arcBoost = Math.sin(rawT * Math.PI);

            if (earth) {
                introEarthFocus.copy(earth.pivot.position);
                introEarthFocus.y += 0.14;
                const dYaw = ((0.45 - introStartYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
                const overviewD = computeOverviewDist();

                // 3-beat cinematic fly-out: skim Earth -> sweep blazing Sun -> settle into Hero overview
                lookCurrent.lerpVectors(introEarthFocus, originVec, Math.pow(ease, 0.85));
                camYaw = introStartYaw + dYaw * ease + arcBoost * 1.15;
                camPitch = 0.12 + (0.46 - 0.12) * ease + arcBoost * 0.14;
                camDist = 3.05 + (overviewD - 3.05) * ease + arcBoost * 4.2;
                currentFramingBlend = ease;
                applyCameraFramingOffset(ease);

                ambient.intensity = 0.72 + (0.95 - 0.72) * ease;
                keyFillLight.intensity = 1.05 + (1.35 - 1.05) * ease;
                backRimLight.intensity = 0.92 + (0.95 - 0.92) * ease;
                sunLight.intensity = 6.2 + (4.2 - 6.2) * ease;
            }

            introLabelAlpha = rawT < 0.62 ? 0 : Math.min(1, (rawT - 0.62) / 0.38);

            if (introElapsed >= INTRO_DROP_AT) {
                triggerCosmicLabelDrop();
            }
            if (rawT >= 1) {
                finishIntro(false, true);
            }
        } else {
            if (scrollJourneyActive && !dragging) {
                currentFramingBlend = scrollPose.heroBlend;
                if (Math.abs(scrollPose.heroBlend - lastHeroViewBlend) > 0.002) {
                    applyCameraFramingOffset(scrollPose.heroBlend);
                }
                const targetBody = scrollPose.bodyId === 'earth' && hintedPlanetId
                    ? hintedPlanetId
                    : scrollPose.bodyId;
                if (targetBody === 'sun') {
                    lookTarget.set(0, 0, 0);
                    targetDist = 10.4 * scrollPose.distScale;
                    targetPitch = scrollPose.pitch;
                    targetYaw = 0.65 + scrollPose.yawDrift;
                } else if (targetBody && targetBody !== 'all') {
                    const p = planets.find((x) => x.spec.id === targetBody);
                    if (p) {
                        lookTarget.copy(p.pivot.position);
                        targetDist = Math.max(4.4, p.spec.radius * (p.spec.hasRing ? 5.2 : 4.2)) * scrollPose.distScale;
                        targetPitch = scrollPose.pitch;
                        targetYaw = Math.atan2(p.pivot.position.x, p.pivot.position.z) + scrollPose.yawOffset;
                    }
                } else {
                    lookTarget.set(0, 0, 0);
                    targetDist = computeOverviewDist() * scrollPose.distScale;
                    targetPitch = scrollPose.pitch;
                    targetYaw = 0.45 + scrollPose.yawDrift;
                }
            } else if (focusedId === 'horizon') {
                const earth = planets.find((p) => p.spec.id === 'earth');
                if (earth) {
                    lookTarget.copy(earth.pivot.position);
                    lookTarget.y += 0.18;
                    // Góc nhìn bán cầu 3/4 (~62° so với tia Mặt Trời-Trái Đất): thấy rõ ranh giới Ngày-Đêm, khí quyển & Mặt Trăng
                    if (!dragging) targetYaw = Math.atan2(earth.pivot.position.x, earth.pivot.position.z) + 1.08;
                }
            } else if (focusedId && focusedId !== 'sun') {
                const f = planets.find((p) => p.spec.id === focusedId);
                if (f) lookTarget.copy(f.pivot.position);
            } else {
                lookTarget.set(0, 0, 0);
            }

            const lerpK = 1 - Math.exp(-dt * (scrollJourneyActive && !dragging ? 3.8 : 5.2));
            camYaw += ((((targetYaw - camYaw) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * lerpK;
            camPitch += (targetPitch - camPitch) * lerpK;
            camDist += (targetDist - camDist) * lerpK;
            lookCurrent.lerp(lookTarget, lerpK);
            if (!scrollJourneyActive && !isFullscreen && !isCloseupMode) {
                currentFramingBlend += (targetFramingBlend - currentFramingBlend) * lerpK;
                if (Math.abs(currentFramingBlend - lastHeroViewBlend) > 0.001) {
                    applyCameraFramingOffset(currentFramingBlend);
                }
            }

            // Align steady overview lighting identically with end-of-intro values so handoff has zero brightness dip
            const isPlanetCloseup = !!(focusedId && focusedId !== 'sun');
            const lightK = 1 - Math.exp(-dt * 4.0);
            ambient.intensity += ((isPlanetCloseup ? 0.16 : (isAmbientMode ? 0.96 : 0.95)) - ambient.intensity) * lightK;
            keyFillLight.intensity += ((isPlanetCloseup ? 0.12 : (isAmbientMode ? 1.52 : 1.35)) - keyFillLight.intensity) * lightK;
            backRimLight.intensity += ((isPlanetCloseup ? 0.16 : (isAmbientMode ? 0.85 : 0.95)) - backRimLight.intensity) * lightK;
            sunLight.intensity += ((isPlanetCloseup ? 5.2 : (isAmbientMode ? 5.6 : 4.2)) - sunLight.intensity) * lightK;
        }

        camera.position.set(
            lookCurrent.x + Math.cos(camPitch) * Math.sin(camYaw) * camDist,
            lookCurrent.y + Math.sin(camPitch) * camDist,
            lookCurrent.z + Math.cos(camPitch) * Math.cos(camYaw) * camDist
        );
        camera.lookAt(lookCurrent);

        keyFillLight.position.set(
            camera.position.x * 0.7 - 10,
            camera.position.y * 0.8 + 16,
            camera.position.z * 0.7 + 12
        );

        renderer.render(scene, camera);

        const rectW = renderer.domElement.clientWidth;
        const rectH = renderer.domElement.clientHeight;

        planets.forEach((p) => {
            if (p.labelEl) {
                tmpVec.copy(p.pivot.position);
                tmpVec.y -= p.spec.radius + 0.65;
                tmpVec.project(camera);
                if (tmpVec.z > 1) {
                    p.labelEl.style.opacity = '0';
                } else {
                    const sx = (tmpVec.x * 0.5 + 0.5) * rectW;
                    const sy = (-tmpVec.y * 0.5 + 0.5) * rectH;
                    const inBounds = (sx > 14 && sx < rectW - 14 && sy > 14 && sy < rectH - 14);
                    p.labelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, 0)`;
                    if (!inBounds || introLabelAlpha <= 0.02 || focusedId) {
                        p.labelEl.style.opacity = '0';
                        p.labelEl.style.pointerEvents = 'none';
                    } else {
                        const depthFade = Math.max(0.68, Math.min(1, 1.38 - tmpVec.z * 0.45)) * introLabelAlpha;
                        p.labelEl.style.opacity = String(depthFade.toFixed(2));
                        p.labelEl.style.pointerEvents = 'auto';
                    }
                }
            }
            if (p.moonLabelEl && p.moonMesh) {
                p.moonMesh.getWorldPosition(tmpVec);
                tmpVec.y += 0.52;
                tmpVec.project(camera);
                if (tmpVec.z > 1) {
                    p.moonLabelEl.style.opacity = '0';
                    p.moonLabelEl.style.pointerEvents = 'none';
                } else {
                    const mx = (tmpVec.x * 0.5 + 0.5) * rectW;
                    const my = (-tmpVec.y * 0.5 + 0.5) * rectH;
                    const mInBounds = (mx > 14 && mx < rectW - 14 && my > 14 && my < rectH - 14);
                    const showMoonLbl = mInBounds && introLabelAlpha > 0.02 && (!focusedId || focusedId === 'earth' || focusedId === 'horizon');
                    p.moonLabelEl.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) translate(-50%, -100%)`;
                    p.moonLabelEl.style.opacity = showMoonLbl ? '0.88' : '0';
                    p.moonLabelEl.style.pointerEvents = showMoonLbl ? 'auto' : 'none';
                }
            }
        });
    }

    updateModeUI();
    updateControlsUI();
    onResize();
    requestAnimationFrame(animate);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTeenSchoolsSolar3D);
} else {
    initTeenSchoolsSolar3D();
}
