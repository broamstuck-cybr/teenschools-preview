/**
 * TeenSchools Physics Simulation Lab — Catalog Metadata
 * 5 Lĩnh vực • 8 Bộ chủ đề • 28 Thí nghiệm tương tác chuẩn GDPT 2018 (Lớp 10, 11, 12)
 */
window.TS_PHYSICS_DOMAINS = [
    {
        id: 'dao-dong-song',
        name: 'Dao động & Sóng',
        icon: '〰️',
        color: 'cyan',
        grades: [11],
        groups: [
            { id: 'dao-dong', name: 'Dao động điều hòa', icon: '⏱️', grade: 11 },
            { id: 'song', name: 'Sóng cơ & Sóng ánh sáng', icon: '🌊', grade: 11 }
        ]
    },
    {
        id: 'dien-tu',
        name: 'Điện & Từ trường',
        icon: '⚡',
        color: 'amber',
        grades: [11, 12],
        groups: [
            { id: 'dien-truong', name: 'Điện trường & Tụ điện', icon: '🔋', grade: 11 },
            { id: 'mach-tu', name: 'Mạch điện & Cảm ứng từ', icon: '🧲', grade: '11-12' }
        ]
    },
    {
        id: 'co-hoc',
        name: 'Cơ học & Chất lưu',
        icon: '⚙️',
        color: 'sky',
        grades: [10],
        groups: [
            { id: 'dong-luc-hoc', name: 'Động lực học & Chuyển động', icon: '🚀', grade: 10 },
            { id: 'nang-luong-ap-suat', name: 'Cơ năng & Áp suất chất lưu', icon: '💧', grade: 10 }
        ]
    },
    {
        id: 'nhiet-hoc',
        name: 'Nhiệt học & Khí lí tưởng',
        icon: '🔥',
        color: 'rose',
        grades: [12],
        groups: [
            { id: 'nhiet-khi', name: 'Vật lí nhiệt & Khí lí tưởng', icon: '🌡️', grade: 12 }
        ]
    },
    {
        id: 'hat-nhan',
        name: 'Vật lí hạt nhân',
        icon: '☢️',
        color: 'purple',
        grades: [12],
        groups: [
            { id: 'hat-nhan-group', name: 'Cấu trúc & Phóng xạ hạt nhân', icon: '⚛️', grade: 12 }
        ]
    }
];

window.TS_PHYSICS_SIMS = [
    // ==================== 1. DAO ĐỘNG (LỚP 11) ====================
    {
        id: 'dd-vong-tron',
        domain: 'dao-dong-song',
        group: 'dao-dong',
        grade: 11,
        num: 1,
        icon: '🔵',
        badge: '2D • Đồ thị x(t)',
        title: 'Chuyển động tròn đều & Dao động điều hòa',
        subtitle: 'Hình chiếu lên trục Ox đồng bộ đồ thị hình sin x(t)',
        formulas: [
            'x = A\\cos(\\omega t + \\varphi)',
            'T = \\dfrac{2\\pi}{\\omega}, \\quad f = \\dfrac{1}{T}'
        ],
        guide: 'Điều chỉnh biên độ A, tần số góc ω và pha ban đầu φ để quan sát điểm P quay tròn đều chiếu xuống trục Ox tạo thành dao động điều hòa và vẽ đồ thị x(t).',
        controls: [
            { key: 'A', label: 'Biên độ A', unit: 'cm', min: 2, max: 10, step: 0.5, value: 6 },
            { key: 'omega', label: 'Tần số góc ω', unit: 'rad/s', min: 0.5, max: 6, step: 0.25, value: 2 },
            { key: 'phi', label: 'Pha ban đầu φ', unit: '°', min: -180, max: 180, step: 15, value: 0 },
            { key: 'showProj', label: 'Hiện đường gióng', type: 'toggle', value: true }
        ]
    },
    {
        id: 'dd-vecto-pha',
        domain: 'dao-dong-song',
        group: 'dao-dong',
        grade: 11,
        num: 2,
        icon: '🧭',
        badge: 'Vectơ quay • x, v, a',
        title: 'Vectơ quay & Quan hệ pha giữa x, v, a',
        subtitle: 'So sánh pha: v sớm pha π/2 so với x; a ngược pha với x',
        formulas: [
            'v = -\\omega A\\sin(\\omega t + \\varphi) = \\omega A\\cos\\left(\\omega t + \\varphi + \\dfrac{\\pi}{2}\\right)',
            'a = -\\omega^2 x = \\omega^2 A\\cos(\\omega t + \\varphi + \\pi)'
        ],
        guide: 'Quan sát 3 vectơ quay đồng thời và 3 đường đồ thị x(t), v(t), a(t). Khi vật qua VTCB (x = 0), vận tốc đạt cực đại và gia tốc bằng 0; ở biên, v = 0 và |a| cực đại.',
        controls: [
            { key: 'A', label: 'Biên độ A', unit: 'cm', min: 2, max: 10, step: 0.5, value: 5 },
            { key: 'omega', label: 'Tần số góc ω', unit: 'rad/s', min: 0.5, max: 5, step: 0.25, value: 2 },
            { key: 'showV', label: 'Hiện vận tốc v(t)', type: 'toggle', value: true },
            { key: 'showA', label: 'Hiện gia tốc a(t)', type: 'toggle', value: true }
        ]
    },
    {
        id: 'dd-con-lac-lo-xo',
        domain: 'dao-dong-song',
        group: 'dao-dong',
        grade: 11,
        num: 3,
        icon: '🌀',
        badge: 'Động lực học & Năng lượng',
        title: 'Con lắc lò xo: Lực kéo về, Chu kì & Cơ năng',
        subtitle: 'Khảo sát k, m, biên độ A & chuyển hóa động năng – thế năng',
        formulas: [
            'T = 2\\pi\\sqrt{\\dfrac{m}{k}}, \\quad F_{kv} = -kx',
            'W = W_đ + W_t = \\dfrac{1}{2}mv^2 + \\dfrac{1}{2}kx^2 = \\dfrac{1}{2}kA^2'
        ],
        guide: 'Thay đổi độ cứng k và khối lượng m để kiểm nghiệm chu kì T không phụ thuộc biên độ A. Quan sát lực kéo về luôn hướng về VTCB và tổng cơ năng W không đổi.',
        controls: [
            { key: 'k', label: 'Độ cứng k', unit: 'N/m', min: 10, max: 100, step: 5, value: 40 },
            { key: 'm', label: 'Khối lượng m', unit: 'kg', min: 0.2, max: 2.5, step: 0.1, value: 1.0 },
            { key: 'A', label: 'Biên độ A', unit: 'cm', min: 2, max: 12, step: 1, value: 8 },
            { key: 'showForce', label: 'Hiện vectơ lực kéo về', type: 'toggle', value: true }
        ]
    },
    {
        id: 'dd-con-lac-don',
        domain: 'dao-dong-song',
        group: 'dao-dong',
        grade: 11,
        num: 4,
        icon: '⏱️',
        badge: 'Phân tích lực & Chu kì',
        title: 'Con lắc đơn: Chuyển động & Chu kì',
        subtitle: 'Phân tích trọng lực P, lực căng T và đổi gia tốc trọng trường g',
        formulas: [
            'T = 2\\pi\\sqrt{\\dfrac{\\ell}{g}} \\quad (\\alpha_0 \\le 10^\\circ)',
            'W_t = mg\\ell(1 - \\cos\\alpha), \\quad T_{dây} = mg(3\\cos\\alpha - 2\\cos\\alpha_0)'
        ],
        guide: 'So sánh chu kì khi thay đổi chiều dài dây ℓ hoặc chuyển sang Mặt Trăng (g = 1,62 m/s²), Sao Hỏa (g = 3,71 m/s²). Bật vectơ lực để quan sát lực kéo về tiếp tuyến Pt.',
        controls: [
            { key: 'L', label: 'Chiều dài dây ℓ', unit: 'm', min: 0.4, max: 2.5, step: 0.1, value: 1.0 },
            { key: 'alpha0', label: 'Biên độ góc α₀', unit: '°', min: 5, max: 45, step: 1, value: 15 },
            { key: 'g', label: 'Gia tốc trọng trường g', unit: 'm/s²', type: 'select', value: 9.81, options: [
                { value: 9.81, label: 'Trái Đất (9,81 m/s²)' },
                { value: 1.62, label: 'Mặt Trăng (1,62 m/s²)' },
                { value: 3.71, label: 'Sao Hỏa (3,71 m/s²)' },
                { value: 24.79, label: 'Sao Mộc (24,79 m/s²)' }
            ]},
            { key: 'showVec', label: 'Hiện vectơ P, T, v', type: 'toggle', value: true }
        ]
    },
    {
        id: 'dd-tat-dan',
        domain: 'dao-dong-song',
        group: 'dao-dong',
        grade: 11,
        num: 5,
        icon: '📉',
        badge: 'Môi trường cản',
        title: 'Dao động tắt dần trong các môi trường',
        subtitle: 'Biên độ và cơ năng giảm dần do lực cản nhớt (Không khí / Nước / Dầu)',
        formulas: [
            'x(t) = A_0 e^{-\\gamma t}\\cos(\\omega\' t + \\varphi), \\quad \\gamma = \\dfrac{b}{2m}',
            'W(t) \\approx W_0 e^{-2\\gamma t}'
        ],
        guide: 'Tăng hệ số lực cản b (hoặc chọn môi trường Nước / Dầu nhớt) để thấy biên độ tắt càng nhanh. Đường nét đứt chính là đường bao giảm theo hàm mũ.',
        controls: [
            { key: 'env', label: 'Môi trường', type: 'select', value: 'air', options: [
                { value: 'air', label: 'Không khí (cản rất nhỏ)' },
                { value: 'water', label: 'Nước (cản trung bình)' },
                { value: 'oil', label: 'Dầu nhớt (cản lớn)' },
                { value: 'custom', label: 'Tùy chỉnh theo thanh trượt' }
            ]},
            { key: 'b', label: 'Hệ số lực cản b', unit: 'N·s/m', min: 0, max: 2.5, step: 0.05, value: 0.25 },
            { key: 'k', label: 'Độ cứng k', unit: 'N/m', min: 15, max: 80, step: 5, value: 35 },
            { key: 'showEnv', label: 'Hiện đường bao biên độ', type: 'toggle', value: true }
        ]
    },
    {
        id: 'dd-cong-huong',
        domain: 'dao-dong-song',
        group: 'dao-dong',
        grade: 11,
        num: 6,
        icon: '🔔',
        badge: 'Đường cong cộng hưởng',
        title: 'Dao động cưỡng bức & Hiện tượng cộng hưởng',
        subtitle: 'Khảo sát biên độ cưỡng bức A(f) khi tần số ngoại lực f tiến gần f₀',
        formulas: [
            'A(f) = \\dfrac{F_0 / m}{\\sqrt{(\\omega_0^2 - \\omega^2)^2 + (2\\gamma\\omega)^2}}',
            '\\text{Cộng hưởng khi } f = f_0 \\Rightarrow A = A_{\\max}'
        ],
        guide: 'Kéo tần số ngoại lực f tiến sát tần số riêng f₀ = 1,50 Hz để thấy biên độ dao động tăng vọt. Giảm lực cản γ để quan sát đỉnh cộng hưởng sắc nhọn hơn.',
        controls: [
            { key: 'f', label: 'Tần số ngoại lực f', unit: 'Hz', min: 0.4, max: 3.0, step: 0.05, value: 1.0 },
            { key: 'f0', label: 'Tần số riêng f₀', unit: 'Hz', min: 0.8, max: 2.4, step: 0.1, value: 1.5 },
            { key: 'gamma', label: 'Lực cản môi trường γ', unit: 's⁻¹', min: 0.12, max: 1.2, step: 0.04, value: 0.28 }
        ]
    },

    // ==================== 2. SÓNG CƠ & SÓNG ÁNH SÁNG (LỚP 11) ====================
    {
        id: 'song-tren-day',
        domain: 'dao-dong-song',
        group: 'song',
        grade: 11,
        num: 7,
        icon: '〰️',
        badge: 'Sóng truyền & Sóng dừng',
        title: 'Sóng trên dây & Sóng dừng (Nút – Bụng)',
        subtitle: 'Quan sát phần tử dây dao động tại chỗ, bước sóng λ và sóng dừng',
        formulas: [
            '\\lambda = vT = \\dfrac{v}{f}',
            '\\text{Sóng dừng 2 đầu cố định: } \\ell = k\\dfrac{\\lambda}{2} \\; (k \\in \\mathbb{N}^*)'
        ],
        guide: 'Chuyển giữa chế độ Sóng truyền (chú ý các điểm màu vàng chỉ dao động lên xuống tại chỗ!) và chế độ Sóng dừng để quan sát điểm nút đứng yên, điểm bụng dao động cực đại.',
        controls: [
            { key: 'mode', label: 'Chế độ sóng', type: 'select', value: 'travel', options: [
                { value: 'travel', label: 'Sóng truyền ngang trên dây' },
                { value: 'standing_fixed', label: 'Sóng dừng (2 đầu cố định)' },
                { value: 'standing_free', label: 'Sóng dừng (1 cố định, 1 tự do)' }
            ]},
            { key: 'freq', label: 'Tần số f', unit: 'Hz', min: 0.5, max: 4.0, step: 0.25, value: 1.5 },
            { key: 'amp', label: 'Biên độ A', unit: 'cm', min: 1, max: 6, step: 0.5, value: 3.5 },
            { key: 'harm', label: 'Số bó sóng (k)', unit: 'bó', min: 1, max: 6, step: 1, value: 3 }
        ]
    },
    {
        id: 'song-giao-thoa-nuoc',
        domain: 'dao-dong-song',
        group: 'song',
        grade: 11,
        num: 8,
        icon: '🌊',
        badge: '2D • Giao thoa 2 nguồn',
        title: 'Giao thoa sóng trên mặt nước (2 nguồn kết hợp)',
        subtitle: 'Bản đồ gợn sóng 2D trực tiếp với các vân cực đại & cực tiểu hypebol',
        formulas: [
            '\\text{Cực đại (đồng pha): } d_2 - d_1 = k\\lambda',
            '\\text{Cực tiểu (đồng pha): } d_2 - d_1 = \\left(k + \\dfrac{1}{2}\\right)\\lambda'
        ],
        guide: 'Thay đổi bước sóng λ, khoảng cách hai nguồn S₁S₂ và độ lệch pha (cùng pha / ngược pha) để đếm số đường cực đại và cực tiểu giao thoa trên đoạn S₁S₂.',
        controls: [
            { key: 'd', label: 'Khoảng cách S₁S₂', unit: 'cm', min: 6, max: 18, step: 1, value: 12 },
            { key: 'lam', label: 'Bước sóng λ', unit: 'cm', min: 1.5, max: 5.0, step: 0.25, value: 2.5 },
            { key: 'phase', label: 'Độ lệch pha Δφ', type: 'select', value: 'same', options: [
                { value: 'same', label: 'Hai nguồn cùng pha (Δφ = 0)' },
                { value: 'opp', label: 'Hai nguồn ngược pha (Δφ = π)' }
            ]},
            { key: 'showHyper', label: 'Vẽ đường cực đại/cực tiểu', type: 'toggle', value: true }
        ]
    },
    {
        id: 'song-yang',
        domain: 'dao-dong-song',
        group: 'song',
        grade: 11,
        num: 9,
        icon: '🌈',
        badge: 'Quang phổ thực • Vân sáng/tối',
        title: 'Giao thoa ánh sáng khe Y-âng (Thí nghiệm Young)',
        subtitle: 'Đổi bước sóng 380–760 nm theo màu sắc thực, đo khoảng vân i',
        formulas: [
            'i = \\dfrac{\\lambda D}{a}',
            'x_s = k\\,i, \\quad x_t = \\left(k + \\dfrac{1}{2}\\right)i'
        ],
        guide: 'Kéo bước sóng λ từ ánh sáng tím (380 nm) đến đỏ (760 nm) để quan sát màu ánh sáng và khoảng vân i thay đổi trực tiếp trên màn quan sát và đồ thị cường độ sáng I(x).',
        controls: [
            { key: 'lam', label: 'Bước sóng λ', unit: 'nm', min: 380, max: 760, step: 5, value: 550 },
            { key: 'a', label: 'Khoảng cách 2 khe a', unit: 'mm', min: 0.5, max: 3.0, step: 0.1, value: 1.2 },
            { key: 'D', label: 'Khoảng cách tới màn D', unit: 'm', min: 0.8, max: 3.0, step: 0.1, value: 1.8 }
        ]
    },
    {
        id: 'song-thang-dien-tu',
        domain: 'dao-dong-song',
        group: 'song',
        grade: 11,
        num: 10,
        icon: '📡',
        badge: '3D trực quan • E ⊥ B ⊥ v',
        title: 'Sóng điện từ (3D) & Thang sóng điện từ',
        subtitle: 'Hai vectơ E, B vuông góc dao động cùng pha & phổ từ Sóng vô tuyến → Gamma',
        formulas: [
            'c = \\lambda f = 3\\times 10^8 \\text{ m/s}, \\quad \\vec{E} \\perp \\vec{B} \\perp \\vec{v}'
        ],
        guide: 'Chọn từng vùng bức xạ trên Thang sóng điện từ (Vô tuyến, Vi sóng, Hồng ngoại, Ánh sáng nhìn thấy, Tử ngoại, Tia X, Gamma) để xem bước sóng, tần số, ứng dụng và sóng 3D E–B.',
        controls: [
            { key: 'band', label: 'Vùng sóng điện từ', type: 'select', value: 'visible', options: [
                { value: 'radio', label: 'Sóng vô tuyến (λ > 1 mm)' },
                { value: 'micro', label: 'Vi sóng (1 mm – 1 m)' },
                { value: 'ir', label: 'Tia hồng ngoại (760 nm – 1 mm)' },
                { value: 'visible', label: 'Ánh sáng nhìn thấy (380 – 760 nm)' },
                { value: 'uv', label: 'Tia tử ngoại (10 – 380 nm)' },
                { value: 'xray', label: 'Tia X (10 pm – 10 nm)' },
                { value: 'gamma', label: 'Tia Gamma (< 10 pm)' }
            ]},
            { key: 'speed', label: 'Tốc độ truyền hiển thị', unit: 'x', min: 0.2, max: 2.5, step: 0.1, value: 1.0 },
            { key: 'showB', label: 'Hiện vectơ từ trường B', type: 'toggle', value: true }
        ]
    },

    // ==================== 3. ĐIỆN TRƯỜNG & TỤ ĐIỆN (LỚP 11) ====================
    {
        id: 'dien-coulomb',
        domain: 'dien-tu',
        group: 'dien-truong',
        grade: 11,
        num: 11,
        icon: '⚡',
        badge: 'Kéo thả • Tương tác điện',
        title: 'Định luật Coulomb – Lực tương tác hai điện tích',
        subtitle: 'Kéo thả trực tiếp q₁, q₂ trên thước đo, đổi điện môi ε và quan sát lực hút/đẩy',
        formulas: [
            'F = k\\dfrac{|q_1 q_2|}{\\varepsilon r^2}, \\quad k = 9\\times 10^9\\text{ N}\\cdot\\text{m}^2/\\text{C}^2'
        ],
        guide: 'Kéo thả trực tiếp hai quả cầu điện tích q₁, q₂ trên màn hình hoặc dùng thanh trượt để thấy lực tĩnh điện tỉ lệ nghịch với bình phương khoảng cách r² và giảm ε lần trong điện môi.',
        controls: [
            { key: 'q1', label: 'Điện tích q₁', unit: 'μC', min: -10, max: 10, step: 1, value: 4 },
            { key: 'q2', label: 'Điện tích q₂', unit: 'μC', min: -10, max: 10, step: 1, value: -6 },
            { key: 'r', label: 'Khoảng cách r', unit: 'cm', min: 3, max: 15, step: 0.5, value: 6 },
            { key: 'eps', label: 'Môi trường điện môi ε', type: 'select', value: 1, options: [
                { value: 1, label: 'Chân không / Không khí (ε = 1)' },
                { value: 2.2, label: 'Dầu hỏa (ε = 2,2)' },
                { value: 4.5, label: 'Thủy tinh (ε = 4,5)' },
                { value: 81, label: 'Nước tinh khiết (ε = 81)' }
            ]}
        ]
    },
    {
        id: 'dien-truong',
        domain: 'dien-tu',
        group: 'dien-truong',
        grade: 11,
        num: 12,
        icon: '🧲',
        badge: 'Đường sức & Cảm biến E, V',
        title: 'Điện trường – Đường sức điện & Điện thế',
        subtitle: 'Trực quan hóa đường sức đi ra từ điện tích dương, đi vào điện tích âm & cảm biến kéo thả',
        formulas: [
            '\\vec{E} = \\sum \\vec{E}_i, \\quad E = k\\dfrac{|q|}{\\varepsilon r^2}, \\quad V = k\\dfrac{q}{\\varepsilon r}'
        ],
        guide: 'Chọn cấu hình điện tích (Lưỡng cực, Hai điện tích cùng dấu, 1 điện tích điểm) rồi KÉO THẢ cảm biến màu vàng (•) đến vị trí bất kì để đo vectơ cường độ điện trường E và điện thế V.',
        controls: [
            { key: 'preset', label: 'Hệ điện tích', type: 'select', value: 'dipole', options: [
                { value: 'dipole', label: 'Lưỡng cực điện (+q và −q)' },
                { value: 'same_pos', label: 'Hai điện tích dương (+q và +q)' },
                { value: 'single_pos', label: 'Một điện tích dương (+q)' },
                { value: 'single_neg', label: 'Một điện tích âm (−q)' }
            ]},
            { key: 'qMag', label: 'Độ lớn |q|', unit: 'nC', min: 1, max: 10, step: 1, value: 5 },
            { key: 'showGrid', label: 'Hiện lưới vectơ E', type: 'toggle', value: true },
            { key: 'showLines', label: 'Hiện đường sức điện', type: 'toggle', value: true }
        ]
    },
    {
        id: 'dien-hat-chuyen-dong',
        domain: 'dien-tu',
        group: 'dien-truong',
        grade: 11,
        num: 13,
        icon: '🎯',
        badge: 'Quỹ đạo parabol • CRT',
        title: 'Hạt mang điện trong điện trường đều',
        subtitle: 'Phóng electron / proton vào giữa hai bản tụ phẳng, khảo sát độ lệch y',
        formulas: [
            'E = \\dfrac{U}{d}, \\quad a = \\dfrac{|q|E}{m}, \\quad y = \\dfrac{|q|U}{2mdv_0^2}x^2'
        ],
        guide: 'Điều chỉnh hiệu điện thế U giữa 2 bản tụ và vận tốc ban đầu v₀ để xem hạt bị lệch về bản trái dấu theo quỹ đạo parabol (nguyên lí ống phóng điện tử & máy in phun).',
        controls: [
            { key: 'particle', label: 'Loại hạt', type: 'select', value: 'electron', options: [
                { value: 'electron', label: 'Electron (q < 0, lệch về bản +)' },
                { value: 'proton', label: 'Hạt dương (q > 0, lệch về bản −)' }
            ]},
            { key: 'U', label: 'Hiệu điện thế U', unit: 'V', min: 50, max: 500, step: 25, value: 200 },
            { key: 'v0', label: 'Vận tốc đầu v₀', unit: '×10⁶ m/s', min: 4, max: 16, step: 1, value: 10 },
            { key: 'd', label: 'Khoảng cách 2 bản d', unit: 'cm', min: 2, max: 6, step: 0.5, value: 4 }
        ]
    },
    {
        id: 'dien-tu-dien',
        domain: 'dien-tu',
        group: 'dien-truong',
        grade: 11,
        num: 14,
        icon: '🔋',
        badge: 'Mạch RC • Đồ thị u(t), i(t)',
        title: 'Tụ điện phẳng: Nạp & Phóng điện',
        subtitle: 'Đổi diện tích S, khoảng cách d, điện môi ε và đóng khóa nạp/phóng qua bóng đèn',
        formulas: [
            'C = \\dfrac{\\varepsilon\\varepsilon_0 S}{d}, \\quad Q = CU, \\quad W = \\dfrac{1}{2}CU^2'
        ],
        guide: 'Chuyển khóa K sang "Nạp điện" để tích điện cho tụ từ nguồn E, sau đó gạt sang "Phóng điện" để xem dòng điện phóng làm sáng bóng đèn rồi tắt dần theo đồ thị hàm mũ.',
        controls: [
            { key: 'sw', label: 'Khóa chuyển mạch K', type: 'select', value: 'charge', options: [
                { value: 'charge', label: '⚡ Vị trí 1: Nạp điện từ nguồn E' },
                { value: 'discharge', label: '💡 Vị trí 2: Phóng điện qua tải R' }
            ]},
            { key: 'E', label: 'Suất điện động E', unit: 'V', min: 3, max: 24, step: 1, value: 12 },
            { key: 'R', label: 'Điện trở tải R', unit: 'kΩ', min: 1, max: 10, step: 0.5, value: 3 },
            { key: 'C', label: 'Điện dung C', unit: 'mF', min: 0.2, max: 2.0, step: 0.1, value: 0.8 }
        ]
    },

    // ==================== 4. MẠCH ĐIỆN & CẢM ỨNG TỪ (LỚP 11 & 12) ====================
    {
        id: 'dien-mach-dc',
        domain: 'dien-tu',
        group: 'mach-tu',
        grade: 11,
        num: 15,
        icon: '🔌',
        badge: 'PhET HTML5 • Lắp mạch thật',
        title: 'Bộ lắp ráp Mạch điện DC & Định luật Ôm',
        subtitle: 'Tự kéo thả pin, dây dẫn, điện trở, công tắc, ampe kế, vôn kế trực quan (Tiếng Việt)',
        engine: 'phet',
        phetUrl: 'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_vi.html',
        formulas: [
            'I = \\dfrac{U}{R}, \\quad I = \\dfrac{\\mathcal{E}}{R_N + r}, \\quad U_N = \\mathcal{E} - Ir'
        ],
        guide: 'Kéo thả pin, bóng đèn, điện trở, dây dẫn và đồng hồ đo (Ampe kế mắc nối tiếp, Vôn kế mắc song song) để khảo sát Định luật Ôm cho đoạn mạch và toàn mạch kín.',
        controls: []
    },
    {
        id: 'tu-cam-ung-lenz',
        domain: 'dien-tu',
        group: 'mach-tu',
        grade: 12,
        num: 16,
        icon: '🧲',
        badge: 'Kéo thả • Định luật Lenz',
        title: 'Cảm ứng điện từ & Định luật Lenz',
        subtitle: 'Di chuyển nam châm qua ống dây, quan sát từ thông Φ, dòng cảm ứng & điện kế G',
        formulas: [
            '\\Phi = NBScos\\alpha, \\quad e_c = -\\dfrac{\\Delta\\Phi}{\\Delta t}'
        ],
        guide: 'Kéo thanh nam châm trực tiếp sang trái/phải qua lòng ống dây (hoặc bật "Tự động dao động") để quan sát kim điện kế G lệch ngược chiều khi đưa vào và rút ra!',
        controls: [
            { key: 'autoMove', label: 'Tự động di chuyển nam châm', type: 'toggle', value: true },
            { key: 'turns', label: 'Số vòng dây N', unit: 'vòng', min: 3, max: 12, step: 1, value: 7 },
            { key: 'speed', label: 'Tốc độ di chuyển', unit: 'x', min: 0.4, max: 2.5, step: 0.1, value: 1.2 },
            { key: 'flip', label: 'Đảo cực N – S', type: 'toggle', value: false }
        ]
    },
    {
        id: 'tu-may-phat-bien-ap',
        domain: 'dien-tu',
        group: 'mach-tu',
        grade: 12,
        num: 17,
        icon: '⚡',
        badge: 'Dòng xoay chiều • Máy biến áp',
        title: 'Máy phát điện xoay chiều & Máy biến áp',
        subtitle: 'Khung dây quay trong từ trường B tạo e(t) hình sin & nguyên lí tăng/hạ áp',
        formulas: [
            'e(t) = \\omega NBS\\sin(\\omega t), \\quad \\dfrac{U_1}{U_2} = \\dfrac{N_1}{N_2}'
        ],
        guide: 'Tăng tốc độ quay khung dây hoặc số vòng dây để thấy biên độ và tần số suất điện động xoay chiều tăng đồng thời. Chuyển sang chế độ Máy biến áp để thử tăng áp/hạ áp.',
        controls: [
            { key: 'mode', label: 'Mô hình', type: 'select', value: 'gen', options: [
                { value: 'gen', label: 'Máy phát điện xoay chiều 1 pha' },
                { value: 'trans', label: 'Máy biến áp lí tưởng (N₁/N₂)' }
            ]},
            { key: 'freq', label: 'Tần số quay f', unit: 'Hz', min: 0.5, max: 3.0, step: 0.25, value: 1.0 },
            { key: 'N1', label: 'Số vòng N₁ (hoặc khung)', unit: 'vòng', min: 50, max: 400, step: 25, value: 100 },
            { key: 'N2', label: 'Số vòng thứ cấp N₂', unit: 'vòng', min: 50, max: 600, step: 25, value: 250 }
        ]
    },

    // ==================== 5. CƠ HỌC & CHẤT LƯU (LỚP 10) ====================
    {
        id: 'co-tong-hop-luc',
        domain: 'co-hoc',
        group: 'dong-luc-hoc',
        grade: 10,
        num: 18,
        icon: '📐',
        badge: '2D • Kéo thả vectơ',
        title: 'Tổng hợp & Phân tích lực (Hình bình hành)',
        subtitle: 'Kéo thả đầu mũi tên F₁, F₂ trực tiếp hoặc đổi góc α để xác định hợp lực F',
        formulas: [
            '\\vec{F} = \\vec{F}_1 + \\vec{F}_2',
            'F = \\sqrt{F_1^2 + F_2^2 + 2F_1 F_2\\cos\\alpha}'
        ],
        guide: 'Kéo trực tiếp đầu mút 2 vectơ lực trên canvas (hoặc chỉnh thanh trượt) để kiểm chứng trường hợp cùng chiều (α = 0°), vuông góc (α = 90°) và ngược chiều (α = 180°).',
        controls: [
            { key: 'F1', label: 'Độ lớn lực F₁', unit: 'N', min: 10, max: 100, step: 5, value: 60 },
            { key: 'F2', label: 'Độ lớn lực F₂', unit: 'N', min: 10, max: 100, step: 5, value: 50 },
            { key: 'alpha', label: 'Góc hợp bởi (F₁, F₂)', unit: '°', min: 0, max: 180, step: 5, value: 60 }
        ]
    },
    {
        id: 'co-mat-phang-nghieng',
        domain: 'co-hoc',
        group: 'dong-luc-hoc',
        grade: 10,
        num: 19,
        icon: '⛰️',
        badge: 'Phân tích lực • Cổng quang',
        title: 'Chuyển động trên mặt phẳng nghiêng & Ma sát',
        subtitle: 'Phân tích P, N, Fms, góc ma sát giới hạn & đo gia tốc qua 2 cổng quang',
        formulas: [
            'a = g(\\sin\\alpha - \\mu\\cos\\alpha)',
            '\\text{Điều kiện trượt: } \\tan\\alpha > \\mu'
        ],
        guide: 'Tăng dần góc nghiêng α để tìm góc bắt đầu trượt (tan α = μ). Quan sát đầy đủ các thành phần lực Pₓ, Pᵧ, phản lực N, ma sát Fms và tốc độ khi vật đi qua 2 cổng quang.',
        controls: [
            { key: 'angle', label: 'Góc nghiêng α', unit: '°', min: 5, max: 55, step: 1, value: 25 },
            { key: 'mu', label: 'Hệ số ma sát μ', unit: '', min: 0, max: 0.8, step: 0.02, value: 0.2 },
            { key: 'm', label: 'Khối lượng m', unit: 'kg', min: 0.5, max: 5.0, step: 0.5, value: 2.0 },
            { key: 'showDecomp', label: 'Phân tích Px, Py', type: 'toggle', value: true }
        ]
    },
    {
        id: 'co-nem-xien',
        domain: 'co-hoc',
        group: 'dong-luc-hoc',
        grade: 10,
        num: 20,
        icon: '🎯',
        badge: 'Quỹ đạo parabol • So sánh góc',
        title: 'Chuyển động ném ngang & Ném xiên',
        subtitle: 'Vẽ quỹ đạo parabol, vectơ vₓ – vᵧ, đo tầm xa L và độ cao cực đại H',
        formulas: [
            'H_{\\max} = h_0 + \\dfrac{v_0^2\\sin^2\\alpha}{2g}, \\quad L = v_0\\cos\\alpha\\cdot t_{\\text{bay}}'
        ],
        guide: 'Thử nghiệm góc bắn α = 30°, 45°, 60° (khi h₀ = 0) để thấy góc 45° cho tầm xa lớn nhất và hai góc phụ nhau (30° và 60°) có cùng tầm xa! Đặt α = 0°, h₀ > 0 cho chuyển động ném ngang.',
        controls: [
            { key: 'v0', label: 'Vận tốc bắn v₀', unit: 'm/s', min: 10, max: 35, step: 1, value: 22 },
            { key: 'alpha', label: 'Góc ném α', unit: '°', min: 0, max: 85, step: 5, value: 45 },
            { key: 'h0', label: 'Độ cao ban đầu h₀', unit: 'm', min: 0, max: 20, step: 1, value: 0 },
            { key: 'showVel', label: 'Hiện vectơ v, vx, vy', type: 'toggle', value: true }
        ]
    },
    {
        id: 'co-bao-toan-co-nang',
        domain: 'co-hoc',
        group: 'nang-luong-ap-suat',
        grade: 10,
        num: 21,
        icon: '🎢',
        badge: 'Biểu đồ năng lượng trực tiếp',
        title: 'Bảo toàn & Chuyển hóa cơ năng (Đường trượt)',
        subtitle: 'Quan sát Wđ, Wt, Nhiệt năng Q và tổng Cơ năng W khi bật/tắt ma sát',
        formulas: [
            'W = W_đ + W_t = \\dfrac{1}{2}mv^2 + mgh = \\text{hằng số} \\; (\\mu = 0)'
        ],
        guide: 'Khi ma sát μ = 0, vật luôn leo lên đúng độ cao ban đầu h₀ ở bờ bên kia và tổng W không đổi. Tăng ma sát μ để thấy cơ năng dần chuyển hóa thành nhiệt năng Q.',
        controls: [
            { key: 'h0', label: 'Độ cao thả ban đầu h₀', unit: 'm', min: 1.5, max: 6.0, step: 0.5, value: 5.0 },
            { key: 'm', label: 'Khối lượng m', unit: 'kg', min: 1, max: 10, step: 1, value: 4 },
            { key: 'mu', label: 'Ma sát mặt trượt μ', unit: '', min: 0, max: 0.12, step: 0.01, value: 0 }
        ]
    },
    {
        id: 'co-ap-suat-chat-long',
        domain: 'co-hoc',
        group: 'nang-luong-ap-suat',
        grade: 10,
        num: 22,
        icon: '💧',
        badge: 'Áp kế & Tia nước Torricelli',
        title: 'Áp suất chất lỏng & Tia nước phun thành bình',
        subtitle: 'Khảo sát p = p₀ + ρgh theo độ sâu và quỹ đạo tia nước phun ở 3 độ sâu',
        formulas: [
            'p = p_0 + \\rho g h, \\quad v = \\sqrt{2gh_{\\text{lỗ}}}'
        ],
        guide: 'Đổi mực chất lỏng H và loại chất lỏng (Nước / Dầu / Thủy ngân) để quan sát áp suất tăng tuyến tính theo độ sâu và tia nước ở lỗ giữa (h = H/2) phun xa nhất!',
        controls: [
            { key: 'H', label: 'Chiều cao mực chất lỏng H', unit: 'm', min: 1.2, max: 4.0, step: 0.2, value: 3.0 },
            { key: 'rho', label: 'Chất lỏng', type: 'select', value: 1000, options: [
                { value: 800, label: 'Dầu hỏa (ρ = 800 kg/m³)' },
                { value: 1000, label: 'Nước tinh khiết (ρ = 1000 kg/m³)' },
                { value: 1030, label: 'Nước biển (ρ = 1030 kg/m³)' },
                { value: 13600, label: 'Thủy ngân (ρ = 13600 kg/m³)' }
            ]},
            { key: 'openHoles', label: 'Mở 3 vòi phun thành bình', type: 'toggle', value: true }
        ]
    },
    {
        id: 'co-archimedes',
        domain: 'co-hoc',
        group: 'nang-luong-ap-suat',
        grade: 10,
        num: 23,
        icon: '⚓',
        badge: 'Chìm – Nổi – Lơ lửng',
        title: 'Lực đẩy Archimedes & Điều kiện vật chìm, nổi',
        subtitle: 'So sánh trọng lượng P với lực đẩy FA khi đổi khối lượng riêng vật & chất lỏng',
        formulas: [
            'F_A = \\rho_{\\text{cl}}\\, g\\, V_{\\text{chìm}}, \\quad P = \\rho_{\\text{vật}}\\, g\\, V'
        ],
        guide: 'Thay đổi khối lượng riêng của vật ρ_vật so với chất lỏng ρ_cl để quan sát trực tiếp: ρ_vật < ρ_cl (vật nổi, chìm một phần), ρ_vật = ρ_cl (lơ lửng), ρ_vật > ρ_cl (vật chìm xuống đáy).',
        controls: [
            { key: 'rhoObj', label: 'Khối lượng riêng vật ρ_vật', unit: 'kg/m³', min: 300, max: 2700, step: 50, value: 650 },
            { key: 'rhoFluid', label: 'Chất lỏng', type: 'select', value: 1000, options: [
                { value: 800, label: 'Dầu (800 kg/m³)' },
                { value: 1000, label: 'Nước ngọt (1000 kg/m³)' },
                { value: 1200, label: 'Nước muối bão hòa (1200 kg/m³)' }
            ]},
            { key: 'vol', label: 'Thể tích vật V', unit: 'dm³', min: 1, max: 5, step: 0.5, value: 2.0 }
        ]
    },

    // ==================== 6. NHIỆT HỌC & KHÍ LÍ TƯỞNG (LỚP 12) ====================
    {
        id: 'nhiet-chuyen-the',
        domain: 'nhiet-hoc',
        group: 'nhiet-khi',
        grade: 12,
        num: 24,
        icon: '🧊',
        badge: 'Động học phân tử & Đồ thị T(t)',
        title: 'Đồ thị chuyển thể của nước đá & Cấu trúc chất',
        subtitle: 'Gia nhiệt từ −20°C → 120°C: xem phân tử rắn/lỏng/khí & 2 thềm nhiệt độ không đổi',
        formulas: [
            'Q = mc\\Delta T, \\quad Q_{\\text{nc}} = \\lambda m, \\quad Q_{\\text{hh}} = Lm'
        ],
        guide: 'Quan sát mô hình phân tử bên trái song song với đồ thị nhiệt độ T(t) bên phải: trong suốt quá trình nóng chảy (0°C) và sôi (100°C), nhiệt độ giữ nguyên vì nhiệt lượng dùng để phá vỡ liên kết phân tử.',
        controls: [
            { key: 'power', label: 'Công suất bếp đun P', unit: 'W', min: 200, max: 1200, step: 100, value: 600 },
            { key: 'mass', label: 'Khối lượng nước đá m', unit: 'kg', min: 0.2, max: 1.5, step: 0.1, value: 0.5 }
        ]
    },
    {
        id: 'nhiet-khi-li-tuong',
        domain: 'nhiet-hoc',
        group: 'nhiet-khi',
        grade: 12,
        num: 25,
        icon: '🧪',
        badge: 'Boyle • Charles • pV/T = const',
        title: 'Khí lí tưởng: Định luật Boyle, Charles & Đẳng quá trình',
        subtitle: 'Xi-lanh phân tử khí va chạm đàn hồi + đồ thị trạng thái p–V thời gian thực',
        formulas: [
            '\\dfrac{pV}{T} = nR = \\text{hằng số}, \\quad pV = \\text{const } (T = \\text{const})'
        ],
        guide: 'Chọn đẳng quá trình rồi thay đổi thể tích V (đẩy pít-tông) hoặc nhiệt độ tuyệt đối T (K) để quan sát mật độ va chạm thành bình và điểm trạng thái trượt chính xác trên đường đẳng nhiệt / đẳng áp / đẳng tích.',
        controls: [
            { key: 'proc', label: 'Đẳng quá trình', type: 'select', value: 'boyle', options: [
                { value: 'boyle', label: 'Đẳng nhiệt — Định luật Boyle (T = const)' },
                { value: 'charles', label: 'Đẳng áp — Định luật Charles (p = const)' },
                { value: 'isochoric', label: 'Đẳng tích (V = const)' }
            ]},
            { key: 'V', label: 'Thể tích xi-lanh V', unit: 'lít', min: 1.0, max: 5.0, step: 0.2, value: 2.5 },
            { key: 'T', label: 'Nhiệt độ tuyệt đối T', unit: 'K', min: 200, max: 600, step: 20, value: 300 }
        ]
    },
    {
        id: 'nhiet-brown',
        domain: 'nhiet-hoc',
        group: 'nhiet-khi',
        grade: 12,
        num: 26,
        icon: '🔬',
        badge: 'Vi mô • Quỹ đạo gấp khúc',
        title: 'Chuyển động Brown & Động học phân tử chất khí',
        subtitle: 'Hạt phấn hoa bị phân tử nước va chạm hỗn loạn, quỹ đạo zíc-zắc phụ thuộc nhiệt độ T',
        formulas: [
            '\\overline{E_đ} = \\dfrac{3}{2}k_B T, \\quad v_{\\text{rms}} = \\sqrt{\\dfrac{3k_B T}{m}}'
        ],
        guide: 'Tăng nhiệt độ T để thấy các phân tử chuyển động nhiệt càng nhanh, va chạm mạnh hơn khiến hạt phấn hoa (màu vàng) đổi hướng liên tục và dịch chuyển rộng hơn.',
        controls: [
            { key: 'T', label: 'Nhiệt độ dung dịch T', unit: 'K', min: 220, max: 550, step: 15, value: 300 },
            { key: 'count', label: 'Số phân tử va chạm', unit: 'hạt', min: 40, max: 140, step: 10, value: 90 },
            { key: 'showTrail', label: 'Vẽ quỹ đạo hạt Brown', type: 'toggle', value: true }
        ]
    },

    // ==================== 7. VẬT LÍ HẠT NHÂN (LỚP 12) ====================
    {
        id: 'hn-rutherford',
        domain: 'hat-nhan',
        group: 'hat-nhan-group',
        grade: 12,
        num: 27,
        icon: '⚛️',
        badge: 'Tán xạ Alpha • Cấu trúc nguyên tử',
        title: 'Thí nghiệm tán xạ hạt Alpha của Rutherford',
        subtitle: 'Bắn chùm hạt α vào hạt nhân vàng: chứng minh nguyên tử có cấu trúc rỗng',
        formulas: [
            'F_C = k\\dfrac{2Z e^2}{r^2}, \\quad d_{\\min} = \\dfrac{2kZe^2}{E_\\alpha}'
        ],
        guide: 'Quan sát chùm hạt α đi qua vùng hạt nhân vàng (Z = 79): hầu hết đi thẳng gần như không lệch, chỉ các hạt bay rất sát hạt nhân mới bị đẩy lệch góc lớn hoặc bật ngược lại!',
        controls: [
            { key: 'Z', label: 'Điện tích hạt nhân Z', unit: 'e', min: 20, max: 92, step: 4, value: 79 },
            { key: 'energy', label: 'Động năng hạt α', unit: 'MeV', min: 3, max: 10, step: 0.5, value: 5.5 },
            { key: 'rate', label: 'Cường độ chùm tia', unit: 'x', min: 1, max: 4, step: 1, value: 2 }
        ]
    },
    {
        id: 'hn-phong-xa',
        domain: 'hat-nhan',
        group: 'hat-nhan-group',
        grade: 12,
        num: 28,
        icon: '☢️',
        badge: 'Ngẫu nhiên • Chu kì bán rã T',
        title: 'Định luật Phóng xạ & Chu kì bán rã T₁/₂',
        subtitle: 'Mô phỏng phân rã ngẫu nhiên 400 hạt nhân đồng bộ đường cong N(t) = N₀·2^(−t/T)',
        formulas: [
            'N(t) = N_0 \\cdot 2^{-t/T} = N_0 e^{-\\lambda t}, \\quad \\lambda = \\dfrac{\\ln 2}{T}'
        ],
        guide: 'Quan sát quá trình phân rã mang tính ngẫu nhiên ở từng hạt nhưng tuân chặt quy luật thống kê: sau mỗi chu kì T, số hạt nhân mẹ còn lại đúng bằng một nửa (50% → 25% → 12,5%).',
        controls: [
            { key: 'halfLife', label: 'Chu kì bán rã T₁/₂', unit: 's (mô phỏng)', min: 2, max: 12, step: 1, value: 5 },
            { key: 'isotope', label: 'Đồng vị tham chiếu', type: 'select', value: 'c14', options: [
                { value: 'c14', label: 'Cacbon-14 (Định tuổi cổ vật, T = 5730 năm)' },
                { value: 'i131', label: 'Iôt-131 (Y học hạt nhân, T = 8 ngày)' },
                { value: 'po210', label: 'Pôlôni-210 (Phóng xạ α, T = 138 ngày)' }
            ]}
        ]
    }
];
