import { icon } from './icons.js'

const reduced = () =>
  document.documentElement.dataset.motion === 'off' ||
  matchMedia('(prefers-reduced-motion: reduce)').matches

// 1. Maya Lind Experience timeline: duplicate once for seamless drift
const tlTrack = document.querySelector('.maya-timeline-track')
if (tlTrack) {
  const items = [...tlTrack.children].map(el => el.cloneNode(true))
  tlTrack.append(...items)
}

// 2. Atrium MTL 3-column mosaic: clone each column once for seamless marquee loop
document.querySelectorAll('.atrium-col').forEach(col => {
  const clones = [...col.children].map(el => {
    const c = el.cloneNode(true)
    c.setAttribute('aria-hidden', 'true')
    c.setAttribute('tabindex', '-1')
    return c
  })
  col.append(...clones)
})

// 3. Real Product Screenshot Switcher (zero repeated lessons!)
const tracks = [
  { title: 'Lab Vật lý 3D', sub: '28 thí nghiệm tương tác trực quan', badge: 'Mô phỏng', href: '/teenschools-preview/mophong_vatly.html', img: '/teenschools-preview/assets/academy/shots/prod_lab.jpg', alt: 'Giao diện phòng Lab Vật lý 3D TeenSchools' },
  { title: 'EduFit AI', sub: 'Khảo sát RIASEC & dự phóng điểm ĐH', badge: 'Hướng nghiệp', href: '/teenschools-preview/edufit_assessment.html', img: '/teenschools-preview/assets/academy/shots/prod_edufit.jpg', alt: 'Giao diện khảo sát hướng nghiệp EduFit AI' },
  { title: 'Hệ Mặt Trời 3D', sub: 'Xoay 360° quan sát quỹ đạo hành tinh', badge: 'Thiên văn', href: '/teenschools-preview/he_mat_troi.html', img: '/teenschools-preview/assets/academy/shots/prod_solar.jpg', alt: 'Mô hình Hệ Mặt Trời 3D TeenSchools' },
  { title: 'Vật Lý Vương', sub: 'Đấu trí tốc độ cùng bạn cùng lớp', badge: 'Trò chơi', href: '/teenschools-preview/dau_truong_vat_ly.html', img: '/teenschools-preview/assets/academy/shots/prod_game.jpg', alt: 'Đấu trường trò chơi Vật Lý Vương' }
]
const pTitle = document.getElementById('mayaTrackTitle')
const pSub = document.getElementById('mayaTrackSub')
const pBadge = document.getElementById('mayaTrackBadge')
const pImg = document.getElementById('mayaTrackImg')
const pPrev = document.getElementById('mayaTrackPrev')
const pNext = document.getElementById('mayaTrackNext')
const pLink = document.getElementById('mayaTrackLink')
const pThumbLink = document.getElementById('mayaTrackThumbLink')
if (pTitle && pPrev && pNext) {
  let ti = 0
  function renderTrack() {
    const t = tracks[ti]
    pTitle.textContent = t.title
    pSub.textContent = t.sub
    if (pBadge) pBadge.textContent = t.badge
    if (pImg) { pImg.src = t.img; pImg.alt = t.alt }
    pLink.href = t.href
    if (pThumbLink) pThumbLink.href = t.href
  }
  pPrev.onclick = () => { ti = (ti - 1 + tracks.length) % tracks.length; renderTrack() }
  pNext.onclick = () => { ti = (ti + 1) % tracks.length; renderTrack() }
  renderTrack()
}

// 5. Visual 4-Node Connected Journey Rail (Value-Packed Outcome Badge + Deliverables)
const steps = [
  ['01 Khám phá', 'Làm khảo sát EduFit AI để hiểu sở thích và chọn đúng khối thi phù hợp.', 'Mở EduFit', '/teenschools-preview/edufit_assessment.html', 'Miễn phí · 5 phút', ['Trắc nghiệm RIASEC', 'Gợi ý 6 nhóm ngành', 'Chốt khối thi']],
  ['02 Xây nền tảng', 'Học bài giảng theo từng chương và quan sát mô phỏng 3D trực quan.', 'Xem lộ trình', '/teenschools-preview/roadmap.html', '109+ bài · 28 Lab 3D', ['Video theo chuyên đề', 'Thí nghiệm 3D trực quan', 'Hiểu bản chất']],
  ['03 Luyện chuyên đề', 'Làm đề thi theo thời gian thật kèm lời giải chi tiết sau khi nộp.', 'Luyện đề', '/teenschools-preview/luyen_thi.html', '11.133+ đề THPT', ['Chấm điểm tức thì', 'Lời giải chi tiết', 'Tích thưởng TeenCoin']],
  ['04 Bứt tốc mục tiêu', 'Dự phóng điểm chuẩn các trường ĐH và chốt nguyện vọng phù hợp.', 'Dự phóng ĐH', '/teenschools-preview/edufit_by_school.html', '100+ trường ĐH', ['Dự phóng điểm chuẩn', 'So sánh nguyện vọng', 'Tư vấn cùng thầy']]
]
const stepWrap = document.getElementById('mayaSteps')
const stepTitle = document.getElementById('mayaStepTitle')
const stepBody = document.getElementById('mayaStepBody')
const stepFill = document.getElementById('journeyFill')
const stepCta = document.getElementById('mayaStepCta')
const stepBadge = document.getElementById('mayaStepBadge')
const stepTags = document.getElementById('mayaStepTags')
if (stepWrap && stepTitle && stepBody) {
  const btns = [...stepWrap.querySelectorAll('button')]
  let cur = 0, holdUntil = 0
  function showStep(idx) {
    cur = idx
    stepTitle.textContent = steps[idx][0]
    stepBody.textContent = steps[idx][1]
    if (stepBadge) stepBadge.textContent = steps[idx][4]
    if (stepTags) {
      stepTags.innerHTML = steps[idx][5].map(tag => `<li>${tag}</li>`).join('')
    }
    if (stepCta) {
      stepCta.href = steps[idx][3]
      const txt = stepCta.firstChild
      if (txt && txt.nodeType === 3) txt.textContent = steps[idx][2]
    }
    if (stepFill) stepFill.style.width = `${(idx / (steps.length - 1)) * 100}%`
    btns.forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === idx))
      b.classList.toggle('is-active', i === idx)
      b.classList.toggle('is-done', i < idx)
    })
  }
  btns.forEach((b, i) => {
    b.onclick = () => {
      holdUntil = Date.now() + 7000
      showStep(i)
    }
  })
  showStep(0)
  setInterval(() => {
    if (reduced() || document.hidden || Date.now() < holdUntil) return
    showStep((cur + 1) % steps.length)
  }, 3000)
}

// 6. Christmas Santa hats (plush multi-puff velvet) + 5 random playful animations on Discord & GitHub
const hatSvg = `<svg class="social-santa-hat" viewBox="0 0 56 38" aria-hidden="true" fill="none">
  <defs>
    <linearGradient id="hatRedV" x1="8" y1="3" x2="42" y2="29" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ff5a52"/>
      <stop offset=".48" stop-color="#d92626"/>
      <stop offset="1" stop-color="#7f0f15"/>
    </linearGradient>
    <linearGradient id="hatFurV" x1="0" y1="22" x2="0" y2="35" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffffff"/>
      <stop offset="1" stop-color="#dce4ee"/>
    </linearGradient>
  </defs>
  <path d="M8 26 C9 9, 25 2, 39 9 C44 12, 47 18, 49 23 L41 26 C38 19, 32 14, 24 16 C17 17, 13 21, 8 26 Z" fill="url(#hatRedV)"/>
  <path d="M13 20 C16 11, 25 7, 35 11" stroke="#ffb0a8" stroke-width="2" stroke-linecap="round" opacity=".55"/>
  <path d="M35 14 C38 16, 40 20, 42 24" stroke="#64090e" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
  <g fill="url(#hatFurV)">
    <circle cx="9" cy="27" r="4.8"/>
    <circle cx="15" cy="26.2" r="5.3"/>
    <circle cx="22" cy="26" r="5.4"/>
    <circle cx="29" cy="26.2" r="5.2"/>
    <circle cx="35.5" cy="27" r="4.7"/>
  </g>
  <g fill="url(#hatFurV)">
    <circle cx="48.5" cy="24.5" r="5.6"/>
    <circle cx="46.2" cy="22.8" r="2.6" fill="#fff" opacity=".6"/>
  </g>
</svg>`
const socialLinks = [...document.querySelectorAll('.maya-designer-card .social a')]
const fxList = ['fx-wiggle', 'fx-hop', 'fx-spin', 'fx-jelly', 'fx-nod']

socialLinks.forEach(a => {
  a.insertAdjacentHTML('beforeend', hatSvg)
  a.addEventListener('pointerenter', () => {
    if (reduced()) return
    const fx = fxList[Math.floor(Math.random() * fxList.length)]
    a.classList.remove(...fxList)
    void a.offsetWidth
    a.classList.add(fx)
  })
  a.addEventListener('animationend', e => {
    if (fxList.includes(e.animationName.replace('icon', 'fx-').toLowerCase())) {
      a.classList.remove(...fxList)
    }
  })
})

function triggerRandomSocialFx() {
  if (!socialLinks.length || reduced() || document.hidden) return
  const target = socialLinks[Math.floor(Math.random() * socialLinks.length)]
  const fx = fxList[Math.floor(Math.random() * fxList.length)]
  target.classList.remove(...fxList)
  void target.offsetWidth
  target.classList.add(fx)
  setTimeout(() => target.classList.remove(...fxList), 820)
}
setTimeout(function loopFx() {
  triggerRandomSocialFx()
  setTimeout(loopFx, 3200 + Math.random() * 3400)
}, 2400)

// 7. Build With Us program toggle chips -> keep #consultProgram synced
const bwuChips = [...document.querySelectorAll('#bwuChips button')]
const programInput = document.getElementById('consultProgram')
if (bwuChips.length && programInput) {
  bwuChips.forEach(btn => {
    btn.addEventListener('click', () => {
      bwuChips.forEach(b => b.setAttribute('aria-pressed', 'false'))
      btn.setAttribute('aria-pressed', 'true')
      programInput.value = btn.dataset.val || btn.textContent.trim()
    })
  })
}

// 8. Interactive TeenCoin Calculator (Pin-UI Balance Card)
const coinTable = {
  '10': [1000, 500, 100],
  '9.5': [600, 300, 100],
  '9': [400, 250, 100],
  '8.5': [250, 200, 100],
  '8': [200, 150, 100]
}
const coinScoreBtns = [...document.querySelectorAll('#coinScoreSeg button')]
const coinTryBtns = [...document.querySelectorAll('#coinTrySeg button')]
const coinPreview = document.getElementById('coinPreview')
const coinSub = document.getElementById('coinPreviewSub')
if (coinScoreBtns.length && coinTryBtns.length && coinPreview) {
  let scoreKey = '10', tryIdx = 0
  const fmtCoin = new Intl.NumberFormat('vi-VN')
  const scoreLabels = { '10': '10,0 điểm', '9.5': '9,5 – <10 điểm', '9': '9,0 – <9,5 điểm', '8.5': '8,5 – <9,0 điểm', '8': '8,0 – <8,5 điểm' }
  const tryLabels = ['ở lần thi thứ nhất', 'ở lần thi thứ hai', 'từ lần thứ ba trở đi']
  function updateCoin() {
    const val = coinTable[scoreKey][tryIdx]
    coinPreview.innerHTML = `+${fmtCoin.format(val)}<small>TeenCoin</small>`
    if (coinSub) coinSub.textContent = `Đạt ${scoreLabels[scoreKey]} ${tryLabels[tryIdx]}`
  }
  coinScoreBtns.forEach(b => b.addEventListener('click', () => {
    scoreKey = b.dataset.score
    coinScoreBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)))
    updateCoin()
  }))
  coinTryBtns.forEach(b => b.addEventListener('click', () => {
    tryIdx = Number(b.dataset.try) - 1
    coinTryBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)))
    updateCoin()
  }))
  updateCoin()
}

// 9. Interactive Footer Signature tilt on mouse move
const footSig = document.querySelector('.foot-sig')
if (footSig) {
  footSig.addEventListener('pointermove', e => {
    if (reduced()) return
    const r = footSig.getBoundingClientRect()
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2
    footSig.style.setProperty('--sig-ry', `${(-12 + nx * 16).toFixed(2)}deg`)
    footSig.style.setProperty('--sig-rx', `${(18 - ny * 14).toFixed(2)}deg`)
  })
  footSig.addEventListener('pointerleave', () => {
    footSig.style.setProperty('--sig-ry', '-12deg')
    footSig.style.setProperty('--sig-rx', '18deg')
  })
  footSig.addEventListener('pointerdown', () => footSig.classList.add('is-pressed'))
  const releaseSig = () => footSig.classList.remove('is-pressed')
  footSig.addEventListener('pointerup', releaseSig)
  footSig.addEventListener('pointercancel', releaseSig)
}

// 10. Mechanical Scramble-then-Lock Number Counter
function scrambleNumber(el) {
  if (el.dataset.scrambled === '1') return
  el.dataset.scrambled = '1'
  const finalStr = el.dataset.scramble || el.textContent
  if (reduced()) {
    el.textContent = finalStr
    return
  }
  const start = performance.now()
  const dur = 820
  function frame(now) {
    const p = Math.min(1, (now - start) / dur)
    if (p >= 1) {
      el.textContent = finalStr
      return
    }
    const lockCount = Math.floor(p * finalStr.length)
    let out = ''
    for (let i = 0; i < finalStr.length; i++) {
      const ch = finalStr[i]
      if (i < lockCount || !/[0-9]/.test(ch)) out += ch
      else out += String(Math.floor(Math.random() * 10))
    }
    el.textContent = out
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
const scrambleEls = [...document.querySelectorAll('[data-scramble]')]
if (scrambleEls.length) {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        scrambleNumber(e.target)
        obs.unobserve(e.target)
      }
    })
  }, { threshold: 0.2 })
  scrambleEls.forEach(el => obs.observe(el))
}

// 12. Hall of Fame Subject Filter (Promotes real Top 3 per subject + persists heart likes)
const LIKES_KEY = 'ts:likes:v1'
const readLikes = () => {
  try { return JSON.parse(localStorage.getItem(LIKES_KEY) || '{}') } catch { return {} }
}
const writeLikes = obj => {
  try { localStorage.setItem(LIKES_KEY, JSON.stringify(obj)) } catch {}
}
const getInitials = name => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
  return (parts[0] || 'TS').slice(0, 2).toUpperCase()
}
const esc = s => String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))

const honorsTopList = document.querySelector('.lb-top3')
const honorsOl = document.querySelector('#honors ol')
const honorFilterBtns = [...document.querySelectorAll('#honorsFilters button')]

const heartSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.2s-7.4-4.3-7.4-9.4A4.3 4.3 0 0 1 12 8.1a4.3 4.3 0 0 1 7.4 2.7c0 5.1-7.4 9.4-7.4 9.4z"/></svg>'
const sparksHtml = '<span class="cf-like__sparks">' + '<span class="cf-like__spark"></span>'.repeat(8) + '</span>'

function bindLikePersistence(scope = document) {
  const likes = readLikes()
  scope.querySelectorAll('.cf-like input[type="checkbox"]').forEach(cb => {
    const key = cb.getAttribute('aria-label') || ''
    cb.checked = !!(key && likes[key])
    if (cb.dataset.likeBound === '1') return
    cb.dataset.likeBound = '1'
    cb.addEventListener('change', () => {
      const next = readLikes()
      if (cb.checked) next[key] = 1
      else delete next[key]
      writeLikes(next)
    })
  })
}

bindLikePersistence(document)

if (honorsTopList && honorsOl && honorFilterBtns.length) {
  const origTopHtml = honorsTopList.innerHTML
  const origOlHtml = honorsOl.innerHTML

  const allStudents = []
  honorsTopList.querySelectorAll('.lb-row').forEach((li, i) => {
    const name = li.querySelector('.lb-meta strong')?.textContent.trim() || ''
    const meta = li.querySelector('.lb-meta span')?.textContent.trim() || ''
    const score = li.querySelector('.lb-right > b')?.textContent.trim() || ''
    const baseLike = Number(li.querySelector('.cf-like__roll span')?.textContent.trim() || 12)
    allStudents.push({ name, meta, score, baseLike, origIdx: i })
  })
  honorsOl.querySelectorAll('li').forEach((li, i) => {
    const div = li.querySelector('div')
    const meta = div?.querySelector('span')?.textContent.trim() || ''
    const name = div ? div.textContent.replace(meta, '').trim() : ''
    const score = li.querySelector('b')?.textContent.trim() || ''
    allStudents.push({ name, meta, score, baseLike: Math.max(5, 14 - (i % 9)), origIdx: i + 3 })
  })

  const buildTopRow = (st, rank) => {
    const label = `Thả tim cho ${st.name}`
    const crown = rank === 1 ? '<span class="lb-crown" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></svg></span>' : ''
    return `<li class="lb-row lb-r${rank}">
      <div class="lb-rank"><span class="lb-digit">${rank}</span>${crown}</div>
      <span class="lb-avatar lb-av-${rank}" aria-hidden="true">${esc(getInitials(st.name))}</span>
      <div class="lb-meta"><strong>${esc(st.name)}</strong><span>${esc(st.meta)}</span></div>
      <div class="lb-right"><b>${esc(st.score)}</b>
        <label class="cf-like"><input type="checkbox" aria-label="${esc(label)}"><span class="cf-like__ico" aria-hidden="true">${heartSvg}${sparksHtml}</span><span class="cf-like__count" aria-hidden="true"><span class="cf-like__roll"><span>${st.baseLike}</span><span>${st.baseLike + 1}</span></span></span></label>
      </div>
    </li>`
  }

  let emptyNote = document.getElementById('honorsFilterNote')
  if (!emptyNote) {
    emptyNote = document.createElement('p')
    emptyNote.id = 'honorsFilterNote'
    emptyNote.className = 'honors-empty-note'
    emptyNote.hidden = true
    honorsOl.insertAdjacentElement('afterend', emptyNote)
  }

  honorFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter || 'all'
      honorFilterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)))
      if (f === 'all') {
        honorsTopList.innerHTML = origTopHtml
        honorsTopList.querySelectorAll('[data-like-bound]').forEach(el => delete el.dataset.likeBound)
        honorsOl.innerHTML = origOlHtml
        emptyNote.hidden = true
      } else {
        const matched = allStudents.filter(st => `${st.name} ${st.meta}`.includes(f))
        const top3 = matched.slice(0, 3)
        const rest = matched.slice(3)
        honorsTopList.innerHTML = top3.map((st, idx) => buildTopRow(st, idx + 1)).join('')
        honorsOl.innerHTML = rest.map(st => `<li><div>${esc(st.name)}<span>${esc(st.meta)}</span></div><b>${esc(st.score)}</b></li>`).join('')
        if (rest.length === 0) {
          emptyNote.textContent = `Đang hiển thị toàn bộ ${matched.length} học sinh tiêu biểu môn ${f}.`
          emptyNote.hidden = false
        } else {
          emptyNote.hidden = true
        }
      }
      bindLikePersistence(honorsTopList)
    })
  })
}

// 13. 60fps Pointer Fresnel Catchlight on GUI Cards (fforum3 Liquid Glass)
if (!reduced()) {
  document.querySelectorAll('#uy-tin .maya-card, #folioActiveCard').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect()
      card.style.setProperty('--lg-x', `${Math.round(e.clientX - r.left)}px`)
      card.style.setProperty('--lg-y', `${Math.round(e.clientY - r.top)}px`)
    }, { passive: true })
  })
}

// 14. Floating Back-to-Top Progress Ring (ported from fforum3 back-to-top.css)
const btt = document.getElementById('ffBackToTop')
if (btt) {
  const syncBtt = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const p = Math.min(1, Math.max(0, window.scrollY / max))
    btt.style.setProperty('--btt-p', p.toFixed(4))
    btt.dataset.shown = String(window.scrollY > 360)
  }
  window.addEventListener('scroll', syncBtt, { passive: true })
  btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }))
  syncBtt()
}

// 15. Navbar Notification Bell Popover (replaces legacy hero news banner)
const bellBtn = document.getElementById('notifBellBtn')
const notifPop = document.getElementById('notifPopover')
const notifBadge = document.getElementById('notifBadge')
if (bellBtn && notifPop) {
  const closePop = () => {
    notifPop.hidden = true
    bellBtn.setAttribute('aria-expanded', 'false')
  }
  bellBtn.addEventListener('click', e => {
    e.stopPropagation()
    const nextOpen = notifPop.hidden
    notifPop.hidden = !nextOpen
    bellBtn.setAttribute('aria-expanded', String(nextOpen))
    if (nextOpen && notifBadge) notifBadge.hidden = true
  })
  notifPop.querySelectorAll('a').forEach(a => a.addEventListener('click', closePop))
  document.addEventListener('click', e => {
    if (!notifPop.hidden && !notifPop.contains(e.target) && !bellBtn.contains(e.target)) closePop()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !notifPop.hidden) closePop()
  })
}

// 16. Blur-to-Sharp Image Skeleton Reveal
document.querySelectorAll('.cf-img-wrap').forEach(wrap => {
  const img = wrap.querySelector('img')
  if (!img) { wrap.classList.remove('is-loading'); return }
  const done = () => wrap.classList.remove('is-loading')
  if (img.complete && img.naturalWidth > 0) done()
  else {
    img.addEventListener('load', done, { once: true })
    img.addEventListener('error', done, { once: true })
    setTimeout(done, 1600)
  }
})

// 17. Holographic 3D Tilt Medal on Top 1 Leaderboard Row
document.addEventListener('pointermove', e => {
  if (reduced() || document.documentElement.dataset.lite === 'on') return
  const card = e.target.closest?.('.lb-row.lb-r1')
  if (!card) return
  const r = card.getBoundingClientRect()
  const nx = (e.clientX - r.left) / r.width - 0.5
  const ny = (e.clientY - r.top) / r.height - 0.5
  card.style.setProperty('--hx', `${(-ny * 10).toFixed(2)}deg`)
  card.style.setProperty('--hy', `${(nx * 10).toFixed(2)}deg`)
  card.style.setProperty('--hpx', `${Math.round(e.clientX - r.left)}px`)
  card.style.setProperty('--hpy', `${Math.round(e.clientY - r.top)}px`)
  card.style.setProperty('--h-op', '1')
}, { passive: true })

document.addEventListener('pointerout', e => {
  const card = e.target.closest?.('.lb-row.lb-r1')
  if (!card || card.contains(e.relatedTarget)) return
  card.style.setProperty('--hx', '0deg')
  card.style.setProperty('--hy', '0deg')
  card.style.setProperty('--h-op', '0')
})

// 18. Live Real-Time Đà Nẵng Lunar Phase SVG + Clock in Footer
const footBaseFirst = document.querySelector('footer .foot-base > span:first-child')
if (footBaseFirst) {
  const calcLunarSvg = date => {
    const knownNew = Date.UTC(2000, 0, 6, 18, 14, 0)
    const synodic = 29.53058867 * 86400000
    const phase = (((date.getTime() - knownNew) % synodic) + synodic) % synodic / synodic
    const litRight = phase <= 0.5
    const rx = Math.abs(Math.cos(phase * Math.PI * 2)) * 6
    const sweep1 = litRight ? 1 : 0
    const sweep2 = phase <= 0.25 || phase >= 0.75 ? 0 : 1
    const d = `M8 2 A6 6 0 1 ${sweep1} 8 14 A${rx.toFixed(2)} 6 0 0 ${litRight ? sweep2 : 1 - sweep2} 8 2 Z`
    return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="rgba(148,197,255,0.18)" stroke="rgba(186,230,253,0.45)" stroke-width="0.9"/><path d="${d}" fill="#e0f2fe"/></svg>`
  }
  const stamp = document.createElement('span')
  stamp.className = 'foot-lunar-stamp'
  const updateClock = () => {
    const now = new Date()
    const hhmm = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(now)
    stamp.innerHTML = `· ${calcLunarSvg(now)} ${hhmm}`
  }
  footBaseFirst.append(' ', stamp)
  updateClock()
  setInterval(updateClock, 30000)
}
