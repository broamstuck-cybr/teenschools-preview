// TeenSchools 2027 — Lesson Diagram Guardian & Interactive Formula Symbol Breakdown
// 1) ANG-M01: Eliminates broken/missing lesson images with crisp bespoke SVG diagrams
// 2) ANG-P06: Attaches clickable Vietnamese symbol+unit breakdown chips to formula cards

import { mountHarmonicLab } from './bigtech-lesson-engine.js'

const SYMBOL_DICT = [
  { rx: /\\omega|ω/, s: 'ω', m: 'Tần số góc (ω = 2π/T = 2πf)', u: 'rad/s' },
  { rx: /\\varphi|φ/, s: 'φ', m: 'Pha ban đầu tại thời điểm t = 0', u: 'rad' },
  { rx: /\\Delta\\Phi|\\Delta\s*\\Phi|ΔΦ/, s: 'ΔΦ', m: 'Độ biến thiên từ thông', u: 'Wb' },
  { rx: /\\Delta\\varphi|Δφ/, s: 'Δφ', m: 'Độ lệch pha giữa hai dao động', u: 'rad' },
  { rx: /\\Delta t|Δt/, s: 'Δt', m: 'Khoảng thời gian xét', u: 's' },
  { rx: /\\Delta T|ΔT/, s: 'ΔT', m: 'Độ biến thiên nhiệt độ', u: 'K / °C' },
  { rx: /\\Delta|Δ/, s: 'Δ', m: 'Độ biến thiên (hoặc biệt thức b²−4ac)', u: '' },
  { rx: /\\lambda|λ/, s: 'λ', m: 'Bước sóng (hoặc nhiệt nóng chảy riêng)', u: 'm' },
  { rx: /\\varepsilon|ε/, s: 'ε', m: 'Vị trí nhánh/năng lượng photon ε = hf', u: 'eV / J' },
  { rx: /E\^\\circ|E°/, s: 'E°', m: 'Thế điện cực chuẩn ở điều kiện chuẩn', u: 'V' },
  { rx: /\\text\{pH\}|\bpH\b/, s: 'pH', m: 'Thang đo độ acid/base (pH = −lg[H⁺])', u: '1–14' },
  { rx: /\\rho|ρ/, s: 'ρ', m: 'Khối lượng riêng chất lỏng/rắn', u: 'kg/m³' },
  { rx: /\\mu|μ/, s: 'μ', m: 'Hệ số ma sát (không đơn vị)', u: '' },
  { rx: /\\alpha|α/, s: 'α', m: 'Biên độ góc hoặc góc nghiêng', u: '° / rad' },
  { rx: /\\theta|θ/, s: 'θ', m: 'Góc hợp giữa hai hướng/vectơ', u: '° / rad' },
  { rx: /\\bar\{A\}/, s: 'Ā', m: 'Giá trị trung bình qua nhiều lần đo', u: '' },
  { rx: /\\vec\{d\}/, s: 'd⃗', m: 'Vectơ độ dịch chuyển (có hướng)', u: 'm' },
  { rx: /\\sqrt\{l\/g\}|\\frac\{l\}\{g\}/, s: 'l, g', m: 'Chiều dài dây l (m) & gia tốc trọng trường g (~9,8 m/s²)', u: 'm, m/s²' },
  { rx: /\bT\b/, s: 'T', m: 'Chu kì (thời gian 1 dao động toàn phần) hoặc nhiệt độ K', u: 's / K' },
  { rx: /\bA\b|A(?=\s*(?:cos|sin|\\cos|\\sin))/, s: 'A', m: 'Biên độ (độ lệch cực đại khỏi VTCB)', u: 'cm / m' },
  { rx: /\bx\b/, s: 'x', m: 'Li độ tại thời điểm t', u: 'cm / m' },
  { rx: /\bt\b/, s: 't', m: 'Thời gian khảo sát chuyển động', u: 's' },
  { rx: /\bf\b/, s: 'f', m: 'Tần số (số dao động trong 1 giây)', u: 'Hz' },
  { rx: /\bl\b/, s: 'l', m: 'Chiều dài dây treo / chiều dài dây', u: 'm' },
  { rx: /\bg\b/, s: 'g', m: 'Gia tốc trọng trường', u: 'm/s²' },
  { rx: /\bm\b/, s: 'm', m: 'Khối lượng của vật', u: 'kg' },
  { rx: /\bk\b/, s: 'k', m: 'Độ cứng lò xo (hoặc hằng số Coulomb)', u: 'N/m' },
  { rx: /\bv\b/, s: 'v', m: 'Vận tốc / tốc độ truyền sóng', u: 'm/s' },
  { rx: /\ba\b/, s: 'a', m: 'Gia tốc (hoặc hệ số hàm bậc hai)', u: 'm/s²' },
  { rx: /\bF\b/, s: 'F', m: 'Lực tác dụng lên vật', u: 'N' },
  { rx: /\bW\b/, s: 'W', m: 'Cơ năng / năng lượng toàn phần', u: 'J' },
  { rx: /\bQ\b/, s: 'Q', m: 'Nhiệt lượng truyền cho vật', u: 'J' },
  { rx: /\bc\b/, s: 'c', m: 'Nhiệt dung riêng (hoặc tốc độ ánh sáng)', u: 'J/kg·K' },
  { rx: /\bp\b/, s: 'p', m: 'Áp suất chất khí (hoặc động lượng / nửa chu vi)', u: 'Pa' },
  { rx: /\bV\b/, s: 'V', m: 'Thể tích chất khí/chất lỏng', u: 'm³ / L' },
  { rx: /\bn\b/, s: 'n', m: 'Số mol chất khí (hoặc bậc sóng)', u: 'mol' },
  { rx: /\bR\b/, s: 'R', m: 'Điện trở (hoặc bán kính quỹ đạo / hằng số khí)', u: 'Ω / m' },
  { rx: /\bU\b/, s: 'U', m: 'Hiệu điện thế giữa hai đầu mạch', u: 'V' },
  { rx: /\bI\b/, s: 'I', m: 'Cường độ dòng điện trong mạch', u: 'A' },
  { rx: /\bC\b/, s: 'C', m: 'Điện dung của tụ điện', u: 'F' },
  { rx: /\bq\b/, s: 'q', m: 'Điện tích', u: 'C' },
  { rx: /\bS\b/, s: 'S', m: 'Diện tích (tam giác / tiết diện)', u: 'm²' },
  { rx: /\bs\b/, s: 's', m: 'Quãng đường đi được (không âm)', u: 'm' },
  { rx: /\bd\b/, s: 'd', m: 'Độ dịch chuyển hoặc khoảng cách', u: 'm' },
  { rx: /K_C|\\text\{K\}/, s: 'Kc', m: 'Hằng số cân bằng hóa học theo nồng độ', u: '' },
  { rx: /\\ce\{/, s: '⇌ / →', m: 'Chiều diễn biến phản ứng hóa học (thuận nghịch / một chiều)', u: '' },
]

const CHEM_SYMBOL_DICT = [
  { rx: /E\^\\circ|E°/, s: 'E°', m: 'Thế điện cực chuẩn ở điều kiện chuẩn (25 °C, 1 M)', u: 'V' },
  { rx: /\\text\{pH\}|\bpH\b/, s: 'pH', m: 'Thang đo độ acid/base (pH = −lg[H⁺])', u: '1–14' },
  { rx: /\\varepsilon|ε/, s: 'ε', m: 'Vị trí nguyên tử carbon thứ 5 (epsilon) tính từ nhóm −COOH', u: '' },
  { rx: /t\^\\circ|t°/, s: 't°', m: 'Điều kiện đun nóng / nhiệt độ phản ứng', u: '°C' },
  { rx: /enzyme/, s: 'enzyme', m: 'Chất xúc tác sinh học (men vi sinh)', u: '' },
  { rx: /\(s\)/, s: '(s)', m: 'Trạng thái rắn (solid)', u: '' },
  { rx: /\(aq\)/, s: '(aq)', m: 'Dung dịch trong nước (aqueous)', u: '' },
  { rx: /\\uparrow|↑|\s\^(?=\s|$|\})/, s: '↑', m: 'Khí thoát ra khỏi dung dịch sau phản ứng', u: '' },
  { rx: /\bV\b/, s: 'V', m: 'Vôn — đơn vị suất điện động / hiệu điện thế pin', u: 'V' },
  { rx: /_\s*n|n\s*\\text|Trùng ngưng|capron|n\s*H2N/, s: 'n', m: 'Số mắt xích polymer / hệ số trùng ngưng', u: 'nguyên dương' },
  { rx: /C₂H₅OH|C2H5OH|C₆H₁₂O₆|C6H12O6|CO₂|CO2/, s: 'C, H, O', m: 'Các nguyên tố chính trong hợp chất hữu cơ', u: '' },
  { rx: /K_C|\\text\{K\}/, s: 'Kc', m: 'Hằng số cân bằng hóa học theo nồng độ', u: '' },
  { rx: /⇌|→|->|\\ce\{/, s: '⇌ / →', m: 'Chiều diễn biến phản ứng hóa học (thuận nghịch / một chiều)', u: '' },
]

// Bespoke clean vector diagrams replacing missing offline lesson images
function svgCircleHarmonic() {
  return `
    <figure class="ts-diag-card" data-live-harmonic="1" role="img" aria-label="Sơ đồ tương tác liên hệ giữa chuyển động tròn đều và dao động điều hòa">
      <svg viewBox="0 0 680 220" width="100%" height="auto" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="tsArr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 Z" fill="currentColor"/>
          </marker>
          <linearGradient id="tsWaveArea" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="664" height="204" rx="14" fill="currentColor" fill-opacity="0.03"/>
        <g transform="translate(135,112)" class="ts-diag-ink">
          <circle cx="0" cy="0" r="68" fill="currentColor" fill-opacity="0.07" stroke="currentColor" stroke-width="2" opacity="0.68"/>
          <path d="M 0 0 L 68 0 A 68 68 0 0 0 48 -48 Z" fill="currentColor" fill-opacity="0.13"/>
          <line x1="-92" y1="0" x2="98" y2="0" stroke="currentColor" stroke-width="1.5" opacity="0.48" marker-end="url(#tsArr)"/>
          <line x1="0" y1="88" x2="0" y2="-88" stroke="currentColor" stroke-width="1.5" opacity="0.48" marker-end="url(#tsArr)"/>
          <line x1="0" y1="0" x2="48" y2="-48" class="ts-diag-accent" stroke-width="2.6" stroke-linecap="round"/>
          <line x1="48" y1="-48" x2="48" y2="0" class="ts-diag-muted" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>
          <circle cx="48" cy="-48" r="6" class="ts-diag-dot"/>
          <circle cx="48" cy="0" r="5" class="ts-diag-accent-fill"/>
          <path d="M 24 0 A 24 24 0 0 0 17 -17" fill="none" class="ts-diag-accent" stroke-width="2"/>
          <text x="26" y="-12" font-size="12" font-weight="700" class="ts-diag-accent-txt">φ</text>
          <text x="20" y="-38" font-size="11.5" font-weight="700" text-anchor="end" fill="currentColor">R = A</text>
          <text x="58" y="-50" font-size="12" font-weight="700" fill="currentColor">M(ωt+φ)</text>
          <text x="42" y="18" font-size="12" font-weight="700" class="ts-diag-accent-txt">x</text>
          <text x="-84" y="16" font-size="11" fill="currentColor" opacity="0.72">−A</text>
          <text x="74" y="16" font-size="11" fill="currentColor" opacity="0.72">+A</text>
          <text x="0" y="96" font-size="11" text-anchor="middle" fill="currentColor" opacity="0.75">Chuyển động tròn đều</text>
        </g>
        <line x1="255" y1="112" x2="312" y2="112" class="ts-diag-accent" stroke-width="2.2" marker-end="url(#tsArr)"/>
        <text x="283" y="100" font-size="10.5" font-weight="700" text-anchor="middle" class="ts-diag-accent-txt">Hình chiếu</text>
        <g transform="translate(335,112)" class="ts-diag-ink">
          <rect x="16" y="-68" width="286" height="136" rx="8" fill="currentColor" fill-opacity="0.04"/>
          <line x1="0" y1="0" x2="315" y2="0" stroke="currentColor" stroke-width="1.5" opacity="0.48" marker-end="url(#tsArr)"/>
          <line x1="16" y1="86" x2="16" y2="-86" stroke="currentColor" stroke-width="1.5" opacity="0.48" marker-end="url(#tsArr)"/>
          <path d="M 16 0 L 16 -48 C 40 -76, 68 -74, 92 0 C 116 74, 144 74, 168 0 C 192 -74, 220 -74, 244 0 C 268 74, 288 64, 302 22 L 302 0 Z" fill="url(#tsWaveArea)"/>
          <path d="M 16 -48 C 40 -76, 68 -74, 92 0 C 116 74, 144 74, 168 0 C 192 -74, 220 -74, 244 0 C 268 74, 288 64, 302 22" fill="none" class="ts-diag-accent" stroke-width="2.8" stroke-linecap="round"/>
          <text x="-2" y="-64" font-size="11" fill="currentColor" opacity="0.78">+A</text>
          <text x="-2" y="72" font-size="11" fill="currentColor" opacity="0.78">−A</text>
          <text x="308" y="16" font-size="12" font-weight="700" fill="currentColor">t</text>
          <text x="24" y="-76" font-size="12" font-weight="700" fill="currentColor">x(t) = A·cos(ωt + φ)</text>
          <text x="165" y="96" font-size="11" text-anchor="middle" fill="currentColor" opacity="0.75">Đồ thị hình sin theo thời gian</text>
        </g>
      </svg>
      <figcaption class="ts-diag-cap">Sơ đồ minh họa: Hình chiếu điểm M chuyển động tròn đều bán kính A lên trục ngang là một dao động điều hòa.</figcaption>
    </figure>
  `
}

function svgMindMapDddh() {
  return `
    <figure class="ts-diag-card" role="img" aria-label="Sơ đồ tư duy Dao động điều hòa">
      <div class="ts-mindmap">
        <div class="ts-mm-hub">Dao động<br>điều hòa</div>
        <div aria-hidden="true" style="width:100%;max-width:420px;height:22px;position:relative;margin:-4px auto;">
          <span style="position:absolute;left:50%;top:0;width:2px;height:11px;margin-left:-1px;background:currentColor;opacity:.35;border-radius:1px;"></span>
          <span style="position:absolute;left:25%;right:25%;top:10px;height:2px;background:currentColor;opacity:.35;border-radius:1px;"></span>
          <span style="position:absolute;left:25%;top:10px;width:2px;height:12px;margin-left:-1px;background:currentColor;opacity:.35;border-radius:1px;"></span>
          <span style="position:absolute;right:25%;top:10px;width:2px;height:12px;margin-right:-1px;background:currentColor;opacity:.35;border-radius:1px;"></span>
          <span style="position:absolute;left:50%;top:7px;width:8px;height:8px;margin-left:-4px;border-radius:99px;background:currentColor;opacity:.6;"></span>
        </div>
        <div class="ts-mm-grid">
          <div class="ts-mm-node"><strong>Phương trình</strong><span>x = A·cos(ωt + φ)</span></div>
          <div class="ts-mm-node"><strong>Chu kì &amp; Tần số</strong><span>T = 2π/ω = 1/f</span></div>
          <div class="ts-mm-node"><strong>Vị trí đặc biệt</strong><span>Biên: |x| = A · VTCB: x = 0</span></div>
          <div class="ts-mm-node"><strong>Tròn đều liên hệ</strong><span>Bán kính R = A, góc ωt + φ</span></div>
        </div>
      </div>
      <figcaption class="ts-diag-cap">Sơ đồ tư duy tổng hợp các đại lượng cốt lõi của bài Dao động điều hòa.</figcaption>
    </figure>
  `
}

function svgDisplacementVsDistance() {
  return `
    <figure class="ts-diag-card" role="img" aria-label="Phân biệt quãng đường s và độ dịch chuyển d">
      <svg viewBox="0 0 640 165" width="100%" height="auto" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="8" width="624" height="149" rx="14" fill="currentColor" fill-opacity="0.035"/>
        <g class="ts-diag-ink">
          <path d="M 80 112 Q 200 18, 320 96 T 550 74" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" opacity="0.38"/>
          <line x1="80" y1="112" x2="544" y2="75" class="ts-diag-accent" stroke-width="3.2" stroke-linecap="round"/>
          <polygon points="552,74 538,68 539,82" class="ts-diag-accent-fill"/>
          <circle cx="80" cy="112" r="7" fill="currentColor"/>
          <circle cx="552" cy="74" r="7" class="ts-diag-dot"/>
          <text x="80" y="138" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">Điểm đầu A</text>
          <text x="552" y="102" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">Điểm cuối B</text>
          <text x="245" y="42" font-size="12" font-weight="700" fill="currentColor">Quãng đường s (dài theo quỹ đạo)</text>
          <text x="325" y="122" font-size="12.5" font-weight="700" text-anchor="middle" class="ts-diag-accent-txt">Vectơ độ dịch chuyển d⃗ (thẳng từ A → B)</text>
        </g>
      </svg>
      <figcaption class="ts-diag-cap">Khi vật đi đường cong hoặc quay đầu thì s &gt; |d|; quay về điểm xuất phát thì d = 0.</figcaption>
    </figure>
  `
}

const offlineDiagrams = new Map([
  ['hinh_v11_l01_dddh_tron.svg', svgCircleHarmonic],
  ['sodotuduy_dddh.png', svgMindMapDddh],
  ['do_dich_chuyen_quang_duong.svg', svgDisplacementVsDistance]
])

function replaceBrokenImg(img, diagram) {
  if (!img.complete || img.naturalWidth) return
  const tpl = document.createElement('div')
  tpl.innerHTML = diagram().trim()
  const rep = tpl.firstElementChild
  const whiteWrap = img.closest('div.bg-white')
  if (whiteWrap && whiteWrap.children.length === 1) whiteWrap.replaceWith(rep)
  else img.replaceWith(rep)
}

// Keep the original diagram and its zoom handler. Run the lab only on demand.
function addHarmonicLab(img) {
  const panel = document.createElement('details')
  panel.className = 'ts-diag-card'
  panel.innerHTML = '<summary>Mô phỏng dao động</summary><div></div>'
  img.after(panel)
  let stop
  panel.addEventListener('toggle', () => {
    stop?.()
    stop = panel.open ? mountHarmonicLab(panel.lastElementChild) : null
  })
}

export function attachDiagramGuardian(scope = document) {
  if (!scope) return
  scope.querySelectorAll('img[src*="assets/"]:not([data-ts-diag-bound])').forEach(img => {
    if (img.matches('#csImgLightboxImg, #presLightboxImg')) return
    const src = img.getAttribute('src')
    if (!/assets\/(?:vatly1[012]\/|img\/vatly|images\/python\/)/i.test(src)) return
    img.dataset.tsDiagBound = '1'
    // Cards are hidden until selected. Lazy images otherwise stay blank on reveal.
    if (img.loading === 'lazy') img.loading = 'eager'
    const file = src.split(/[?#]/, 1)[0].split('/').pop().toLowerCase()
    const diagram = offlineDiagrams.get(file)
    if (!diagram) return
    if (img.complete && !img.naturalWidth) return replaceBrokenImg(img, diagram)
    if (!img.complete) img.addEventListener('error', () => replaceBrokenImg(img, diagram), { once: true })
    if (diagram === svgCircleHarmonic && img.closest('#learnerStepBody')) {
      if (img.complete) addHarmonicLab(img)
      else img.addEventListener('load', () => addHarmonicLab(img), { once: true })
    }
  })
  scope.querySelectorAll('[data-live-harmonic="1"]:not([data-live-mounted])').forEach(el => {
    el.setAttribute('data-live-mounted', '1')
    try { mountHarmonicLab(el) } catch {}
  })
}

const MATH_SYMBOL_DICT = [
  { rx: /\\Delta|Δ/, s: 'Δ', m: 'Biệt thức của phương trình bậc hai' },
  { rx: /\bx\b/, s: 'x', m: 'Biến số hoặc hoành độ của điểm' },
  { rx: /\by\b/, s: 'y', m: 'Giá trị hàm số hoặc tung độ của điểm' },
  { rx: /\bf\b/, s: 'f', m: 'Hàm số theo biến đã cho' },
  { rx: /\\in\b|∈/, s: '∈', m: 'Phần tử bên trái thuộc tập hợp bên phải' },
  { rx: /\\cup|∪/, s: '∪', m: 'Hợp của các tập hợp' },
  { rx: /\\cap|∩/, s: '∩', m: 'Giao của các tập hợp' },
  { rx: /\\forall|∀/, s: '∀', m: 'Với mọi phần tử của tập hợp đang xét' },
  { rx: /\\exists|∃/, s: '∃', m: 'Tồn tại ít nhất một phần tử thỏa mãn' },
  { rx: /\\sin|sin/, s: 'sin', m: 'Hàm lượng giác sin' },
  { rx: /\\cos|cos/, s: 'cos', m: 'Hàm lượng giác côsin' },
  { rx: /\\sqrt|√/, s: '√', m: 'Căn bậc hai số học' }
]

const OPERATORS = [
  { rx: /=/, s: '=', m: 'Hai vế có giá trị bằng nhau' },
  { rx: /\+/, s: '+', m: 'Phép cộng hai đại lượng cùng loại' },
  { rx: /−|-/, s: '−', m: 'Phép trừ hoặc dấu của số đối' },
  { rx: /\\vec|⃗/, s: '→', m: 'Dấu mũi tên trên kí hiệu chỉ một vectơ' },
  { rx: /\\pi|π/, s: 'π', m: 'Tỉ số giữa chu vi và đường kính đường tròn' },
  { rx: /\\frac|\//, s: '/', m: 'Phép chia tử số cho mẫu số khác không' },
  { rx: /\^2|²/, s: '²', m: 'Bình phương của đại lượng đứng trước' },
  { rx: /\\Rightarrow|⇒/, s: '⇒', m: 'Mệnh đề phía trước kéo theo mệnh đề phía sau' }
]

function detectSymbolsForFormula(rawText, isChem = false) {
  const found = []
  const seen = new Set()
  const text = String(rawText || '')
  const isMath = document.documentElement.dataset.world === 'math'
  const heat = /Δ\s*U|\\Delta\s*U/.test(text) ? [
    { rx: /U/, s: 'U', m: 'Nội năng của hệ', u: 'J' },
    { rx: /A/, s: 'A', m: 'Công mà hệ nhận được', u: 'J' }
  ] : []
  const dict = isMath ? MATH_SYMBOL_DICT : isChem ? CHEM_SYMBOL_DICT : [...heat, ...SYMBOL_DICT]
  for (const item of [...dict, ...OPERATORS]) {
    if (found.length >= 2 && OPERATORS.includes(item)) break
    if (found.length >= 6) break
    if (seen.has(item.s)) continue
    if (item.rx.test(text)) {
      seen.add(item.s)
      found.push(item)
    }
  }
  return found
}

export function attachFormulaBreakdowns(scope = document) {
  if (!scope) return
  const isChemPage = /hoahoc/i.test(location.pathname || '')
  if (isChemPage && document.getElementById('viewLearner')) return
  const targets = scope.querySelectorAll('.t10-formula, .rv-formula-card, mjx-container[display="true"], [class*="bg-slate-950/85"][class*="border-emerald-500/25"]')
  targets.forEach(el => {
    if (el.dataset.tsSymAttached || el.closest('[data-formula-custom="1"], .ts-formula-legend-box, .ts-diag-card, #stageContainer, .ts-story-formula')) return
    if (el.closest('#tsQuickCheck, #csQuizFullscreenOverlay, button, label')) return
    if (el.tagName === 'MJX-CONTAINER' && el.closest('.t10-formula,.rv-formula-card')) return
    const host = el.tagName === 'MJX-CONTAINER' ? el.parentElement : el
    if (!host || host.querySelector(':scope > .ts-formula-legend-box')) return

    let sourceText = el.getAttribute('data-tex') || el.textContent || ''
    const aria = [...el.querySelectorAll('mjx-assistive-mml :is(mi,mo,mn)')].map(n => n.textContent).join(' ')
    if (aria) sourceText = `${sourceText} ${aria}`
    const isChem = isChemPage
    const syms = detectSymbolsForFormula(sourceText, isChem)
    if (syms.length < 2) return

    el.dataset.tsSymAttached = '1'
    const box = document.createElement('div')
    box.className = 'ts-formula-legend-box'
    box.setAttribute('data-formula-breakdown', '1')
    box.innerHTML = `
      <div class="ts-sym-row">
        ${syms.map((sy, i) => `<button type="button" aria-pressed="${i === 0}" class="ts-sym-chip ${i === 0 ? 'is-active' : ''}" data-sym-idx="${i}">${sy.s}</button>`).join('')}
      </div>
      <div class="ts-sym-def" aria-live="polite"><strong>${syms[0].s}</strong>: ${syms[0].m}${syms[0].u ? ` <em>(${syms[0].u})</em>` : ''}</div>
    `
    const defEl = box.querySelector('.ts-sym-def')
    box.querySelectorAll('[data-sym-idx]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation()
        const sy = syms[Number(btn.dataset.symIdx)]
        if (!sy) return
        box.querySelectorAll('[data-sym-idx]').forEach(b => {
          b.classList.toggle('is-active', b === btn)
          b.setAttribute('aria-pressed', String(b === btn))
        })
        defEl.innerHTML = `<strong>${sy.s}</strong>: ${sy.m}${sy.u ? ` <em>(${sy.u})</em>` : ''}`
      })
    })
    if (el.tagName === 'MJX-CONTAINER') el.after(box)
    else el.appendChild(box)
  })
}
