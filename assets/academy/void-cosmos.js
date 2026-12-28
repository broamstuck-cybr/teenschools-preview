// The Void Cosmic Dark Mode + 5-Chapter Planetary Fly-Through Director
// - Pin-UI 3-mode Theme Switch (Droplet / Rain / Diwali) synced with #preferences
// - "Máy cục gạch" Lite mode (ts:lite), font scale (ts:font), Offline Wi-Fi modal + toast
// - Warp-speed starlight streaks, shooting stars, cursor gravity deflection in #voidCosmosCanvas
// - Zero-jank 5-chapter real-planet fly-through + live subject-to-planet coupling in #cac-cap-hoc
// - CodeFronts btn-25 group spotlight (--mx/--my) & btn-24 click shockwave ripple

import { createThemeSwitch } from './pinui-theme-switch-engine.js'

const THEME_KEY = 'ts:theme'
const FX_KEY = 'ts:themeFx'
const LITE_KEY = 'ts:lite'
const FONT_KEY = 'ts:font'
const root = document.documentElement

function reduced() {
  return (
    root.dataset.lite === 'on' ||
    root.dataset.motion === 'off' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function getStorage(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v !== null ? v : fallback
  } catch { return fallback }
}

function setStorage(key, val) {
  try { localStorage.setItem(key, val) } catch {}
}

let currentFx = getStorage(FX_KEY, 'droplet')
if (!['droplet', 'rain', 'diwali'].includes(currentFx)) currentFx = 'droplet'

const canvas = document.createElement('canvas')
canvas.id = 'voidCosmosCanvas'
canvas.setAttribute('aria-hidden', 'true')
document.body.prepend(canvas)

const ctx = canvas.getContext('2d')
let cw = 0
let ch = 0
let dpr = 1
let rafId = 0
let lastTime = 0
let particles = []
let shootingStars = []
let nextMeteorAt = performance.now() + 9000

let lastScrollY = window.scrollY || 0
let scrollVel = 0
let pointerX = -9999
let pointerY = -9999

const PALETTE = [
  { r: 255, g: 255, b: 255 },
  { r: 224, g: 242, b: 254 },
  { r: 186, g: 230, b: 253 }
]

function buildParticles() {
  const count = cw < 640 ? 72 : 118
  particles = []
  for (let i = 0; i < count; i++) {
    const tier = Math.random()
    let depth, size, alpha, speedY, speedX, halo
    if (tier < 0.5) {
      depth = 0.35; size = 0.65 + Math.random() * 0.5; alpha = 0.32 + Math.random() * 0.36
      speedY = 2.5 + Math.random() * 4.5; speedX = (Math.random() - 0.5) * 2.2; halo = false
    } else if (tier < 0.84) {
      depth = 0.72; size = 1.2 + Math.random() * 0.85; alpha = 0.45 + Math.random() * 0.35
      speedY = 5.5 + Math.random() * 7.5; speedX = (Math.random() - 0.5) * 3.8; halo = false
    } else {
      depth = 1.15; size = 2.0 + Math.random() * 1.1; alpha = 0.55 + Math.random() * 0.3
      speedY = 9 + Math.random() * 9.5; speedX = (Math.random() - 0.5) * 4.5; halo = true
    }
    const c = PALETTE[Math.floor(Math.random() * PALETTE.length)]
    particles.push({
      x: Math.random() * cw, y: Math.random() * ch, depth, size,
      baseAlpha: alpha, speedY, speedX, halo,
      phase: Math.random() * Math.PI * 2, twinkleSpeed: 0.7 + Math.random() * 1.6, c
    })
  }
}

function spawnShootingStar(originX, originY) {
  if (root.dataset.theme !== 'dark' || reduced() || !cw || !ch) return
  const x = typeof originX === 'number' ? originX : cw * (0.18 + Math.random() * 0.68)
  const y = typeof originY === 'number' ? originY : ch * (0.04 + Math.random() * 0.28)
  const speed = 520 + Math.random() * 260
  const angle = Math.PI * (0.16 + Math.random() * 0.14)
  shootingStars.push({
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 0,
    maxLife: 0.65 + Math.random() * 0.35,
    len: 95 + Math.random() * 75
  })
}

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  cw = window.innerWidth
  ch = window.innerHeight
  canvas.width = Math.max(1, Math.round(cw * dpr))
  canvas.height = Math.max(1, Math.round(ch * dpr))
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  buildParticles()
  if (root.dataset.theme === 'dark' && root.dataset.lite !== 'on') drawFrame(performance.now(), 0)
}

function wrap(v, max) {
  const m = v % max
  return m < 0 ? m + max : m
}

function drawFrame(now, dt) {
  if (!ctx || !cw || !ch) return
  ctx.clearRect(0, 0, cw, ch)
  const t = now * 0.001
  const sy = window.scrollY || 0
  const streakLen = Math.min(22, Math.abs(scrollVel) * 0.65)
  const dir = scrollVel >= 0 ? -1 : 1

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    if (dt > 0) {
      p.y = wrap(p.y + p.speedY * dt, ch)
      p.x = wrap(p.x + p.speedX * dt, cw)
    }
    let px = p.x
    let py = wrap(p.y - sy * p.depth * 0.14, ch)

    const dx = px - pointerX
    const dy = py - pointerY
    const d2 = dx * dx + dy * dy
    if (d2 < 12100 && d2 > 4) {
      const d = Math.sqrt(d2)
      const push = (1 - d / 110) * 10 * p.depth
      px += (dx / d) * push
      py += (dy / d) * push
    }

    const twinkle = 0.68 + 0.32 * Math.sin(t * p.twinkleSpeed + p.phase)
    const a = p.baseAlpha * twinkle

    if (streakLen > 2.2) {
      const len = streakLen * p.depth
      ctx.strokeStyle = `rgba(${p.c.r}, ${p.c.g}, ${p.c.b}, ${(a * 0.85).toFixed(3)})`
      ctx.lineWidth = Math.max(0.8, p.size * 0.72)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px, py + dir * len)
      ctx.stroke()
    } else if (p.halo) {
      const grad = ctx.createRadialGradient(px, py, 0, px, py, p.size * 3.4)
      grad.addColorStop(0, `rgba(${p.c.r}, ${p.c.g}, ${p.c.b}, ${a.toFixed(3)})`)
      grad.addColorStop(0.35, `rgba(${p.c.r}, ${p.c.g}, ${p.c.b}, ${(a * 0.34).toFixed(3)})`)
      grad.addColorStop(1, `rgba(${p.c.r}, ${p.c.g}, ${p.c.b}, 0)`)
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(px, py, p.size * 3.4, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.fillStyle = `rgba(${p.c.r}, ${p.c.g}, ${p.c.b}, ${a.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(px, py, p.size, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Periodic delicate shooting star across Void sky
  if (dt > 0 && !reduced() && now >= nextMeteorAt) {
    spawnShootingStar()
    nextMeteorAt = now + 13500 + Math.random() * 8000
  }
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const m = shootingStars[i]
    m.life += dt
    if (m.life >= m.maxLife) {
      shootingStars.splice(i, 1)
      continue
    }
    m.x += m.vx * dt
    m.y += m.vy * dt
    const p = m.life / m.maxLife
    const alpha = Math.sin(p * Math.PI) * 0.92
    const mag = Math.hypot(m.vx, m.vy) || 1
    const tx = m.x - (m.vx / mag) * m.len
    const ty = m.y - (m.vy / mag) * m.len
    const grad = ctx.createLinearGradient(m.x, m.y, tx, ty)
    grad.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`)
    grad.addColorStop(0.35, `rgba(125,211,252,${(alpha * 0.6).toFixed(3)})`)
    grad.addColorStop(1, 'rgba(56,189,248,0)')
    ctx.strokeStyle = grad
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(m.x, m.y)
    ctx.lineTo(tx, ty)
    ctx.stroke()
  }

  scrollVel *= dt > 0 ? Math.pow(0.06, dt) : 0.82
  if (Math.abs(scrollVel) < 0.08) scrollVel = 0
}

function tick(now) {
  rafId = 0
  if (root.dataset.theme !== 'dark' || root.dataset.lite === 'on' || document.hidden) return
  const dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016
  lastTime = now
  drawFrame(now, dt)
  if (!reduced()) rafId = requestAnimationFrame(tick)
}

function syncCosmosLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  if (root.dataset.theme !== 'dark' || root.dataset.lite === 'on') return
  lastTime = 0
  drawFrame(performance.now(), 0)
  if (!document.hidden && !reduced()) {
    rafId = requestAnimationFrame(tick)
  }
}

const themeBtn = document.getElementById('pinThemeBtn')

function syncPrefUI() {
  const mode = root.dataset.theme === 'dark' ? 'dark' : 'light'
  document.querySelectorAll('#prefThemeSeg button').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.themeVal === mode))
  })
  document.querySelectorAll('#prefFxSeg button').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.fx === currentFx))
  })
  const fs = getStorage(FONT_KEY, '100%')
  document.querySelectorAll('#prefFontSeg button').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.font === fs))
  })
  const liteCb = document.getElementById('liteMode')
  if (liteCb) liteCb.checked = root.dataset.lite === 'on'
}

function applyTheme(mode) {
  root.dataset.theme = mode
  setStorage(THEME_KEY, mode)
  setStorage('teenschools_theme', mode)
  syncPtsHostTheme(mode)
  if (themeBtn) {
    const isDark = mode === 'dark'
    themeBtn.setAttribute('aria-pressed', String(isDark))
    themeBtn.setAttribute(
      'aria-label',
      isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối vũ trụ'
    )
  }
  syncPrefUI()
  syncCosmosLoop()
  window.dispatchEvent(new CustomEvent('ts:themechange', { detail: { theme: mode } }))
}

// Authentic shadcn-labs/pin-ui ThemeSwitch Engine (Droplet kinematics, Rain coverageScale, Diwali rockets + Web Audio)
let ptsHost = document.getElementById('ptsViewportHost')
if (!ptsHost) {
  ptsHost = document.createElement('div')
  ptsHost.id = 'ptsViewportHost'
  ptsHost.className = 'pts pts--viewport'
  ptsHost.setAttribute('aria-hidden', 'true')
  const fx = document.createElement('div')
  fx.className = 'pts__fx'
  ptsHost.appendChild(fx)
  document.body.appendChild(ptsHost)
}
const ptsFxEl = ptsHost.querySelector('.pts__fx')
let ptsEngine = null

function syncPtsHostTheme(mode) {
  if (!ptsHost || ptsEngine?.busy()) return
  ptsHost.dataset.theme = mode
}

function mountPinThemeEngine() {
  if (!themeBtn || ptsEngine) return
  ptsEngine = createThemeSwitch({
    root: ptsHost,
    button: themeBtn,
    fx: ptsFxEl,
    effect: () => (reduced() ? 'droplet' : currentFx),
    sound: () => root.dataset.lite !== 'on',
    onCommit: next => applyTheme(next)
  })
  if (currentFx === 'diwali') {
    const warm = () => ptsEngine?.prepare()
    if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 1500 })
    else setTimeout(warm, 200)
  }
}

function switchTheme(next) {
  if (next === root.dataset.theme) return
  if (reduced() || !ptsEngine) {
    applyTheme(next)
    return
  }
  ptsEngine.toggle()
}

// 5-Chapter Cinematic Planetary Fly-Through Director
let hintedPlanet = null
const CHAPTER_SPECS = [
  { id: 'chuong-trinh', bodyId: 'saturn', distScale: 1.05, pitch: 0.28, yawOffset: 0.72, opacity: 0.72 },
  { id: 'cac-cap-hoc', bodyId: 'earth', distScale: 1.08, pitch: 0.18, yawOffset: 1.05, opacity: 0.74 },
  { id: 'rewardShowcaseSection', bodyId: 'sun', distScale: 1.0, pitch: 0.18, yawOffset: 0.65, opacity: 0.66 },
  { id: 'uy-tin', bodyId: 'jupiter', distScale: 1.12, pitch: 0.22, yawOffset: 0.92, opacity: 0.70 },
  { id: 'tuyen-sinh', bodyId: 'all', distScale: 1.06, pitch: 0.66, yawOffset: 0, opacity: 0.68 }
]

function detectActiveChapter() {
  const probeY = window.innerHeight * 0.48
  let chosen = CHAPTER_SPECS[0]
  for (let i = 0; i < CHAPTER_SPECS.length; i++) {
    const el = document.getElementById(CHAPTER_SPECS[i].id)
    if (!el) continue
    const r = el.getBoundingClientRect()
    if (r.top <= probeY) chosen = CHAPTER_SPECS[i]
  }
  const foot = document.querySelector('footer')
  if (foot && foot.getBoundingClientRect().top <= probeY) {
    chosen = CHAPTER_SPECS[CHAPTER_SPECS.length - 1]
  }
  return chosen
}

function syncSolarJourney() {
  const slide = document.getElementById('tsHeroSlideSolar')
  if (!slide) return
  const isDark = root.dataset.theme === 'dark'
  if (!isDark || root.dataset.lite === 'on') {
    document.body.classList.remove('solar-scrolled', 'solar-journey')
    root.style.removeProperty('--solar-bg-opacity')
    window.tsSolar3DSetScrollPose?.({ active: false, heroBlend: 1 })
    return
  }

  const sy = window.scrollY || 0
  const scrolled = sy >= 140
  document.body.classList.toggle('solar-scrolled', scrolled)
  document.body.classList.toggle('solar-journey', scrolled)

  const heroBlend = Math.max(0, Math.min(1, 1 - sy / 380))
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  const overallP = Math.max(0, Math.min(1, sy / maxScroll))

  if (!scrolled) {
    root.style.setProperty('--solar-bg-opacity', '1')
    window.tsSolar3DSetScrollPose?.({ active: false, heroBlend })
    return
  }

  const chap = detectActiveChapter()
  const bodyId = chap.bodyId === 'earth' && hintedPlanet ? hintedPlanet : chap.bodyId
  root.style.setProperty('--solar-bg-opacity', String(chap.opacity))
  window.tsSolar3DSetScrollPose?.({
    active: true,
    heroBlend,
    bodyId,
    distScale: chap.distScale,
    pitch: chap.pitch,
    yawOffset: chap.yawOffset,
    yawDrift: overallP * 1.4
  })
}

function mapSubjectToPlanet(textOrHref) {
  const s = (textOrHref || '').toLowerCase()
  if (s.includes('python') || s.includes('dsa')) return 'jupiter'
  if (s.includes('toan') || s.includes('toán')) return 'venus'
  if (s.includes('scratch') || s.includes('tieuhoc') || s.includes('tiểu học')) return 'mercury'
  if (s.includes('luyen_thi') || s.includes('đề') || s.includes('tin học')) return 'mars'
  if (s.includes('edufit')) return 'uranus'
  if (s.includes('dau_truong') || s.includes('game') || s.includes('vật lý vương')) return 'neptune'
  if (s.includes('vatly') || s.includes('vật lý') || s.includes('mophong') || s.includes('thí nghiệm') || s.includes('thpt') || s.includes('thcs')) return 'earth'
  return null
}

function wireSubjectPlanetCoupling() {
  const section = document.getElementById('cac-cap-hoc')
  if (!section) return
  const handle = e => {
    const target = e.target.closest?.('#levels button, #courses a, .atrium-tile')
    if (!target) return
    const key = `${target.dataset.level || ''} ${target.getAttribute('href') || ''} ${target.textContent || ''}`
    const planet = mapSubjectToPlanet(key)
    if (!planet) return
    hintedPlanet = planet
    window.tsSolar3DHintPlanet?.(planet)
    if (root.dataset.theme === 'dark' && root.dataset.lite !== 'on') syncSolarJourney()
  }
  section.addEventListener('pointerenter', handle, true)
  section.addEventListener('focusin', handle, true)
  section.addEventListener('click', handle, true)
}

function wireCodeFrontsInteractions() {
  const groupSel = '#levels, #honorsFilters, #coinScoreSeg, #coinTrySeg, #bwuChips, .folio-links, .quick-grid'
  document.querySelectorAll(groupSel).forEach(group => {
    group.addEventListener('pointermove', e => {
      if (reduced()) return
      const kids = group.querySelectorAll('button, a')
      kids.forEach(el => {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`)
        el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`)
      })
    }, { passive: true })
  })

  const shockSel = '.pill, .ts-cta-solid, .atrium-cta, .maya-contact-link, #btnSubmitConsult, header#top .tools .login'
  document.addEventListener('pointerdown', e => {
    if (reduced()) return
    const btn = e.target.closest?.(shockSel)
    if (!btn) return
    const r = btn.getBoundingClientRect()
    const wave = document.createElement('span')
    wave.className = 'cf-shockwave'
    wave.style.left = `${e.clientX - r.left}px`
    wave.style.top = `${e.clientY - r.top}px`
    btn.appendChild(wave)
    setTimeout(() => wave.remove(), 600)
  }, { passive: true })
}

// Wire compact Settings modal (#preferences)
function wireSettings() {
  document.querySelectorAll('#prefThemeSeg button').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTheme(btn.dataset.themeVal)
    })
  })
  document.querySelectorAll('#prefFxSeg button').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFx = btn.dataset.fx || 'droplet'
      setStorage(FX_KEY, currentFx)
      if (currentFx === 'diwali') ptsEngine?.prepare()
      syncPrefUI()
    })
  })
  document.querySelectorAll('#prefFontSeg button').forEach(btn => {
    btn.addEventListener('click', () => {
      const sz = btn.dataset.font || '100%'
      root.style.fontSize = sz
      setStorage(FONT_KEY, sz)
      syncPrefUI()
    })
  })
  const liteCb = document.getElementById('liteMode')
  if (liteCb) {
    liteCb.addEventListener('change', () => {
      const on = liteCb.checked
      if (on) {
        root.dataset.lite = 'on'
        root.dataset.motion = 'off'
      } else {
        delete root.dataset.lite
        root.dataset.motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'on'
      }
      setStorage(LITE_KEY, on ? 'on' : 'off')
      syncCosmosLoop()
      syncSolarJourney()
    })
  }
}

// Offline Wi-Fi Detector + Modal + Online Toast
let offlineDismissed = false
function wireOfflineModal() {
  const modal = document.getElementById('tsOfflineModal')
  const retryBtn = document.getElementById('offlineRetryBtn')
  const contBtn = document.getElementById('offlineContinueBtn')
  const toast = document.getElementById('tsOnlineToast')

  const showOffline = (force = false) => {
    if (!modal || (!force && offlineDismissed)) return
    if (!modal.open) modal.showModal()
  }
  const showOnlineToast = () => {
    if (modal?.open) modal.close()
    offlineDismissed = false
    if (!toast) return
    toast.hidden = false
    setTimeout(() => { toast.hidden = true }, 2600)
  }

  window.tsShowOffline = () => showOffline(true)
  retryBtn?.addEventListener('click', () => {
    if (navigator.onLine) showOnlineToast()
    else location.reload()
  })
  contBtn?.addEventListener('click', () => {
    offlineDismissed = true
    modal?.close()
  })

  window.addEventListener('offline', () => showOffline(false))
  window.addEventListener('online', showOnlineToast)
  if (!navigator.onLine) showOffline(false)
}

resizeCanvas()
applyTheme(getStorage(THEME_KEY, 'light') === 'dark' ? 'dark' : 'light')
mountPinThemeEngine()
syncSolarJourney()
wireSubjectPlanetCoupling()
wireCodeFrontsInteractions()
wireSettings()
wireOfflineModal()

window.addEventListener('ts:themechange', syncSolarJourney)
window.addEventListener('dblclick', e => {
  if (root.dataset.theme === 'dark' && e.target === document.body) spawnShootingStar(e.clientX, e.clientY)
})
window.addEventListener('pointermove', e => {
  pointerX = e.clientX
  pointerY = e.clientY
}, { passive: true })
window.addEventListener('pointerleave', () => {
  pointerX = -9999
  pointerY = -9999
})
window.addEventListener('resize', () => {
  resizeCanvas()
  syncSolarJourney()
}, { passive: true })
window.addEventListener('scroll', () => {
  const sy = window.scrollY || 0
  scrollVel = Math.max(-42, Math.min(42, sy - lastScrollY))
  lastScrollY = sy
  syncSolarJourney()
  if (root.dataset.theme === 'dark' && reduced() && root.dataset.lite !== 'on') drawFrame(performance.now(), 0)
}, { passive: true })
document.addEventListener('visibilitychange', syncCosmosLoop)
new MutationObserver(syncCosmosLoop).observe(root, {
  attributes: true,
  attributeFilter: ['data-motion', 'data-lite']
})
