// Draw in CSS pixels so the graduations remain legible on small screens.
const fmt = (n, digits = 2) => n.toFixed(digits).replace('.', ',')
const tau = 2 * Math.PI
const clamp = (x, hi = 1) => Math.max(0, Math.min(x, hi))

function instrument({ root, signal }, description, paint) {
  root.innerHTML = `<div class="wb-visual"><canvas role="img" aria-label="${description}"
    style="display:block;width:100%;height:210px"></canvas></div><div class="wb-controls"></div>`
  const canvas = root.querySelector('canvas')
  const c = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const palette = {}
  const updatePalette = () => {
    const css = getComputedStyle(canvas)
    for (const name of ['ink', 'muted', 'accent', 'alt', 'paper', 'line']) {
      palette[name] = css.getPropertyValue('--wb-' + name).trim()
    }
  }
  function line(x, y, x2, y2, color, size = 1, dash = []) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    stroke(color, size, dash)
  }
  function stroke(color, size, dash = []) {
    c.strokeStyle = color
    c.lineWidth = size
    c.setLineDash(dash)
    c.stroke()
  }
  function circle(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  function text(label, x, y, color = palette.ink, size = 13) {
    c.fillStyle = color
    c.font = `600 ${size}px "Be Vietnam Pro", sans-serif`
    c.textAlign = 'center'
    c.fillText(label, x, y)
  }
  const draw = { c, line, stroke, circle, text, palette }
  let frame, last, active = false
  function render(time) {
    const dt = last == null || reduced.matches ? 0 : Math.min(0.05, Math.max(0, (time - last) / 1000))
    last = time
    c.clearRect(0, 0, draw.w, 210)
    frame = paint(draw, dt, reduced.matches) && !reduced.matches ? requestAnimationFrame(render) : null
  }
  function refresh() {
    if (active && !frame) frame = requestAnimationFrame(render)
  }
  const visibility = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting
    if (!active) {
      cancelAnimationFrame(frame)
      frame = last = null
    } else refresh()
  })
  visibility.observe(canvas)
  const size = new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio, 3)
    draw.w = canvas.clientWidth
    if (!draw.w) return
    canvas.width = Math.round(draw.w * dpr)
    canvas.height = 210 * dpr
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.lineCap = 'round'
    updatePalette()
    // Resizing clears the canvas. Restore the still frame before the browser
    // paints, even if the visibility observer hasn't delivered its first entry.
    if (palette.accent) paint(draw, 0, reduced.matches)
    refresh()
  })
  size.observe(canvas)
  const theme = new MutationObserver(() => { updatePalette(); refresh() })
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  reduced.addEventListener('change', refresh, { signal })
  signal.addEventListener('abort', () => {
    active = false
    cancelAnimationFrame(frame)
    visibility.disconnect()
    size.disconnect()
    theme.disconnect()
  })
  return { canvas, controls: root.querySelector('.wb-controls'), refresh }
}

function slider(controls, name, min, max, value, display, onChange) {
  const label = document.createElement('label')
  label.style.cssText = 'flex:1;min-width:0;display:grid;align-items:center;text-align:center'
  label.innerHTML = `<span class="wb-readout"></span><input type="range" aria-label="${name}" min="${min}" max="${max}" value="${value}" style="width:100%;min-width:0">`
  controls.append(label)
  const input = label.lastElementChild
  function set(n) {
    input.value = n
    const value = input.valueAsNumber
    input.setAttribute('aria-valuetext', display(value))
    label.firstElementChild.textContent = name + ' ' + display(value)
    onChange(value)
  }
  input.oninput = () => set(input.value)
  return set
}

function car({ c, circle, palette: p }, x) {
  c.save()
  c.translate(x, 85)
  c.fillStyle = p.accent
  c.fill(new Path2D('M-35 -7 Q-38 -21 -30 -24 L-17 -35 Q-14 -38 2 -37 Q10 -37 23 -24 Q36 -22 36 -12 L34 -6 H-33Z'))
  c.fillStyle = p.paper
  c.fill(new Path2D('M-24 -24 L-14 -33 H-5 V-24Z M-2 -33 Q8 -34 17 -24 H-2Z M25 -20 L32 -18 V-15 H26Z'))
  for (const wheel of [-21, 21]) {
    circle(wheel, -8, 10, p.paper)
    circle(wheel, -8, 8, p.ink)
    circle(wheel, -8, 3, p.paper)
  }
  c.restore()
}

function motion(ctx) {
  let a = 5, b = 2
  if (ctx.fresh) {
    do {
      a = ctx.rand(4, 9)
      b = ctx.rand(1, a - 1)
    } while (a === ctx.previous?.a && b === ctx.previous?.b)
  }
  let t = 0, running = false
  const lab = instrument(ctx, 'Xe chuyển động theo chiều dương rồi lùi lại trên trục mét.', (d, dt, still) => {
    const { c, w, line, circle, text, palette: p } = d
    const x = m => 44 + m / a * (w - 88)
    if (running) t = still ? 2 : clamp(t + dt * 1.35, 2)
    const forward = a * clamp(t)
    const back = b * clamp(t - 1)
    c.save()
    c.globalAlpha = .12
    circle(w * .74, 46, 26, p.alt)
    c.fillStyle = p.accent
    for (const [i, height] of [[.25, 29], [.45, 52], [.86, 45]]) {
      c.beginPath()
      c.moveTo(w * (i - .25), 84)
      c.quadraticCurveTo(w * i, height - 32, w * (i + .25), 84)
      c.fill()
    }
    c.restore()
    line(14, 86, w - 14, 86, p.ink, 2)
    for (let m = 0; m <= a; m++) {
      line(x(m), 86, x(m), 94, p.ink, 1.5)
      text(m, x(m), 111)
    }
    text('m', w - 18, 111, p.muted)
    car(d, x(forward - back))
    function arrow(start, end, y, color) {
      const head = Math.sign(end - start) * 7
      line(start, y, end, y, color, 3)
      line(end - head, y - 5, end, y, color, 3)
      line(end - head, y + 5, end, y, color, 3)
    }
    if (t === 0) {
      arrow(x(0), x(a), 137, p.accent)
      arrow(x(a), x(a-b), 161, p.alt)
      text('Đi +' + a + ' m', w / 2, 130, p.accent)
      text('Lùi −' + b + ' m', Math.min(w - 52, x(a-b/2)), 185, p.alt)
    } else {
      text('s', 21, 151, p.accent, 17)
      text('d', 21, 189, p.alt, 17)
      arrow(x(0), x(forward), 135, p.accent)
      if (back) arrow(x(a), x(a-back), 155, p.accent)
      arrow(x(0), x(forward - back), 184, p.alt)
      if (t === 2) {
        text(`s = ${a+b} m`, w / 2, 129, p.accent)
        text(`d = ${a-b} m`, w / 2, 174, p.alt)
        if (running) {
          running = false
          ctx.explain(`Độ dịch chuyển tính theo chiều đi nên d = ${a} − ${b} = ${a-b} m. Quãng đường cộng cả hai chặng nên s = ${a} + ${b} = ${a+b} m.`)
        }
      }
    }
    return running
  })
  const right = ctx.rand(0, 1)
  function update() {
    ctx.remember({ a, b })
    t = 0
    lab.refresh()
    const options = [`d = ${a-b} m · s = ${a+b} m`, `d = ${a+b} m · s = ${a-b} m`]
    panel.querySelectorAll('button').forEach((button, i) => {
      button.textContent = options[(i + right) % 2]
    })
  }
  const setForward = slider(lab.controls, 'Tiến', 4, 9, a, v => '+' + v + ' m', v => {
    a = v
    lab.controls.querySelectorAll('input')[1].max = a - 1
    setBack(b)
  })
  const setBack = slider(lab.controls, 'Lùi', 1, a - 1, b, v => '−' + v + ' m', v => { b = v; update() })
  const panel = ctx.choices('Độ dịch chuyển d và quãng đường s bằng bao nhiêu?', ['d', 's'], i => {
    ctx.predict(i === right)
    lab.controls.querySelectorAll('input').forEach(input => { input.disabled = true })
    running = true
    lab.refresh()
  })
  setForward(a)
}

function pendulum(ctx) {
  let from = 60, to = 120
  if (ctx.fresh) {
    do {
      from = ctx.rand(5, 12) * 10
      to = ctx.rand(4, 14) * 10
    } while (Math.abs(from - to) < 30 || (from === ctx.previous?.from && to === ctx.previous?.to))
  }
  ctx.remember({ from, to })
  // Small-angle model with a 12° amplitude. Integrate phase so dragging
  // the length control changes the rate without a discontinuous jump.
  const period = cm => tau * Math.sqrt(cm / 981)
  let length = from, phase = 0
  const lab = instrument(ctx, 'Con lắc đơn và đồ thị li độ góc theo thời gian.', (d, dt) => {
    const { w, c, line, circle, text, stroke, palette: p } = d
    const pivot = w * .22
    const radius = length * 1.05
    phase += dt * tau / period(length)
    const angle = tau / 30 * Math.cos(phase)
    const x = pivot + radius * Math.sin(angle)
    const y = 32 + radius * Math.cos(angle)
    line(pivot - 44, 25, pivot + 44, 25, p.ink, 6)
    line(pivot, 32, pivot, 184, p.muted, 1, [3, 5])
    c.beginPath()
    c.arc(pivot, 32, radius, tau * .19, tau * .31)
    stroke(p.alt, 1.5, [3, 5])
    line(pivot, 32, x, y, p.ink, 2)
    circle(pivot, 32, 6, p.ink)
    circle(pivot, 32, 3, p.paper)
    const bob = c.createRadialGradient(x-5, y-6, 0, x, y, 15)
    bob.addColorStop(0, p.paper)
    bob.addColorStop(.4, p.accent)
    bob.addColorStop(1, p.ink)
    circle(x, y, 15, bob)
    const left = w * .50, width = w - left - 24
    text('Góc lệch (°)', left + width/2, 36, p.accent, 16)
    text('12°', left - 19, 73, p.muted, 12)
    text('−12°', left - 19, 153, p.muted, 12)
    for (let i = 0; i <= 4; i++) {
      const vx = left + width * i/4
      line(vx, 60, vx, 160, p.line)
      text(i + 's', vx, 183, p.muted, 12)
    }
    line(left, 110, w - 24, 110, p.muted)
    const wave = t => 110 - Math.cos(phase + tau * t / period(length)) * 40
    c.beginPath()
    for (let i = 0; i <= width; i++) c.lineTo(left + i, wave(4 * i / width))
    stroke(p.accent, 2.5)
    circle(left, wave(0), 5, p.alt)
    return true
  })
  const set = slider(lab.controls, 'Chiều dài', 40, 140, length, v => fmt(v/100) + ' m · T = ' + fmt(period(v)) + ' s', v => {
    length = v
    lab.refresh()
  })
  set(from)
  ctx.choices(`Đổi chiều dài dây từ ${fmt(from/100)} m sang ${fmt(to/100)} m, chu kì T sẽ thế nào?`, ['Tăng', 'Giảm', 'Không đổi'], i => {
    ctx.predict(i === (to > from ? 0 : 1))
    set(to)
    ctx.explain(`Với góc nhỏ, T = 2π√(l/g). Khi l ${to > from ? 'tăng' : 'giảm'}, T đổi từ ${fmt(period(from))} s sang ${fmt(period(to))} s. Kéo thanh trượt để thử với chiều dài khác.`)
  })
}

function boyle(ctx) {
  let from = 4, to = 2
  if (ctx.fresh) {
    do {
      from = ctx.rand(3, 5)
      to = ctx.rand(1, from - 1)
    } while (from === ctx.previous?.from && to === ctx.previous?.to)
  }
  ctx.remember({ from, to })
  const pressure = v => 100 * from / v
  const kPa = v => Math.round(pressure(v)) + ' kPa'
  const height = 25, base = 177
  const particles = Array.from({ length: 32 }, () => ({
    x: Math.random(), y: Math.random(), a: Math.random() * tau
  }))
  // Mirror coordinates at the cylinder walls. Speed stays independent
  // of piston height at constant temperature.
  const bounce = x => Math.abs(((x % 2 + 2) % 2) - 1)
  let volume = from
  const lab = instrument(ctx, 'Kéo pít-tông lên xuống để xem sự thay đổi trên đồ thị P–V.', drawPiston)
  function drawPiston({ w, c, line, circle, text, stroke, palette: p }, dt) {
    const center = w * .21, r = Math.min(center - 16, 103)
    const lid = base - height * volume
    c.save()
    c.globalAlpha = .11
    c.fillStyle = p.accent
    c.fillRect(center - r, lid, r * 2, base - lid)
    c.restore()
    particles.forEach((dot, i) => {
      dot.x += Math.cos(dot.a) * dt * 49 / (r * 2 - 12)
      dot.y += Math.sin(dot.a) * dt * 49 / (base - lid - 12)
      circle(center - r + 6 + bounce(dot.x) * (r * 2 - 12),
        lid + 6 + bounce(dot.y) * (base - lid - 12), 3, i % 4 ? p.accent : p.alt)
    })
    for (const x of [center-r, center+r]) line(x, 35, x, base, p.ink, 2)
    line(center-r, base, center+r, base, p.ink, 2)
    line(center, 8, center, lid - 8, p.ink, 12)
    line(center, 8, center, lid - 8, p.muted, 5)
    line(center-r+8, lid - 8, center+r-8, lid - 8, p.accent, 16)
    for (const dy of [6, 10]) line(center-15, lid-dy, center+15, lid-dy, p.paper, 2)
    text('V = ' + fmt(volume, 1) + ' L', center, 198)
    const left = w * .48
    const x = v => left + (w - left - 23) * v/5
    const y = v => base - pressure(v) * 118 / pressure(1)
    text('P = ' + kPa(volume), (left + x(5)) / 2, 31, p.accent, 18)
    for (let i = 0; i <= 5; i++) {
      line(x(i), 50, x(i), base, i ? p.line : p.ink)
      text(i, x(i), 198, p.muted)
    }
    text('P', left, 41)
    text('V', w - 10, base + 4)
    line(left, base, x(5), base, p.ink)
    c.beginPath()
    for (let i = 20; i <= 100; i++) c.lineTo(x(i/20), y(i/20))
    stroke(p.accent, 2.5)
    line(left, y(volume), x(volume), y(volume), p.alt, 1.5, [3, 4])
    line(x(volume), base, x(volume), y(volume), p.alt, 1.5, [3, 4])
    circle(x(volume), y(volume), 7, p.paper)
    circle(x(volume), y(volume), 5, p.alt)
    return true
  }
  const set = slider(lab.controls, 'Thể tích', 10, 50, from * 10, v => fmt(v/10, 1) + ' L · ' + kPa(v/10), v => {
    volume = v / 10
    lab.refresh()
  })
  set(from * 10)
  const canvas = lab.canvas
  canvas.style.touchAction = 'pan-x'
  canvas.style.cursor = 'ns-resize'
  const drag = e => set(Math.round(10 * (base - (e.clientY - canvas.getBoundingClientRect().top) - 8) / height))
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId)
    drag(e)
  }
  canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId)) drag(e) }
  const answers = [kPa(to), '100 kPa', Math.round(100 * to / from) + ' kPa']
  const right = ctx.rand(0, 2)
  ctx.choices(`Nén đẳng nhiệt từ ${from} L ở 100 kPa xuống ${to} L. Áp suất mới là bao nhiêu?`,
    answers.map((_, i) => answers[(i + 3 - right) % 3]), i => {
      ctx.predict(i === right)
      set(to * 10)
      ctx.explain(`Với lượng khí và nhiệt độ không đổi, P·V = hằng số. P₂ = P₁·V₁/V₂ = 100 × ${from}/${to} ≈ ${kPa(to)}. Kéo pít-tông để thử tiếp.`)
    })
}

export const labs = { motion, pendulum, boyle }
