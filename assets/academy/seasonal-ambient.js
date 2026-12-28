// Lightweight, non-blocking ambient & interactive Vietnamese holiday touches.
// Strictly honors data-motion="off", data-lite="on", prefers-reduced-motion, hidden tabs,
// and stays off exam/3D lab viewports so focus and FPS remain untouched.

const DISMISS_PREFIX = 'ts:season:dismiss:'
const BLOCKED_PAGES = new Set(['take_exam', 'lab_vatly_3d'])

const TET_WISHES = [
  'Chúc em năm mới giữ vững nhịp học, hiểu sâu bản chất và bình tĩnh trong từng đề thi.',
  'Chúc một năm bền bỉ từng chương nhỏ, mỗi tuần đều tiến thêm một bước chắc chắn.',
  'Chúc đầu xuân minh mẫn, giải gọn bài khó và sớm chạm tới mục tiêu lớp học đã chọn.',
  'Chúc em luôn giữ tò mò với Toán, Lý, Hóa và tin học — học để hiểu, không chỉ để nhớ.',
]

const TEACHER_WISHES = [
  'Cảm ơn những người thầy đã kiên nhẫn giải lại một câu hỏi khó cho đến khi cả lớp thật sự hiểu.',
  'Tri ân 20/11: mỗi giờ học tử tế là một viên gạch bền vững cho hành trình trưởng thành.',
]

const HALLOWEEN_NOTES = [
  'Đêm Halloween: thử ôn lại một chương Lý hoặc Toán khó xem có “hết đáng sợ” không.',
]

const MINI_ICONS = {
  tet: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="4.5" y="2.5" width="15" height="19" rx="2.5" fill="#b91c1c"/>
    <path d="M4.5 7.5Q12 12 19.5 7.5" fill="#dc2626" stroke="#facc15" stroke-width="1.2"/>
    <circle cx="12" cy="10.2" r="2.2" fill="#facc15"/>
    <rect x="9.5" y="15.2" width="5" height="1.2" rx="0.6" fill="#fde68a" opacity="0.82"/>
  </svg>`,
  teachers: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#15803d" d="M12 20.5c-4.4 0-7.6-2-8.8-5.1 2.9.2 5.8 1.4 8.8 5.1Zm0 0c4.4 0 7.6-2 8.8-5.1-2.9.2-5.8 1.4-8.8 5.1Z"/>
    <path fill="#be185d" d="M12 19C6.8 16.6 4.8 11.4 7.2 6.6c2.1 1.3 3.7 4 4.8 12.4Zm0 0c5.2-2.4 7.2-7.6 4.8-12.4-2.1 1.3-3.7 4-4.8 12.4Z"/>
    <path fill="#f9a8d4" d="M12 18.6C8.2 14.4 8.3 7.6 12 3.2c3.7 4.4 3.8 11.2 0 15.4Z"/>
  </svg>`,
  halloween: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 6.8q-.7-2.8 2.2-4" fill="none" stroke="#65a30d" stroke-width="2" stroke-linecap="round"/>
    <path d="M12 6.2 4.8 9.2 3.5 16 8 20.5h8l4.5-4.5-1.3-6.8Z" fill="#c2410c"/>
    <path d="M12 6.2 9.4 9.6 10.2 20.5h3.6l.8-10.9Z" fill="#f59e0b" opacity="0.88"/>
    <path fill="#fde047" d="m8 12.5 2-2 .9 2.2Zm8 0-2-2-.9 2.2Z"/>
  </svg>`,
  close: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
    <path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,
  refresh: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
    <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 3.2v3.3h-3.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  moon: `<svg class="season-corner" viewBox="0 0 72 72" aria-hidden="true">
    <circle cx="38" cy="34" r="26" fill="#fde68a" opacity="0.16"/>
    <path d="M44 12a21 21 0 1 0 15 35.6A17 17 0 1 1 44 12Z" fill="#f5b82e"/>
    <path d="M51 15l1.3 3.7 3.7 1.3-3.7 1.3L51 25l-1.3-3.7-3.7-1.3 3.7-1.3Z" fill="#fef08a"/>
    <circle cx="24" cy="18" r="1.8" fill="#fef08a" opacity="0.75"/>
  </svg>`,
}

let mounted = false
let canvas = null
let ctx = null
let particles = []
let rafId = 0
let vw = 0
let vh = 0
let activeSeason = 'none'
let wishIdx = 0
let xmasPromise = null
let chipWrap = null
let chipAbort = null
let cornerNode = null
let confettiModPromise = null

const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)')

function isAmbientAllowed() {
  const root = document.documentElement
  if (document.hidden) return false
  if (root.dataset.motion === 'off' || root.dataset.lite === 'on') return false
  if (reducedQuery.matches) return false
  if (root.dataset.tsKind === 'lab') return false
  if (BLOCKED_PAGES.has(root.dataset.tsPage || '')) return false
  return true
}

function isDismissed(seasonId) {
  try {
    return sessionStorage.getItem(DISMISS_PREFIX + seasonId) === '1'
  } catch {
    return false
  }
}

function markDismissed(seasonId) {
  try {
    sessionStorage.setItem(DISMISS_PREFIX + seasonId, '1')
  } catch {}
}

function ensureCanvas() {
  if (canvas) return canvas
  canvas = document.createElement('canvas')
  canvas.id = 'tsSeasonCanvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  ctx = canvas.getContext('2d')
  resizeCanvas()
  return canvas
}

function resizeCanvas() {
  if (!canvas || !ctx) return
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  vw = window.innerWidth
  vh = window.innerHeight
  canvas.width = Math.round(vw * dpr)
  canvas.height = Math.round(vh * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function removeCanvas() {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  particles = []
  if (canvas) {
    canvas.remove()
    canvas = null
    ctx = null
  }
}

function seedParticles(season) {
  const list = []
  const w = Math.max(vw || window.innerWidth, 320)
  const h = Math.max(vh || window.innerHeight, 480)
  const isMobile = w <= 768

  if (season === 'tet') {
    const count = isMobile ? 9 : 14
    for (let i = 0; i < count; i++) {
      const isMai = i % 2 === 0
      list.push({
        type: 'petal',
        x: Math.random() * w,
        y: Math.random() * h,
        size: 4.5 + Math.random() * 4,
        vy: 0.38 + Math.random() * 0.42,
        sway: 0.4 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.018,
        alpha: 0.48 + Math.random() * 0.28,
        color: isMai ? '#f5b82e' : '#ef7c98',
        highlight: isMai ? '#fef08a' : '#ffd5e0',
      })
    }
  } else if (season === 'teachers') {
    const count = isMobile ? 7 : 10
    for (let i = 0; i < count; i++) {
      list.push({
        type: 'petal',
        x: Math.random() * w,
        y: Math.random() * h,
        size: 5 + Math.random() * 3.5,
        vy: 0.28 + Math.random() * 0.3,
        sway: 0.32 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.014,
        alpha: 0.38 + Math.random() * 0.24,
        color: i % 3 === 0 ? '#f472b6' : '#f9a8d4',
        highlight: '#fff1f2',
      })
    }
  } else if (season === 'midautumn') {
    const count = isMobile ? 6 : 10
    for (let i = 0; i < count; i++) {
      list.push({
        type: 'orb',
        x: Math.random() * w,
        y: Math.random() * h,
        size: 4 + Math.random() * 7,
        vy: -(0.14 + Math.random() * 0.22),
        sway: 0.24 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.22 + Math.random() * 0.26,
        color: i % 2 === 0 ? '#ffd166' : '#ff9f43',
      })
    }
  } else if (season === 'halloween') {
    const count = isMobile ? 6 : 10
    for (let i = 0; i < count; i++) {
      const nearLeft = i % 2 === 0
      list.push({
        type: 'ember',
        x: nearLeft ? Math.random() * (w * 0.22) : w * 0.78 + Math.random() * (w * 0.22),
        y: Math.random() * h,
        size: 2.2 + Math.random() * 2.8,
        vy: -(0.22 + Math.random() * 0.28),
        sway: 0.22 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.28,
        color: i % 2 === 0 ? '#f59e0b' : '#ea580c',
      })
    }
  }
  return list
}

function drawPetal(p) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.rot)
  ctx.globalAlpha = p.alpha
  ctx.fillStyle = p.color
  ctx.beginPath()
  ctx.moveTo(0, -p.size)
  ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.5, p.size * 0.7, p.size * 0.9, 0, p.size)
  ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.9, -p.size * 0.85, -p.size * 0.5, 0, -p.size)
  ctx.fill()
  ctx.fillStyle = p.highlight
  ctx.globalAlpha = p.alpha * 0.55
  ctx.beginPath()
  ctx.ellipse(0, -p.size * 0.2, p.size * 0.28, p.size * 0.45, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawOrb(p, t) {
  const pulse = 0.72 + Math.sin(t * 0.0016 + p.phase) * 0.28
  const r = p.size * (0.95 + pulse * 0.2)
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.1)
  g.addColorStop(0, p.color)
  g.addColorStop(0.42, p.color + '66')
  g.addColorStop(1, p.color + '00')
  ctx.save()
  ctx.globalAlpha = p.alpha * pulse
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(p.x, p.y, r * 2.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function stepFrame(ts) {
  if (!canvas || !ctx || !isAmbientAllowed() || !particles.length) {
    rafId = 0
    return
  }
  ctx.clearRect(0, 0, vw, vh)

  for (const p of particles) {
    p.phase += 0.012
    p.x += Math.sin(p.phase) * p.sway
    p.y += p.vy

    if (p.type === 'petal') {
      p.rot += p.rotSpeed
      if (p.y > vh + 18) {
        p.y = -14
        p.x = Math.random() * vw
      }
      if (p.x < -18) p.x = vw + 14
      if (p.x > vw + 18) p.x = -14
      drawPetal(p)
    } else {
      if (p.y < -28) {
        p.y = vh + 24
        if (p.type === 'ember') {
          p.x = Math.random() < 0.5 ? Math.random() * (vw * 0.24) : vw * 0.76 + Math.random() * (vw * 0.24)
        } else {
          p.x = Math.random() * vw
        }
      }
      drawOrb(p, ts)
    }
  }

  rafId = requestAnimationFrame(stepFrame)
}

function syncChristmas(shouldRun) {
  const existing = document.getElementById('xmasSnowCanvas')
  if (!shouldRun) {
    if (existing) existing.removeAttribute('data-xmas-active')
    return
  }

  if (!document.querySelector('link[href*="christmas-snow.css"]')) {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = '/teenschools-preview/assets/academy/christmas-snow.css'
    document.head.append(link)
  }

  if (existing) {
    existing.setAttribute('data-xmas-active', '1')
    return
  }

  if (!xmasPromise) {
    xmasPromise = import('./christmas-snow.js')
      .then(() => {
        const created = document.getElementById('xmasSnowCanvas')
        if (created && activeSeason === 'christmas' && isAmbientAllowed()) {
          created.setAttribute('data-xmas-active', '1')
        }
      })
      .catch(() => {})
  }
}

function clearCornerAndChip() {
  if (chipAbort) {
    chipAbort.abort()
    chipAbort = null
  }
  if (cornerNode) {
    cornerNode.remove()
    cornerNode = null
  }
  if (chipWrap) {
    chipWrap.remove()
    chipWrap = null
  }
}

async function fireTetConfetti() {
  if (reducedQuery.matches || document.documentElement.dataset.motion === 'off') return
  try {
    if (!confettiModPromise) {
      confettiModPromise = import('/teenschools-preview/assets/academy/vendor/canvas-confetti.js')
    }
    const mod = await confettiModPromise
    const fire = mod.default || mod
    if (typeof fire === 'function') {
      fire({
        particleCount: 38,
        spread: 62,
        startVelocity: 26,
        origin: { x: 0.14, y: 0.86 },
        colors: ['#facc15', '#eab308', '#dc2626', '#fef08a'],
        ticks: 130,
        scalar: 0.88,
      })
    }
  } catch {}
}

function mountCornerChip(season) {
  if (isDismissed(season)) return
  const cfg =
    season === 'tet'
      ? {
          label: 'Lì xì đầu xuân',
          title: 'Lời chúc đầu năm',
          icon: MINI_ICONS.tet,
          wishes: TET_WISHES,
          actionLabel: 'Lời chúc khác',
          onOpen: fireTetConfetti,
        }
      : season === 'teachers'
        ? {
            label: 'Tri ân 20/11',
            title: 'Ngày Nhà giáo Việt Nam',
            icon: MINI_ICONS.teachers,
            wishes: TEACHER_WISHES,
            actionLabel: 'Đọc tiếp',
            onOpen: null,
          }
        : season === 'halloween'
          ? {
              label: 'Đêm hội thu',
              title: 'Ghi chú Halloween',
              icon: MINI_ICONS.halloween,
              wishes: HALLOWEEN_NOTES,
              actionLabel: null,
              onOpen: null,
            }
          : null

  if (!cfg) return

  const wrap = document.createElement('div')
  wrap.className = 'season-chip-wrap'
  wrap.dataset.seasonChip = season

  const popId = 'tsSeasonPop-' + season
  wrap.innerHTML = `
    <div class="season-popover" id="${popId}" role="region" aria-label="${cfg.title}" hidden>
      <div class="season-pop-head">
        <strong>${cfg.title}</strong>
        <button class="season-pop-close" type="button" aria-label="Đóng">${MINI_ICONS.close}</button>
      </div>
      <p data-wish-text></p>
      ${cfg.actionLabel ? `<button class="season-pop-action" type="button">${MINI_ICONS.refresh}<span>${cfg.actionLabel}</span></button>` : ''}
    </div>
    <div class="season-chip-pill" data-kind="${season}">
      <button class="season-chip-btn" type="button" aria-expanded="false" aria-controls="${popId}">
        ${cfg.icon}
        <span>${cfg.label}</span>
      </button>
      <button class="season-chip-close" type="button" aria-label="Ẩn">${MINI_ICONS.close}</button>
    </div>
  `

  const pop = wrap.querySelector('.season-popover')
  const trigger = wrap.querySelector('.season-chip-btn')
  const closeChip = wrap.querySelector('.season-chip-close')
  const closePop = wrap.querySelector('.season-pop-close')
  const wishEl = wrap.querySelector('[data-wish-text]')
  const nextBtn = wrap.querySelector('.season-pop-action')

  const renderWish = () => {
    wishEl.textContent = cfg.wishes[wishIdx % cfg.wishes.length]
  }
  renderWish()

  const setOpen = open => {
    pop.hidden = !open
    trigger.setAttribute('aria-expanded', String(open))
    if (open && typeof cfg.onOpen === 'function') cfg.onOpen()
  }

  trigger.addEventListener('click', () => setOpen(pop.hidden))
  closePop.addEventListener('click', () => {
    setOpen(false)
    trigger.focus()
  })
  closeChip.addEventListener('click', () => {
    markDismissed(season)
    wrap.remove()
    if (chipWrap === wrap) chipWrap = null
  })
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      wishIdx += 1
      renderWish()
      if (season === 'tet') fireTetConfetti()
    })
  }
  chipAbort = new AbortController()
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && chipWrap === wrap && !pop.hidden) {
      setOpen(false)
      trigger.focus()
    }
  }, { signal: chipAbort.signal })

  document.body.append(wrap)
  chipWrap = wrap
}

function syncAmbient(forcedSeason) {
  const root = document.documentElement
  const isSubpage = root.classList.contains('ts-swiss-sub')
  const next = forcedSeason || root.dataset.season || 'none'
  const allowed = isAmbientAllowed()
  const isHomeHero = Boolean(document.querySelector('.hero .season-sky'))
  const seasonChanged = next !== activeSeason
  activeSeason = next

  // Snow and falling ambient particles are strictly reserved for homepage (index.php)
  // so lessons, labs, exams, and documents stay distraction-free.
  syncChristmas(false)

  if (seasonChanged || !allowed) {
    clearCornerAndChip()
  }

  if (isSubpage || !allowed || next === 'none' || next === 'christmas' || next === 'national' || next === 'liberation' || next === 'kings') {
    removeCanvas()
    const hasStickyBottomBar = (root.dataset.tsPage || '').startsWith('edufit_')
    if (isSubpage && allowed && !hasStickyBottomBar && !chipWrap && (next === 'tet' || next === 'teachers' || next === 'halloween')) {
      mountCornerChip(next)
    }
    if (isSubpage && allowed && next === 'midautumn' && !cornerNode) {
      const holder = document.createElement('div')
      holder.innerHTML = MINI_ICONS.moon
      cornerNode = holder.firstElementChild
      document.body.append(cornerNode)
    }
    return
  }

  if (next === 'midautumn' && !cornerNode) {
    const holder = document.createElement('div')
    holder.innerHTML = MINI_ICONS.moon
    cornerNode = holder.firstElementChild
    document.body.append(cornerNode)
  }

  if (!chipWrap && (next === 'tet' || next === 'teachers' || next === 'halloween')) {
    mountCornerChip(next)
  }

  const wantsCanvas = (next === 'tet' || next === 'teachers' || next === 'midautumn' || next === 'halloween') && !isHomeHero
  if (!wantsCanvas) {
    removeCanvas()
    return
  }

  ensureCanvas()
  if (seasonChanged || !particles.length) {
    particles = seedParticles(next)
  }
  if (!rafId && particles.length) {
    rafId = requestAnimationFrame(stepFrame)
  }
}

export function mountSeasonalAmbient() {
  if (mounted) {
    syncAmbient()
    return
  }
  mounted = true

  window.addEventListener('ts:season-change', event => {
    const next = event?.detail?.active
    syncAmbient(typeof next === 'string' ? next : undefined)
  })

  new MutationObserver(() => syncAmbient()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-season', 'data-motion', 'data-lite', 'data-ts-kind', 'data-ts-page'],
  })

  document.addEventListener('visibilitychange', () => syncAmbient())
  reducedQuery.addEventListener?.('change', () => syncAmbient())

  let resizeTimer = 0
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      resizeCanvas()
      if (canvas && activeSeason && isAmbientAllowed()) {
        particles = seedParticles(activeSeason)
      }
    }, 140)
  }, { passive: true })

  syncAmbient()
}
