/**
 * TeenSchools 2027 — Arena Stage Interactive UI Engines
 * Ported directly from:
 *  - LucianLabs #039 Sliding Pill Tabs (offsetLeft/offsetWidth spring glide)
 *  - LucianLabs #228 Cursor-Lit Glowing Card Borders (shared radial spotlight across gaps)
 *  - Pin-UI Odometer vertical digit strip counter
 */

export function wireSlidingTabs(container) {
  if (!container) return { sync() {} }
  const pill = container.querySelector('.u039-pill')
  const tabs = [...container.querySelectorAll('.u039-tab')]

  function sync() {
    if (!pill || !tabs.length) return
    const active = tabs.find(t => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true') || tabs[0]
    if (!active) return
    pill.style.setProperty('--x', `${active.offsetLeft}px`)
    pill.style.setProperty('--w', `${active.offsetWidth}px`)
  }

  const ro = new ResizeObserver(sync)
  ro.observe(container)
  requestAnimationFrame(() => requestAnimationFrame(sync))

  return { sync, destroy: () => ro.disconnect() }
}

export function wireGlowCards(grid) {
  if (!grid) return { destroy() {} }
  const cards = [...grid.querySelectorAll('.u228-c')]
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let p = { x: -500, y: -500 }
  let o = 0
  let oT = 0
  let raf = 0
  let last = 0

  function apply() {
    const rb = grid.getBoundingClientRect()
    cards.forEach(el => {
      const r = el.getBoundingClientRect()
      const lx = p.x - (r.left - rb.left)
      const ly = p.y - (r.top - rb.top)
      el.style.setProperty('--cx', `${lx.toFixed(1)}px`)
      el.style.setProperty('--cy', `${ly.toFixed(1)}px`)
      el.style.setProperty('--o', o.toFixed(3))
      if (el.firstElementChild) {
        el.firstElementChild.style.setProperty('--cx', `${(lx - 1.5).toFixed(1)}px`)
        el.firstElementChild.style.setProperty('--cy', `${(ly - 1.5).toFixed(1)}px`)
      }
    })
  }

  function frame(now) {
    raf = 0
    if (!grid.isConnected) return
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    o += (oT - o) * (rm ? 1 : Math.min(1, dt * (oT ? 9 : 3)))
    apply()
    if (Math.abs(oT - o) > 0.005) raf = requestAnimationFrame(frame)
  }

  function kick() {
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  const onMove = e => {
    const b = grid.getBoundingClientRect()
    p = { x: e.clientX - b.left, y: e.clientY - b.top }
    oT = 1
    apply()
    kick()
  }
  const onLeave = () => {
    oT = 0
    kick()
  }

  grid.addEventListener('pointermove', onMove)
  grid.addEventListener('pointerleave', onLeave)
  return {
    destroy() {
      cancelAnimationFrame(raf)
      grid.removeEventListener('pointermove', onMove)
      grid.removeEventListener('pointerleave', onLeave)
    },
  }
}

export function createOdometer(el, initialValue = 200000, unit = 'điểm') {
  if (!el) return { set() {} }
  let current = ''

  function format(val) {
    return Number(val || 0).toLocaleString('vi-VN')
  }

  function set(val) {
    const str = format(val)
    if (str === current) return
    const prevDigits = current.replace(/\D/g, '')
    const nextDigits = str.replace(/\D/g, '')
    const needsRebuild = prevDigits.length !== nextDigits.length || !el.querySelector('.ts-odo-strip')

    if (needsRebuild) {
      el.innerHTML = ''
      for (const ch of str) {
        if (/\d/.test(ch)) {
          const col = document.createElement('span')
          col.className = 'ts-odo-col'
          const strip = document.createElement('span')
          strip.className = 'ts-odo-strip'
          for (let d = 0; d <= 9; d++) {
            const cell = document.createElement('span')
            cell.textContent = String(d)
            strip.appendChild(cell)
          }
          col.appendChild(strip)
          el.appendChild(col)
        } else {
          const sep = document.createElement('span')
          sep.className = 'ts-odo-sep'
          sep.textContent = ch
          el.appendChild(sep)
        }
      }
      if (unit) {
        const u = document.createElement('span')
        u.className = 'ts-odo-unit'
        u.textContent = unit
        el.appendChild(u)
      }
    }

    const strips = [...el.querySelectorAll('.ts-odo-strip')]
    let idx = 0
    for (const ch of str) {
      if (/\d/.test(ch) && strips[idx]) {
        const strip = strips[idx]
        const d = Number(ch)
        requestAnimationFrame(() => {
          strip.style.transform = `translateY(${-d * 1.05}em)`
        })
        idx++
      }
    }
    current = str
  }

  set(initialValue)
  return { set }
}
