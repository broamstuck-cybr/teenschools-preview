const signed = value => value < 0 ? '−' + Math.abs(value) : String(value)
const term = value => value === 0 ? '' : (value < 0 ? ' − ' : ' + ') + Math.abs(value)

function parabola(ctx) {
  const { root, signal, rand, previous } = ctx
  let x = 2, y = -1, a = 1
  if (ctx.fresh) {
    do {
      x = rand(-4, 4)
      y = rand(-3, 3)
    } while (!x || (x === previous?.x && y === previous?.y))
    a = [1, -1, 2, -2][rand(0, 3)]
  }
  ctx.remember({ x, y })
  root.innerHTML = `
    <div class="wb-visual wb-graph">
      <canvas role="img" style="display:block;width:100%;height:242px;touch-action:none;cursor:grab"></canvas>
      <div class="wb-controls wb-readout"><output></output><output></output></div>
    </div>
    <div class="wb-controls">
      <label><span>h</span><input type="range" min="-4" max="4" value="-2" aria-label="Hoành độ h"></label>
      <label><span>k</span><input type="range" min="-3" max="3" value="1" aria-label="Tung độ k"></label>
    </div>`
  const canvas = root.querySelector('canvas')
  const c = canvas.getContext('2d')
  const [horizontal, vertical] = root.querySelectorAll('input')
  const [equation, delta] = root.querySelectorAll('output')
  const target = `M(${signed(x)}, ${signed(y)})`
  let ox, oy, unit, h, k, predicted = false, complete = false
  const question = ctx.choices(`Khi đỉnh trùng ${target}, biệt thức Δ có dấu gì?`,
    ['Δ < 0', 'Δ = 0', 'Δ > 0'], i => {
      predicted = true
      ctx.predict(i === 1 + Math.sign(-a * y))
      update()
    }).firstChild

  function update() {
    h = horizontal.valueAsNumber
    k = vertical.valueAsNumber
    horizontal.previousElementSibling.textContent = 'h = ' + signed(h)
    vertical.previousElementSibling.textContent = 'k = ' + signed(k)
    const factor = a === 1 ? '' : a === -1 ? '−' : signed(a)
    equation.textContent = 'y = ' + factor + (h ? '(x' + term(-h) + ')' : 'x') + '²' + term(k)
    delta.textContent = 'Δ = ' + signed(-4 * a * k)
    canvas.setAttribute('aria-label', `Đỉnh I(${h}, ${k}). Kéo đỉnh tới ${target} hoặc dùng hai thanh trượt h, k.`)
    const hit = h === x && k === y
    if (predicted && !complete) {
      question.textContent = hit ? 'Đỉnh I đã trùng ' + target + '.' : 'Kéo đỉnh I đến ' + target + ' hoặc chỉnh h, k.'
      if (hit) {
        complete = true
        ctx.explain(`Trong y = a(x − h)² + k, đỉnh là I(h, k). Vì x − h = 0 khi x = h, nên (x${term(-x)})² cho h = ${signed(x)}. Tại M, Δ = −4ak = ${signed(-4*a*y)}. Đồ thị ${a*y > 0 ? 'không cắt' : a*y < 0 ? 'cắt tại hai điểm trên' : 'tiếp xúc với'} trục hoành.`)
      }
    } else if (complete) question.textContent = hit ? 'Đỉnh I đã trùng ' + target + '.' : 'Thử đổi h, k và quan sát dấu của Δ.'
    draw()
  }

  function draw() {
    const { width: w, height: height } = canvas.getBoundingClientRect()
    if (!w || !height) return
    const dpr = Math.min(devicePixelRatio, 2)
    ox = Math.round(w / 2)
    oy = Math.round(height / 2)
    unit = Math.floor(Math.min(w / 12, height / 9))
    if (unit < 1) return
    canvas.width = w * dpr
    canvas.height = height * dpr
    c.scale(dpr, dpr)
    const css = getComputedStyle(canvas)
    const color = name => css.getPropertyValue('--wb-' + name).trim()
    const X = v => ox + v * unit
    const Y = v => oy - v * unit
    const line = (x1,y1,x2,y2,stroke,weight) => {
      c.beginPath()
      c.moveTo(x1,y1)
      c.lineTo(x2,y2)
      c.strokeStyle = stroke
      c.lineWidth = weight
      c.stroke()
    }
    const font = css.getPropertyValue('--os-font-mono')
    c.font = '500 11px ' + font
    c.fillStyle = color('muted')
    for (let i = -Math.floor(ox/unit); i <= ox/unit; i++) {
      line(X(i), 0, X(i), height, color('line'), .6)
      if (i && Math.abs(i) <= 4) c.fillText(signed(i), X(i) - 5, oy + 15)
    }
    for (let i = -4; i <= 4; i++) {
      line(0, Y(i), w, Y(i), color('line'), .6)
      if (i && Math.abs(i) <= 3) c.fillText(signed(i), ox - 18, Y(i) + 4)
    }
    line(0,oy,w,oy,color('muted'),1)
    line(ox,0,ox,height,color('muted'),1)
    c.fillText('x',w - 16,oy - 8)
    c.fillText('y',ox + 9,16)
    c.fillText('0',ox - 12,oy + 15)
    c.beginPath()
    for (let i = -4; i <= 4; i += .025) c.lineTo(X(h + i), Y(a * i * i + k))
    c.strokeStyle = color('accent')
    c.lineWidth = 3
    c.stroke()
    const hit = h === x && k === y
    const occupied = [[X(h), Y(k)], [X(x), Y(y)]].map(([cx, cy]) =>
      ({ left: cx - 13, right: cx + 13, top: cy - 13, bottom: cy + 13 }))
    occupied.push(
      { left: ox + 6, right: ox + 19, top: 3, bottom: 20 },
      { left: w - 20, right: w, top: oy - 22, bottom: oy }
    )
    function point(u,v,label,tint,r) {
      const px = X(u), py = Y(v)
      c.beginPath()
      c.arc(px,py,r,0,2*Math.PI)
      c.fillStyle = color('paper')
      c.fill()
      c.strokeStyle = color(tint)
      c.stroke()
      c.font = 'bold 13px ' + font
      // Keep the y ticks on the left of the origin clear, even at the drag limits.
      const width = Math.min(Math.ceil(c.measureText(label).width) + 12, ox - 28)
      const left = u < 0 ? Math.max(4, px - width - 14) : Math.min(w - width - 4, px + 14)
      const right = left + width
      const direction = v >= 0 ? -1 : 1
      for (let i = 0; i < 2 * height / 12; i++) {
        const offset = 23 + 12 * Math.floor(i / 2)
        const cy = py + (i % 2 ? -direction : direction) * offset
        const top = cy - 11, bottom = cy + 11
        if (top < 2 || bottom > height - 2 || (bottom > oy - 2 && top < oy + 20)) continue
        if (occupied.some(b => left < b.right && right > b.left && top < b.bottom && bottom > b.top)) continue
        occupied.push({ left, right, top, bottom })
        c.beginPath()
        c.roundRect(left, top, width, 22, 11)
        c.fillStyle = color('paper')
        c.fill()
        c.strokeStyle = color('line')
        c.lineWidth = 1
        c.stroke()
        c.fillStyle = color(tint)
        c.fillText(label, left + 6, cy + 4, width - 12)
        c.lineWidth = 3
        break
      }
    }
    point(h,k,(hit ? 'I = M' : 'I') + '(' + signed(h) + ', ' + signed(k) + ')','accent',10)
    if (!hit) point(x,y,target,'alt',7)
  }

  horizontal.oninput = vertical.oninput = update
  canvas.onpointerdown = e => {
    if (Math.hypot(e.offsetX - ox - h*unit, e.offsetY - oy + k*unit) > 28) return
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    horizontal.value = Math.round((e.offsetX - ox) / unit)
    vertical.value = Math.round((oy - e.offsetY) / unit)
    update()
  }
  canvas.onlostpointercapture = () => { canvas.style.cursor = 'grab' }
  const resize = new ResizeObserver(draw)
  resize.observe(canvas)
  const theme = new MutationObserver(draw)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  signal.addEventListener('abort', () => { resize.disconnect(); theme.disconnect() })
  update()
}

export const labs = { parabola }
