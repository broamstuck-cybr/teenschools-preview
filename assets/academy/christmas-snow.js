// Authentic Claude-style interactive snowbank & drag-to-stack snowman physics (Ks5oQ-gSHJ0).
// Linked directly to the Admin seasonal theme controller (`html[data-season="christmas"]`).
// - Swipe over navbar ledge or bottom snowbank to brush powdery snow & carve trails.
// - Click-hold-drag directly in the bottom snowbank to roll a growing snowball.
// - Drag & drop snowballs onto each other (2 balls = scarf torso, 3 balls = full Snowman!).
// - Double-click a finished snowman to burst it back into falling snow.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function initChristmasSnow() {
  const canvas = document.createElement('canvas')
  canvas.id = 'xmasSnowCanvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')

  const STEP = 4
  let vw = 0
  let vh = 0
  let cols = 0
  let bank = []

  const seedBank = () => {
    cols = Math.ceil(vw / STEP) + 1
    bank = new Array(cols)
    for (let i = 0; i < cols; i++) {
      const t = i / cols
      bank[i] = 17 + Math.sin(t * Math.PI * 5) * 4 + Math.cos(t * Math.PI * 11) * 2.5
    }
  }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    vw = window.innerWidth
    vh = window.innerHeight
    canvas.width = Math.round(vw * dpr)
    canvas.height = Math.round(vh * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    seedBank()
  }
  resize()
  window.addEventListener('resize', resize, { passive: true })

  const active = () =>
    document.documentElement.dataset.season === 'christmas' && !reduced()

  const groundY = x => {
    const idx = Math.max(0, Math.min(cols - 1, Math.round(x / STEP)))
    return vh - (bank[idx] || 16)
  }

  const scoopBank = (x, radius, amount) => {
    const c = Math.round(x / STEP)
    const span = Math.ceil(radius / STEP)
    for (let i = Math.max(0, c - span); i <= Math.min(cols - 1, c + span); i++) {
      const d = Math.abs(i - c) / Math.max(1, span)
      bank[i] = Math.max(3, bank[i] - amount * (1 - d * d))
    }
  }

  // Ambient falling snowflakes
  const flakes = Array.from({ length: 42 }, () => ({
    x: Math.random() * vw,
    y: Math.random() * vh,
    r: 1.4 + Math.random() * 2.3,
    vx: -0.25 + Math.random() * 0.5,
    vy: 0.5 + Math.random() * 0.9,
    a: 0.4 + Math.random() * 0.45
  }))

  const puffs = []
  function burst(x, y, count = 10, spread = 2.6) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2
      const spd = 0.5 + Math.random() * spread
      puffs.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        r: 1.8 + Math.random() * 3.1,
        life: 1,
        decay: 0.018 + Math.random() * 0.02
      })
    }
  }

  // Physical snowballs & stacked snowmen sitting directly on the bottom snowbank
  // Each item: { id, x, y, vx, vy, r, tiers: 1|2|3, grounded, wobble }
  const balls = []
  let dragging = null // { mode: 'roll'|'carry', ball, lastX, lastY, dist, startedAt }
  let nextId = 1

  const drawShadedBall = (x, y, r) => {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.32, r * 0.12, x, y, r)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.68, '#edf7ff')
    g.addColorStop(1, '#c3def7')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(130, 182, 232, 0.55)'
    ctx.lineWidth = 1
    ctx.stroke()
  }

  const drawSnowmanStack = b => {
    const bx = b.x
    const by = b.y
    const r1 = b.r
    const wobble = Math.sin(b.wobble) * (b.wobble > 0 ? 0.08 : 0)

    ctx.save()
    ctx.translate(bx, by + r1)
    ctx.rotate(wobble)
    ctx.translate(0, -r1)

    // Soft contact shadow on the snowbank
    ctx.fillStyle = 'rgba(30, 56, 102, 0.18)'
    ctx.beginPath()
    ctx.ellipse(0, r1 - 2, r1 * 0.92, r1 * 0.25, 0, 0, Math.PI * 2)
    ctx.fill()

    // Base snowball (tier 1)
    drawShadedBall(0, 0, r1)

    if (b.tiers >= 2) {
      const r2 = r1 * 0.74
      const y2 = -(r1 * 0.78 + r2 * 0.65)
      // Twig arms
      ctx.strokeStyle = '#6d4423'
      ctx.lineWidth = 2.6
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-r2 * 0.85, y2 + 2)
      ctx.lineTo(-r2 * 1.9, y2 - r2 * 0.55)
      ctx.moveTo(-r2 * 1.48, y2 - r2 * 0.28)
      ctx.lineTo(-r2 * 1.68, y2 - r2 * 0.72)
      ctx.moveTo(r2 * 0.85, y2 + 2)
      ctx.lineTo(r2 * 1.92, y2 - r2 * 0.68)
      ctx.moveTo(r2 * 1.5, y2 - r2 * 0.35)
      ctx.lineTo(r2 * 1.85, y2 - r2 * 0.24)
      ctx.stroke()

      drawShadedBall(0, y2, r2)

      // Coal buttons
      ctx.fillStyle = '#1b1530'
      ctx.beginPath()
      ctx.arc(0, y2 - r2 * 0.1, 2.4, 0, Math.PI * 2)
      ctx.arc(0, y2 + r2 * 0.38, 2.4, 0, Math.PI * 2)
      ctx.fill()

      // Red & gold knit scarf around neck
      ctx.fillStyle = '#e11d48'
      ctx.beginPath()
      ctx.roundRect(-r2 * 0.86, y2 - r2 * 0.86, r2 * 1.72, 7.5, 4)
      ctx.fill()
      ctx.fillStyle = '#fde047'
      ctx.fillRect(-r2 * 0.48, y2 - r2 * 0.86, 4.5, 7.5)
      ctx.fillRect(r2 * 0.18, y2 - r2 * 0.86, 4.5, 7.5)
      // Hanging scarf tail
      ctx.fillStyle = '#be123c'
      ctx.beginPath()
      ctx.roundRect(r2 * 0.28, y2 - r2 * 0.52, 7.5, 16, 3)
      ctx.fill()

      if (b.tiers >= 3) {
        const r3 = r1 * 0.54
        const y3 = y2 - (r2 * 0.72 + r3 * 0.62)
        drawShadedBall(0, y3, r3)

        // Coal eyes
        ctx.fillStyle = '#1b1530'
        ctx.beginPath()
        ctx.arc(-r3 * 0.34, y3 - r3 * 0.18, 2.1, 0, Math.PI * 2)
        ctx.arc(r3 * 0.34, y3 - r3 * 0.18, 2.1, 0, Math.PI * 2)
        ctx.fill()

        // Smiling dots
        for (let s = -2; s <= 2; s++) {
          ctx.beginPath()
          ctx.arc(s * r3 * 0.18, y3 + r3 * 0.34 - Math.abs(s) * 1.1, 1.15, 0, Math.PI * 2)
          ctx.fill()
        }

        // Carrot nose
        ctx.fillStyle = '#f97316'
        ctx.beginPath()
        ctx.moveTo(0, y3 - 1)
        ctx.lineTo(r3 * 0.92, y3 + 2.2)
        ctx.lineTo(0, y3 + 5.2)
        ctx.closePath()
        ctx.fill()

        // Cozy Santa hat tilted playfully
        ctx.save()
        ctx.translate(0, y3 - r3 * 0.68)
        ctx.rotate(-0.14)
        ctx.fillStyle = '#e11d48'
        ctx.beginPath()
        ctx.moveTo(-r3 * 0.92, 2)
        ctx.quadraticCurveTo(0, -r3 * 1.65, r3 * 0.95, -r3 * 0.25)
        ctx.lineTo(r3 * 0.82, 2)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.roundRect(-r3 * 1.02, -1.5, r3 * 2.04, 6, 4)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(r3 * 0.96, -r3 * 0.28, 4.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }

    ctx.restore()
  }

  const drawBank = () => {
    if (cols < 2) return
    ctx.beginPath()
    ctx.moveTo(0, vh)
    for (let i = 0; i < cols; i++) {
      ctx.lineTo(i * STEP, vh - bank[i])
    }
    ctx.lineTo(vw, vh)
    ctx.closePath()
    const bg = ctx.createLinearGradient(0, vh - 36, 0, vh)
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.96)')
    bg.addColorStop(0.55, 'rgba(232, 246, 255, 0.94)')
    bg.addColorStop(1, 'rgba(202, 229, 252, 0.92)')
    ctx.fillStyle = bg
    ctx.fill()

    ctx.beginPath()
    for (let i = 0; i < cols; i++) {
      if (i === 0) ctx.moveTo(0, vh - bank[i])
      else ctx.lineTo(i * STEP, vh - bank[i])
    }
    ctx.strokeStyle = 'rgba(136, 202, 255, 0.6)'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  const hitInteractive = target =>
    target && target.closest && target.closest('a, button, input, select, textarea, label, summary, dialog, .ts-book, .ff-btt')

  const findBallAt = (x, y) => {
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i]
      const topReach = b.tiers === 3 ? b.r * 3.1 : b.tiers === 2 ? b.r * 2.1 : b.r * 1.15
      if (x >= b.x - b.r * 1.15 && x <= b.x + b.r * 1.15 && y >= b.y - topReach && y <= b.y + b.r * 1.1) {
        return b
      }
    }
    return null
  }

  // Expose minimal debug read-only info for automated testing
  window.__tsSnowState = () => ({
    balls: balls.map(b => ({ x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), tiers: b.tiers })),
    bankDepth: Math.round(bank[Math.floor(cols / 2)] || 0)
  })

  // Brushing snow over bottom snowbank ("vọc tuyết")
  let lastBrush = 0
  window.addEventListener('pointermove', e => {
    if (!active()) return
    const now = performance.now()

    // Dragging/rolling snowball
    if (dragging) {
      const dx = e.clientX - dragging.lastX
      const dy = e.clientY - dragging.lastY
      const stepDist = Math.hypot(dx, dy)
      dragging.dist += stepDist
      dragging.ball.x = e.clientX
      dragging.ball.y = e.clientY
      dragging.ball.vx = dx * 0.42
      dragging.ball.vy = dy * 0.32
      if (dragging.mode === 'roll') {
        dragging.ball.r = Math.min(27, 9 + dragging.dist * 0.14)
        if (e.clientY > vh - 58) {
          scoopBank(e.clientX, dragging.ball.r, 0.9)
          if (Math.random() > 0.45) burst(e.clientX, e.clientY + dragging.ball.r * 0.5, 2, 1.5)
        }
      }
      dragging.lastX = e.clientX
      dragging.lastY = e.clientY
      return
    }

    // Hover brush along bottom snowbank
    if (e.clientY >= vh - 36 && now - lastBrush > 30) {
      lastBrush = now
      scoopBank(e.clientX, 18, 0.65)
      burst(e.clientX, groundY(e.clientX), 3, 1.9)
    }

    // Subtle grab cursor hint only over snowballs or snowbank edge
    if (!hitInteractive(e.target) && (findBallAt(e.clientX, e.clientY) || e.clientY >= vh - 34)) {
      document.body.style.cursor = 'grab'
    } else if (document.body.style.cursor === 'grab') {
      document.body.style.cursor = ''
    }
  }, { passive: true })

  // Start rolling a snowball in the snowbank or pick up an existing ball/stack
  window.addEventListener('pointerdown', e => {
    if (!active() || e.button !== 0 || hitInteractive(e.target)) return
    const existing = findBallAt(e.clientX, e.clientY)
    if (existing) {
      e.preventDefault()
      window.getSelection?.()?.removeAllRanges()
      existing.grounded = false
      dragging = { mode: 'carry', ball: existing, lastX: e.clientX, lastY: e.clientY, dist: 0 }
      document.body.style.cursor = 'grabbing'
      return
    }
    if (e.clientY >= vh - 56) {
      e.preventDefault()
      window.getSelection?.()?.removeAllRanges()
      const b = { id: nextId++, x: e.clientX, y: e.clientY, vx: 0, vy: 0, r: 9, tiers: 1, grounded: false, wobble: 0 }
      balls.push(b)
      scoopBank(e.clientX, 18, 2.2)
      burst(e.clientX, e.clientY, 6, 2)
      dragging = { mode: 'roll', ball: b, lastX: e.clientX, lastY: e.clientY, dist: 0 }
      document.body.style.cursor = 'grabbing'
    }
  })

  // Release: drop ball or magnetically stack onto another snowball to build a Snowman!
  const endDrag = () => {
    if (!dragging) return
    const b = dragging.ball
    if (b.tiers === 1) {
      const target = balls.find(other => other.id !== b.id && other.tiers < 3 && Math.hypot(other.x - b.x, other.y - b.y) < other.r + b.r + 34)
      if (target) {
        target.tiers += 1
        target.wobble = 6.2
        const idx = balls.indexOf(b)
        if (idx >= 0) balls.splice(idx, 1)
        burst(target.x, target.y - target.r * target.tiers * 0.7, target.tiers === 3 ? 28 : 16, target.tiers === 3 ? 4.4 : 2.8)
        dragging = null
        document.body.style.cursor = ''
        return
      }
    }
    if (dragging.mode === 'roll' && b.r < 14) {
      b.r = 16
    }
    dragging = null
    document.body.style.cursor = ''
  }
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)

  // Double-click any snowman/snowball to burst it back into falling snow
  window.addEventListener('dblclick', e => {
    if (!active() || hitInteractive(e.target)) return
    const target = findBallAt(e.clientX, e.clientY)
    if (!target) return
    burst(target.x, target.y - target.r, 26, 4.2)
    const idx = balls.indexOf(target)
    if (idx >= 0) balls.splice(idx, 1)
  })

  let raf = 0
  function tick() {
    if (!active()) {
      ctx.clearRect(0, 0, vw, vh)
      raf = 0
      return
    }
    ctx.clearRect(0, 0, vw, vh)

    // Falling snow + gentle snowbank accumulation
    for (const f of flakes) {
      f.x += f.vx + Math.sin(f.y * 0.015) * 0.28
      f.y += f.vy
      if (f.y >= groundY(f.x)) {
        const col = Math.max(0, Math.min(cols - 1, Math.round(f.x / STEP)))
        bank[col] = Math.min(34, bank[col] + 0.06)
        f.y = -8
        f.x = Math.random() * vw
      }
      if (f.x < -8) f.x = vw + 8
      if (f.x > vw + 8) f.x = -8
      ctx.globalAlpha = f.a
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // Smooth bank relaxation so carved dips look soft & natural
    for (let i = 1; i < cols - 1; i++) {
      bank[i] += ((bank[i - 1] + bank[i + 1]) * 0.5 - bank[i]) * 0.02
    }

    // Physics update for sitting/falling snowballs
    for (const b of balls) {
      if (b.wobble > 0) b.wobble = Math.max(0, b.wobble - 0.2)
      if (dragging && dragging.ball === b) continue
      const floor = groundY(b.x) - b.r + 3
      if (!b.grounded || b.y < floor) {
        b.vy += 0.48
        b.x += b.vx
        b.y += b.vy
        b.vx *= 0.96
        if (b.x < b.r + 6) { b.x = b.r + 6; b.vx *= -0.45 }
        if (b.x > vw - b.r - 6) { b.x = vw - b.r - 6; b.vx *= -0.45 }
        if (b.y >= floor) {
          b.y = floor
          if (Math.abs(b.vy) > 3.2) {
            b.vy *= -0.28
            burst(b.x, floor + b.r * 0.6, 5, 1.8)
          } else {
            b.vy = 0
            b.vx = 0
            b.grounded = true
          }
        }
      } else {
        b.y = floor
      }
    }

    drawBank()
    for (const b of balls) drawSnowmanStack(b)

    // Powdery snow puffs
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.08
      p.life -= p.decay
      if (p.life <= 0) {
        puffs.splice(i, 1)
        continue
      }
      ctx.globalAlpha = p.life * 0.94
      ctx.fillStyle = '#eef8ff'
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    raf = requestAnimationFrame(tick)
  }

  const syncLoop = () => {
    if (active() && !raf) raf = requestAnimationFrame(tick)
  }
  new MutationObserver(syncLoop).observe(document.documentElement, { attributeFilter: ['data-season'] })
  syncLoop()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChristmasSnow, { once: true })
} else {
  initChristmasSnow()
}
