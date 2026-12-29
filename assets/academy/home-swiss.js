// TeenSchools OS 2027 — Swiss Homepage Controller
import { icon } from './icons.js'

const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const root = document.documentElement

// 1. Mount 3D Solar System inside the framed Observatory Card
const mount = $('#tsSolar3DMount')
const tip = $('#tip')
const introEl = $('#intro')
const passBtn = $('#pass')
const dockBtns = all('#hmPlanetDock button')

const BODIES = ['all', 'earth', 'venus', 'mars', 'saturn']
let solarLoaded = false

function finishIntro() {
  if (!introEl || introEl.hidden) return
  window.tsSolar3DEndIntro?.()
  introEl.classList.add('leaving')
  setTimeout(() => {
    introEl.hidden = true
    introEl.classList.remove('leaving')
  }, 360)
}

if (passBtn) passBtn.addEventListener('click', finishIntro)
window.addEventListener('ts:introcomplete', finishIntro)

$('#hmReplayIntro')?.addEventListener('click', () => {
  if (!introEl) return
  introEl.hidden = false
  window.tsSolar3DReplayIntro?.()
  setTimeout(finishIntro, 6500)
})

if (mount) {
  let px = 0, py = 0
  mount.addEventListener('pointermove', e => {
    const r = mount.getBoundingClientRect()
    px = e.clientX - r.left
    py = e.clientY - r.top
  }, true)
  mount.addEventListener('pointerleave', () => { if (tip) tip.hidden = true })
  window.setSolarHud = text => {
    if (!tip) return
    tip.textContent = String(text || '').split(' · ').slice(0, 2).join(' · ')
    tip.hidden = false
    const x = Math.max(8, Math.min(px + 12, mount.clientWidth - tip.offsetWidth - 8))
    const y = Math.max(8, Math.min(py + 12, mount.clientHeight - tip.offsetHeight - 8))
    tip.style.transform = `translate(${x}px, ${y}px)`
  }
  window.resetSolarHud = () => { if (tip) tip.hidden = true }

  if (!solarLoaded && root.dataset.lite !== 'on') {
    solarLoaded = true
    window.__TS_SHOULD_PLAY_INTRO = false
    import('/teenschools-preview/assets/js/solar_system_3d.js').catch(() => {
      const fb = $('#tsSolarCssFallback')
      if (fb) fb.style.display = 'grid'
    })
  } else if (root.dataset.lite === 'on') {
    const fb = $('#tsSolarCssFallback')
    if (fb) {
      fb.textContent = 'Đang bật chế độ Máy cục gạch. Tắt trong Cài đặt để xem Hệ Mặt Trời 3D.'
      fb.style.display = 'grid'
    }
  }
}

dockBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.body || 'all'
    dockBtns.forEach(b => b.classList.toggle('is-active', b === btn))
    if (BODIES.includes(id)) window.tsSolar3DFocus?.(id)
  })
})

// 2. Level & Course Switcher
const grades = (base, suffix = '') => [10, 11, 12].map(n => ['Lớp ' + n, '/' + base + n + suffix])
const LEARNING = {
  tieuhoc: [
    ['maths', 'Toán tư duy', [['Xem khóa học', '/teenschools-preview/roadmap.html?level=tieuhoc']]],
    ['blocks', 'Lập trình Scratch', [['Scratch 3.0', '/teenschools-preview/hoc_scratch.html'], ['Scratch Studio', '/teenschools-preview/scratch.html']]],
  ],
  thcs: [
    ['maths', 'Toán THCS', [['Lộ trình THCS', '/teenschools-preview/roadmap.html?level=thcs']]],
    ['physics', 'Khoa học tự nhiên', [['Mô phỏng Vật lý', '/teenschools-preview/mophong_vatly.html']]],
    ['code', 'Lập trình Python', [['Python cơ bản', '/teenschools-preview/hoc_python.html'], ['Python Studio', '/teenschools-preview/python.html']]],
  ],
  thpt: [
    ['physics', 'Vật lý THPT', [['Lớp 10 · 32 bài', '/teenschools-preview/hoc_vatly10_online.html'], ['Lớp 11 · 34 bài', '/teenschools-preview/hoc_vatly11_online.html'], ['Lớp 12 · 37 bài', '/teenschools-preview/hoc_vatly12_online.html']]],
    ['maths', 'Toán học', [['Lớp 10 · 12 bài', '/teenschools-preview/hoc_toan10_online.html'], ...grades('/teenschools-preview/luyentoan.html?grade=').slice(1)]],
    ['flask', 'Hóa học', grades('/teenschools-preview/hoc_hoahoc_online.html?grade=')],
    ['code', 'Lập trình', [['Python cơ bản', '/teenschools-preview/hoc_python.html'], ['Python DSA', '/teenschools-preview/hoc_python_dsa.html'], ['Scratch 3.0', '/teenschools-preview/hoc_scratch.html']]],
  ],
}

function chooseLevel(lvl) {
  all('#levels [data-level]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === lvl)))
  const road = $('#road')
  if (road) road.href = '/teenschools-preview/roadmap.html?level=' + lvl
  const box = $('#courses')
  if (!box) return
  box.innerHTML = LEARNING[lvl].map(([sym, name, links], i) => `
    <details name="subject"${i === 0 ? ' open' : ''}>
      <summary><i>${icon(sym)}</i><span>${name}</span><i>${icon('plus')}</i></summary>
      <div>${links.map(([t, u]) => `<a href="${u}">${t}</a>`).join('')}</div>
    </details>
  `).join('')
}
all('#levels [data-level]').forEach(b => b.addEventListener('click', () => chooseLevel(b.dataset.level)))
chooseLevel('thpt')

// 3. TeenCoin Calculator
const COIN_TABLE = {
  '10': [1000, 500, 100],
  '9.5': [600, 300, 100],
  '9': [400, 250, 100],
  '8.5': [250, 200, 100],
  '8': [200, 150, 100],
}
let selScore = '10', selTry = 1
function updateCoin() {
  const val = COIN_TABLE[selScore]?.[selTry - 1] ?? 100
  const amt = $('#coinPreview')
  const sub = $('#coinPreviewSub')
  if (amt) amt.innerHTML = `+${val.toLocaleString('vi-VN')}<small>TeenCoin</small>`
  if (sub) sub.textContent = `Đạt ${selScore.replace('.', ',')} điểm ở ${selTry === 3 ? 'lần thi thứ 3 trở đi' : 'lần thi thứ ' + selTry}`
}
all('#coinScoreSeg button').forEach(b => b.addEventListener('click', () => {
  selScore = b.dataset.score
  all('#coinScoreSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
  updateCoin()
}))
all('#coinTrySeg button').forEach(b => b.addEventListener('click', () => {
  selTry = Number(b.dataset.try)
  all('#coinTrySeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
  updateCoin()
}))

// 4. Honors Board Filter
all('#honorsFilters button').forEach(btn => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.filter || 'all'
    all('#honorsFilters button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)))
    all('#honors ol li').forEach(li => {
      li.hidden = f !== 'all' && !li.textContent.includes(f)
    })
  })
})

// 5. 4-Step Learning Journey
const STEPS = [
  { title: '01 Khám phá', body: 'Làm khảo sát EduFit AI để hiểu sở thích và chọn đúng khối thi phù hợp.', tags: ['Trắc nghiệm RIASEC', 'Gợi ý 6 nhóm ngành', 'Chốt khối thi'], cta: 'Mở EduFit', href: '/teenschools-preview/edufit_assessment.html' },
  { title: '02 Nền tảng', body: 'Học lý thuyết tinh gọn kết hợp mô phỏng 3D và thực hành trực quan.', tags: ['109 bài miễn phí', 'Lab Vật lý 3D', 'Code Python trực tiếp'], cta: 'Học bài đầu', href: '/teenschools-preview/hoc_vatly12_online.html' },
  { title: '03 Luyện đề', body: 'Làm đề chuẩn cấu trúc THPT với đồng hồ bấm giờ và lời giải chi tiết.', tags: ['11.133+ câu hỏi', 'Chấm điểm tức thì', 'Phân tích lỗi sai'], cta: 'Vào phòng thi', href: '/teenschools-preview/luyen_thi.html' },
  { title: '04 Bứt tốc', body: 'Tích lũy TeenCoin, đấu trí trên bảng vàng và dự phóng điểm chuẩn Đại học.', tags: ['Quỹ thưởng 5tr+', 'Đấu trường game', 'Dự phóng 100+ trường'], cta: 'Xem dự phóng', href: '/teenschools-preview/edufit_by_school.html' },
]
all('#mayaSteps button').forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    all('#mayaSteps button').forEach((b, i) => {
      b.classList.toggle('is-active', i === idx)
      b.setAttribute('aria-selected', String(i === idx))
    })
    const st = STEPS[idx]
    $('#mayaStepTitle').textContent = st.title
    $('#mayaStepBody').textContent = st.body
    $('#mayaStepTags').innerHTML = st.tags.map(t => `<li>${t}</li>`).join('')
    const c = $('#mayaStepCta')
    c.textContent = st.cta
    c.href = st.href
  })
})

// 6. Product Preview Switcher
const TRACKS = [
  { img: '/teenschools-preview/assets/academy/shots/prod_lab.jpg', title: 'Lab Vật lý 3D', sub: '28 thí nghiệm tương tác 60fps', href: '/teenschools-preview/mophong_vatly.html' },
  { img: '/teenschools-preview/assets/academy/shots/prod_python.jpg', title: 'Python Studio', sub: 'Viết và chạy code trực tiếp trên web', href: '/teenschools-preview/python.html' },
  { img: '/teenschools-preview/assets/academy/shots/prod_edufit.jpg', title: 'EduFit AI', sub: 'Định hướng ngành học chuẩn RIASEC', href: '/teenschools-preview/edufit_assessment.html' },
  { img: '/teenschools-preview/assets/academy/shots/prod_game.jpg', title: 'Vật Lý Vương', sub: 'Đấu trường câu hỏi cùng bạn bè', href: '/teenschools-preview/dau_truong_vat_ly.html' },
]
let trackIdx = 0
function renderTrack() {
  const t = TRACKS[trackIdx]
  if ($('#mayaTrackImg')) $('#mayaTrackImg').src = t.img
  if ($('#mayaTrackTitle')) $('#mayaTrackTitle').textContent = t.title
  if ($('#mayaTrackSub')) $('#mayaTrackSub').textContent = t.sub
  if ($('#mayaTrackLink')) $('#mayaTrackLink').href = t.href
}
$('#mayaTrackPrev')?.addEventListener('click', () => { trackIdx = (trackIdx - 1 + TRACKS.length) % TRACKS.length; renderTrack() })
$('#mayaTrackNext')?.addEventListener('click', () => { trackIdx = (trackIdx + 1) % TRACKS.length; renderTrack() })

// 7. Consultation Form & Chips
all('#bwuChips button').forEach(btn => {
  btn.addEventListener('click', () => {
    all('#bwuChips button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)))
    const inp = $('#consultProgram')
    if (inp) inp.value = btn.dataset.val || btn.textContent
  })
})
$('#consultForm')?.addEventListener('submit', e => {
  e.preventDefault()
  const name = $('#consultFullname').value.trim()
  const phone = $('#consultPhone').value.trim()
  const grade = $('#consultGrade').value
  const program = $('#consultProgram').value
  const notes = $('#consultNote').value.trim()
  const subject = encodeURIComponent(`[TeenSchools] Đăng ký tư vấn: ${name}`)
  const body = encodeURIComponent(`Họ tên: ${name}\nSĐT/Zalo: ${phone}\nKhối lớp: ${grade}\nChương trình: ${program}\nGhi chú: ${notes || 'Không có'}`)
  location.href = `mailto:contact@teenschools.edu.vn?subject=${subject}&body=${body}`
})

// 8. Local Modals (#edufit, #cinema) & Search Triggers
all('[data-open-search]').forEach(el => el.addEventListener('click', () => window.tsOS?.openSearch?.()))
all('[data-modal]').forEach(el => el.addEventListener('click', () => {
  const dlg = document.getElementById(el.dataset.modal)
  if (dlg && !dlg.open) dlg.showModal()
}))
all('#edufit, #cinema').forEach(dlg => {
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
  dlg.addEventListener('close', () => { const v = dlg.querySelector('video'); if (v) v.pause() })
})

// 9. Interactive 3D Hover Tilt on Calligraphic Signature
const sig = $('.hm-sig')
if (sig && matchMedia('(hover: hover)').matches && root.dataset.motion !== 'off') {
  sig.addEventListener('pointermove', e => {
    const r = sig.getBoundingClientRect()
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -12
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 14
    sig.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`
  })
  sig.addEventListener('pointerleave', () => { sig.style.transform = '' })
}
