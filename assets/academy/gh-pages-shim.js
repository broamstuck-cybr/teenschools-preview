// Transparent static API & route shim for GitHub Pages preview builds.
// Only activates when window.__TS_GH_PAGES__ is set by tools/build_gh_pages.py.
(function () {
  const BASE = (window.__TS_BASE__ || '').replace(/\/$/, '')
  if (!window.__TS_GH_PAGES__) return

  let mapPromise = null
  const getMap = () => {
    if (!mapPromise) {
      mapPromise = fetch(`${BASE}/docs/url-map.json`)
        .then(r => (r.ok ? r.json() : {}))
        .then(d => d.map || {})
        .catch(() => ({}))
    }
    return mapPromise
  }

  const jsonResp = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })

  const normalizeKey = rawUrl => {
    try {
      const u = new URL(rawUrl, location.href)
      if (u.origin !== location.origin) return null
      let p = u.pathname
      if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length)
      if (!p.startsWith('/')) p = '/' + p
      return { path: p, query: u.search.slice(1), full: p + u.search, params: u.searchParams }
    } catch {
      return null
    }
  }

  const LESSON_APIS = new Set([
    '/api_vatly10_lesson.php',
    '/api_vatly11_lesson.php',
    '/api_vatly12_lesson.php',
    '/api_toan10_lesson.php',
    '/api_hoahoc_lesson.php',
    '/api_python_lesson.php',
    '/api_python_dsa_lesson.php',
    '/api_scratch_lesson.php',
  ])

  const origFetch = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const rawUrl = typeof input === 'string' ? input : input?.url
    if (!rawUrl) return origFetch(input, init)
    const method = (init?.method || (typeof input !== 'string' ? input?.method : '') || 'GET').toUpperCase()
    const info = normalizeKey(rawUrl)
    if (!info) return origFetch(input, init)

    // Rewrite root-relative static assets to include GitHub Pages repo base path.
    if (BASE && !info.path.startsWith('/api_') && !rawUrl.startsWith(BASE + '/') && /^\/(assets|vendor|api|docs|documents|uploads)\//.test(new URL(rawUrl, location.href).pathname)) {
      return origFetch(BASE + info.full, init)
    }

    if (info.path === '/api_course_anticheat.php') {
      return jsonResp({ success: true, enabled: false, strict_mode: false })
    }

    if (info.path === '/api_security_log.php' || info.path === '/_osh/collect.js') {
      return jsonResp({ success: true, offline: true })
    }

    if (method === 'POST' && (info.path.startsWith('/api_') || info.path.startsWith('/teacher/'))) {
      return jsonResp({
        success: true,
        offline: true,
        preview: true,
        score: 8.0,
        passed: true,
        correct: 8,
        total: 10,
        message: 'Bản xem trước trực tuyến (chế độ đọc — chưa lưu vào máy chủ).',
      })
    }

    const map = await getMap()
    if (map[info.full]) {
      const target = map[info.full].replace(/^\//, '')
      return origFetch(`${BASE}/${target}`)
    }

    // Try normalized query string key match (parameter order independent).
    if (info.path.startsWith('/api_')) {
      const sorted = [...info.params.entries()].sort((a, b) => a[0].localeCompare(b[0]))
      for (const [k, v] of Object.entries(map)) {
        if (!k.startsWith(info.path + '?')) continue
        const ku = new URL('http://x' + k)
        const ks = [...ku.searchParams.entries()].sort((a, b) => a[0].localeCompare(b[0]))
        if (JSON.stringify(ks) === JSON.stringify(sorted)) {
          return origFetch(`${BASE}/${v.replace(/^\//, '')}`)
        }
      }
    }

    if (LESSON_APIS.has(info.path)) {
      const action = info.params.get('action') || ''
      if (action === 'get_lesson_content') {
        const lid = Number(info.params.get('lesson_id') || 1)
        return jsonResp({
          success: true,
          lesson: {
            id: lid,
            title: `Bài ${lid} (Bản xem trước trực tuyến)`,
            subtitle: 'Bản xem trước công khai — em có thể thử ngay Bài 1 hoặc vào Phòng Lab Vật lí 3D.',
            theory_sections: [
              {
                title: 'Thông báo xem trước',
                content_html: '<p>Nội dung đầy đủ nằm trên máy chủ chính thức của thầy. Bạn có thể trải nghiệm ngay <strong>Phòng Lab Vật lí 3D</strong>, <strong>Kho đề thi</strong> và <strong>Đấu trường trò chơi</strong>.</p>',
              },
            ],
            examples: [],
            practice: [],
            quiz: [],
            homework: [],
          },
        })
      }
      return jsonResp({
        success: true,
        progress: {},
        unlocked_lessons: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        pass_scores: {},
        default_pass_score: 7.5,
        lesson_media: {},
        total_checkpoint: 0,
      })
    }

    if (info.path === '/api/exam_leaderboard.php' || info.path === '/teacher/api_target_room.php') {
      return jsonResp({ success: true, leaderboard: [], items: [] })
    }

    return origFetch(input, init)
  }

  // Rewrite root-relative Web Worker URLs (e.g. Pyodide judge worker) under BASE.
  if (typeof window.Worker === 'function') {
    const OrigWorker = window.Worker
    window.Worker = function (scriptURL, options) {
      let next = scriptURL
      if (typeof scriptURL === 'string' && BASE) {
        if (/^\/(assets|vendor|api)\//.test(scriptURL)) next = BASE + scriptURL
        else if (/^(assets|vendor|api)\//.test(scriptURL)) next = `${BASE}/${scriptURL}`
      }
      return new OrigWorker(next, options)
    }
    window.Worker.prototype = OrigWorker.prototype
  }

  // Safely rewrite dynamic .php links clicked after JS hydration.
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]')
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return
    const raw = a.getAttribute('href') || ''
    if (!raw || raw.startsWith('#') || /^(mailto:|tel:|javascript:|https?:\/\/(?!broamstuck-cybr\.github\.io))/.test(raw)) return
    const u = new URL(a.href, location.href)
    if (u.origin !== location.origin) return
    if (u.pathname.endsWith('.php')) {
      e.preventDefault()
      let p = u.pathname
      if (BASE && !p.startsWith(BASE)) p = BASE + (p.startsWith('/') ? p : '/' + p)
      const htmlPath = p.replace(/\.php$/, '.html')
      location.href = htmlPath + u.search + u.hash
    }
  }, true)
})()
