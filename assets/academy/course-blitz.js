import confetti from './vendor/canvas-confetti.js'

// Each row has a prompt, the key, three distractors and a short explanation.
// Stable row order identifies saved questions. Shuffle copies for each round.
const banks = {
  motion: [
    ['Đi 8 m về đông rồi 3 m về tây. Độ dịch chuyển là bao nhiêu?', '5 m về đông', '11 m về đông', '5 m về tây', '3 m về tây', 'Chọn chiều đông là dương, d = 8 − 3 = 5 m.'],
    ['Xe tăng tốc đều từ 2 lên 10 m/s trong 4 s. Gia tốc bằng bao nhiêu?', '2 m/s²', '3 m/s²', '8 m/s²', '4 m/s²', 'a = (10 − 2)/4 = 2 m/s².'],
    ['Hợp lực 12 N tác dụng lên vật 3 kg. Gia tốc có độ lớn nào?', '4 m/s²', '36 m/s²', '9 m/s²', '0,25 m/s²', 'Theo định luật II Newton, a = F/m = 4 m/s².'],
    ['Vật 2 kg chạy với tốc độ 3 m/s. Động năng bằng bao nhiêu?', '9 J', '6 J', '18 J', '3 J', 'Động năng bằng mv²/2 = 9 J.'],
    ['Lực 10 N vuông góc với độ dịch chuyển 5 m sinh công bao nhiêu?', '0 J', '50 J', '2 J', '−50 J', 'A = Fs cos 90° = 0.'],
    ['Trong chuyển động tròn đều, gia tốc hướng về đâu?', 'Tâm quỹ đạo', 'Theo tiếp tuyến', 'Ra xa tâm', 'Ngược vận tốc', 'Gia tốc hướng tâm làm đổi hướng vận tốc.']
  ],
  pendulum: [
    ['Con lắc thực hiện 20 dao động trong 10 s. Chu kì là bao nhiêu?', '0,5 s', '2 s', '10 s', '0,2 s', 'T = t/N = 10/20 = 0,5 s.'],
    ['Vật dao động điều hòa ở biên. Tốc độ lúc đó bằng bao nhiêu?', '0', 'ωA', 'ωA/2', '2ωA', 'Vật dừng tức thời ở biên trước khi đổi chiều.'],
    ['Sóng có tần số 5 Hz, bước sóng 2 m. Tốc độ truyền bằng bao nhiêu?', '10 m/s', '2,5 m/s', '0,4 m/s', '7 m/s', 'v = λf = 2 × 5 = 10 m/s.'],
    ['Đưa hai điện tích điểm ra xa gấp đôi trong chân không. Lực điện thay đổi ra sao?', 'Còn 1/4', 'Còn 1/2', 'Gấp 4', 'Gấp 2', 'Lực Coulomb tỉ lệ nghịch với bình phương khoảng cách.'],
    ['Tụ 3 μF được nạp ở 4 V. Điện tích của tụ là bao nhiêu?', '12 μC', '7 μC', '0,75 μC', '1 μC', 'Q = CU = 12 μC.'],
    ['Đặt 12 V vào điện trở 6 Ω. Cường độ dòng điện là bao nhiêu?', '2 A', '72 A', '0,5 A', '6 A', 'Theo định luật Ohm, I = U/R = 2 A.']
  ],
  boyle: [
    ['Khí lí tưởng bị nén đẳng nhiệt còn nửa thể tích, lượng khí giữ nguyên. Áp suất sẽ…', 'Gấp đôi', 'Giảm một nửa', 'Không đổi', 'Gấp bốn', 'Theo Boyle, pV không đổi.'],
    ['27 °C xấp xỉ bao nhiêu kelvin?', '300 K', '246 K', '27 K', '327 K', 'T ≈ 27 + 273 = 300 K.'],
    ['Cần bao nhiêu nhiệt để 2 kg nước nóng thêm 5 K với c = 4 200 J/(kg·K)?', '42 kJ', '21 kJ', '4,2 kJ', '420 kJ', 'Q = mcΔT = 42 000 J.'],
    ['Dây dẫn mang dòng điện song song với từ trường đều chịu lực từ bao nhiêu?', '0', 'BIl', '2BIl', 'BIl/2', 'F = BIl sin α, với α = 0° thì F = 0.'],
    ['Một vòng dây có từ thông thay đổi đều 0,6 Wb trong 0,2 s. Suất điện động cảm ứng có độ lớn nào?', '3 V', '0,12 V', '0,8 V', '0,4 V', 'Độ lớn suất điện động bằng |ΔΦ/Δt| = 3 V.'],
    ['Sau 3 chu kì bán rã, tỉ lệ hạt nhân ban đầu chưa phân rã là bao nhiêu?', '12,5%', '25%', '37,5%', '87,5%', 'Phần còn lại bằng (1/2)³ = 1/8.']
  ],
  oxidation: [
    ['Ion Na⁺ có Z = 11. Ion này có bao nhiêu electron?', '10', '11', '12', '23', 'Na mất một electron nên còn 11 − 1 = 10.'],
    ['Hai đồng vị của cùng nguyên tố khác nhau ở số hạt nào?', 'Neutron', 'Proton', 'Proton và electron', 'Điện tích hạt nhân', 'Đồng vị có cùng Z nhưng khác số neutron.'],
    ['Liên kết giữa hai nguyên tử trong Cl₂ thuộc loại nào?', 'Cộng hóa trị không cực', 'Ion', 'Kim loại', 'Cộng hóa trị có cực', 'Hai nguyên tử Cl hút cặp electron chung như nhau.'],
    ['Số oxi hóa của S trong H₂SO₄ là bao nhiêu?', '+6', '+4', '−2', '0', '2(+1) + x + 4(−2) = 0 nên x = +6.'],
    ['Quá trình Fe²⁺ → Fe³⁺ + e⁻ là gì?', 'Sự oxi hóa', 'Sự khử', 'Sự hòa tan', 'Sự trung hòa', 'Nhường electron là sự oxi hóa.'],
    ['Phản ứng có ΔH = −92 kJ thuộc loại nào?', 'Tỏa nhiệt', 'Thu nhiệt', 'Không đổi enthalpy', 'Luôn rất nhanh', 'ΔH âm cho biết phản ứng tỏa nhiệt ở áp suất không đổi.']
  ],
  ph: [
    ['Dung dịch có [H⁺] = 10⁻³ mol/L. pH bằng bao nhiêu?', '3', '−3', '11', '7', 'pH = −log₁₀(10⁻³) = 3.'],
    ['Ở trạng thái cân bằng hóa học, tốc độ phản ứng thuận và nghịch…', 'Bằng nhau', 'Đều bằng 0', 'Luôn tăng', 'Luôn giảm', 'Cân bằng động duy trì hai tốc độ bằng nhau.'],
    ['N₂ + 3H₂ ⇌ 2NH₃ trong pha khí. Nén đẳng nhiệt làm cân bằng chuyển về phía nào?', 'Tạo NH₃', 'Tạo N₂', 'Không đổi', 'Dừng phản ứng', 'Phía NH₃ có ít mol khí hơn nên được ưu tiên khi nén.'],
    ['Chất nào làm mất màu nước bromine ở điều kiện thường?', 'C₂H₄', 'CH₄', 'C₂H₆', 'C₃H₈', 'Ethene cộng Br₂ vào liên kết đôi C=C.'],
    ['C₂H₅OH thuộc loại hợp chất nào?', 'Alcohol', 'Aldehyde', 'Ketone', 'Carboxylic acid', 'Nhóm –OH gắn với carbon no là đặc trưng của alcohol.'],
    ['Chất nào phản ứng với NaHCO₃ giải phóng CO₂?', 'CH₃COOH', 'C₂H₅OH', 'CH₄', 'CH₃CHO', 'Acetic acid phản ứng với bicarbonate tạo CO₂ và nước.']
  ],
  cell: [
    ['Thủy phân CH₃COOC₂H₅ trong NaOH thu được alcohol nào?', 'C₂H₅OH', 'CH₃OH', 'C₃H₇OH', 'C₃H₅(OH)₃', 'Nhóm ethyl phía sau –COO– tạo ethanol.'],
    ['Thủy phân hoàn toàn tinh bột thu được chất nào?', 'Glucose', 'Fructose', 'Saccharose', 'Glycerol', 'Tinh bột được tạo từ các đơn vị α-glucose.'],
    ['Monomer tạo polyethylene là chất nào?', 'CH₂=CH₂', 'CH₄', 'CH₂=CHCl', 'C₆H₆', 'Ethene trùng hợp tạo mạch (–CH₂–CH₂–)ₙ.'],
    ['Chất nào là amino acid?', 'H₂NCH₂COOH', 'CH₃NH₂', 'CH₃COOH', 'C₂H₅OH', 'Glycine chứa cả nhóm amino và carboxyl.'],
    ['Trong pin Zn–Cu đang phát điện, electron đi qua dây theo chiều nào?', 'Zn đến Cu', 'Cu đến Zn', 'Cả hai chiều như nhau', 'Không di chuyển', 'Kẽm bị oxi hóa ở anode và nhường electron.'],
    ['E° của cặp Cu²⁺/Cu và Zn²⁺/Zn là +0,34 và −0,76 V. Suất điện động chuẩn của pin Zn–Cu là bao nhiêu?', '1,10 V', '0,42 V', '−0,42 V', '−1,10 V', 'E°pin = 0,34 − (−0,76) = 1,10 V.']
  ],
  parabola: [
    ['Giao của {1, 2, 3} và {2, 4} là tập nào?', '{2}', '{1, 3}', '{4}', '{1, 2, 3, 4}', 'Chỉ có 2 thuộc cả hai tập.'],
    ['Đỉnh của y = (x − 3)² + 2 nằm ở đâu?', '(3, 2)', '(−3, 2)', '(2, 3)', '(3, −2)', 'Dạng y = a(x − h)² + k có đỉnh (h, k).'],
    ['Bất phương trình x² − 4 < 0 có nghiệm nào?', '−2 < x < 2', 'x > 2', 'x < −2', 'x = 2', 'x² < 4 tương đương |x| < 2.'],
    ['A(1, 2), B(4, 6). Độ dài AB bằng bao nhiêu?', '5', '7', '25', '4', 'AB = √(3² + 4²) = 5.'],
    ['Chọn 2 trong 5 người, không xét thứ tự. Có bao nhiêu cách?', '10', '20', '5', '25', 'Số tổ hợp là 5 × 4 / 2 = 10.'],
    ['Gieo một xúc xắc cân đối. Xác suất được số lớn hơn 4 là bao nhiêu?', '1/3', '1/2', '2/3', '1/6', 'Có hai kết quả thuận lợi là 5 và 6 trong 6 mặt.']
  ],
  python: [
    ['Python trả về gì với 17 // 5?', '3', '2', '3.4', '4', 'Toán tử // làm tròn xuống thương của phép chia.'],
    ['Giá trị của 17 % 5 là gì?', '2', '3', '5', '0', '17 = 5 × 3 + 2 nên số dư là 2.'],
    ['list(range(1, 6, 2)) trả về gì?', '[1, 3, 5]', '[1, 2, 3]', '[1, 3, 5, 6]', '[2, 4, 6]', 'Bắt đầu ở 1, bước 2 và dừng trước 6.'],
    ['"Python"[-2] trả về kí tự nào?', 'o', 'n', 'h', 'y', 'Chỉ số −2 lấy kí tự thứ hai từ cuối.'],
    ['len([0, [1, 2], 3]) bằng bao nhiêu?', '3', '4', '2', '5', 'Danh sách con được tính là một phần tử.'],
    ['sum(range(4)) bằng bao nhiêu?', '6', '10', '4', '3', '0 + 1 + 2 + 3 = 6.']
  ],
  dsa: [
    ['Cấu trúc nào lấy phần tử vào sau cùng ra trước?', 'Stack', 'Queue FIFO', 'Tập hợp', 'Bảng băm', 'Stack tuân theo nguyên tắc LIFO.'],
    ['Tìm kiếm nhị phân trên mảng tăng dần có độ phức tạp xấu nhất nào chặt nhất?', 'O(log n)', 'O(n)', 'O(n²)', 'O(1)', 'Mỗi bước loại ít nhất một nửa miền còn lại.'],
    ['Duyệt BFS thường dùng cấu trúc nào để lưu các đỉnh chờ?', 'Hàng đợi FIFO', 'Ngăn xếp', 'Cây tìm kiếm', 'Tập hợp không thứ tự', 'FIFO giữ đúng thứ tự khám phá theo từng lớp.'],
    ['Hai vòng lặp lồng nhau, mỗi vòng chạy n lần. Thân vòng trong chạy mấy lần?', 'n²', '2n', 'n', 'n + 1', 'Mỗi lượt ngoài kích hoạt n lượt trong.'],
    ['Thuật toán nào tìm đường đi ít cạnh nhất từ một đỉnh trên đồ thị không trọng số?', 'BFS', 'DFS thông thường', 'Quicksort', 'Kruskal', 'BFS xét các đỉnh theo khoảng cách tăng dần.'],
    ['Trong Python, thao tác nào lấy và xóa phần tử cuối danh sách a khác rỗng?', 'a.pop()', 'a.pop(0)', 'a[-1]', 'a.reverse()', 'pop() mặc định lấy và xóa phần tử cuối.']
  ],
  scratch: [
    ['Đang ở x = −20, thay đổi x một lượng 35. Vị trí x mới là gì?', '15', '−55', '55', '−15', 'Tọa độ mới là −20 + 35 = 15.'],
    ['Lặp 4 lần thao tác đi 10 bước rồi quay phải 90°. Vẽ được hình gì khi hạ bút?', 'Hình vuông', 'Tam giác', 'Ngũ giác', 'Đoạn thẳng', 'Bốn cạnh bằng nhau với bốn góc vuông tạo hình vuông.'],
    ['Nhân vật hướng 90° trong Scratch sẽ đi về đâu khi tiến 10 bước?', 'Sang phải', 'Sang trái', 'Lên trên', 'Xuống dưới', 'Scratch quy ước 90° là hướng phải.'],
    ['Khối nào gửi tín hiệu cho các nhân vật khác?', 'Phát tin', 'Đợi 1 giây', 'Nói', 'Đi tới', 'Khối phát tin kích hoạt các kịch bản nhận tin tương ứng.'],
    ['Điểm ban đầu là 2. Lặp 3 lần tăng điểm thêm 4. Kết quả là bao nhiêu?', '14', '12', '9', '24', 'Điểm mới là 2 + 3 × 4 = 14.'],
    ['Tọa độ tâm sân khấu Scratch là gì?', '(0, 0)', '(240, 180)', '(120, 90)', '(−240, −180)', 'Hai trục tọa độ cắt nhau ở tâm sân khấu.']
  ],
  typing: [
    ['Hai phím có gờ giúp đặt ngón trỏ ở hàng cơ sở là gì?', 'F và J', 'A và L', 'D và K', 'G và H', 'Gờ trên F và J giúp định vị hai ngón trỏ.'],
    ['Theo cách gõ 10 ngón, ngón nào thường nhấn phím cách?', 'Ngón cái', 'Ngón út', 'Ngón trỏ', 'Ngón áp út', 'Ngón cái đặt gần phím cách khi hai tay ở hàng cơ sở.'],
    ['Gõ Telex, cặp phím nào tạo chữ đ?', 'dd', 'dw', 'df', 'ds', 'Gõ d hai lần để tạo đ.'],
    ['Phím nào thêm dấu sắc trong Telex?', 's', 'f', 'x', 'r', 'Telex dùng s cho dấu sắc và f cho dấu huyền.'],
    ['Theo cách gõ 10 ngón, ngón nào phụ trách phím K?', 'Giữa phải', 'Trỏ phải', 'Út phải', 'Giữa trái', 'Bàn tay phải đặt lần lượt trên J, K, L và phím chấm phẩy.'],
    ['Trong trình soạn thảo thông thường, phím nào xóa kí tự bên trái con trỏ?', 'Backspace', 'Delete', 'Enter', 'Tab', 'Backspace xóa lùi khi không có vùng chọn.']
  ]
}

function shuffle(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const bzShapes = [
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 21 19H3Z" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21 12l-9 9-9-9Z" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.4" y="4.4" width="15.2" height="15.2" rx="2.6" fill="currentColor"/></svg>'
]
const uiIcons = {
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  volOn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.5a9.5 9.5 0 0 1 0 13"/></svg>',
  volOff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6m0-6 6 6"/></svg>'
}

let audioCtx
function isMuted() {
  try { return localStorage.getItem('ts:blitz:mute') === '1' } catch { return false }
}
function setMuted(val) {
  try { localStorage.setItem('ts:blitz:mute', val ? '1' : '0') } catch {}
}
function sfx(type, combo = 1) {
  if (isMuted()) return
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  try {
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') audioCtx.resume()
    const now = audioCtx.currentTime
    const playTone = (freq, delay, dur, gainPeak, wave = 'triangle') => {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.type = wave
      osc.frequency.setValueAtTime(freq, now + delay)
      gain.gain.setValueAtTime(0.0001, now + delay)
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + delay + 0.014)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur)
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + dur + 0.02)
    }
    if (type === 'hit') {
      const lift = Math.min(2, Math.max(0, combo - 1)) * 48
      playTone(523.25 + lift, 0, 0.14, 0.09, 'sine')
      playTone(659.25 + lift, 0.075, 0.22, 0.1, 'triangle')
    } else if (type === 'miss') {
      playTone(210, 0, 0.11, 0.08, 'triangle')
      playTone(155, 0.06, 0.16, 0.07, 'sine')
    } else if (type === 'win') {
      playTone(523.25, 0, 0.16, 0.09, 'triangle')
      playTone(659.25, 0.1, 0.18, 0.09, 'triangle')
      playTone(783.99, 0.2, 0.36, 0.11, 'sine')
    }
  } catch {}
}

export function personalBest(course) {
  try { return Number(localStorage.getItem('ts:blitz:' + course)) || 0 } catch { return 0 }
}

export function mountBlitz(root, { course, concept, retry, record, learn, replayDone }) {
  const bank = banks[concept]
  const single = retry && bank[Number(retry.split(':')[1])]
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  let timer, advance, deadline, deck, current, score, hits, attempts, streak, max, shield, keyHandler
  const stop = () => {
    clearInterval(timer)
    clearTimeout(advance)
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler)
      keyHandler = null
    }
  }
  const get = selector => root.querySelector(selector)
  const multiplier = () => Math.min(3, streak + 1)

  function finish() {
    stop()
    const prevBest = personalBest(course)
    const best = Math.max(score, prevBest)
    const isRecord = score > prevBest && score > 0
    try { localStorage.setItem('ts:blitz:' + course, String(best)) } catch {}
    sfx('win')
    if (score > 0 && !reducedMotion()) {
      confetti({ particleCount: 55, spread: 70, angle: 62, origin: { x: 0.14, y: 0.72 }, disableForReducedMotion: true })
      confetti({ particleCount: 55, spread: 70, angle: 118, origin: { x: 0.86, y: 0.72 }, disableForReducedMotion: true })
    }
    root.innerHTML = `<div class="bz-result">
      <div class="bz-trophy-wrap"><img alt="" width="88" height="88" src="/teenschools-preview/assets/academy/fluent-3d/trophy_3d.png"></div>
      ${isRecord ? '<div class="bz-new-best">Kỷ lục cá nhân mới</div>' : ''}
      <h2>Hết giờ!</h2>
      <dl>${[['Điểm',score],['Chính xác',(attempts ? Math.round(hits / attempts * 100) : 0) + '%'],['Combo cao nhất',max],['Kỷ lục cá nhân',best]].map(([key,value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <div class="bz-result-actions"><button class="wb-primary">Chơi lại</button> <button class="bz-learn">Vào bài học</button></div></div>`
    get('button').onclick = play
    get('.bz-learn').onclick = learn
    get('button').focus({ preventScroll: true })
  }

  function tick() {
    const left = deadline - performance.now()
    if (left <= 0) return finish()
    get('time').textContent = Math.ceil(left / 1000) + 's'
    get('.bz-clock i').style.transform = 'scaleX(' + left / 45000 + ')'
    get('.bz-clock').classList.toggle('bz-low', left < 10000)
    get('.bz-time').classList.toggle('bz-low', left < 10000)
  }

  function next() {
    if (!single && performance.now() >= deadline) return finish()
    if (!deck.length) {
      deck = shuffle(bank)
      if (deck.at(-1) === current) deck.unshift(deck.pop())
    }
    current = single || deck.pop()
    const [question, answer, , , , note] = current
    const conceptId = 'blitz:' + bank.indexOf(current)
    get('h2').textContent = question
    const qCard = get('.bz-question-card')
    if (qCard) qCard.classList.remove('is-shake')
    const keys = get('.bz-keys')
    const message = get('.bz-note')
    keys.replaceChildren()
    message.textContent = ''
    message.dataset.state = ''
    shuffle(current.slice(1, 5)).forEach((label, idx) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.innerHTML = `<span class="bz-shape">${bzShapes[idx]}</span><span class="bz-label"></span><kbd class="bz-kbd">${idx + 1}</kbd>`
      button.querySelector('.bz-label').textContent = label
      keys.append(button)
      button.onclick = () => {
        if (button.disabled) return
        if (!single && performance.now() >= deadline) return finish()
        const correct = label === answer
        for (const key of keys.children) {
          key.disabled = true
          if (key.querySelector('.bz-label').textContent === answer) key.dataset.result = 'right'
        }
        attempts++
        let feedback
        if (correct) {
          const points = 100 * multiplier()
          score += points
          hits++
          max = Math.max(max, ++streak)
          sfx('hit', streak)
          const pop = document.createElement('span')
          pop.className = 'bz-float'
          pop.textContent = '+' + points
          button.append(pop)
          const scorePill = get('.bz-score-pill')
          if (scorePill) {
            scorePill.classList.remove('is-pop')
            void scorePill.offsetWidth
            scorePill.classList.add('is-pop')
          }
          if (streak >= 2 && !reducedMotion()) {
            const rect = button.getBoundingClientRect()
            confetti({
              particleCount: 28,
              spread: 56,
              origin: {
                x: (rect.left + rect.width / 2) / window.innerWidth,
                y: (rect.top + rect.height / 2) / window.innerHeight
              },
              disableForReducedMotion: true
            })
          }
          feedback = single ? 'Chính xác! ' + note : `+${points} điểm · ${note}`
          message.dataset.state = 'right'
          if (single) record(true, conceptId, question)
        } else {
          button.dataset.result = 'wrong'
          button.classList.add('is-shake')
          if (qCard) {
            qCard.classList.remove('is-shake')
            void qCard.offsetWidth
            qCard.classList.add('is-shake')
          }
          sfx('miss')
          record(false, conceptId, question)
          if (!shield) streak = 0
          feedback = note
          message.dataset.state = 'wrong'
          shield = false
        }
        message.textContent = feedback
        hud()
        if (single) {
          const action = get('.bz-return')
          action.hidden = false
          action.textContent = correct ? 'Tiếp tục' : 'Thử lại'
          action.onclick = correct ? replayDone : play
        } else advance = setTimeout(next, correct ? 520 : 1850)
      }
    })
  }

  function updateMuteBtn() {
    const btn = get('.bz-mute')
    if (!btn) return
    const muted = isMuted()
    btn.setAttribute('aria-pressed', String(muted))
    btn.setAttribute('aria-label', muted ? 'Bật âm thanh' : 'Tắt âm thanh')
    btn.title = muted ? 'Bật âm thanh' : 'Tắt âm thanh'
    btn.innerHTML = muted ? uiIcons.volOff : uiIcons.volOn
  }

  function hud() {
    if (single) return
    get('.bz-score').textContent = String(score)
    get('.bz-combo').textContent = '×' + multiplier()
    const comboPill = get('.bz-combo-pill')
    if (comboPill) comboPill.classList.toggle('is-hot', streak >= 2)
    get('.bz-shield').innerHTML = `<img src="/teenschools-preview/assets/academy/fluent-3d/shield_3d.png" alt="" width="20" height="20">${shield ? 'Khiên sẵn' : 'Hết khiên'}`
    get('.bz-shield').classList.toggle('is-spent', !shield)
  }

  function play() {
    stop()
    deck = []
    score = hits = attempts = streak = max = 0
    shield = true
    root.innerHTML = single
      ? '<div class="bz-replay-tag">Ôn lại câu từng sai</div>'
      : `<div class="bz-hud">
          <div class="bz-pill bz-time">${uiIcons.clock}<time>45s</time></div>
          <div class="bz-pill bz-score-pill"><span>Điểm</span><b class="bz-score">0</b></div>
          <div class="bz-pill bz-combo-pill"><img src="/teenschools-preview/assets/academy/fluent-3d/fire_3d.png" alt="" width="20" height="20"><b class="bz-combo">×1</b></div>
          <div class="bz-pill bz-shield"></div>
          <button type="button" class="bz-mute" aria-label="Tắt âm thanh"></button>
        </div>
        <div class="bz-clock"><i></i></div>`
    root.insertAdjacentHTML(
      'beforeend',
      '<div class="bz-question-card"><h2 aria-live="polite"></h2></div><div class="bz-keys"></div><div role="status" class="bz-note"></div><button class="bz-return" hidden></button>'
    )
    const muteBtn = get('.bz-mute')
    if (muteBtn) {
      updateMuteBtn()
      muteBtn.onclick = () => {
        setMuted(!isMuted())
        updateMuteBtn()
      }
    }
    keyHandler = e => {
      if (root.hidden || e.ctrlKey || e.metaKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.querySelector('dialog[open]')) return
      const idx = ['1', '2', '3', '4'].indexOf(e.key)
      if (idx === -1) return
      const btn = get('.bz-keys')?.children[idx]
      if (btn && !btn.disabled) btn.click()
    }
    window.addEventListener('keydown', keyHandler)
    if (!single) {
      deadline = performance.now() + 45000
      tick()
      timer = setInterval(tick, 80)
    }
    hud()
    next()
  }
  play()
  return stop
}
