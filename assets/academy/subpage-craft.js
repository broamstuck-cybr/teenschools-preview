// TeenSchools 2027 — Apple / Teenage Engineering Hardware Subpage Engine
// - Injects Newsreader (Vietnamese serif) for crisp editorial typography
// - Mounts matte anodized light-table chassis (#tsHardwareStage) with subtle cursor sheen (zero AI neon blobs)
// - Enforces strict zero-overflow guest trial bar, clean Vietnamese locale numbers,
//   active filter pill states, non-overlapping FAB placement, and zero UI emojis.

import { mountDuoCoursePath } from './duo-course-path.js'
import { mountWorldPlaygrounds } from './world-playgrounds.js'
import { mountLessonTheater } from './lesson-theater.js'
import { attachDiagramGuardian, attachFormulaBreakdowns } from './lesson-diagrams.js'

const root = document.documentElement
const file = root.dataset.tsPage ? root.dataset.tsPage + '.php' : '/teenschools-preview/index.html'
const isHome = file === '/teenschools-preview/index.html' || location.pathname === '/'

function resolveArchetype(f) {
  if (/^founder\.php$/.test(f)) return 'founder'
  if (/^roadmap\.php$/.test(f)) return 'roadmap'
  if (/^mophong_vatly\.php$/.test(f)) return 'lab-exhibit'
  if (/^(lab_vatly_3d|he_mat_troi|vatly_doisong)\.php$/.test(f)) return 'lab'
  if (/^(python|scratch)\.php$/.test(f)) return 'code-studio'
  if (/^hoc_(python|python_dsa|scratch|gophim)\.php$/.test(f)) return 'code-course'
  if (/^hoc_(vatly10|vatly11|vatly12|toan10|hoahoc)_online\.php$/.test(f)) return 'course'
  if (/^(luyen_thi|luyentoan)\.php$/.test(f)) return 'exam'
  if (/^(tai_lieu|download_document)\.php$/.test(f)) return 'archive'
  if (/^dangkyltdh\.php$/.test(f)) return 'enroll'
  if (/^edufit_/.test(f)) return 'edufit'
  if (/^vua_ban_phim\.php$/.test(f)) return 'typing'
  if (/^(nu_hoang_toan_hoc|dau_truong_vat_ly)\.php$/.test(f)) return 'arena'
  if (/^login\.php$/.test(f)) return 'auth'
  return 'editorial'
}

function ensureFontsAndCss() {
  const cockpit = document.documentElement.matches('[data-world="arcade"], [data-ts-page="lab_vatly_3d"], [data-ts-page="mophong_vatly"], [data-ts-page="he_mat_troi"]')
  if (!cockpit && !document.getElementById('tsNewsreaderFont')) {
    const f = document.createElement('link')
    f.id = 'tsNewsreaderFont'
    f.rel = 'stylesheet'
    f.href = 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap'
    document.head.appendChild(f)
  }
  if (!document.getElementById('tsSubpageArchetypesCss')) {
    const link = document.createElement('link')
    link.id = 'tsSubpageArchetypesCss'
    link.rel = 'stylesheet'
    link.href = '/teenschools-preview/assets/academy/subpage-archetypes.css'
    document.head.appendChild(link)
  }
  if (!document.getElementById('tsSubpageOverhaulCss')) {
    const link2 = document.createElement('link')
    link2.id = 'tsSubpageOverhaulCss'
    link2.rel = 'stylesheet'
    link2.href = '/teenschools-preview/assets/academy/subpage-overhaul.css'
    document.head.appendChild(link2)
  }
}

// Matte anodized hardware light-table backdrop (replaces generic rainbow orbs)
function mountHardwareStage() {
  if (document.getElementById('tsHardwareStage')) return
  const stage = document.createElement('div')
  stage.id = 'tsHardwareStage'
  stage.setAttribute('aria-hidden', 'true')
  stage.innerHTML = `
    <div class="ts-hw-chassis"></div>
    <div class="ts-hw-sheen"></div>
    <div class="ts-hw-grain"></div>
  `
  document.body.prepend(stage)

  const sheen = stage.querySelector('.ts-hw-sheen')
  const isCalm = () =>
    root.dataset.lite === 'on' ||
    root.dataset.motion === 'off' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!sheen) return
  let tx = window.innerWidth * 0.5
  let ty = window.innerHeight * 0.25
  let cx = tx
  let cy = ty
  let raf = 0

  const tick = () => {
    if (isCalm()) { raf = 0; return }
    cx += (tx - cx) * 0.08
    cy += (ty - cy) * 0.08
    sheen.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`
    if (Math.abs(tx - cx) > 0.8 || Math.abs(ty - cy) > 0.8) raf = requestAnimationFrame(tick)
    else raf = 0
  }

  window.addEventListener('pointermove', e => {
    if (isCalm()) return
    tx = e.clientX
    ty = e.clientY
    if (!raf) raf = requestAnimationFrame(tick)
  }, { passive: true })
  sheen.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`
}

// Strict zero-overflow slim guest trial bar on all course pages
function slimCourseGuestBanner() {
  const candidates = document.querySelectorAll('div[class*="border-emerald-400"], div[class*="border-emerald-500/"]')
  candidates.forEach(box => {
    const txt = (box.textContent || '').trim()
    if (!/Học thử miễn phí|Khách tham quan/i.test(txt)) return
    if (box.dataset.tsSlimmed) return
    box.dataset.tsSlimmed = '1'
    box.classList.add('ts-trial-slim')

    const lead = [...box.querySelectorAll('span, p')].find(el => /Khách tham quan:/i.test(el.textContent || '') && el.children.length >= 1)
    if (lead) {
      const m = (lead.textContent || '').match(/(\d+)\s*bài học/i)
      const badge = lead.querySelector('span[class*="rounded"]')
      lead.classList.add('ts-trial-copy-slim')
      const summary = document.createElement('span')
      summary.className = 'ts-trial-short'
      summary.textContent = m ? `Xem thử · ${m[1]} bài miễn phí` : 'Xem thử miễn phí'
      lead.textContent = ''
      if (badge) {
        badge.classList.add('ts-trial-badge')
        lead.appendChild(badge)
      }
      lead.appendChild(summary)
    }

    // Wrap quick-jump row behind a clean collapsible toggle (progressive disclosure)
    const rows = [...box.children]
    if (rows[1]) {
      const links = rows[1].querySelectorAll('a')
      rows[1].classList.add('ts-trial-scroll', 'is-collapsed')
      rows[1].style.overflowX = 'auto'
      rows[1].style.maxWidth = '100%'
      rows[1].style.minWidth = '0'
      if (rows[0] && links.length) {
        const rightWrap = rows[0].children[1] || rows[0]
        const tg = document.createElement('button')
        tg.type = 'button'
        tg.className = 'ts-trial-toggle'
        tg.setAttribute('aria-expanded', 'false')
        tg.textContent = `Xem nhanh ${links.length} bài miễn phí ▾`
        tg.addEventListener('click', () => {
          const open = rows[1].classList.toggle('is-collapsed') === false
          tg.setAttribute('aria-expanded', String(open))
          tg.textContent = open ? 'Thu gọn ▴' : `Xem nhanh ${links.length} bài miễn phí ▾`
        })
        rightWrap.insertBefore(tg, rightWrap.firstChild)
      }
    }
    if (rows[0]) {
      rows[0].classList.add('ts-trial-top')
    }
  })
}

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu

function stripMedalEmojis() {
  const podium = document.getElementById('podiumWrapper')
  if (!podium) return
  podium.querySelectorAll('*').forEach(el => {
    if (el.children.length === 0 && EMOJI_RE.test(el.textContent || '')) {
      const cleaned = el.textContent.replace(/🥇/g, '01').replace(/🥈/g, '02').replace(/🥉/g, '03').replace(EMOJI_RE, '').trim()
      if (cleaned !== el.textContent.trim()) {
        el.textContent = cleaned
        if (/^0[123]$/.test(cleaned)) el.classList.add('ts-rank-medallion', `is-r${Number(cleaned)}`)
      }
    }
  })
}

function cleanStrayUiEmojis(scope = document.body) {
  if (!scope) return
  const SKIP = 'pre, code, textarea, script, style, .monaco-editor, .cm-editor, .py-editor, #typingTextContainer, #codeOutput, #consoleOutput, #simCanvas, #simPhetIframe, .ts-keep-emoji, #stageContainer'
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  let node
  while ((node = walker.nextNode())) {
    const parent = node.parentElement
    if (!parent || parent.closest(SKIP)) continue
    let val = node.nodeValue || ''
    if (!val) continue
    let next = val
    if (EMOJI_RE.test(next) || /[\uE000-\uF8FF\uFFFD]/.test(next)) {
      next = next.replace(/🥇|🥈|🥉/g, '').replace(/[\uE000-\uF8FF\uFFFD]/g, '').replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ')
    }
    if (/Chatbox Teenschools Menter/i.test(next)) next = next.replace(/Chatbox Teenschools Menter/gi, 'Trợ lý học tập TeenSchools')
    if (/\bMenter\b/i.test(next)) next = next.replace(/\bMenter\b/gi, 'Mentor')
    if (/\bTeenschools\b/.test(next)) next = next.replace(/\bTeenschools\b/g, 'TeenSchools')
    if (next !== val) node.nodeValue = next
  }
}

// Specific QA defect fixes across subpages
function polishSubpageChrome(arch) {
  if (arch === 'exam') {
    document.querySelectorAll('body > div').forEach(div => {
      const t = (div.textContent || '').trim()
      if (t.includes('TEENSCHOOLS ACADEMY') && t.includes('Đăng nhập lưu kết quả') && div.offsetHeight < 90) {
        div.classList.add('ts-legacy-substrip')
      }
    })
    // Standardize 1,824+ -> 1.824+
    document.querySelectorAll('main *').forEach(el => {
      if (el.children.length === 0 && /1,824\+/.test(el.textContent || '')) {
        el.textContent = el.textContent.replace('1,824+', '1.824+')
      }
    })
  }

  if (arch === 'archive') {
    document.querySelectorAll('main .grid > a, main .grid > div').forEach(el => {
      if (el.querySelector('h3') && (el.textContent || '').includes('DOCX')) {
        el.classList.add('ts-filebox-auto')
      }
    })
    // Remove internal "(Tối đa 6 tài liệu)" note & fix Vietnamese thousands dot
    document.querySelectorAll('main *').forEach(el => {
      if (el.children.length === 0) {
        const t = el.textContent || ''
        if (t.includes('(Tối đa 6 tài liệu)')) el.textContent = t.replace(/\s*\(Tối đa 6 tài liệu\)/g, '')
        else if (/20,933/.test(t)) el.textContent = t.replace('20,933', '20.933')
      }
    })
  }

  if (arch === 'enroll' && file === '/teenschools-preview/dangkyltdh.html') {
    if (!document.querySelector('.ts-archive-ribbon')) {
      const mini = [...document.querySelectorAll('main .grid')].find(g => {
        const t = g.textContent || ''
        return t.includes('20 năm+') && t.includes('GDPT 2018') && g.children.length === 4
      })
      if (mini) {
        mini.classList.add('ts-hidden-redundancy')
        const rib = document.createElement('div')
        rib.className = 'ts-archive-ribbon'
        rib.innerHTML = '<span><b>20+</b> năm giảng dạy</span><span class="ts-sep">·</span><span>Chuẩn <b>GDPT 2018</b></span><span class="ts-sep">·</span><span>Tư duy bản chất</span><span class="ts-sep">·</span><span>Mục tiêu <b>9+</b></span>'
        mini.after(rib)
      }
    }
  }

  if (file === '/teenschools-preview/luyentoan.html') {
    // Collapse the 3 empty-icon filler cards under heading so exams sit higher
    const filler = [...document.querySelectorAll('main .grid')].find(g => {
      const t = (g.textContent || '').toLowerCase()
      return t.includes('thời gian mở') && t.includes('xếp hạng & ai mentor') && g.children.length === 3
    })
    if (filler) filler.classList.add('ts-hidden-redundancy')
  }

  if (arch === 'edufit') {
    // Remove empty small rounded square placeholders beside headings
    document.querySelectorAll('main :is(h1, h2, h3)').forEach(h => {
      const prev = h.previousElementSibling
      if (prev && prev.tagName === 'SPAN' && prev.textContent.trim().length <= 1 && !prev.querySelector('svg')) {
        prev.classList.add('ts-hidden-redundancy')
      }
    })
    // Hide stray pulsing blue/purple dots inside eyebrow badges
    document.querySelectorAll('main span[class*="rounded-full"] span[class*="w-2"]').forEach(dot => {
      dot.classList.add('ts-hidden-redundancy')
    })
  }

  if (arch === 'course' || arch === 'code-course') {
    // Prevent hidden empty lightbox <img src=""> from reporting as broken image
    const lb = document.getElementById('csImgLightboxImg')
    if (lb && !lb.getAttribute('src')) lb.removeAttribute('src')
  }

  if (arch === 'typing') {
    stripMedalEmojis()
    const lb = document.getElementById('podiumWrapper')
    if (lb) new MutationObserver(stripMedalEmojis).observe(lb, { childList: true, subtree: true })
  }

  // Move floating AI Mentor FAB to bottom-left so it NEVER collides with Shiba on bottom-right
  const moveFab = () => {
    document.querySelectorAll('button, a, div').forEach(el => {
      if (el.closest('.pet-dock, header#top, #tsHardwareStage, dialog')) return
      const cs = getComputedStyle(el)
      if (cs.position !== 'fixed') return
      const r = el.getBoundingClientRect()
      if (r.width >= 38 && r.width <= 76 && r.height >= 38 && r.height <= 76 &&
          (window.innerHeight - r.bottom) < 40 && (window.innerWidth - r.right) < 40) {
        el.style.right = 'auto'
        el.style.left = '18px'
        el.style.bottom = '18px'
      }
    })
  }
  moveFab()
  setTimeout(moveFab, 600)
}

function wireSpotlightCards() {
  const SEL = '.ts-bezel, .ts-idx-row, .ts-filebox-auto'
  let cur = null
  document.addEventListener('pointermove', e => {
    const el = e.target.closest?.(SEL)
    if (cur && cur !== el) cur.style.setProperty('--mo', '0')
    if (!el) { cur = null; return }
    cur = el
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`)
    el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`)
    el.style.setProperty('--mo', '1')
  }, { passive: true })
}

export function mountSubpageCraft() {
  if (isHome) return
  const arch = resolveArchetype(file)
  root.dataset.tsArchetype = arch
  document.body.classList.add(`ts-arch-${arch}`)

  ensureFontsAndCss()
  mountHardwareStage()
  wireSpotlightCards()
  slimCourseGuestBanner()
  polishSubpageChrome(arch)
  cleanStrayUiEmojis(document.body)
  mountDuoCoursePath()
  mountWorldPlaygrounds()
  const page = root.dataset.tsPage
  if (arch === 'edufit' || arch === 'roadmap') {
    import('./diagnostic.js').then(m => m.enhanceDiagnostic(page))
  } else if (arch === 'archive' || page === 'vatly_doisong') {
    import('./library.js').then(m => m.enhanceLibrary(page))
  } else if (['auth', 'founder', 'enroll', 'code-studio'].includes(arch)) {
    import('./profile-hubs.js').then(m => m.enhanceProfile(page))
  }
  const learner = document.getElementById('viewLearner')
  if (!learner || !learner.dataset.tsNativeTheater) {
    mountLessonTheater()
  } else {
    attachDiagramGuardian(document.body)
    attachFormulaBreakdowns(document.body)
  }

  // Continuous debounced cleanup for dynamically rendered sidebars, quizzes, modals & slides
  let scrubTimer = 0
  new MutationObserver(() => {
    clearTimeout(scrubTimer)
    scrubTimer = setTimeout(() => {
      cleanStrayUiEmojis(document.body)
      attachDiagramGuardian(document.body)
      attachFormulaBreakdowns(document.body)
    }, 180)
  }).observe(document.body, { childList: true, subtree: true })

  window.tsCraft = { cleanStrayUiEmojis, slimCourseGuestBanner, stripMedalEmojis }
}
