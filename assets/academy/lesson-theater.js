// TeenSchools 2027 — Duolingo × Brilliant × Blooket Focused Lesson Theater
// Automatically upgrades legacy #viewLearner pages (Physics 10-12, Python, Scratch, DSA)
// into a distraction-free single-card micro-learning canvas with slide-over syllabus drawer,
// animated progress bar, bespoke SVG diagrams, formula symbol breakdowns, and 1-question quiz runner.

import { attachDiagramGuardian, attachFormulaBreakdowns } from './lesson-diagrams.js'
import { addGlobalXp, getGlobalXp, focusQuickCheck, mountMathLab } from './bigtech-lesson-engine.js'

const ICO = body => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
const SVG_CLOSE = ICO('<path d="M18 6 6 18M6 6l12 12"/>')
const SVG_MENU = ICO('<path d="M4 6h16M4 12h16M4 18h10"/>')
const SVG_PRES = ICO('<rect x="2" y="3" width="20" height="14" rx="2.5"/><path d="M8 21h8M12 17v4"/>')
const SVG_LIST = ICO('<path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z"/><path d="m4 12 8 4.5 8-4.5"/><path d="m4 16.5 8 4.5 8-4.5"/>')
const SVG_BOLT = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>'

let zenTopbar = null
let zenBottom = null
let zenBackdrop = null
let deckState = { key: '', idx: 0, fullMode: false }
let activeDeckCards = []
let activeDoneCard = null
let xpCount = getGlobalXp()
let stopCheck = null

function ensureTheaterCss() {
  if (!document.getElementById('tsLessonTheaterCss')) {
    const l = document.createElement('link')
    l.id = 'tsLessonTheaterCss'
    l.rel = 'stylesheet'
    l.href = '/teenschools-preview/assets/academy/lesson-theater.css'
    document.head.appendChild(l)
  }
  if (!document.getElementById('tsBigTechCss')) {
    const l2 = document.createElement('link')
    l2.id = 'tsBigTechCss'
    l2.rel = 'stylesheet'
    l2.href = '/teenschools-preview/assets/academy/bigtech-lesson-engine.css'
    document.head.appendChild(l2)
  }
}

function getSidebarEl() {
  return document.getElementById('learnerSidebar') || document.getElementById('courseSidebar') || document.getElementById('dsaSidebar')
}

function getLearnerRoot() {
  return document.getElementById('viewLearner') || document.getElementById('viewLesson')
}

function isLearnerVisible() {
  const el = getLearnerRoot()
  if (!el) return false
  if (el.classList.contains('hidden')) return false
  const cs = getComputedStyle(el)
  return cs.display !== 'none' && cs.visibility !== 'hidden'
}

const byId = id => document.getElementById(id)

function setDrawer(open) {
  const side = getSidebarEl()
  const btn = byId('tsZenDrawerBtn')
  if (!side) return
  document.body.classList.toggle('ts-drawer-open', open)
  btn.setAttribute('aria-expanded', String(open))
  side.inert = !open
  if (open) side.focus({ preventScroll: true })
  else if (side.contains(document.activeElement)) btn.focus({ preventScroll: true })
}

function buildZenChrome() {
  zenBackdrop = document.createElement('div')
  zenBackdrop.id = 'tsZenDrawerBackdrop'
  zenBackdrop.addEventListener('click', () => setDrawer(false))
  document.body.appendChild(zenBackdrop)

  zenTopbar = document.createElement('div')
  zenTopbar.id = 'tsZenTopbar'
  zenTopbar.hidden = true
  zenTopbar.innerHTML = `
    <button type="button" class="ts-zen-icon-btn" id="tsZenExitBtn" aria-label="Về lộ trình khóa học">${SVG_CLOSE}</button>
    <button type="button" class="ts-zen-icon-btn" id="tsZenDrawerBtn" aria-label="Mục lục bài học" aria-expanded="false">${SVG_MENU}</button>
    <div class="ts-zen-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Tiến độ bài học">
      <i class="ts-zen-prog-fill" id="tsZenProgFill"></i>
    </div>
    <div class="ts-zen-steps" id="tsZenSteps"></div>
    <span class="ts-zen-spacer"></span>
    <span class="ts-zen-streak" id="tsZenStreak" aria-label="Điểm XP tích lũy">${SVG_BOLT}<span>${xpCount}</span></span>
    <button type="button" class="ts-zen-icon-btn" id="tsZenFullBtn" aria-label="Xem tất cả nội dung" title="Xem đầy đủ">${SVG_LIST}</button>
    <button type="button" class="ts-zen-icon-btn" id="tsZenPresBtn" aria-label="Trình chiếu bài giảng" title="Trình chiếu">${SVG_PRES}</button>
  `
  document.body.appendChild(zenTopbar)
  zenBottom = document.createElement('div')
  zenBottom.id = 'tsZenBottomBar'
  zenBottom.hidden = true
  zenBottom.innerHTML = '<div class="ts-zen-bot-in"><div class="ts-zen-fb" id="tsZenFb" role="status"></div><div id="tsZenActions"></div></div>'
  document.body.appendChild(zenBottom)

  byId('tsZenExitBtn').onclick = () => {
    setDrawer(false)
    if (window.showCourseHome) window.showCourseHome()
    else if (window.showOverview) window.showOverview()
    else {
      const url = new URL(location.href)
      url.searchParams.delete('bai')
      url.searchParams.delete('step')
      location.href = url.href
    }
  }
  const side = getSidebarEl()
  const drawer = byId('tsZenDrawerBtn')
  drawer.hidden = !side
  if (side) {
    side.tabIndex = -1
    side.setAttribute('aria-label', 'Mục lục bài học')
    drawer.setAttribute('aria-controls', side.id)
    drawer.onclick = () => setDrawer(true)
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'ts-zen-icon-btn ts-zen-close'
    close.setAttribute('aria-label', 'Đóng mục lục')
    close.innerHTML = SVG_CLOSE
    side.prepend(close)
    side.addEventListener('click', e => {
      if (e.target.closest('.ts-zen-close,.cs-rail-item,[onclick*="Lesson"],[onclick*="switchStep"],[onclick*="switchLearnerStep"]')) setDrawer(false)
    })
  }
  byId('tsZenFullBtn').onclick = () => {
    deckState.fullMode = !deckState.fullMode
    renderCardDeck()
  }
  document.querySelectorAll('#csImgLightbox, #presImageLightbox').forEach(box => {
    const close = box.querySelector(':scope > button') || document.createElement('button')
    close.type = 'button'
    close.classList.add('ts-zen-icon-btn')
    close.innerHTML = SVG_CLOSE
    close.setAttribute('aria-label', 'Đóng ảnh')
    if (!close.parentNode) box.prepend(close)
  })
  const presenter = byId('btnOpenOnlinePresenter')
  byId('tsZenPresBtn').hidden = !presenter
  byId('tsZenPresBtn').onclick = () => presenter?.click()
  document.addEventListener('keydown', e => {
    if (!isLearnerVisible()) return
    if (document.body.classList.contains('ts-drawer-open')) {
      if (e.key === 'Escape') setDrawer(false)
      if (e.key === 'Tab') {
        const focusable = [...side.querySelectorAll('button:enabled,a[href],input')].filter(el => el.offsetWidth)
        const first = focusable[0], last = focusable.at(-1)
        if (e.shiftKey && [side,first].includes(document.activeElement)) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
      return
    }
    if (deckState.fullMode || e.target.closest('input,textarea,select,[contenteditable],dialog,#tsOnlinePresenterRoot') ||
        document.querySelector('dialog[open], #tsOnlinePresenterRoot.is-open, .swal2-container, #csImgLightbox:not(.hidden), #presImageLightbox:not(.hidden)')) return
    if (e.key === 'ArrowRight' && deckState.idx < activeDeckCards.length - 1) byId('tsDeckNext')?.click()
    if (e.key === 'ArrowLeft') byId('tsDeckPrev')?.click()
  })
}

function setProgress(pct) {
  const value = Math.max(0, Math.min(100, Math.round(pct)))
  zenTopbar.querySelector('.ts-zen-prog').setAttribute('aria-valuenow', String(value))
  byId('tsZenProgFill').style.transform = `scaleX(${value / 100})`
}

function syncZenSteps() {
  const src = [...document.querySelectorAll('#learnerStepper button')]
  const dsa = ['theory', 'sample', 'practice', 'exam', 'homework']
  const steps = src.length ? src : byId('viewLesson') ? dsa.map(s => byId('stepPanel_' + s)).filter(Boolean) : []
  const labels = byId('viewLesson') || byId('theorySectionsContainer')
    ? ['Lý thuyết', 'Code mẫu', 'Thực hành', 'Kiểm tra', 'BTVN']
    : byId('stepPanelGuide') ? ['Hướng dẫn', 'Luyện gõ', 'Bảng điểm'] : []
  byId('tsZenSteps').replaceChildren(...steps.map((step, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    const title = step.querySelector('.truncate')?.textContent || step.textContent
    btn.textContent = labels[i] || title.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '')
      .replace(/^\s*(?:[IVX]+\.|\d+)\s*/, '').trim().split('\n')[0].replace('Video & ', '')
    const active = src.length ? step.classList.contains('is-active') : !step.classList.contains('hidden')
    if (active) btn.setAttribute('aria-current', 'step')
    btn.className = 'ts-zen-step' + (active ? ' is-active' : '')
    btn.onclick = () => src.length ? step.click() : window.switchStep(dsa[i])
    return btn
  }))
}

function reveal(card) {
  card.classList.remove('ts-micro-enter')
  void card.offsetWidth
  card.classList.add('ts-micro-enter')
}

function moveTo(index) {
  if (index >= activeDeckCards.length) {
    activeDoneCard?.querySelector('button')?.click()
    return
  }
  if (index < 0) return
  if (index > deckState.idx) {
    xpCount = addGlobalXp(5, `card:${location.pathname}${location.search}:${index}`)
    byId('tsZenStreak').querySelector('span').textContent = String(xpCount)
  }
  deckState.idx = index
  renderCardDeck()
  window.scrollTo(0, 0)
}

function stepHasPreview() {
  return !!byId('learnerStepBody')?.querySelector('[data-zen-done]')
}

function renderCardDeck() {
  stopCheck?.()
  stopCheck = null
  const cards = activeDeckCards
  const { idx, fullMode } = deckState
  const current = cards[idx]
  byId('tsZenFullBtn').hidden = !current || cards.length < 2
  byId('tsZenFullBtn').setAttribute('aria-pressed', String(fullMode))
  zenBottom.hidden = !current || fullMode
  zenBottom.classList.remove('is-ok', 'is-wrong')
  byId('tsZenActions').replaceChildren()
  cards.forEach((card, i) => {
    card.classList.toggle('ts-micro-hidden', !fullMode && i !== idx)
    if (fullMode || i === idx) card.querySelectorAll('.ace_editor').forEach(editor => editor.env?.editor?.resize())
    if (!fullMode && i !== idx) card.querySelectorAll('video,audio').forEach(media => media.pause())
  })
  activeDoneCard?.classList.toggle('ts-micro-hidden', !!current && !fullMode)
  if (!current) {
    const steps = [...byId('tsZenSteps').children]
    const step = steps.findIndex(btn => btn.classList.contains('is-active'))
    setProgress(step >= 0 ? 100 * (step + 1) / steps.length : 0)
    return
  }
  const topics = document.querySelectorAll('#learnerSidebar button.cs-rail-item[value]')
  const topic = Number(byId('learnerSidebar')?.querySelector('.cs-rail-item.is-active[value]')?.value)
  setProgress(topic ? 100 * topic / topics.length : 100 * (idx + 1) / cards.length)
  if (fullMode) return
  reveal(current)
  const feedback = byId('tsZenFb')
  const actions = byId('tsZenActions')
  const next = () => moveTo(idx + 1)
  if (current.id === 'tsQuickCheck') {
    stopCheck = focusQuickCheck(current, {
      feedback, actions, bar: zenBottom, next, allowReview: !stepHasPreview(),
      updateProgress: fraction => setProgress(100 * (idx + fraction) / cards.length),
      review: section => {
        const card = byId('rvSec_' + (section - 1)) || byId('mathSec_' + (section - 1)) ||
          byId('theorySectionsContainer')?.children[section - 1]
        if (card) moveTo(cards.indexOf(card))
      }
    })
    return
  }
  feedback.textContent = topic ? `Mục ${topic} / ${topics.length}` : `Mục ${idx + 1} / ${cards.length}`
  actions.innerHTML = `
    <button type="button" class="ts-zen-btn" id="tsDeckPrev" ${idx || topic > 1 ? '' : 'disabled'}>Trước</button>
    <button type="button" class="ts-zen-btn is-primary" id="tsDeckNext">Tiếp tục</button>`
  byId('tsDeckPrev').onclick = () => topic ? window.openLesson(topic - 1) : moveTo(idx - 1)
  byId('tsDeckNext').onclick = next
}

// The course runtimes own submission, progress and media. Only paginate reading
// sections. Leave the editor, typing arena and timed assessments intact.
function enhanceCurrentStep() {
  const root = getLearnerRoot()
  const step = byId('learnerStepBody')
  const theory = byId('theorySectionsContainer')
  const samples = byId('codeSamplesContainer') || byId('practiceSamplesContainer')
  const dsa = byId('lsTheorySections')
  const guide = byId('stepPanelGuide')
  const visible = el => el && !el.closest('.hidden, [hidden]')
  let body, done
  if (step) {
    body = step
    done = [...body.children].find(el => el.hasAttribute('data-zen-done') || el.querySelector(':scope > button[onclick*="markStepDoneAndContinue"]') ||
      (el.matches('div') && el.querySelector('button') && /Đánh dấu đã học xong/i.test(el.textContent)))
  } else if (visible(theory)) {
    body = theory
    done = byId('step1CompleteBar')
  } else if (visible(samples)) {
    body = samples
    done = byId('step2CompleteBar')
  } else if (visible(dsa)) {
    body = dsa
    done = dsa.nextElementSibling
  } else if (visible(guide)) {
    body = guide
    done = guide.querySelector('button[onclick*="switchLearnerStep"]')?.parentElement
  }

  syncZenSteps()
  const key = location.search + ':' + (body?.id || '')
  if (key !== deckState.key) deckState = { key, idx: 0, fullMode: false }
  if (document.documentElement.dataset.world === 'math' && stepHasPreview()) {
    const article = step.querySelector('article')
    if (article && !article.hidden && !article.querySelector('.bt-lab')) {
      const lab = document.createElement('div')
      mountMathLab(lab, new URLSearchParams(location.search).get('bai'))
      if (lab.childElementCount) article.append(lab)
      else if (step.querySelector('.tsqc-q') &&
        article.querySelector('p')?.textContent === byId('learnerLessonSubtitle')?.textContent) {
        // The preview recap is already in the lesson header.
        article.hidden = true
      }
    }
  }
  if (body === step && body) {
    body.querySelectorAll('article h3').forEach(heading => {
      const number = heading.parentElement.previousElementSibling
      if (number && heading.textContent.trim().startsWith(number.textContent.trim() + '.')) number.hidden = true
    })
  }
  const cards = done ? [...body.children].filter(el => el !== done &&
    el.matches('article,div,section,figure') && visible(el) &&
    !el.querySelector('.rv-jump-bar') && (el.id !== 'tsQuickCheck' || el.querySelector('.tsqc-q')) &&
    (el.textContent.trim() || el.querySelector('img,iframe,video'))) : []
  if (visible(dsa) && dsa.previousElementSibling) cards.unshift(dsa.previousElementSibling)
  activeDeckCards = cards
  activeDoneCard = done
  deckState.idx = Math.max(0, Math.min(deckState.idx, cards.length - 1))
  attachDiagramGuardian(body || root)
  attachFormulaBreakdowns(body || root)
  renderCardDeck()
}

function syncMode() {
  const on = isLearnerVisible()
  document.documentElement.classList.toggle('ts-zen-on', on)
  document.body.classList.toggle('ts-lesson-zen', on)
  zenTopbar.hidden = !on
  if (on) {
    byId('tsZenStreak').querySelector('span').textContent = String(getGlobalXp())
    enhanceCurrentStep()
  } else {
    stopCheck?.()
    stopCheck = null
    setDrawer(false)
    deckState.key = ''
    zenBottom.hidden = true
  }
}

export function mountLessonTheater() {
  const root = getLearnerRoot()
  if (!root) {
    attachDiagramGuardian(document.querySelector('main') || document)
    attachFormulaBreakdowns(document.querySelector('main') || document)
    return
  }
  if (byId('tsZenTopbar')) return
  ensureTheaterCss()
  buildZenChrome()
  syncMode()
  // Course adapters replace the step body or toggle persistent panels. Quick
  // checks arrive asynchronously after their parent sections have mounted.
  const observer = new MutationObserver(records => {
    if (records.some(record => record.target === root ||
      record.type === 'childList' && record.target.matches('#learnerStepBody,#theorySectionsContainer,#lsTheorySections,#codeSamplesContainer,#practiceSamplesContainer,#tsQuickCheck,#learnerStepper') ||
      (record.type === 'attributes' && record.target.matches('#lessonMainContainer > section, #viewLesson > div, #stepPanelGuide, #stepPanelPractice, #stepPanelGradebook')))) syncMode()
  })
  observer.observe(root, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true })
}
