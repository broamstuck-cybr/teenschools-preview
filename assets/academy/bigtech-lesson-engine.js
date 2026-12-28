// TeenSchools 2027 — BigTech Learning Engine
// Duolingo Mastery Queue + Brilliant Live Micro-Labs + Blooket Combo/SFX
// Zero dependencies, strictly --os-* tokens, zero raw OS emojis.

let _audioCtx = null

function getAudioCtx() {
  if (_audioCtx) return _audioCtx
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (Ctx) _audioCtx = new Ctx()
  } catch {}
  return _audioCtx
}

function playTone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0) {
  const ctx = getAudioCtx()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    osc.connect(g)
    g.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + dur + 0.02)
  } catch {}
}

const SOUND_KEY = 'ts:duo-sound'
const GLOBAL_XP_KEY = 'ts:global-xp'
const XP_EVENTS_KEY = 'ts:xp-events'
const STREAK_KEY = 'ts:streak'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function getGlobalXp() {
  try { return Math.max(0, Number(localStorage.getItem(GLOBAL_XP_KEY)) || 0) } catch { return 0 }
}

export function recordStudyActivity() {
  try {
    const today = todayIso()
    const raw = JSON.parse(localStorage.getItem(STREAK_KEY) || 'null')
    if (!raw || !raw.last) {
      localStorage.setItem(STREAK_KEY, JSON.stringify({ count: 1, last: today }))
      return 1
    }
    if (raw.last === today) return Math.max(1, Number(raw.count) || 1)
    const diffDays = Math.round((Date.parse(today) - Date.parse(raw.last)) / 86400000)
    const next = diffDays === 1 ? (Number(raw.count) || 1) + 1 : 1
    localStorage.setItem(STREAK_KEY, JSON.stringify({ count: next, last: today }))
    return next
  } catch { return 0 }
}

export function getStudyStreak() {
  try {
    const raw = JSON.parse(localStorage.getItem(STREAK_KEY) || 'null')
    if (!raw || !raw.last) return 0
    const diffDays = Math.round((Date.parse(todayIso()) - Date.parse(raw.last)) / 86400000)
    return diffDays <= 1 ? Math.max(0, Number(raw.count) || 0) : 0
  } catch { return 0 }
}

export function addGlobalXp(amount, eventId = '') {
  const pts = Math.max(0, Math.round(Number(amount) || 0))
  if (!pts) return getGlobalXp()
  try {
    if (eventId) {
      const seen = new Set(JSON.parse(localStorage.getItem(XP_EVENTS_KEY) || '[]'))
      if (seen.has(eventId)) return getGlobalXp()
      seen.add(eventId)
      localStorage.setItem(XP_EVENTS_KEY, JSON.stringify([...seen].slice(-400)))
    }
    const next = getGlobalXp() + pts
    localStorage.setItem(GLOBAL_XP_KEY, String(next))
    recordStudyActivity()
    return next
  } catch { return getGlobalXp() }
}

export function playSfx(kind = 'tap') {
  try {
    if (localStorage.getItem(SOUND_KEY) === 'off') return
  } catch {}
  if (kind === 'correct') {
    playTone(523.25, 0.12, 'triangle', 0.09, 0)
    playTone(659.25, 0.18, 'triangle', 0.09, 0.07)
  } else if (kind === 'combo') {
    playTone(587.33, 0.1, 'triangle', 0.09, 0)
    playTone(739.99, 0.1, 'triangle', 0.09, 0.06)
    playTone(880.0, 0.22, 'triangle', 0.1, 0.12)
  } else if (kind === 'wrong') {
    playTone(240, 0.14, 'sawtooth', 0.045, 0)
    playTone(190, 0.2, 'sawtooth', 0.04, 0.09)
  } else if (kind === 'complete') {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.22, 'triangle', 0.09, i * 0.08))
  } else {
    playTone(440, 0.05, 'sine', 0.04, 0)
  }
}

export function getComboMultiplier(streak) {
  if (streak >= 6) return 4
  if (streak >= 4) return 3
  if (streak >= 2) return 2
  return 1
}

// Duolingo-style Mastery Queue with Hearts + Wrong-Answer Re-Queue + Blooket Combo
export function createMasterySession(questions, opts = {}) {
  const maxHearts = opts.hearts ?? 5
  const baseXp = opts.baseXp ?? 15
  const queue = questions.map((q, idx) => ({ ...q, _origIdx: idx, _isRetry: false }))
  const totalOriginal = Math.max(1, questions.length)
  const firstAttemptResult = new Map()

  let hearts = maxHearts
  let streak = 0
  let xp = 0
  let comboBonus = 0
  let mastered = 0
  let answeredCurrent = false

  function current() {
    return queue[0] || null
  }

  function answer(selectedIdx) {
    const cur = current()
    if (!cur || answeredCurrent) return null
    answeredCurrent = true
    const ok = selectedIdx === cur.a
    if (!firstAttemptResult.has(cur._origIdx)) {
      firstAttemptResult.set(cur._origIdx, ok)
    }

    let retryQueued = false
    let xpGained = 0
    if (ok) {
      streak++
      const mult = getComboMultiplier(streak)
      const bonus = cur._isRetry ? 0 : (mult - 1) * 5
      xpGained = (cur._isRetry ? Math.round(baseXp * 0.6) : baseXp) + bonus
      xp += xpGained
      comboBonus += bonus
      mastered++
      playSfx(mult >= 2 ? 'combo' : 'correct')
    } else {
      // Astra recommendation: step streak down gently instead of brutal wipe, deduplicate queued retries
      streak = Math.max(0, streak - 1)
      hearts = Math.max(0, hearts - 1)
      const alreadyQueued = queue.slice(1).some(item => item._origIdx === cur._origIdx)
      if (!alreadyQueued) {
        const insertAt = Math.min(queue.length, 3)
        queue.splice(insertAt, 0, { ...cur, _isRetry: true })
        retryQueued = true
      }
      playSfx('wrong')
    }

    return {
      ok,
      explanation: cur.e || '',
      retryQueued,
      xpGained,
      streak,
      combo: getComboMultiplier(streak),
      hearts,
      progressPct: Math.min(100, Math.round((mastered / totalOriginal) * 100)),
    }
  }

  function advance() {
    if (queue.length > 0) queue.shift()
    answeredCurrent = false
    return current()
  }

  function recoverHeart() {
    if (hearts < maxHearts) {
      hearts++
      playSfx('tap')
    }
    return hearts
  }

  function summary() {
    let firstTryCorrect = 0
    firstAttemptResult.forEach(v => { if (v) firstTryCorrect++ })
    const accuracy = Math.round((firstTryCorrect / totalOriginal) * 100)
    return { xp, comboBonus, accuracy, totalOriginal, firstTryCorrect, hearts }
  }

  return {
    current,
    answer,
    advance,
    recoverHeart,
    summary,
    get hearts() { return hearts },
    get maxHearts() { return maxHearts },
    get streak() { return streak },
    get combo() { return getComboMultiplier(streak) },
    get xp() { return xp },
    get mastered() { return mastered },
    get totalOriginal() { return totalOriginal },
    get remaining() { return queue.length },
  }
}

export function spawnCelebrationConfetti(host) {
  if (!host) return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const old = host.querySelector('.bt-confetti-layer')
  if (old) old.remove()
  const layer = document.createElement('div')
  layer.className = 'bt-confetti-layer'
  const palette = ['#f59e0b', '#10b981', '#38bdf8', '#fb7185', '#a78bfa']
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('i')
    p.className = 'bt-confetti'
    p.style.left = `${4 + (i * 92) / 27}%`
    p.style.background = palette[i % palette.length]
    p.style.animationDelay = `${(i % 7) * 0.08}s`
    p.style.animationDuration = `${1.4 + (i % 5) * 0.18}s`
    layer.appendChild(p)
  }
  host.appendChild(layer)
  setTimeout(() => layer.remove(), 2600)
}

function getThemeColors(el) {
  const cs = getComputedStyle(el)
  return {
    accent: cs.getPropertyValue('--os-accent').trim() || '#ff6b4a',
    ink: cs.getPropertyValue('--os-ink').trim() || '#f8fafc',
    muted: cs.getPropertyValue('--os-muted').trim() || '#94a3b8',
    border: cs.getPropertyValue('--os-border-strong').trim() || 'rgba(148,163,184,0.28)',
  }
}

// Brilliant-style Live Physics 11 Harmonic Oscillator (Circular Motion <-> Sine Wave)
export function mountHarmonicLab(container) {
  if (!container) return
  let A = 5
  let omega = 2
  let t = 0
  let playing = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const PLAY_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
  const PAUSE_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'

  container.innerHTML = `
    <div class="bt-lab">
      <div class="bt-lab-head">
        <span class="bt-lab-tag">Mô phỏng tương tác · x = A·cos(ωt)</span>
        <span class="bt-lab-readout" data-hl-readout>x = 5,0 cm · T = 3,14 s</span>
      </div>
      <canvas class="bt-lab-canvas" width="680" height="220" aria-label="Mô phỏng chuyển động tròn đều chiếu thành đồ thị dao động điều hòa"></canvas>
      <div class="bt-lab-controls">
        <label class="bt-slider-wrap">
          <span>Biên độ A: <strong data-hl-a>5 cm</strong></span>
          <input class="bt-slider" type="range" min="2" max="8" step="1" value="5" data-in-a>
        </label>
        <label class="bt-slider-wrap">
          <span>Tần số góc ω: <strong data-hl-w>2,0 rad/s</strong></span>
          <input class="bt-slider" type="range" min="1" max="4" step="0.5" value="2" data-in-w>
        </label>
        <button type="button" class="bt-ctrl-btn is-active" data-hl-toggle aria-label="Chạy hoặc tạm dừng mô phỏng">${playing ? PAUSE_SVG : PLAY_SVG}<span>${playing ? 'Dừng' : 'Chạy'}</span></button>
      </div>
    </div>
  `
  const canvas = container.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const readout = container.querySelector('[data-hl-readout]')
  const aOut = container.querySelector('[data-hl-a]')
  const wOut = container.querySelector('[data-hl-w]')
  const tog = container.querySelector('[data-hl-toggle]')

  const draw = () => {
    const { accent, ink, muted, border } = getThemeColors(container)
    const W = canvas.width, H = canvas.height
    ctx.clearRect(0, 0, W, H)

    const cx = 132, cy = H / 2, pxPerCm = 9.2
    const R = A * pxPerCm
    const theta = omega * t
    const mx = cx + R * Math.cos(theta)
    const my = cy - R * Math.sin(theta)
    const xVal = A * Math.cos(theta)
    const T = (2 * Math.PI) / omega

    // Axes & circle
    ctx.strokeStyle = border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(cx - 88, cy); ctx.lineTo(cx + 92, cy)
    ctx.moveTo(cx, cy - 86); ctx.lineTo(cx, cy + 86)
    ctx.stroke()

    ctx.strokeStyle = muted
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.stroke()

    // Radius + projection to horizontal axis
    ctx.strokeStyle = accent
    ctx.lineWidth = 2.6
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my); ctx.stroke()

    ctx.setLineDash([4, 4])
    ctx.strokeStyle = muted
    ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, cy); ctx.stroke()
    ctx.setLineDash([])

    // Orbit dot M & projection x
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = accent
    ctx.beginPath(); ctx.arc(mx, cy, 5, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = ink
    ctx.font = '700 12px Inter, sans-serif'
    ctx.fillText('R = A', cx - 6, cy - R - 10 < 16 ? 16 : cy - R - 8)
    ctx.fillStyle = muted
    ctx.font = '600 11px Inter, sans-serif'
    ctx.fillText('Tròn đều', cx - 24, H - 10)

    // Right: live scrolling cosine wave x(t)
    const gx = 266, gw = 386
    ctx.strokeStyle = border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(gx, cy); ctx.lineTo(gx + gw, cy)
    ctx.moveTo(gx, 22); ctx.lineTo(gx, H - 22)
    ctx.stroke()

    ctx.strokeStyle = accent
    ctx.lineWidth = 2.8
    ctx.beginPath()
    for (let i = 0; i <= gw; i += 2) {
      const sampleT = t - (i / gw) * 4.5
      const y = cy - A * Math.cos(omega * sampleT) * pxPerCm
      if (i === 0) ctx.moveTo(gx + i, y)
      else ctx.lineTo(gx + i, y)
    }
    ctx.stroke()

    // Live vertical marker synced to x(t)
    const liveY = cy - xVal * pxPerCm
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.3
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(gx, liveY); ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = accent
    ctx.beginPath(); ctx.arc(gx, liveY, 5.5, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = ink
    ctx.font = '700 12px Inter, sans-serif'
    ctx.fillText(`x(t) = ${A}·cos(${omega.toFixed(1).replace('.', ',')}t)`, gx + 10, 26)
    ctx.fillStyle = muted
    ctx.font = '600 11px Inter, sans-serif'
    ctx.fillText('Đồ thị hình sin theo thời gian', gx + 115, H - 10)

    readout.textContent = `x = ${xVal.toFixed(1).replace('.', ',')} cm · T = ${T.toFixed(2).replace('.', ',')} s`
  }

  let raf = 0
  let last = performance.now()
  const loop = now => {
    if (!container.isConnected) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (playing && container.getClientRects().length) {
      t += dt
      draw()
    }
    raf = requestAnimationFrame(loop)
  }

  container.querySelector('[data-in-a]').addEventListener('input', e => {
    A = Number(e.target.value)
    aOut.textContent = `${A} cm`
    draw()
  })
  container.querySelector('[data-in-w]').addEventListener('input', e => {
    omega = Number(e.target.value)
    wOut.textContent = `${omega.toFixed(1).replace('.', ',')} rad/s`
    draw()
  })
  tog.addEventListener('click', () => {
    playing = !playing
    playSfx('tap')
    tog.innerHTML = `${playing ? PAUSE_SVG : PLAY_SVG}<span>${playing ? 'Dừng' : 'Chạy'}</span>`
  })
  draw()
  raf = requestAnimationFrame(loop)
  return () => cancelAnimationFrame(raf)
}

// Match the 27-lesson math catalogue. No simulation for unrelated topics.
export function mountMathLab(container, lessonId) {
  if (!container) return
  const id = Number(lessonId)

  // Preserve keyboard focus and pointer capture while a slider is dragged.
  function updateLab(html) {
    const controls = container.querySelectorAll('input[type="range"]')
    if (!controls.length) {
      container.innerHTML = html
      return
    }
    const fresh = document.createElement('div')
    fresh.innerHTML = html
    for (const selector of ['.bt-lab-head', 'svg', '.bt-slider-wrap strong']) {
      const next = fresh.querySelectorAll(selector)
      container.querySelectorAll(selector).forEach((el, i) => el.replaceWith(next[i]))
    }
    controls.forEach((el, i) => { el.value = fresh.querySelectorAll('input')[i].value })
  }
  if (id === 1) {
    let P = true, Q = true
    const render = () => {
      const pq = !P || Q
      const qp = !Q || P
      const iff = P === Q
      container.innerHTML = `
        <div class="bt-lab">
          <div class="bt-lab-head">
            <span class="bt-lab-tag">Thử nghiệm logic mệnh đề</span>
            <span class="bt-lab-readout">${pq ? 'P ⇒ Q ĐÚNG' : 'P ⇒ Q SAI (duy nhất P đúng, Q sai)'}</span>
          </div>
          <div class="bt-lab-controls">
            <button type="button" class="bt-ctrl-btn ${P ? 'is-ok' : 'is-err'}" data-tp="P">P: ${P ? 'Đúng' : 'Sai'}</button>
            <button type="button" class="bt-ctrl-btn ${Q ? 'is-ok' : 'is-err'}" data-tp="Q">Q: ${Q ? 'Đúng' : 'Sai'}</button>
          </div>
          <div class="bt-truth-grid">
            <div class="bt-truth-cell ${pq ? '' : 'is-false'}"><span>P ⇒ Q</span><b>${pq ? 'ĐÚNG' : 'SAI'}</b></div>
            <div class="bt-truth-cell ${qp ? '' : 'is-false'}"><span>Q ⇒ P</span><b>${qp ? 'ĐÚNG' : 'SAI'}</b></div>
            <div class="bt-truth-cell ${iff ? '' : 'is-false'}"><span>P ⇔ Q</span><b>${iff ? 'ĐÚNG' : 'SAI'}</b></div>
          </div>
        </div>`
      container.querySelector('[data-tp="P"]').onclick = () => { P = !P; playSfx('tap'); render() }
      container.querySelector('[data-tp="Q"]').onclick = () => { Q = !Q; playSfx('tap'); render() }
    }
    render()
    return
  }

  if (id === 2) {
    let mode = 'cap'
    const mapX = v => 40 + ((v + 4) / 12) * 520
    const render = () => {
      const cfg = {
        cap: { lbl: 'A ∩ B = (1; 4)', x1: 1, x2: 4, c1: 'open', c2: 'open' },
        cup: { lbl: 'A ∪ B = [−2; 6]', x1: -2, x2: 6, c1: 'closed', c2: 'closed' },
        diff: { lbl: 'A \\ B = [−2; 1]', x1: -2, x2: 1, c1: 'closed', c2: 'closed' },
      }[mode]
      const { accent, ink, muted } = getThemeColors(container)
      container.innerHTML = `
        <div class="bt-lab">
          <div class="bt-lab-head">
            <span class="bt-lab-tag">Trục số tương tác · A=[−2;4), B=(1;6]</span>
            <span class="bt-lab-readout">${cfg.lbl}</span>
          </div>
          <svg viewBox="0 0 600 110" width="100%" height="auto">
            <line x1="28" y1="74" x2="572" y2="74" stroke="${muted}" stroke-width="1.6"/>
            ${[-2, 1, 4, 6].map(v => `<line x1="${mapX(v)}" y1="68" x2="${mapX(v)}" y2="80" stroke="${muted}"/><text x="${mapX(v)}" y="96" text-anchor="middle" font-size="11.5" font-weight="700" fill="${ink}">${v}</text>`).join('')}
            <line x1="${mapX(-2)}" y1="30" x2="${mapX(4)}" y2="30" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
            <text x="${mapX(-2) - 18}" y="34" font-size="11" font-weight="700" fill="#38bdf8">A</text>
            <line x1="${mapX(1)}" y1="48" x2="${mapX(6)}" y2="48" stroke="#a78bfa" stroke-width="5" stroke-linecap="round"/>
            <text x="${mapX(6) + 12}" y="52" font-size="11" font-weight="700" fill="#a78bfa">B</text>
            <line x1="${mapX(cfg.x1)}" y1="74" x2="${mapX(cfg.x2)}" y2="74" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>
            <circle cx="${mapX(cfg.x1)}" cy="74" r="6" fill="${cfg.c1 === 'closed' ? accent : 'var(--os-surface)'}" stroke="${accent}" stroke-width="2.5"/>
            <circle cx="${mapX(cfg.x2)}" cy="74" r="6" fill="${cfg.c2 === 'closed' ? accent : 'var(--os-surface)'}" stroke="${accent}" stroke-width="2.5"/>
          </svg>
          <div class="bt-lab-controls">
            <button type="button" class="bt-ctrl-btn ${mode === 'cap' ? 'is-active' : ''}" data-m="cap">A ∩ B</button>
            <button type="button" class="bt-ctrl-btn ${mode === 'cup' ? 'is-active' : ''}" data-m="cup">A ∪ B</button>
            <button type="button" class="bt-ctrl-btn ${mode === 'diff' ? 'is-active' : ''}" data-m="diff">A \\ B</button>
          </div>
        </div>`
      container.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; playSfx('tap'); render() })
    }
    render()
    return
  }

  if (id === 3 || id === 4) {
    let picked = { x: 0, y: 0 }
    const pts = [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 2, y: 3 },
      { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 4 }, { x: 3, y: 1 },
    ]
    const render = () => {
      const ok = id === 3 ? (picked.x + picked.y < 2) : true
      const F = 2 * picked.x + 3 * picked.y
      const readout = id === 3
        ? `(${picked.x}; ${picked.y}) → ${picked.x + picked.y} ${ok ? '< 2 (Đúng)' : '≥ 2 (Loại)'}`
        : `F(${picked.x}; ${picked.y}) = 2·${picked.x} + 3·${picked.y} = ${F}`
      container.innerHTML = `
        <div class="bt-lab">
          <div class="bt-lab-head">
            <span class="bt-lab-tag">${id === 3 ? 'Kiểm tra miền nghiệm x + y < 2' : 'Tìm giá trị lớn nhất của F = 2x + 3y trong các điểm dưới đây'}</span>
            <span class="bt-lab-readout">${readout}</span>
          </div>
          <div class="bt-coord-grid">
            ${pts.map((p, i) => {
              const isIn = id === 3 ? (p.x + p.y < 2) : (p.x === 2 && p.y === 3)
              const isPk = p.x === picked.x && p.y === picked.y
              return `<button type="button" class="bt-coord-cell ${isIn ? 'is-in' : ''} ${isPk ? 'is-picked' : ''}" data-pi="${i}">(${p.x};${p.y})</button>`
            }).join('')}
          </div>
        </div>`
      container.querySelectorAll('[data-pi]').forEach(b => b.onclick = () => {
        picked = pts[Number(b.dataset.pi)]
        playSfx('tap')
        render()
      })
    }
    render()
    return
  }

  if (id === 6) {
    let ang = 60
    const bSide = 5, cSide = 8
    let initialized = false
    const render = () => {
      const rad = (ang * Math.PI) / 180
      const aSide = Math.sqrt(bSide * bSide + cSide * cSide - 2 * bSide * cSide * Math.cos(rad))
      const p = (aSide + bSide + cSide) / 2
      const S = Math.sqrt(Math.max(0, p * (p - aSide) * (p - bSide) * (p - cSide)))
      updateLab(`
        <div class="bt-lab">
          <div class="bt-lab-head">
            <span class="bt-lab-tag">Tam giác b = 5, c = 8 · Đổi góc A</span>
            <span class="bt-lab-readout">a = ${aSide.toFixed(2).replace('.', ',')} · S = ${S.toFixed(2).replace('.', ',')}</span>
          </div>
          <div class="bt-lab-controls">
            <label class="bt-slider-wrap">
              <span>Góc A: <strong>${ang}°</strong></span>
              <input class="bt-slider" type="range" min="30" max="120" step="5" value="${ang}" data-ang>
            </label>
          </div>
        </div>`)
      if (initialized) return
      initialized = true
      container.querySelector('[data-ang]').addEventListener('input', e => {
        ang = Number(e.target.value)
        render()
      })
    }
    render()
    return
  }

  if (id === 11) {
    let ux = 3, vx = 4, vy = -2
    const uy = 2
    let initialized = false
    const render = () => {
      const dot = ux * vx + uy * vy
      const lu = Math.hypot(ux, uy)
      const lv = Math.hypot(vx, vy)
      const cosT = Math.max(-1, Math.min(1, dot / Math.max(0.001, lu * lv)))
      const deg = (Math.acos(cosT) * 180) / Math.PI
      const status = !lv ? 'Vectơ không' : Math.abs(dot) < 1e-6 ? 'Vuông góc' : (dot > 0 ? 'Góc nhọn' : 'Góc tù')
      updateLab(`
        <div class="bt-lab">
          <div class="bt-lab-head">
            <span class="bt-lab-tag">Tích vô hướng · u(${ux}; ${uy}) · v(${vx}; ${vy})</span>
            <span class="bt-lab-readout">u·v = ${dot} · θ = ${lv ? deg.toFixed(0) + '°' : 'không xác định'} (${status})</span>
          </div>
          <div class="bt-lab-controls">
            <label class="bt-slider-wrap"><span>Hoành độ x của v: <strong>${vx}</strong></span><input class="bt-slider" type="range" min="-5" max="5" step="1" value="${vx}" data-vx></label>
            <label class="bt-slider-wrap"><span>Tung độ y của v: <strong>${vy}</strong></span><input class="bt-slider" type="range" min="-5" max="5" step="1" value="${vy}" data-vy></label>
          </div>
        </div>`)
      if (initialized) return
      initialized = true
      container.querySelector('[data-vx]').addEventListener('input', e => { vx = Number(e.target.value); render() })
      container.querySelector('[data-vy]').addEventListener('input', e => { vy = Number(e.target.value); render() })
    }
    render()
    return
  }

  if (id === 16 || id === 17) {
    let a = 1, b = -4, c = 3
    let initialized = false
    const render = () => {
      const d = b * b - 4 * a * c
      const vx = -b / (2 * a)
      const vy = -d / (4 * a)
      const sx = x => 260 + x * 34
      const sy = y => 80 - y * 7
      const pts = []
      for (let x = -6; x <= 6; x += 0.25) {
        const y = a * x * x + b * x + c
        pts.push(`${sx(x).toFixed(1)},${sy(y).toFixed(1)}`)
      }
      const { accent, ink, muted } = getThemeColors(container)
      const aStr = a === 1 ? '' : (a === -1 ? '−' : String(a))
      const bStr = b === 0 ? '' : ` ${b > 0 ? '+' : '−'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`
      const cStr = c === 0 ? '' : ` ${c > 0 ? '+' : '−'} ${Math.abs(c)}`
      updateLab(`
        <div class="bt-lab">
          <div class="bt-lab-head">
            <span class="bt-lab-tag">Parabol y = ${aStr}x²${bStr}${cStr}</span>
            <span class="bt-lab-readout">I(${vx.toFixed(1).replace('.', ',')}; ${vy.toFixed(1).replace('.', ',')}) · Δ = ${d}</span>
          </div>
          <svg viewBox="0 0 520 156" width="100%" height="auto">
            <line x1="20" y1="80" x2="500" y2="80" stroke="${muted}" stroke-width="1.2"/>
            <line x1="260" y1="10" x2="260" y2="148" stroke="${muted}" stroke-width="1.2"/>
            <polyline fill="none" stroke="${accent}" stroke-width="2.8" points="${pts.join(' ')}"/>
            <circle cx="${sx(vx)}" cy="${sy(vy)}" r="5.5" fill="#fbbf24" stroke="${ink}" stroke-width="1.5"/>
          </svg>
          <div class="bt-lab-controls">
            <label class="bt-slider-wrap"><span>Hệ số a: <strong>${a}</strong></span><input class="bt-slider" type="range" min="-2" max="2" step="1" value="${a}" data-pa></label>
            <label class="bt-slider-wrap"><span>Hệ số b: <strong>${b}</strong></span><input class="bt-slider" type="range" min="-4" max="4" step="1" value="${b}" data-pb></label>
            <label class="bt-slider-wrap"><span>Hệ số c: <strong>${c}</strong></span><input class="bt-slider" type="range" min="-4" max="4" step="1" value="${c}" data-pc></label>
          </div>
        </div>`)
      if (initialized) return
      initialized = true
      container.querySelector('[data-pa]').addEventListener('input', e => { const nv = Number(e.target.value); a = nv === 0 ? -Math.sign(a) : nv; render() })
      container.querySelector('[data-pb]').addEventListener('input', e => { b = Number(e.target.value); render() })
      container.querySelector('[data-pc]').addEventListener('input', e => { c = Number(e.target.value); render() })
    }
    render()
    return
  }

  if (id !== 13 && id !== 14) return
  const data = [4, 6, 6, 8, 10]
  const render = () => {
    const sorted = [...data].sort((x, y) => x - y)
    const mean = data.reduce((s, v) => s + v, 0) / data.length
    const med = sorted[Math.floor(sorted.length / 2)]
    const range = sorted[sorted.length - 1] - sorted[0]
    container.innerHTML = `
      <div class="bt-lab">
        <div class="bt-lab-head">
          <span class="bt-lab-tag">Điều chỉnh mẫu số liệu trực tiếp</span>
          <span class="bt-lab-readout">x̄ = ${mean.toFixed(1).replace('.', ',')} · Me = ${med} · R = ${range}</span>
        </div>
        <div class="bt-bars">
          ${data.map((v, i) => `
            <div class="bt-bar-col">
              <span class="bt-bar-val">${v}</span>
              <div class="bt-bar-fill" style="transform:scaleY(${Math.max(0.08, v / 12).toFixed(3)})"></div>
            </div>`).join('')}
        </div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;justify-items:center;">
          ${data.map((v, i) => `<div class="bt-bar-btns"><button type="button" aria-label="Giảm giá trị thứ ${i + 1}" data-d="${i}:-1">−</button><button type="button" aria-label="Tăng giá trị thứ ${i + 1}" data-d="${i}:1">+</button></div>`).join('')}
        </div>
      </div>`
    container.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const [idx, delta] = b.dataset.d.split(':').map(Number)
      data[idx] = Math.max(1, Math.min(12, data[idx] + delta))
      playSfx('tap')
      render()
    })
  }
  render()
}

// Keep the native quick check responsible for grading, explanation markup and MathJax.
// A selection stays tentative until the learner confirms it on the action bar.
export function focusQuickCheck(box, { next, review, allowReview, feedback, actions, bar, updateProgress }) {
  const questions = [...box.querySelectorAll('.tsqc-q')]
  const check = document.createElement('button')
  check.type = 'button'
  check.className = 'ts-zen-btn is-primary'
  check.id = 'tsZenCheck'
  let index = Math.max(0, questions.findIndex(q => !q.querySelector('.tsqc-o.ok')))
  let selected
  let confirming = false
  const draw = () => {
    const question = questions[index]
    questions.forEach(q => q.classList.toggle('ts-micro-hidden', q !== question))
    if (!allowReview) question.querySelector('.tsqc-l')?.remove()
    const answered = !!question.querySelector('.tsqc-o.ok')
    selected = question.querySelector('[aria-pressed="true"]')
    bar.classList.toggle('is-ok', answered && !question.querySelector('.tsqc-o.no'))
    bar.classList.toggle('is-wrong', !!question.querySelector('.tsqc-o.no'))
    check.disabled = !answered && !selected
    check.textContent = answered ? 'Tiếp tục' : 'Kiểm tra'
    feedback.textContent = answered
      ? question.querySelector('.tsqc-r strong').textContent
      : `Câu ${index + 1} / ${questions.length}`
    updateProgress((index + Number(answered)) / questions.length)
  }
  const choose = event => {
    if (confirming) return
    const link = event.target.closest('.tsqc-l')
    const choice = event.target.closest('.tsqc-o')
    if (!link && !choice) return
    event.stopImmediatePropagation()
    if (link) return review(Number(link.dataset.s))
    if (choice.disabled) return
    questions[index].querySelectorAll('.tsqc-o').forEach(o => {
      o.setAttribute('aria-pressed', String(o === choice))
    })
    draw()
  }
  check.addEventListener('click', () => {
    if (questions[index].querySelector('.tsqc-o.ok')) {
      if (index + 1 === questions.length) return next()
      index++
      questions[index].classList.add('ts-micro-enter')
      window.scrollTo(0, 0)
    } else if (selected) {
      confirming = true
      try { selected.click() } finally { confirming = false }
      playSfx(selected.classList.contains('ok') ? 'correct' : 'wrong')
      questions[index].querySelector('.tsqc-r')?.scrollIntoView({ block: 'nearest' })
    }
    draw()
  })
  box.addEventListener('click', choose, true)
  box.classList.add('bt-focused')
  actions.replaceChildren(check)
  draw()
  return () => {
    box.removeEventListener('click', choose, true)
    box.classList.remove('bt-focused')
    questions.forEach(q => q.classList.remove('ts-micro-hidden', 'ts-micro-enter'))
  }
}
