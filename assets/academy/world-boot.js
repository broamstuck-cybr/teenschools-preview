// The local mirror serves both /name.php?… and /pages/queries/name__…php.
(function () {
  window.__tsContentProtectionActive = true
  window.__tsDisableCaptureLock = true
  const base = (window.__TS_BASE__ || '').replace(/\/$/, '')
  const rawPath = base && location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname
  const page = rawPath.toLowerCase().split('/').filter(Boolean).pop()
    ?.split('__')[0].replace(/\.(?:php|html?)$/i, '')
  if (!page || page === 'index') return
  // WHY: Synchronous boot shield prevents unstyled legacy markup flash before deferred stylesheets load.
  if (!document.getElementById('tsBootShield')) {
    const shield = document.createElement('style')
    shield.id = 'tsBootShield'
    shield.textContent = 'html.ts-booting body{opacity:0!important;visibility:hidden!important}'
    ;(document.head || document.documentElement).appendChild(shield)
  }

  const worlds = {
    phys: ['hoc_vatly10_online', 'hoc_vatly11_online', 'hoc_vatly12_online',
      'lab_vatly_3d', 'mophong_vatly', 'he_mat_troi'],
    chem: ['hoc_hoahoc_online'],
    math: ['hoc_toan10_online'],
    py: ['hoc_python', 'hoc_python_dsa', 'python'],
    scratch: ['hoc_scratch', 'scratch', 'scratch_embed'],
    typing: ['hoc_gophim'],
    arena: ['luyen_thi', 'luyentoan', 'luyenvatly', 'take_exam', 'take_exam_local', 'start_target_exam'],
    leaderboard: ['bang_vang'],
    arcade: ['giai_tri', 'camap', 'co_vua', 'dau_truong_vat_ly', 'nu_hoang_toan_hoc', 'vua_ban_phim'],
    edufit: ['edufit_assessment', 'edufit_by_school', 'edufit_methodology', 'roadmap'],
    detail: ['course_detail'],
    docs: ['tai_lieu', 'download_document'],
    editorial: ['vatly_doisong', 'founder', 'login', 'dangkyltdh'],
  }
  const root = document.documentElement
  const world = Object.keys(worlds).find(key => worlds[key].includes(page)) || 'docs'
  root.dataset.tsPage = page
  root.dataset.world = world
  root.dataset.tsWorld = world
  root.classList.add('ts-swiss', 'ts-swiss-sub', 'ts-booting')
  // Fail-safe so subpages never stay hidden if a deferred script fails.
  window.__tsBootTimer = setTimeout(() => root.classList.remove('ts-booting'), 1100)

  // Storage can be disabled independently of page routing.
  let dark = false
  try {
    dark = localStorage.getItem('ts:theme') === 'dark'
    const savedSeason = localStorage.getItem('ts:season:v1')
    if (savedSeason && savedSeason !== 'auto') root.dataset.season = savedSeason
  } catch {}
  root.dataset.theme = dark ? 'dark' : 'light'
  for (const prefix of ['', 'theme-']) {
    root.classList.toggle(prefix + 'dark', dark)
    root.classList.toggle(prefix + 'light', !dark)
  }
})()
