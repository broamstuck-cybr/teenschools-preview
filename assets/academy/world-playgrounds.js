// Course experiments are rendered once, by the subject workbench.
// Use the grade parsed from the actual chapter outline, including the default URL.
export function chemistryLab(grade) {
  return ({ 10: 'oxidation', 11: 'ph', 12: 'cell' })[grade] || 'cell'
}

function mountMathExplorer() {
  if (document.getElementById('tsMathExplorer')) return
  const main = document.querySelector('main')
  if (!main) return

  const wrap = document.createElement('section')
  wrap.id = 'tsMathExplorer'
  wrap.className = 'ts-pg-shell'
  wrap.setAttribute('aria-label', 'Khám phá đồ thị parabol tương tác')
  wrap.innerHTML = `
    <div class="ts-pg-core">
      <div class="ts-pg-head">
        <div class="ts-pg-brand">
          <img class="ts-pg-icon3d" src="/teenschools-preview/assets/academy/3d-icons/math_prism_3d.svg" alt="Lăng trụ Toán học 3D" width="68" height="68">
          <div>
            <span class="ts-pg-kicker">Xưởng đồ thị trực quan</span>
            <h2 class="ts-pg-title">Khám phá hàm số bậc hai</h2>
            <p class="ts-pg-sub">Kéo hệ số a, b, c để thấy đỉnh I, biệt thức Δ và nghiệm đổi ngay trên trục tọa độ.</p>
          </div>
        </div>
        <button type="button" class="ts-pg-btn" id="tsMathReset">Đặt lại</button>
      </div>
      <div class="ts-pg-grid">
        <div class="ts-pg-stage-well">
          <canvas class="ts-pg-canvas" id="tsMathCanvas" aria-hidden="true"></canvas>
        </div>
        <div class="ts-pg-controls">
          <div class="ts-pg-eq-bar" id="tsMathEq">y = 1.0x² + 0.0x − 2.0</div>
          <div class="ts-pg-slider-row">
            <label for="tsMathA">Hệ số a</label>
            <input class="ts-pg-range" id="tsMathA" type="range" min="-3" max="3" step="0.2" value="1">
            <output id="tsMathAOut">1.0</output>
          </div>
          <div class="ts-pg-slider-row">
            <label for="tsMathB">Hệ số b</label>
            <input class="ts-pg-range" id="tsMathB" type="range" min="-6" max="6" step="0.5" value="0">
            <output id="tsMathBOut">0.0</output>
          </div>
          <div class="ts-pg-slider-row">
            <label for="tsMathC">Hệ số c</label>
            <input class="ts-pg-range" id="tsMathC" type="range" min="-5" max="5" step="0.5" value="-2">
            <output id="tsMathCOut">-2.0</output>
          </div>
          <div class="ts-pg-readouts">
            <div class="ts-pg-stat"><small>Đỉnh I</small><b id="tsMathV">(0.0 ; -2.0)</b></div>
            <div class="ts-pg-stat"><small>Biệt thức Δ</small><b id="tsMathD">8.00</b></div>
            <div class="ts-pg-stat"><small>Nghiệm thực</small><b id="tsMathRoots">±1.41</b></div>
          </div>
        </div>
      </div>
    </div>
  `
  const firstChild = main.firstElementChild
  if (firstChild && /t10-shell/i.test(main.className)) main.parentElement.insertBefore(wrap, main)
  else if (firstChild) firstChild.after(wrap)
  else main.prepend(wrap)

  const canvas = wrap.querySelector('#tsMathCanvas')
  const sa = wrap.querySelector('#tsMathA')
  const sb = wrap.querySelector('#tsMathB')
  const sc = wrap.querySelector('#tsMathC')
  const oa = wrap.querySelector('#tsMathAOut')
  const ob = wrap.querySelector('#tsMathBOut')
  const oc = wrap.querySelector('#tsMathCOut')
  const eqEl = wrap.querySelector('#tsMathEq')
  const vEl = wrap.querySelector('#tsMathV')
  const dEl = wrap.querySelector('#tsMathD')
  const rEl = wrap.querySelector('#tsMathRoots')

  const fmtSign = n => (n >= 0 ? `+ ${n.toFixed(1)}` : `− ${Math.abs(n).toFixed(1)}`)

  const draw = () => {
    const a = Number(sa.value)
    const b = Number(sb.value)
    const c = Number(sc.value)
    oa.textContent = a.toFixed(1)
    ob.textContent = b.toFixed(1)
    oc.textContent = c.toFixed(1)
    eqEl.textContent = `y = ${a.toFixed(1)}x² ${fmtSign(b)}x ${fmtSign(c)}`

    const isDark = document.documentElement.dataset.theme === 'dark'
    const cs = getComputedStyle(document.documentElement)
    const accent = cs.getPropertyValue('--os-accent').trim() || '#3730a3'
    const gold = cs.getPropertyValue('--os-gold').trim() || '#f0b443'
    const ink = cs.getPropertyValue('--os-muted').trim() || '#8b96be'
    const line = cs.getPropertyValue('--os-border-strong').trim() || 'rgba(129,140,248,0.2)'

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth || 440
    const h = canvas.clientHeight || 224
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const ox = w / 2, oy = h / 2 + 12, sx = 32, sy = 20
    ctx.strokeStyle = line
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.45
    for (let x = -7; x <= 7; x++) {
      ctx.beginPath(); ctx.moveTo(ox + x * sx, 0); ctx.lineTo(ox + x * sx, h); ctx.stroke()
    }
    for (let y = -6; y <= 6; y++) {
      ctx.beginPath(); ctx.moveTo(0, oy - y * sy); ctx.lineTo(w, oy - y * sy); ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.6
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke()

    // Plot curve
    ctx.strokeStyle = accent
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let px = 0; px <= w; px += 2) {
      const x = (px - ox) / sx
      const y = a * x * x + b * x + c
      const py = oy - y * sy
      if (px === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()

    if (Math.abs(a) < 0.05) {
      vEl.textContent = 'Đường thẳng'
      dEl.textContent = '—'
      rEl.textContent = Math.abs(b) > 0.05 ? (-c / b).toFixed(2) : 'Vô nghiệm'
      return
    }
    const vx = -b / (2 * a)
    const vy = a * vx * vx + b * vx + c
    const delta = b * b - 4 * a * c
    vEl.textContent = `(${vx.toFixed(1)} ; ${vy.toFixed(1)})`
    dEl.textContent = delta.toFixed(2)

    // Vertex marker
    ctx.fillStyle = gold
    ctx.beginPath()
    ctx.arc(ox + vx * sx, oy - vy * sy, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = isDark ? '#080a16' : '#ffffff'
    ctx.lineWidth = 2
    ctx.stroke()

    if (delta > 0.01) {
      const x1 = (-b - Math.sqrt(delta)) / (2 * a)
      const x2 = (-b + Math.sqrt(delta)) / (2 * a)
      rEl.textContent = `${x1.toFixed(2)} ; ${x2.toFixed(2)}`
      ;[x1, x2].forEach(rx => {
        ctx.fillStyle = accent
        ctx.beginPath()
        ctx.arc(ox + rx * sx, oy, 5, 0, Math.PI * 2)
        ctx.fill()
      })
    } else if (Math.abs(delta) <= 0.01) {
      rEl.textContent = `Kép ${vx.toFixed(2)}`
      ctx.fillStyle = accent
      ctx.beginPath(); ctx.arc(ox + vx * sx, oy, 5, 0, Math.PI * 2); ctx.fill()
    } else {
      rEl.textContent = 'Vô nghiệm'
    }
  }

  ;[sa, sb, sc].forEach(s => s.addEventListener('input', draw))
  wrap.querySelector('#tsMathReset').addEventListener('click', () => {
    sa.value = '1'; sb.value = '0'; sc.value = '-2'
    draw()
  })
  window.addEventListener('resize', draw, { passive: true })
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  draw()
}

// ---------- 3. EXAM ARENA 3-MODE CARTRIDGE DECK ----------
function mountArenaDeck() {
  if (document.getElementById('tsArenaDeck')) return
  const main = document.querySelector('main')
  if (!main) return

  const MODES = [
    {
      id: 'survival',
      tag: '3 MẠNG',
      title: 'Tốc Chiến 3-Mạng',
      desc: 'Trả lời nhanh 3 câu chốt. Sai một câu mất một tim, giữ chuỗi đúng để bứt điểm.',
      hearts: 3,
      questions: [
        { q: 'Công thức tính động lượng của vật khối lượng m chuyển động vận tốc v?', opts: ['p = m · v', 'p = ½ m · v²', 'p = m / v', 'p = F · s'], ans: 0 },
        { q: 'Đơn vị chuẩn của công suất trong hệ SI là gì?', opts: ['Joule (J)', 'Watt (W)', 'Newton (N)', 'Pascal (Pa)'], ans: 1 },
        { q: 'Một mol khí ở điều kiện chuẩn (25°C, 1 bar) có thể tích gần bằng?', opts: ['22,4 L', '24,79 L', '11,2 L', '2,48 L'], ans: 1 },
      ],
    },
    {
      id: 'treasure',
      tag: 'KHO BÁU',
      title: 'Kho Báu Tri Thức',
      desc: 'Mỗi câu đúng mở thưởng +50 điểm tốc độ và nhân thưởng khi giữ nhịp chính xác.',
      hearts: 0,
      questions: [
        { q: 'Giá trị của sin(30°) + cos(60°) bằng bao nhiêu?', opts: ['0,5', '1', '√3 / 2', '2'], ans: 1 },
        { q: 'Sóng ngang truyền được trong môi trường nào sau đây?', opts: ['Chỉ chất khí', 'Chỉ chất lỏng', 'Chất rắn & bề mặt lỏng', 'Chân không'], ans: 2 },
        { q: 'Cho dung dịch HCl có [H⁺] = 0,01 M. Giá trị pH là?', opts: ['1', '2', '12', '7'], ans: 1 },
      ],
    },
    {
      id: 'thpt',
      tag: 'THPT',
      title: 'Khởi động THPT',
      desc: 'Ba câu tổng hợp Toán – Lý – Hóa sát nhịp đề thi tốt nghiệp để làm nóng tư duy.',
      hearts: 0,
      questions: [
        { q: 'Đạo hàm của hàm số f(x) = x³ − 3x là?', opts: ['3x² − 3', '3x² + 3', 'x² − 3', '3x − 3'], ans: 0 },
        { q: 'Trong dao động điều hòa, pha của gia tốc so với li độ là?', opts: ['Cùng pha', 'Vuông pha', 'Ngược pha', 'Lệch π/4'], ans: 2 },
        { q: 'Cấu hình phản ứng thuận nghịch đạt cân bằng khi?', opts: ['Phản ứng dừng hẳn', 'v thuận = v nghịch', 'Hết chất tham gia', 'Nhiệt độ bằng 0°C'], ans: 1 },
      ],
    },
  ]

  const wrap = document.createElement('section')
  wrap.id = 'tsArenaDeck'
  wrap.className = 'ts-pg-shell'
  wrap.setAttribute('aria-label', 'Chọn chế độ khởi động đấu trường')
  wrap.innerHTML = `
    <div class="ts-pg-core">
      <div class="ts-pg-head">
        <div class="ts-pg-brand">
          <img class="ts-pg-icon3d" src="/teenschools-preview/assets/academy/3d-icons/arena_trophy_3d.svg" alt="Cúp Đấu trường 3D" width="68" height="68">
          <div>
            <span class="ts-pg-kicker">Khởi động trước giờ thi</span>
            <h2 class="ts-pg-title">Chọn chế độ đấu nhanh</h2>
            <p class="ts-pg-sub">Làm nóng não với 3 câu hỏi nhanh trước khi bước vào bộ đề dài.</p>
          </div>
        </div>
      </div>
      <div class="ts-arena-deck">
        ${MODES.map(m => `
          <button type="button" class="ts-cart-btn" data-arena-mode="${m.id}">
            <span class="ts-cart-tag">${m.tag}</span>
            <strong>${m.title}</strong>
            <span>${m.desc}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `
  const container = main.querySelector('.max-w-7xl') || main
  container.prepend(wrap)

  const openBlitz = mode => {
    let idx = 0, score = 0, hearts = mode.hearts
    const bd = document.createElement('div')
    bd.className = 'ts-blitz-backdrop'
    bd.innerHTML = `
      <div class="ts-blitz-modal" role="dialog" aria-modal="true" aria-label="${mode.title}">
        <div class="ts-blitz-top">
          <span class="ts-cart-tag">${mode.title}</span>
          <div class="ts-blitz-stats">
            <span id="tsBlitzHearts">${hearts + ' tim'}</span>
            <span id="tsBlitzScore">0 điểm</span>
            <button type="button" class="ts-pg-btn" id="tsBlitzClose" style="height:32px;padding:0 10px;">Đóng</button>
          </div>
        </div>
        <p class="ts-blitz-q" id="tsBlitzQ"></p>
        <div class="ts-blitz-opts" id="tsBlitzOpts"></div>
        <div class="ts-blitz-foot">
          <span id="tsBlitzFb">Chọn nhanh đáp án đúng nhất.</span>
          <button type="button" class="ts-pg-btn is-primary" id="tsBlitzNext" hidden>Câu tiếp →</button>
        </div>
      </div>
    `
    document.body.appendChild(bd)

    const qEl = bd.querySelector('#tsBlitzQ')
    const optsEl = bd.querySelector('#tsBlitzOpts')
    const fbEl = bd.querySelector('#tsBlitzFb')
    const nextBtn = bd.querySelector('#tsBlitzNext')
    const scoreEl = bd.querySelector('#tsBlitzScore')
    const heartEl = bd.querySelector('#tsBlitzHearts')

    const close = () => bd.remove()
    bd.querySelector('#tsBlitzClose').addEventListener('click', close)
    bd.addEventListener('click', e => { if (e.target === bd) close() })

    const renderQ = () => {
      const item = mode.questions[idx]
      qEl.textContent = `Câu ${idx + 1}/${mode.questions.length}: ${item.q}`
      nextBtn.hidden = true
      fbEl.textContent = 'Chọn nhanh đáp án đúng nhất.'
      optsEl.innerHTML = item.opts.map((o, i) => `<button type="button" class="ts-blitz-opt" data-bopt="${i}">${o}</button>`).join('')
      optsEl.querySelectorAll('[data-bopt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pick = Number(btn.dataset.bopt)
          optsEl.querySelectorAll('[data-bopt]').forEach(b => { b.disabled = true })
          if (pick === item.ans) {
            btn.classList.add('is-ok')
            score += mode.id === 'treasure' ? 50 : 10
            scoreEl.textContent = `${score} điểm`
            fbEl.textContent = 'Chính xác! Rất nhạy bén.'
          } else {
            btn.classList.add('is-err')
            optsEl.querySelector(`[data-bopt="${item.ans}"]`)?.classList.add('is-ok')
            if (hearts > 0) {
              hearts--
              heartEl.textContent = hearts + ' tim'
            }
            fbEl.textContent = 'Chưa chính xác — xem ô xanh nhé.'
          }
          nextBtn.textContent = idx < mode.questions.length - 1 && (!mode.hearts || hearts > 0) ? 'Câu tiếp →' : 'Xong'
          nextBtn.hidden = false
        })
      })
    }

    nextBtn.addEventListener('click', () => {
      if (idx < mode.questions.length - 1 && (!mode.hearts || hearts > 0)) {
        idx++
        renderQ()
      } else {
        close()
      }
    })
    renderQ()
  }

  wrap.querySelectorAll('[data-arena-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = MODES.find(x => x.id === btn.dataset.arenaMode)
      if (m) openBlitz(m)
    })
  })
}

// ---------- 4. COURSE DETAIL 3D MINIATURE SHOWCASE ----------
export function mountWorldPlaygrounds() {
  if (document.documentElement.dataset.world !== 'detail') return
  const hero = document.querySelector('main section.ts-card')
  const heading = hero?.querySelector('h1')
  const summary = hero?.querySelector('p')
  const [start, enroll] = hero?.querySelectorAll('a') || []
  const outline = document.querySelector('#stage-4')
  if (!heading || !summary || !start || !enroll || !outline) return

  const [model, subject] = /Python|Scratch/i.test(heading.textContent)
    ? ['code_cube', 'Lập trình']
    : /Toán/i.test(heading.textContent) ? ['math_prism', 'Toán học']
    : ['phys_atom', /KHTN/.test(heading.textContent) ? 'Khoa học tự nhiên' : 'Vật lý']
  const exhibit = document.createElement('figure')
  exhibit.className = 'ts-detail-showcase'
  exhibit.innerHTML = `<div><img src="/teenschools-preview/assets/academy/3d-icons/${model}_3d.svg" alt="" width="224" height="224">
    <figcaption>${subject}</figcaption></div>`

  // The Math 10 snapshot lists no free trial. Count its actual chapters instead.
  const stats = summary.nextElementSibling
  stats.className = 'detail-stats'
  if (stats.children.length === 2) {
    const chapters = document.createElement('span')
    chapters.textContent = outline.querySelectorAll('h3').length + ' chương'
    stats.prepend(chapters)
  }
  for (const stat of stats.children) {
    const value = stat.textContent.match(/\d+(?:,\d+đ)?/)?.[0]
    if (!value) continue
    const number = document.createElement('strong')
    number.textContent = value
    const label = stat.textContent.replace(value, '').trim()
    stat.className = ''
    stat.replaceChildren(number, label.includes('TeenCoin') ? 'Mốc tích TeenCoin' : label)
  }

  const copy = document.createElement('div')
  copy.className = 'detail-copy'
  start.className = 'ts-btn ts-btn--primary'
  start.lastElementChild.textContent = 'Vào học'
  enroll.className = 'ts-btn'
  enroll.textContent = 'Đăng ký'
  const caption = document.createElement('div')
  caption.className = 'detail-caption'
  const title = outline.querySelector('h2')
  title.before(caption)
  caption.append(title, enroll)
  copy.append(heading, summary, stats, start)
  hero.className = 'detail-hero'
  hero.replaceChildren(copy, exhibit)
  for (const marker of outline.querySelectorAll('.divide-y .w-6')) {
    if (!marker.textContent.trim()) {
      marker.innerHTML = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'
    }
  }
}
