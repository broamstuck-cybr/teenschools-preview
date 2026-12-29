// TeenSchools Unified Subpage Shell — Study-First Ergonomics for ALL 29 Subpages
// - Strict single-source ts:theme (Light / Dark) with authentic Pin-UI ThemeSwitch engine
// - Zero heavy 3D Solar backdrop behind lessons/exams/labs/games (study-first performance)
// - Universal Pin-UI Search Card (Ctrl+K / /) indexing all 30 pages + 109 lessons
// - Focus Study Mode (Alt+F), Reading Progress Hairline, Notification Bell, Offline Modal
// - Monochrome Duotone icons, subtle seasonal lights, and editorial footer only where appropriate

import { mountSeasons, seasonFor } from './seasonal-theme.js'
import { icon } from './icons.js'
import { createThemeSwitch } from './pinui-theme-switch-engine.js'
import './christmas-snow.js'

if (!window.__tsSubpageShell) {
  window.__tsSubpageShell = true
  const root = document.documentElement
  root.classList.add('ts-subpage')

  const slug = (location.pathname.split('/').pop() || '').replace(/\.php$/i, '').toLowerCase()
  if (slug) root.dataset.tsPage = slug

  const kindOf = s => {
    if (['hoc_vatly10_online', 'hoc_vatly11_online', 'hoc_vatly12_online', 'hoc_toan10_online', 'hoc_hoahoc_online', 'hoc_python', 'hoc_python_dsa', 'hoc_scratch', 'hoc_gophim', 'vatly_doisong'].includes(s)) return 'lesson'
    if (['luyen_thi', 'luyentoan', 'dangkyltdh', 'tai_lieu', 'download_document'].includes(s)) return 'exam'
    if (['mophong_vatly', 'lab_vatly_3d', 'he_mat_troi', 'python', 'scratch'].includes(s)) return 'lab'
    if (['dau_truong_vat_ly', 'nu_hoang_toan_hoc', 'vua_ban_phim'].includes(s)) return 'game'
    return 'hub'
  }
  const pageKind = kindOf(slug)
  root.dataset.tsKind = pageKind

  const THEME_KEY = 'ts:theme'
  const readTheme = () => {
    try {
      const v = localStorage.getItem(THEME_KEY)
      return v === 'dark' ? 'dark' : 'light'
    } catch { return 'light' }
  }
  const enforceThemeClasses = mode => {
    const dark = mode === 'dark'
    root.dataset.theme = mode
    root.classList.toggle('dark', dark)
    root.classList.toggle('theme-dark', dark)
    root.classList.toggle('light', !dark)
    root.classList.toggle('theme-light', !dark)
    try {
      localStorage.setItem(THEME_KEY, mode)
      localStorage.setItem('teenschools_theme', mode)
    } catch {}
    if (document.body) {
      document.body.classList.toggle('bg-slate-950', dark)
      document.body.classList.toggle('text-slate-100', dark)
      document.body.classList.toggle('bg-slate-50', !dark)
      document.body.classList.toggle('text-slate-900', !dark)
    }
    const pts = document.getElementById('ptsViewportHost')
    if (pts && !pts.classList.contains('is-switching')) pts.dataset.theme = mode
  }
  enforceThemeClasses(readTheme())
  window.getSavedTheme = readTheme
  window.applyThemeMode = mode => enforceThemeClasses((mode || readTheme()) === 'dark' ? 'dark' : 'light')
  window.toggleThemeMode = () => enforceThemeClasses(root.dataset.theme === 'dark' ? 'light' : 'dark')

  // Restore Focus Mode for lessons & exams
  const FOCUS_KEY = 'ts:focus'
  const readFocus = () => {
    try { return sessionStorage.getItem(FOCUS_KEY) === 'on' } catch { return false }
  }
  const setFocus = on => {
    if (on) root.dataset.focus = 'on'
    else delete root.dataset.focus
    try { sessionStorage.setItem(FOCUS_KEY, on ? 'on' : 'off') } catch {}
    const fb = document.getElementById('subFocusBtn')
    if (fb) {
      fb.setAttribute('aria-pressed', String(on))
      fb.setAttribute('aria-label', on ? 'Tắt chế độ tập trung' : 'Bật chế độ tập trung')
    }
  }
  if ((pageKind === 'lesson' || pageKind === 'exam') && readFocus()) setFocus(true)

  const hydrate = (scope = document) => {
    scope.querySelectorAll('[data-icon]').forEach(el => {
      if (el.dataset.iconReady === '1') return
      const name = el.dataset.icon
      const markup = icon(name)
      if (markup) {
        el.innerHTML = markup
        el.dataset.iconReady = '1'
      }
    })
  }

  // Lightweight stardust canvas in Dark Mode ONLY (no heavy 3D Solar backdrop on study pages!)
  const mountVoidStardust = () => {
    if (pageKind === 'lab' || document.getElementById('voidCosmosCanvas')) return
    const canvas = document.createElement('canvas')
    canvas.id = 'voidCosmosCanvas'
    canvas.setAttribute('aria-hidden', 'true')
    document.body.prepend(canvas)
    const ctx = canvas.getContext('2d')
    let cw = 0, ch = 0, dpr = 1, raf = 0, last = 0, pts = []
    const isReduced = () =>
      root.dataset.lite === 'on' ||
      root.dataset.focus === 'on' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches

    const seed = () => {
      const n = cw < 640 ? 22 : 36
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * cw,
        y: Math.random() * ch,
        r: 0.7 + Math.random() * 1.4,
        a: 0.25 + Math.random() * 0.35,
        vy: 3 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 3,
        ph: Math.random() * Math.PI * 2
      }))
    }
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      cw = window.innerWidth
      ch = window.innerHeight
      canvas.width = Math.max(1, Math.round(cw * dpr))
      canvas.height = Math.max(1, Math.round(ch * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seed()
    }
    const draw = (now, dt) => {
      ctx.clearRect(0, 0, cw, ch)
      const t = now * 0.001
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        p.y += p.vy * dt
        p.x += p.vx * dt
        if (p.y > ch + 4) { p.y = -4; p.x = Math.random() * cw }
        if (p.x < -4) p.x = cw + 4
        if (p.x > cw + 4) p.x = -4
        const alpha = p.a * (0.7 + 0.3 * Math.sin(t * 1.1 + p.ph))
        ctx.fillStyle = `rgba(224,242,254,${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const tick = now => {
      raf = 0
      if (root.dataset.theme !== 'dark' || document.hidden || isReduced()) return
      const dt = last ? Math.min(0.05, (now - last) * 0.001) : 0.016
      last = now
      draw(now, dt)
      raf = requestAnimationFrame(tick)
    }
    const sync = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0 }
      if (root.dataset.theme !== 'dark' || isReduced()) return
      last = 0
      draw(performance.now(), 0)
      if (!document.hidden) raf = requestAnimationFrame(tick)
    }
    resize()
    sync()
    window.addEventListener('resize', resize, { passive: true })
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('ts:themechange', sync)
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-focus', 'data-lite'] })
  }

  // Authentic Pin-UI ThemeSwitch mount helper (shared by #mainNavbar and standalone game headers)
  const makePinThemeButton = () => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.id = 'pinThemeBtn'
    btn.className = 'ts-sub-notif-btn ts-sub-theme-btn'
    btn.innerHTML = `
      <svg class="pts-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>
      <svg class="pts-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-15.66 5.66-1.41 1.41m14.14-14.14-1.41 1.41"/></svg>`
    return btn
  }

  const wirePinThemeEngine = btn => {
    const applyState = mode => {
      enforceThemeClasses(mode)
      const dark = mode === 'dark'
      btn.setAttribute('aria-pressed', String(dark))
      btn.setAttribute('aria-label', dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối')
      window.dispatchEvent(new CustomEvent('ts:themechange', { detail: { theme: mode } }))
    }
    applyState(root.dataset.theme)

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
    ptsHost.dataset.theme = root.dataset.theme
    createThemeSwitch({
      root: ptsHost,
      button: btn,
      fx: ptsHost.querySelector('.pts__fx'),
      effect: () => {
        try {
          const v = localStorage.getItem('ts:themeFx')
          return v === 'rain' || v === 'diwali' ? v : 'droplet'
        } catch { return 'droplet' }
      },
      sound: () => {
        try { return localStorage.getItem('ts:lite') !== 'on' } catch { return true }
      },
      onCommit: next => applyState(next)
    })
  }

  // Global Pin-UI Search Card (Ctrl+K / /) indexing all 30 pages + 109 lessons
  const SITE_ITEMS = [
    { href: '/', title: 'Trang chủ TeenSchools Academy', cat: 'Trang chính', group: 'hub' },
    { href: '/teenschools-preview/roadmap.html', title: 'Lộ trình học 4 chặng GDPT 2018', cat: 'Hướng nghiệp', group: 'hub' },
    { href: '/teenschools-preview/founder.html', title: 'Về Thầy Nguyễn Văn Kiểm', cat: 'Hướng nghiệp', group: 'hub' },
    { href: '/teenschools-preview/login.html', title: 'Đăng nhập / Đăng ký tài khoản', cat: 'Trang chính', group: 'hub' },
    { href: '/teenschools-preview/edufit_assessment.html', title: 'EduFit AI · Khảo sát ngành học RIASEC', cat: 'Hướng nghiệp', group: 'hub' },
    { href: '/teenschools-preview/edufit_by_school.html', title: 'EduFit AI · Dự phóng theo trường ĐH', cat: 'Hướng nghiệp', group: 'hub' },
    { href: '/teenschools-preview/edufit_methodology.html', title: 'EduFit AI · Cơ sở khoa học O*NET', cat: 'Hướng nghiệp', group: 'hub' },
    { href: '/teenschools-preview/hoc_vatly10_online.html', title: 'Vật lý 10 Online (32 bài miễn phí)', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_vatly11_online.html', title: 'Vật lý 11 Online (34 bài miễn phí)', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_vatly12_online.html', title: 'Vật lý 12 Online (37 bài miễn phí)', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_toan10_online.html', title: 'Toán 10 Online · Nền tảng & Chuyên đề', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_hoahoc_online.html', title: 'Hóa học Online · Lý thuyết & Bài tập', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_python.html', title: 'Lập trình Python cơ bản (17 bài)', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_python_dsa.html', title: 'Python DSA · Cấu trúc dữ liệu & Giải thuật', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_scratch.html', title: 'Lập trình Scratch 3.0 kéo thả', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/hoc_gophim.html', title: 'Luyện gõ phím 10 ngón', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/vatly_doisong.html', title: 'Vật lý & Đời sống · Hiện tượng quanh ta', cat: 'Bài học', group: 'lesson' },
    { href: '/teenschools-preview/luyen_thi.html', title: 'Phòng luyện thi THPT theo mục tiêu', cat: 'Luyện thi', group: 'exam' },
    { href: '/teenschools-preview/luyentoan.html', title: 'Luyện Toán 10–12 theo chuyên đề', cat: 'Luyện thi', group: 'exam' },
    { href: '/teenschools-preview/dangkyltdh.html', title: 'Đăng ký luyện thi Đại học', cat: 'Luyện thi', group: 'exam' },
    { href: '/teenschools-preview/tai_lieu.html', title: 'Kho tài liệu THPT chuẩn hóa', cat: 'Luyện thi', group: 'exam' },
    { href: '/teenschools-preview/download_document.html', title: 'Tải đề cương & tài liệu học tập', cat: 'Luyện thi', group: 'exam' },
    { href: '/teenschools-preview/he_mat_troi.html', title: 'Hệ Mặt Trời 3D WebGL2 tương tác', cat: 'Phòng lab', group: 'lab' },
    { href: '/teenschools-preview/mophong_vatly.html', title: 'Mô phỏng thí nghiệm Vật lý ảo (28 TN)', cat: 'Phòng lab', group: 'lab' },
    { href: '/teenschools-preview/lab_vatly_3d.html', title: 'Phòng thí nghiệm Vật lý 3D', cat: 'Phòng lab', group: 'lab' },
    { href: '/teenschools-preview/python.html', title: 'Sandbox thực hành Python trực tuyến', cat: 'Phòng lab', group: 'lab' },
    { href: '/teenschools-preview/scratch.html', title: 'Sandbox thực hành Scratch 3.0', cat: 'Phòng lab', group: 'lab' },
    { href: '/teenschools-preview/dau_truong_vat_ly.html', title: 'Vật Lý Vương · Đấu trường 3 chặng', cat: 'Trò chơi', group: 'game' },
    { href: '/teenschools-preview/nu_hoang_toan_hoc.html', title: 'Nữ Hoàng Toán Học · Ai là triệu phú', cat: 'Trò chơi', group: 'game' },
    { href: '/teenschools-preview/vua_ban_phim.html', title: 'Vua Bàn Phím · Đua tốc độ WPM', cat: 'Trò chơi', group: 'game' }
  ]

  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
  let allSearchItems = [...SITE_ITEMS]
  let lessonsLoaded = false

  const mountQuickSearch = () => {
    if (document.getElementById('subQuickSearch')) return
    const dlg = document.createElement('dialog')
    dlg.id = 'subQuickSearch'
    dlg.setAttribute('aria-label', 'Tìm nhanh bài học và công cụ TeenSchools')
    dlg.innerHTML = `
      <div class="psearch__bar">
        <span class="psearch__glass" data-icon="search" aria-hidden="true"></span>
        <input class="psearch__input" id="subSearchInput" type="search" placeholder="Tìm bài học, môn học, phòng lab, đề thi…" aria-label="Tìm nhanh">
        <kbd class="psearch__kbd" aria-hidden="true">Esc</kbd>
        <button type="button" class="psearch__close" id="subSearchClose" aria-label="Đóng" data-icon="close"></button>
      </div>
      <div class="psearch__chips" id="subSearchChips" role="group" aria-label="Lọc theo nhóm">
        <button type="button" class="psearch__chip" data-group="" aria-pressed="true">Tất cả</button>
        <button type="button" class="psearch__chip" data-group="lesson" aria-pressed="false">Bài học</button>
        <button type="button" class="psearch__chip" data-group="exam" aria-pressed="false">Luyện thi</button>
        <button type="button" class="psearch__chip" data-group="lab" aria-pressed="false">Phòng lab</button>
        <button type="button" class="psearch__chip" data-group="game" aria-pressed="false">Trò chơi</button>
        <button type="button" class="psearch__chip" data-group="hub" aria-pressed="false">Hướng nghiệp</button>
      </div>
      <div class="psearch__panel">
        <div id="subSearchResults" role="listbox"></div>
      </div>`
    document.body.appendChild(dlg)
    hydrate(dlg)

    const input = dlg.querySelector('#subSearchInput')
    const list = dlg.querySelector('#subSearchResults')
    let activeGroup = ''
    let activeIdx = 0

    const render = () => {
      const q = norm(input.value.trim())
      const matches = allSearchItems.filter(it => {
        if (activeGroup && it.group !== activeGroup) return false
        if (!q) return true
        return norm(it.title + ' ' + it.cat).includes(q)
      }).slice(0, 60)

      if (!matches.length) {
        list.innerHTML = '<div class="psearch__empty">Không tìm thấy kết quả phù hợp. Thử từ khóa khác nhé.</div>'
        return
      }
      activeIdx = 0
      list.innerHTML = matches.map((it, idx) =>
        `<a href="${it.href}" class="${idx === 0 ? 'is-kbd-active' : ''}" role="option"><div class="res-main"><span class="res-cat">${it.cat}</span><span class="res-title">${it.title}</span></div></a>`
      ).join('')
    }

    const loadLessonsOnce = () => {
      if (lessonsLoaded) return
      lessonsLoaded = true
      fetch('/teenschools-preview/assets/academy/lessons.json')
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (!data || typeof data !== 'object') return
          Object.entries(data).forEach(([href, title]) => {
            allSearchItems.push({
              href: '/' + href.replace(/^\//, ''),
              title: String(title),
              cat: href.includes('vatly10') ? 'Vật lý 10' : href.includes('vatly11') ? 'Vật lý 11' : href.includes('vatly12') ? 'Vật lý 12' : href.includes('python_dsa') ? 'Python DSA' : href.includes('python') ? 'Python' : href.includes('scratch') ? 'Scratch 3.0' : 'Bài học',
              group: 'lesson'
            })
          })
          if (dlg.open) render()
        })
        .catch(() => {})
    }

    const openSearch = () => {
      loadLessonsOnce()
      render()
      if (!dlg.open) dlg.showModal()
      requestAnimationFrame(() => input.focus())
    }
    window.tsOpenQuickSearch = openSearch

    dlg.querySelector('#subSearchClose').addEventListener('click', () => dlg.close())
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
    input.addEventListener('input', render)
    input.addEventListener('keydown', e => {
      const links = [...list.querySelectorAll('a')]
      if (!links.length) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        links[activeIdx]?.classList.remove('is-kbd-active')
        activeIdx = (activeIdx + 1) % links.length
        links[activeIdx].classList.add('is-kbd-active')
        links[activeIdx].scrollIntoView({ block: 'nearest' })
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        links[activeIdx]?.classList.remove('is-kbd-active')
        activeIdx = (activeIdx - 1 + links.length) % links.length
        links[activeIdx].classList.add('is-kbd-active')
        links[activeIdx].scrollIntoView({ block: 'nearest' })
      } else if (e.key === 'Enter' && links[activeIdx]) {
        e.preventDefault()
        location.href = links[activeIdx].href
      }
    })
    dlg.querySelectorAll('#subSearchChips button').forEach(b => {
      b.addEventListener('click', () => {
        activeGroup = b.dataset.group || ''
        dlg.querySelectorAll('#subSearchChips button').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
        render()
      })
    })

    // Global keyboard shortcuts (Ctrl+K / Cmd+K; Alt+F for Focus; "/" outside inputs & typing games)
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && dlg.open) {
        e.preventDefault()
        dlg.close()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (dlg.open) dlg.close()
        else openSearch()
      } else if (e.altKey && e.key.toLowerCase() === 'f' && (pageKind === 'lesson' || pageKind === 'exam')) {
        e.preventDefault()
        setFocus(root.dataset.focus !== 'on')
      } else if (e.key === '/' && !dlg.open && !['vua_ban_phim', 'hoc_gophim'].includes(slug)) {
        const tag = (document.activeElement?.tagName || '').toLowerCase()
        if (!['input', 'textarea', 'select'].includes(tag) && !document.activeElement?.isContentEditable) {
          e.preventDefault()
          openSearch()
        }
      }
    })
  }

  const mountOfflineModal = () => {
    if (document.getElementById('tsOfflineModal')) return
    const dlg = document.createElement('dialog')
    dlg.id = 'tsOfflineModal'
    dlg.setAttribute('aria-labelledby', 'offline-title')
    dlg.innerHTML = `
      <div class="offline-art" aria-hidden="true">
        <svg viewBox="0 0 180 120" fill="none">
          <circle cx="90" cy="70" r="34" fill="url(#subOffPlanet)" stroke="rgba(56,189,248,0.4)" stroke-width="1.5"/>
          <ellipse cx="90" cy="70" rx="64" ry="15" transform="rotate(-14 90 70)" stroke="rgba(125,211,252,0.55)" stroke-width="1.6" stroke-dasharray="6 5"/>
          <path d="M58 28c18-13 46-13 64 0" stroke="rgba(148,197,255,0.45)" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M70 39c11-8 29-8 40 0" stroke="rgba(56,189,248,0.65)" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="60" y1="16" x2="120" y2="54" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
          <circle cx="142" cy="40" r="5" fill="#38bdf8"/>
          <defs>
            <radialGradient id="subOffPlanet" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#38bdf8"/>
              <stop offset="55%" stop-color="#1d4ed8"/>
              <stop offset="100%" stop-color="#0b1020"/>
            </radialGradient>
          </defs>
        </svg>
      </div>
      <h2 id="offline-title">Ôi! Mất kết nối mạng rồi</h2>
      <p class="offline-desc">Đường truyền tạm gián đoạn. Em có thể thử tải lại hoặc tiếp tục xem nội dung đã mở trên máy.</p>
      <div class="offline-actions">
        <button type="button" class="ts-off-btn ts-off-primary" id="offlineRetryBtn">Thử kết nối lại</button>
        <button type="button" class="ts-off-btn ts-off-ghost" id="offlineContinueBtn">Tiếp tục Offline</button>
      </div>`
    document.body.appendChild(dlg)

    const toast = document.createElement('div')
    toast.id = 'tsOnlineToast'
    toast.setAttribute('role', 'status')
    toast.setAttribute('aria-live', 'polite')
    toast.hidden = true
    toast.textContent = 'Đã kết nối mạng trở lại'
    document.body.appendChild(toast)

    let dismissed = false
    const show = (force = false) => { if ((force || !dismissed) && !dlg.open) dlg.showModal() }
    const online = () => {
      if (dlg.open) dlg.close()
      dismissed = false
      toast.hidden = false
      setTimeout(() => { toast.hidden = true }, 2600)
    }
    window.tsShowOffline = () => show(true)
    dlg.querySelector('#offlineRetryBtn').addEventListener('click', () => {
      if (navigator.onLine) online()
      else location.reload()
    })
    dlg.querySelector('#offlineContinueBtn').addEventListener('click', () => {
      dismissed = true
      dlg.close()
    })
    window.addEventListener('offline', () => show(false))
    window.addEventListener('online', online)
  }

  const mountReadingBar = () => {
    if (pageKind === 'lab' || pageKind === 'game' || document.getElementById('tsReadBar')) return
    const bar = document.createElement('div')
    bar.id = 'tsReadBar'
    bar.setAttribute('aria-hidden', 'true')
    document.body.appendChild(bar)
    let ticking = false
    const update = () => {
      ticking = false
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      bar.style.setProperty('--read-p', Math.max(0, Math.min(1, window.scrollY / max)).toFixed(4))
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update) }
    }, { passive: true })
    update()
  }

  const mountLogoMarkAndSeasons = () => {
    const header = document.getElementById('mainNavbar')
    if (header) {
      const logoImg = header.querySelector('a[href*="/teenschools-preview/index.html"] img, a[title*="Trang chủ"] img')
      if (logoImg && !logoImg.parentElement?.classList.contains('logo-mark')) {
        const wrap = document.createElement('span')
        wrap.className = 'logo-mark ts-logo-wrap'
        logoImg.parentNode.insertBefore(wrap, logoImg)
        wrap.appendChild(logoImg)
      }
    }
    try {
      const saved = localStorage.getItem('ts:season:v1')
      root.dataset.season = saved && saved !== 'auto' ? saved : seasonFor()
    } catch {
      root.dataset.season = seasonFor()
    }
    mountSeasons()
  }

  const mountXmasLights = () => {
    if (pageKind === 'lab' || pageKind === 'game' || document.getElementById('xmasLights')) return
    const header = document.getElementById('mainNavbar')
    if (!header) return
    const lights = document.createElement('div')
    lights.id = 'xmasLights'
    lights.setAttribute('aria-hidden', 'true')
    lights.innerHTML = `
      <svg viewBox="0 0 1440 44" preserveAspectRatio="none" fill="none">
        <path d="M-10 4 Q 180 34 360 8 T 720 10 T 1080 10 T 1450 6" stroke="rgba(255,255,255,.32)" stroke-width="1.2"/>
        <circle class="xmas-bulb" cx="65" cy="16" r="3.4" fill="#fde047"/>
        <circle class="xmas-bulb b2" cx="155" cy="21" r="3.1" fill="#38bdf8"/>
        <circle class="xmas-bulb b3" cx="250" cy="18" r="3.4" fill="#7dd3fc"/>
        <circle class="xmas-bulb b4" cx="345" cy="10" r="3" fill="#bae6fd"/>
        <circle class="xmas-bulb" cx="445" cy="22" r="3.4" fill="#fde047"/>
        <circle class="xmas-bulb b2" cx="545" cy="26" r="3.1" fill="#38bdf8"/>
        <circle class="xmas-bulb b3" cx="645" cy="18" r="3.4" fill="#7dd3fc"/>
        <circle class="xmas-bulb b4" cx="745" cy="12" r="3.1" fill="#bae6fd"/>
        <circle class="xmas-bulb" cx="845" cy="24" r="3.4" fill="#fde047"/>
        <circle class="xmas-bulb b2" cx="945" cy="26" r="3.1" fill="#38bdf8"/>
        <circle class="xmas-bulb b3" cx="1045" cy="14" r="3.4" fill="#7dd3fc"/>
        <circle class="xmas-bulb b4" cx="1145" cy="22" r="3.2" fill="#bae6fd"/>
        <circle class="xmas-bulb" cx="1245" cy="24" r="3.4" fill="#38bdf8"/>
        <circle class="xmas-bulb b2" cx="1345" cy="15" r="3.2" fill="#fde047"/>
      </svg>`
    header.insertAdjacentElement('afterend', lights)
  }

  const mountHeaderTools = () => {
    const mainNav = document.getElementById('mainNavbar')
    if (mainNav) {
      const mobileBtn = document.getElementById('mobileMenuBtn')
      const loginBtn = mainNav.querySelector('.ts-login-btn')
      const actionsRow = (mobileBtn && mobileBtn.parentElement) || (loginBtn && loginBtn.parentElement)
      if (!actionsRow) return
      const anchor = loginBtn || mobileBtn || null

      // Search icon-only (Ctrl+K)
      if (!document.getElementById('subSearchBtn')) {
        const sBtn = document.createElement('button')
        sBtn.type = 'button'
        sBtn.id = 'subSearchBtn'
        sBtn.className = 'ts-sub-tool-btn'
        sBtn.setAttribute('aria-label', 'Tìm nhanh (Ctrl+K)')
        sBtn.title = 'Tìm nhanh (Ctrl+K)'
        sBtn.innerHTML = icon('search')
        sBtn.addEventListener('click', () => window.tsOpenQuickSearch?.())
        actionsRow.insertBefore(sBtn, anchor)
      }

      // Focus Study Mode icon-only (Alt+F) on lesson & exam pages
      if ((pageKind === 'lesson' || pageKind === 'exam') && !document.getElementById('subFocusBtn')) {
        const fBtn = document.createElement('button')
        fBtn.type = 'button'
        fBtn.id = 'subFocusBtn'
        fBtn.className = 'ts-sub-tool-btn'
        const isOn = root.dataset.focus === 'on'
        fBtn.setAttribute('aria-pressed', String(isOn))
        fBtn.setAttribute('aria-label', isOn ? 'Tắt chế độ tập trung' : 'Bật chế độ tập trung')
        fBtn.title = 'Chế độ tập trung (Alt+F)'
        fBtn.innerHTML = icon('expand')
        fBtn.addEventListener('click', () => setFocus(root.dataset.focus !== 'on'))
        actionsRow.insertBefore(fBtn, anchor)
      }

      // Notification Bell
      if (!document.getElementById('notifBellBtn')) {
        const wrap = document.createElement('div')
        wrap.className = 'notif-wrap'
        wrap.innerHTML = `
          <button class="ts-sub-notif-btn" id="notifBellBtn" type="button" aria-label="Thông báo mới" aria-expanded="false" aria-controls="notifPopover">
            <i data-icon="bell"></i>
            <span class="notif-badge" id="notifBadge">2</span>
          </button>
          <div class="notif-popover" id="notifPopover" role="region" aria-label="Thông báo TeenSchools" hidden>
            <div class="notif-head"><strong>Thông báo</strong><span>Mới nhất</span></div>
            <a class="notif-item" href="/teenschools-preview/dangkyltdh.html?subject=physics">
              <i data-icon="cap"></i>
              <div><strong>50 suất miễn phí</strong><span>Vật lý 12 · mục tiêu 8 điểm</span></div>
              <i class="notif-go" data-icon="diagonal"></i>
            </a>
            <a class="notif-item" href="/#rewardShowcaseSection">
              <i data-icon="coin"></i>
              <div><strong>Quỹ TeenCoin 5.000.000₫+</strong><span>Thi từ 8 điểm, nhận tới 1.000/bài</span></div>
              <i class="notif-go" data-icon="diagonal"></i>
            </a>
          </div>`
        actionsRow.insertBefore(wrap, anchor)
        const nBtn = wrap.querySelector('#notifBellBtn')
        const pop = wrap.querySelector('#notifPopover')
        const close = () => { pop.hidden = true; nBtn.setAttribute('aria-expanded', 'false') }
        nBtn.addEventListener('click', e => {
          e.stopPropagation()
          const willOpen = pop.hidden
          pop.hidden = !willOpen
          nBtn.setAttribute('aria-expanded', String(willOpen))
        })
        document.addEventListener('click', e => { if (!pop.hidden && !wrap.contains(e.target)) close() })
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) close() })
        hydrate(wrap)
      }

      // Authentic Pin-UI ThemeSwitch
      if (!document.getElementById('pinThemeBtn')) {
        const tBtn = makePinThemeButton()
        actionsRow.insertBefore(tBtn, anchor)
        wirePinThemeEngine(tBtn)
      }
      return
    }

    // Standalone Game headers (dau_truong_vat_ly.php, nu_hoang_toan_hoc.php)
    const firstHeader = document.querySelector('header')
    if (!firstHeader || document.getElementById('tsGameTools')) return
    const inner = firstHeader.querySelector(':scope > div') || firstHeader
    const tools = document.createElement('div')
    tools.id = 'tsGameTools'
    tools.className = 'ts-game-tools'

    const homeLink = document.createElement('a')
    homeLink.href = '/'
    homeLink.className = 'ts-sub-tool-btn'
    homeLink.setAttribute('aria-label', 'Về trang chủ TeenSchools')
    homeLink.title = 'Trang chủ'
    homeLink.innerHTML = icon('back')

    const sBtn = document.createElement('button')
    sBtn.type = 'button'
    sBtn.id = 'subSearchBtn'
    sBtn.className = 'ts-sub-tool-btn'
    sBtn.setAttribute('aria-label', 'Tìm nhanh (Ctrl+K)')
    sBtn.title = 'Tìm nhanh (Ctrl+K)'
    sBtn.innerHTML = icon('search')
    sBtn.addEventListener('click', () => window.tsOpenQuickSearch?.())

    const tBtn = makePinThemeButton()
    tools.append(homeLink, sBtn, tBtn)
    inner.appendChild(tools)
    wirePinThemeEngine(tBtn)
  }

  const tagAuroraCards = () => {
    if (pageKind === 'lab') return
    const candidates = document.querySelectorAll('main [class*="rounded-2xl"], main [class*="rounded-3xl"], section [class*="rounded-2xl"], section [class*="rounded-3xl"]')
    candidates.forEach(el => {
      if (el.closest('#mainNavbar, #mobileMenuDropdown, footer, .notif-popover, [role="dialog"], dialog')) return
      const rect = el.getBoundingClientRect()
      if (rect.width < 220 || rect.height < 90) return
      const cls = el.className || ''
      if (typeof cls !== 'string') return
      if (!/(bg-slate-9\d\d|bg-slate-8\d\d|bg-\[#0|bg-\[#1|bg-gray-9|bg-black\/|glass|card)/.test(cls)) return
      if (['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'CANVAS'].includes(el.tagName)) return
      el.classList.add('ts-aurora-card')
    })
    if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.addEventListener('pointermove', e => {
        const card = e.target.closest?.('.ts-aurora-card')
        if (!card) return
        const r = card.getBoundingClientRect()
        card.style.setProperty('--lg-x', `${Math.round(e.clientX - r.left)}px`)
        card.style.setProperty('--lg-y', `${Math.round(e.clientY - r.top)}px`)
      }, { passive: true })
    }
  }

  const wireImageReveal = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    document.querySelectorAll('img').forEach(img => {
      if (img.closest('#mainNavbar, .pet, .ts-logo-wrap')) return
      img.classList.add('cf-img-reveal')
      if (!img.complete) {
        img.classList.add('is-loading')
        const done = () => img.classList.remove('is-loading')
        img.addEventListener('load', done, { once: true })
        img.addEventListener('error', done, { once: true })
      }
    })
  }

  const mountEditorialFooter = () => {
    if (pageKind === 'lab') return
    const footers = document.querySelectorAll('footer')
    const footer = footers[footers.length - 1]
    if (!footer || footer.classList.contains('ts-sub-footer')) return
    footer.className = 'ts-sub-footer'
    footer.innerHTML = `
      <div class="foot-stage">
        <div class="foot-wrap foot-top-grid">
          <div class="foot-manifesto">
            <h2>Học đúng cách,<br><em>vững bước tương lai.</em></h2>
            <p>Đồng hành cùng học sinh THPT chinh phục Toán, Vật lý, lập trình và chọn đúng ngành Đại học.</p>
            <div class="foot-cta-row">
              <a class="ts-cta-solid" href="/#tuyen-sinh">Đăng ký học thử<i data-icon="arrow"></i></a>
            </div>
          </div>
          <div class="foot-cols">
            <div class="foot-col">
              <strong>Liên hệ</strong>
              <a class="foot-link-pill" href="mailto:contact@teenschools.edu.vn"><i data-icon="mail"></i><span>contact@teenschools.edu.vn</span></a>
              <a class="foot-link-pill" href="tel:0905893959"><i data-icon="phone"></i><span>0905 89 39 59</span></a>
            </div>
            <div class="foot-col">
              <strong>Cộng đồng</strong>
              <a class="foot-link-pill" href="https://www.facebook.com/teenschoolsvn/" target="_blank" rel="noopener"><i data-icon="facebook"></i><span>Facebook TeenSchools</span></a>
              <a class="foot-link-pill" href="https://www.facebook.com/thaykiem.vatlyvadoisong" target="_blank" rel="noopener"><i data-icon="physicsLife"></i><span>Vật lý &amp; Đời sống</span></a>
            </div>
            <div class="foot-col">
              <strong>Khám phá</strong>
              <a class="foot-link-pill" href="/teenschools-preview/roadmap.html"><i data-icon="route"></i><span>Lộ trình học</span></a>
              <a class="foot-link-pill" href="/teenschools-preview/founder.html"><i data-icon="cap"></i><span>Thầy Kiểm</span></a>
              <a class="foot-link-pill" href="/teenschools-preview/luyen_thi.html"><i data-icon="examShield"></i><span>Phòng luyện thi</span></a>
              <a class="foot-link-pill" href="/teenschools-preview/mophong_vatly.html"><i data-icon="labPotion"></i><span>Lab thực hành</span></a>
            </div>
          </div>
        </div>
        <div class="foot-graffiti">
          <a href="#top" class="foot-sig" aria-label="TeenSchools, về đầu trang">
            <span class="foot-sig-text" data-text="TeenSchools">TeenSchools</span>
            <svg class="foot-sig-flourish" viewBox="0 0 1200 76" fill="none" aria-hidden="true" preserveAspectRatio="none">
              <path class="foot-sig-path" d="M 10 50 C 310 68, 760 12, 1148 24 C 980 38, 690 54, 420 58 C 720 44, 980 34, 1126 44" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
              <path class="foot-sig-star" d="M1164 10 L1168 20 L1178 24 L1168 28 L1164 38 L1160 28 L1150 24 L1160 20 Z" fill="currentColor"/>
            </svg>
          </a>
        </div>
        <div class="foot-wrap foot-base">
          <span>TeenSchools Academy · Đà Nẵng</span>
          <span>2026 – 2027</span>
        </div>
      </div>`
    hydrate(footer)
  }

  const mountBackToTop = () => {
    if (pageKind === 'lab' || document.getElementById('ffBackToTop')) return
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'ff-btt'
    btn.id = 'ffBackToTop'
    btn.setAttribute('aria-label', 'Lên đầu trang')
    btn.dataset.shown = 'false'
    btn.innerHTML = `
      <svg class="ff-btt__ringSvg" viewBox="0 0 50 50" fill="none" aria-hidden="true">
        <circle class="ff-btt__track" cx="25" cy="25" r="22" stroke-width="2.5"/>
        <circle class="ff-btt__ring" cx="25" cy="25" r="22" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
      <i class="ff-btt__arrow" data-icon="up"></i>`
    document.body.appendChild(btn)
    hydrate(btn)
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
    let ticking = false
    const updateScroll = () => {
      ticking = false
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      btn.style.setProperty('--btt-p', Math.max(0, Math.min(1, window.scrollY / max)).toFixed(4))
      btn.dataset.shown = window.scrollY > 360 ? 'true' : 'false'
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(updateScroll) }
    }, { passive: true })
    updateScroll()
  }

  const boot = () => {
    enforceThemeClasses(readTheme())
    mountLogoMarkAndSeasons()
    mountXmasLights()
    mountQuickSearch()
    mountHeaderTools()
    mountVoidStardust()
    mountReadingBar()
    mountOfflineModal()
    tagAuroraCards()
    wireImageReveal()
    mountEditorialFooter()
    mountBackToTop()
    hydrate(document)
    // Defend authoritative ts:theme against any late inline script forcing dark/light
    let guardCount = 0
    new MutationObserver(() => {
      if (guardCount++ > 12) return
      const auth = readTheme()
      if (root.dataset.theme !== auth && !document.getElementById('ptsViewportHost')?.classList.contains('is-switching')) {
        enforceThemeClasses(auth)
      }
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true })
  } else {
    boot()
  }

  window.addEventListener('load', () => {
    const auth = readTheme()
    if (root.dataset.theme !== auth) enforceThemeClasses(auth)
  }, { once: true })
}
