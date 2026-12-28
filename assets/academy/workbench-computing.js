// These small traces are generated alongside the displayed Python. No eval or interpreter.
function rangeTrace({ start, step }, sum) {
  const stop = start + 3 * step
  const values = [start, start + step, start + 2 * step]
  const loop = `for i in range(${start}, ${stop}, ${step}):`
  const lines = sum ? ['s = 0', loop, '    s += i', 'print(s)'] : [loop, '    print(i)']
  const frames = []
  let s = 0
  if (sum) frames.push([0, { s }])
  for (const i of values) {
    if (sum) {
      frames.push([1, { i, s }])
      s += i
      frames.push([2, { i, s }])
    } else {
      frames.push([0, { i }], [1, { i }, i])
    }
  }
  if (sum) frames.push([3, { i: values.at(-1), s }, s])
  return {
    lines, frames,
    options: sum ? [s, s + stop, s - start] : [values.join(' '), [...values, stop].join(' '), values.slice(1).join(' ')],
    why: `range bắt đầu từ ${start}, tăng ${step} và dừng trước ${stop}. ` +
      (sum ? `Cộng dồn vào s được ${values.join(' + ')} = ${s}.` : `Ba lần in lần lượt là ${values.join(', ')}.`)
  }
}

function listTrace({ start, step, index }, search) {
  const list = Array.from({ length: 5 }, (_, i) => start + step * i)
  const target = list[index]
  const init = `a = [${list.join(', ')}]`
  if (!search) return {
    list, lines: [init, `i = ${index}`, 'print(a[i])'],
    frames: [[0, {}], [1, { i: index }], [2, { i: index, 'a[i]': target }, target]],
    options: [target, list[index - 1], list[index + 1]],
    why: `Chỉ số bắt đầu từ 0. a[${index}] là phần tử thứ ${index + 1}, có giá trị ${target}.`
  }
  // The target is always present; each branch discards at least half the remaining interval.
  const lines = [init, `x = ${target}`, 'l, r = 0, 4', 'while l < r:', '    m = (l + r) // 2',
    '    if a[m] < x:', '        l = m + 1', '    else: r = m', 'print(l)']
  let l = 0, r = 4, m
  const frames = [[0, {}], [1, { x: target }], [2, { l, r }]]
  const mids = []
  while (l < r) {
    frames.push([3, { l, r, m }])
    m = Math.floor((l + r) / 2)
    mids.push(m)
    frames.push([4, { l, r, m }], [5, { l, r, m }])
    if (list[m] < target) {
      l = m + 1
      frames.push([6, { l, r, m }])
    } else {
      r = m
      frames.push([7, { l, r, m }])
    }
  }
  frames.push([3, { l, r, m }], [8, { l, r }, l])
  return {
    lines, frames, list,
    options: [l, l + 1, l ? l - 1 : 2],
    why: `Các chỉ số giữa là ${mids.join(', ')}. Nếu a[m] < ${target}, bỏ cả nửa trái đến m. Nếu không, giữ m làm biên phải. Khi l = r = ${l}, a[l] = ${target}.`
  }
}

function pick(ctx, prompt, options, onChoice) {
  const answer = ctx.rand(0, options.length - 1)
  const ordered = options.map(String)
  ordered.splice(answer, 0, ordered.shift())
  ctx.choices(prompt, ordered, i => onChoice(i === answer))
}

function trace(ctx, dsa = false) {
  const { root, fresh, previous, rand } = ctx
  const modes = { range: 'Vòng lặp', sum: 'Cộng dồn', index: 'Chỉ số' }
  const mode = dsa ? 'binary' : Object.hasOwn(modes, ctx.variant) ? ctx.variant : 'range'
  const problem = {
    start: fresh ? rand(1, 7) : 2,
    step: fresh ? rand(1, 4) : 2,
    index: fresh ? (dsa ? rand(0, 4) : rand(1, 3)) : 3, mode
  }
  if (fresh && problem.start === previous?.start) problem.start = problem.start % 7 + 1
  if (fresh && problem.index === previous?.index) {
    problem.index = dsa ? (problem.index + 1) % 5 : problem.index % 3 + 1
  }
  ctx.remember(problem)
  const { lines, frames, list, options, why } = dsa || mode === 'index'
    ? listTrace(problem, dsa) : rangeTrace(problem, mode === 'sum')
  root.innerHTML = `
    <div class="wb-visual wc-trace">
      <div class="wc-editor">
        <div class="wc-file">${dsa ? 'tim_kiem' : mode}.py <span></span></div>
        <div class="wc-source"></div>
      </div>
      <div class="wc-log">
        <strong>Bảng biến</strong>
        <table aria-label="Biến và giá trị" aria-live="polite"><tbody></tbody></table>
        <strong>Kết quả in</strong>
        <output aria-label="Kết quả in">…</output>
      </div>
      ${list ? `<div class="wc-array">${list.map((x, i) => `<span><small>${i}</small>${x}</span>`).join('')}</div>` : ''}
    </div>`
  const source = root.querySelector('.wc-source')
  if (!dsa) {
    const tabs = document.createElement('div')
    tabs.className = 'wb-controls wc-modes'
    for (const [key, title] of Object.entries(modes)) {
      const tab = document.createElement('button')
      tab.textContent = title
      tab.setAttribute('aria-pressed', String(key === mode))
      tab.onclick = () => { if (key !== mode) ctx.switchVariant(key) }
      tabs.append(tab)
    }
    root.prepend(tabs)
  }
  lines.forEach(line => {
    const el = document.createElement('div')
    line.split(/(\b(?:for|in|print|range|if|while|else)\b|\d+)/).forEach((part, i) => {
      if (i % 2 === 0) return el.append(part)
      const token = document.createElement(/^\d/.test(part) ? 'b' : 'i')
      token.textContent = part
      el.append(token)
    })
    source.append(el)
  })
  const step = document.createElement('button')
  step.className = 'wb-primary'
  step.textContent = 'Chạy từng bước'
  step.disabled = true
  pick(ctx, 'Dự đoán kết quả in ra', options, correct => {
    ctx.predict(correct, dsa ? undefined : mode, modes[mode])
    step.disabled = false
  })
  const controls = document.createElement('div')
  controls.className = 'wb-controls'
  controls.append(step)
  root.append(controls)
  const table = root.querySelector('tbody')
  const names = dsa ? ['x', 'l', 'r', 'm'] : mode === 'sum' ? ['i', 's'] : mode === 'index' ? ['i', 'a[i]'] : ['i']
  table.innerHTML = names.map(key => `<tr><th scope="row">${key}</th><td>—</td></tr>`).join('')
  const output = root.querySelector('output')
  const counter = root.querySelector('.wc-file span')
  const cells = root.querySelectorAll('.wc-array span')
  let next = 0
  const printed = []
  step.onclick = () => {
    const [line, vars, value] = frames[next++]
    counter.textContent = `Bước ${next}/${frames.length}`
    Array.from(source.children).forEach((row, i) => row.classList.toggle('wc-current', i === line))
    names.forEach((key, i) => {
      if (vars[key] !== undefined) table.rows[i].cells[1].textContent = vars[key]
    })
    cells.forEach((cell, i) => {
      const pointer = vars.i ?? (vars.l === vars.r ? vars.l : vars.m)
      cell.classList.toggle('wc-hit', i === pointer && !(i < vars.l || i > vars.r))
      cell.classList.toggle('wc-out', i < vars.l || i > vars.r)
    })
    if (value !== undefined) {
      printed.push(value)
      output.textContent = printed.join('  ')
    }
    if (next === frames.length) {
      step.disabled = true
      ctx.explain(why)
    }
  }
}

function scratch(ctx) {
  const { root, rand, previous, fresh, signal } = ctx
  let size = fresh ? rand(2, 8) * 10 : 40
  if (fresh && size === previous?.size) size = size === 80 ? 20 : size + 10
  const loops = fresh ? rand(2, 3) : 2
  const x = loops === 2 ? size : 0
  const points = [[0, 0], [size, 0], [size, size], [0, size]]
  ctx.remember({ size, loops })
  root.innerHTML = `
    <div class="wb-visual wc-flight">
      <div class="wc-blocks">
        <div class="wc-start">Hướng phải</div>
        <div class="wc-repeat">Lặp <b>${loops}</b> lần
          <div class="wc-move">Đi <b>${size}</b> bước</div>
          <div class="wc-turn">Xoay trái <b>90°</b></div>
        </div>
      </div>
      <div class="wc-plane">
        <svg viewBox="-30 -124 154 154" role="img" aria-label="Máy bay xuất phát ở gốc tọa độ, hướng sang phải">
          <path fill="none" stroke="currentColor" d="M-25 0H115l-5 -3m5 3l-5 3 M0 25V-115l-3 5m3 -5l3 5"/>
          <g fill="currentColor" font-size="12" font-weight="700">
            <text x="106" y="15">x</text><text x="-16" y="-106">y</text>
            <text x="84" y="15" text-anchor="middle">${size}</text>
            <text x="-6" y="-80" text-anchor="end">${size}</text>
          </g>
          <path fill="none" stroke="currentColor" stroke-dasharray="3 4" d="M0 -84H84V0"/>
          <polyline fill="none" stroke="var(--wb-accent)" stroke-width="3" stroke-linejoin="round"/>
          <g class="wc-sprite">
            <path d="M-14 -12L17 0L-14 12L-9 0Z" fill="var(--wb-accent)" stroke="var(--wb-paper)" stroke-width="1.5"/>
            <path d="M-9 0H12L-13 10Z" fill="var(--wb-ink)"/>
          </g>
        </svg>
        <output class="wb-readout">(0, 0)</output>
      </div>
    </div>`
  const run = document.createElement('button')
  run.className = 'wb-primary'
  run.textContent = 'Chạy khối lệnh'
  run.disabled = true
  pick(ctx, 'Từ (0, 0), máy bay sẽ dừng ở đâu?',
    [`(${x}, ${size})`, `(${size - x}, ${size})`, `(${size}, 0)`], correct => {
      ctx.predict(correct)
      run.disabled = false
    })
  const controls = document.createElement('div')
  controls.className = 'wb-controls'
  controls.append(run)
  root.append(controls)
  const sprite = root.querySelector('.wc-sprite')
  const path = root.querySelector('polyline')
  const readout = root.querySelector('output')
  const move = root.querySelector('.wc-move')
  const turn = root.querySelector('.wc-turn')
  const scale = ([x, y]) => [84 * x / size, -84 * y / size]
  run.onclick = () => {
    run.disabled = true
    const start = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    function frame(time) {
      if (signal.aborted) return
      const elapsed = reduced ? loops : Math.min((time - start) / 1000, loops)
      const i = Math.min(Math.floor(elapsed), loops - 1)
      const travel = Math.min(1, (elapsed - i) / 0.7)
      const angle = i + Math.max(0, (elapsed - i - 0.7) / 0.3)
      const pos = points[i].map((n, j) => n + (points[i + 1][j] - n) * travel)
      sprite.setAttribute('transform', `translate(${scale(pos)}) rotate(${-90 * angle})`)
      path.setAttribute('points', [...points.slice(0, i + 1), pos].map(scale).join(' '))
      readout.textContent = `(${pos.map(Math.round).join(', ')})`
      move.classList.toggle('wc-active', travel < 1)
      turn.classList.toggle('wc-active', travel === 1 && elapsed < loops)
      if (elapsed < loops) requestAnimationFrame(frame)
      else {
        run.disabled = false
        run.textContent = 'Chạy lại'
        ctx.explain(`Đi sang phải rồi đi lên${loops === 3 ? ', sau đó sang trái' : ''}. Máy bay dừng tại (${x}, ${size}). Lệnh xoay cuối chỉ đổi hướng.`)
      }
    }
    frame(start)
  }
}

const drills = [
  ['nắng', 's', 'sớm trải trên sân trường, gió nhẹ lay cành phượng và tiếng chim đánh thức một ngày mới'],
  ['chiều', 'f', 'nay lớp mình cùng chăm vườn cây, tưới những luống rau và dọn sạch lối đi quanh sân'],
  ['biển', 'r', 'xanh trải dài trước mắt, con thuyền nhỏ rẽ sóng ra khơi khi mặt trời vừa lên cao'],
  ['những', 'x', 'trang sách mở ra một thế giới mới, nơi chúng ta có thể cùng nhau đi đến mọi miền'],
  ['bạn', 'j', 'tôi thích ngắm bầu trời đêm và ghi tên các chòm sao vào một cuốn sổ nhỏ']
]

function typing(ctx) {
  const { root, rand, previous, fresh, signal } = ctx
  let index = fresh ? rand(0, drills.length - 1) : 0
  if (fresh && index === previous?.index) index = (index + 1) % drills.length
  const [word, key, rest] = drills[index]
  ctx.remember({ index })
  const target = word + ' ' + rest
  root.innerHTML = `
    <div class="wb-visual wc-drill">
      <div class="wc-metrics">
        <div>Thời gian<strong>10,0 s</strong></div>
        <div>Độ chính xác<strong>—</strong></div>
        <div>Tốc độ<strong>— WPM</strong></div>
      </div>
      <div class="wc-copy" aria-label="${target}">${[...target].map(c => `<span>${c}</span>`).join('')}</div>
    </div>`
  const input = document.createElement('input')
  input.className = 'wc-input'
  input.placeholder = 'Gõ ký tự đầu để tính giờ'
  input.setAttribute('aria-label', 'Gõ lại câu trên trong 10 giây')
  input.spellcheck = false
  input.autocomplete = 'off'
  input.autocapitalize = 'off'
  input.setAttribute('autocorrect', 'off')
  input.disabled = true
  const options = [key, drills[(index + 1) % drills.length][1], drills[(index + 3) % drills.length][1]]
  pick(ctx, `Telex dùng phím nào để đặt dấu thanh cho “${word}”?`, options, correct => {
    ctx.predict(correct)
    input.disabled = false
    input.focus()
  })
  root.append(input)
  const [clock, accuracy, speed] = root.querySelectorAll('.wc-metrics strong')
  const chars = root.querySelector('.wc-copy').children
  let start, timer, count = 0, correct = 0
  function tick() {
    const elapsed = Math.min(10, (performance.now() - start) / 1000)
    clock.textContent = (10 - elapsed).toFixed(1).replace('.', ',') + ' s'
    speed.textContent = elapsed >= 0.5 ? Math.round(correct * 12 / elapsed) + ' WPM' : '— WPM'
    if (elapsed >= 10) {
      clearInterval(timer)
      input.readOnly = true
      ctx.explain(`Phím ${key} đặt dấu thanh cho “${word}”. Bạn gõ đúng ${correct}/${count} ký tự. Mỗi 5 ký tự đúng tính là một từ.`)
    }
  }
  input.onpaste = input.ondrop = e => e.preventDefault()
  input.oninput = () => {
    if (start == null) {
      start = performance.now()
      timer = setInterval(tick, 100)
    }
    // Count composed Vietnamese characters, not the keystrokes used by an IME.
    const typed = [...input.value.normalize('NFC')]
    count = typed.length
    correct = 0
    Array.from(chars).forEach((el, i) => {
      if (typed[i] === target[i]) correct++
      el.className = i === count ? 'wc-caret' : i >= count ? '' : typed[i] === target[i] ? 'wc-ok' : 'wc-error'
    })
    accuracy.textContent = count ? Math.round(100 * correct / count) + '%' : '—'
    tick()
  }
  signal.addEventListener('abort', () => clearInterval(timer), { once: true })
}

export const labs = { python: ctx => trace(ctx), dsa: ctx => trace(ctx, true), scratch, typing }
