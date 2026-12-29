// Shared navigation, search, preferences and course access for academy snapshots.
import { icon } from './icons.js'
import { seasonFor, mountSeasons, SEASON_NAMES, getSeasonState, setSeasonChoice } from './seasonal-theme.js'
import { mountSeasonalAmbient } from './seasonal-ambient.js'
import { mountCustomSelects } from './custom-select.js'
import { createThemeSwitch } from './pinui-theme-switch-engine.js'
import { mountSubpageCraft } from './subpage-craft.js'

const root = document.documentElement
const _tsBase = (window.__TS_BASE__ || '').replace(/\/$/, '')
const _tsPath = _tsBase && location.pathname.startsWith(_tsBase) ? location.pathname.slice(_tsBase.length) : location.pathname
const isHome = !!(!_tsPath || _tsPath === '/' || /\/index\.(?:php|html?)$/i.test(_tsPath))
const file = root.dataset.tsPage + '.php'

const PAGE_GROUPS = [
  {
    label: 'Học tập',
    items: [
      { url: '/teenschools-preview/index.html', label: 'Trang chủ', ico: 'orbit', group: 'Tổng quan', kind: 'home' },
      { url: '/teenschools-preview/hoc_vatly10_online.html', label: 'Vật lý 10', ico: 'wave', badge: '32', group: 'Bài học', kind: 'lesson' },
      { url: '/teenschools-preview/hoc_vatly11_online.html', label: 'Vật lý 11', ico: 'bolt', badge: '34', group: 'Bài học', kind: 'lesson' },
      { url: '/teenschools-preview/hoc_vatly12_online.html', label: 'Vật lý 12', ico: 'physics', badge: '37', group: 'Bài học', kind: 'lesson' },
      { url: '/teenschools-preview/hoc_toan10_online.html', label: 'Toán 10', ico: 'maths', badge: '12', group: 'Bài học', kind: 'lesson' },
      { url: '/teenschools-preview/hoc_hoahoc_online.html', label: 'Hóa học (Đề cương & Lab pH)', ico: 'flask', group: 'Bài học', kind: 'lesson' },
      { url: '/teenschools-preview/vatly_doisong.html', label: 'Vật lý đời sống', ico: 'physicsLife', group: 'Bài học', kind: 'hub' },
    ],
  },
  {
    label: 'Lập trình & Kỹ năng',
    items: [
      { url: '/teenschools-preview/hoc_python.html', label: 'Python cơ bản', ico: 'code', group: 'Lập trình', kind: 'lesson' },
      { url: '/teenschools-preview/hoc_python_dsa.html', label: 'Python DSA', ico: 'tree', group: 'Lập trình', kind: 'lesson' },
      { url: '/teenschools-preview/hoc_scratch.html', label: 'Scratch 3.0', ico: 'blocks', group: 'Lập trình', kind: 'lesson' },
      { url: '/teenschools-preview/hoc_gophim.html', label: 'Gõ 10 ngón', ico: 'keys', group: 'Lập trình', kind: 'lesson' },
    ],
  },
  {
    label: 'Luyện thi & Tài liệu',
    items: [
      { url: '/teenschools-preview/luyen_thi.html', label: 'Luyện thi THPT', ico: 'target', group: 'Luyện thi', kind: 'exam' },
      { url: '/teenschools-preview/luyenvatly.html', label: 'Luyện Vật lý', ico: 'physics', group: 'Luyện thi', kind: 'exam' },
      { url: '/teenschools-preview/bang_vang.html', label: 'Bảng vàng', ico: 'trophy', group: 'Luyện thi', kind: 'hub' },
      { url: '/teenschools-preview/luyentoan.html', label: 'Luyện Toán', ico: 'maths', group: 'Luyện thi', kind: 'exam' },
      { url: '/teenschools-preview/tai_lieu.html', label: 'Kho tài liệu', ico: 'files', badge: '11', group: 'Tài liệu', kind: 'hub' },
      { url: '/teenschools-preview/download_document.html', label: 'Tải tài liệu', ico: 'book', group: 'Tài liệu', kind: 'exam' },
      { url: '/teenschools-preview/dangkyltdh.html', label: 'Đăng ký ôn thi', ico: 'pencil', group: 'Luyện thi', kind: 'hub' },
    ],
  },
  {
    label: 'Phòng thí nghiệm',
    items: [
      { url: '/teenschools-preview/he_mat_troi.html', label: 'Hệ Mặt Trời 3D', ico: 'orbit', group: 'Phòng Lab', kind: 'lab' },
      { url: '/teenschools-preview/mophong_vatly.html', label: 'Mô phỏng Vật lý', ico: 'labPotion', badge: '28', group: 'Phòng Lab', kind: 'lab' },
      { url: '/teenschools-preview/lab_vatly_3d.html', label: 'Lab Vật lý 3D', ico: 'expand', group: 'Phòng Lab', kind: 'lab' },
      { url: '/teenschools-preview/python.html', label: 'Python Studio', ico: 'code', group: 'Phòng Lab', kind: 'lab' },
      { url: '/teenschools-preview/scratch.html', label: 'Scratch Studio', ico: 'blocks', group: 'Phòng Lab', kind: 'lab' },
    ],
  },
  {
    label: 'Trò chơi & Hướng nghiệp',
    items: [
      { url: '/teenschools-preview/giai_tri.html', label: 'Giải trí', ico: 'gamepad', group: 'Trò chơi', kind: 'hub' },
      { url: '/teenschools-preview/co_vua.html', label: 'Cờ vua', ico: 'trophy', group: 'Trò chơi', kind: 'game' },
      { url: '/teenschools-preview/camap.html', label: 'Cá mập', ico: 'wave', group: 'Trò chơi', kind: 'game' },
      { url: '/teenschools-preview/dau_truong_vat_ly.html', label: 'Vật Lý Vương', ico: 'gamepad', group: 'Trò chơi', kind: 'game' },
      { url: '/teenschools-preview/nu_hoang_toan_hoc.html', label: 'Nữ Hoàng Toán', ico: 'trophy', group: 'Trò chơi', kind: 'game' },
      { url: '/teenschools-preview/vua_ban_phim.html', label: 'Vua Bàn Phím', ico: 'keys', group: 'Trò chơi', kind: 'game' },
      { url: '/teenschools-preview/edufit_assessment.html', label: 'EduFit RIASEC', ico: 'edufitCompass', group: 'Hướng nghiệp', kind: 'hub' },
      { url: '/teenschools-preview/edufit_by_school.html', label: 'Dự phóng ĐH', ico: 'compass', group: 'Hướng nghiệp', kind: 'hub' },
      { url: '/teenschools-preview/edufit_methodology.html', label: 'Cơ sở O*NET', ico: 'examShield', group: 'Hướng nghiệp', kind: 'hub' },
    ],
  },
  {
    label: 'Học viện',
    items: [
      { url: '/teenschools-preview/roadmap.html', label: 'Lộ trình học', ico: 'route', group: 'Học viện', kind: 'hub' },
      { url: '/teenschools-preview/founder.html', label: 'Thầy Kiểm', ico: 'cap', group: 'Học viện', kind: 'hub' },
      { url: '/teenschools-preview/login.html', label: 'Tài khoản', ico: 'user', group: 'Học viện', kind: 'hub' },
    ],
  },
]

const ALL_PAGES = PAGE_GROUPS.flatMap(g => g.items)
const activeMeta = ALL_PAGES.find(p => p.url.slice(1).toLowerCase() === file)
const kind = activeMeta?.kind || (/^(take_exam|start_target_exam)/.test(file) ? 'exam' : 'hub')

root.classList.add('ts-swiss')
if (!isHome) root.classList.add('ts-swiss-sub')
root.dataset.tsKind = kind
root.dataset.rail = 'collapsed'

const getLS = (k, fallback = null) => {
  try { return localStorage.getItem(k) ?? fallback } catch { return fallback }
}
const setLS = (k, v) => {
  try { localStorage.setItem(k, v) } catch {}
}

// Theme + Season + Lite + Font Boot Sync
// Legacy snapshots force dark mode on DOMContentLoaded. Keep both class pairs in sync.
let theme = getLS('ts:theme') === 'dark' ? 'dark' : 'light'
function syncTheme() {
  if (root.dataset.theme !== theme) root.dataset.theme = theme
  for (const prefix of ['', 'theme-']) {
    root.classList.toggle(prefix + 'dark', theme === 'dark')
    root.classList.toggle(prefix + 'light', theme === 'light')
  }
}
syncTheme()
new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] })

const savedSeason = getLS('ts:season:v1', 'auto')
root.dataset.season = savedSeason && savedSeason !== 'auto' ? savedSeason : seasonFor()

if (getLS('ts:lite') === 'on') {
  root.dataset.lite = 'on'
  root.dataset.motion = 'off'
} else {
  root.dataset.motion = matchMedia('(prefers-reduced-motion: reduce)').matches || getLS('academy.motion') === 'off' ? 'off' : 'on'
}
root.dataset.pet = getLS('academy.pet', 'off') === 'on' ? 'on' : 'off'
const savedFont = getLS('ts:font')
if (savedFont === '92%' || savedFont === '100%' || savedFont === '110%') root.style.fontSize = savedFont

const normVi = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim()
const escHtml = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const safeRelUrl = u => {
  const s = String(u || '').trim()
  if (s.startsWith('/') && !s.startsWith('//') && !/^\/\\/.test(s)) return s
  return '/teenschools-preview/index.html'
}

function computeNotifications() {
  const items = []
  try {
    let missedCount = 0
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k || !k.startsWith('ts:missed:')) continue
      const raw = localStorage.getItem(k)
      if (!raw) continue
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) missedCount += parsed.length
        else if (typeof parsed === 'number' && parsed > 0) missedCount += parsed
      } catch {}
    }
    if (missedCount > 0) {
      items.push({
        url: '/teenschools-preview/luyen_thi.html',
        ico: 'target',
        title: `Ôn lại ${missedCount} câu đã lưu`,
        desc: 'Tập trung xử lý phần còn sai để nâng điểm chắc chắn.',
      })
    }
    const resumeRaw = getLS('ts:lastLesson') || getLS('ts:resume') || getLS('academy.lastLesson')
    if (resumeRaw) {
      let resumeUrl = ''
      let resumeTitle = 'Tiếp tục bài học gần nhất'
      try {
        const obj = JSON.parse(resumeRaw)
        if (obj && typeof obj === 'object') {
          resumeUrl = safeRelUrl(obj.url || obj.href || '')
          if (obj.title) resumeTitle = String(obj.title)
        }
      } catch {
        if (resumeRaw.startsWith('/') && !resumeRaw.startsWith('//')) resumeUrl = resumeRaw
      }
      if (resumeUrl && resumeUrl !== '/teenschools-preview/index.html') {
        items.push({
          url: resumeUrl,
          ico: 'play',
          title: resumeTitle,
          desc: 'Quay lại đúng chỗ em đang học dở.',
        })
      }
    }
  } catch {}
  return items
}

function hydrateIcons(scope = document) {
  scope.querySelectorAll('[data-icon]').forEach(el => {
    if (el.dataset.icon && !el.querySelector('svg')) {
      el.innerHTML = icon(el.dataset.icon)
    }
  })
}

function activeNavKey() {
  if (/^hoc_|^course_detail/.test(file)) return 'hoc-tap'
  if (/^luyen|^take_exam|^start_target_exam|^bang_vang|^dangkyltdh/.test(file)) return 'luyen-thi'
  if (/^tai_lieu|^download_document/.test(file)) return 'docs'
  if (file === '/teenschools-preview/roadmap.html') return 'roadmap'
  if (/^edufit/.test(file)) return 'edufit'
  if (kind === 'lab' || kind === 'game' || file === '/teenschools-preview/giai_tri.html' || file === '/teenschools-preview/vatly_doisong.html') return 'phong-lab'
  return ''
}

function buildHomeNavbar() {
  if (document.querySelector('header#top.ts-sub-top')) return
  const curKey = activeNavKey()
  const hdr = document.createElement('header')
  hdr.id = 'top'
  hdr.className = 'ts-sub-top'

  const markCur = key => (key === curKey ? ' aria-current="page"' : '')

  hdr.innerHTML = `
    <div class="bar wrap">
      <a href="/teenschools-preview/index.html" class="brand" aria-label="TeenSchools, về trang chủ">
        <span class="logo-mark"><img src="/teenschools-preview/assets/logo_clean_transparent.png" width="42" height="46" alt=""></span>
        <span>Teen<b>Schools</b></span>
      </a>
      <nav aria-label="Điều hướng chính" id="navigation">
        <details data-nav-key="hoc-tap">
          <summary${markCur('hoc-tap')}>Khóa học<i data-icon="down"></i></summary>
          <div class="fly" style="--columns:3">
            <a class="spotlight" href="/teenschools-preview/roadmap.html">
              <i data-icon="book"></i>
              <strong>Chọn lớp và môn</strong>
              <span>Tìm bài giảng theo lớp, từ Toán và Vật lý đến lập trình.</span>
              <b>Lộ trình học<i data-icon="arrow"></i></b>
            </a>
            <div class="choices">
              <div class="cluster"><strong>Vật lý</strong>
                <a href="/teenschools-preview/hoc_vatly10_online.html"><i data-icon="wave"></i><span>Vật lý 10</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/hoc_vatly11_online.html"><i data-icon="bolt"></i><span>Vật lý 11</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/hoc_vatly12_online.html"><i data-icon="physics"></i><span>Vật lý 12</span><i data-icon="arrow"></i></a>
              </div>
              <div class="cluster"><strong>Toán &amp; Hóa</strong>
                <a href="/teenschools-preview/hoc_toan10_online.html"><i data-icon="maths"></i><span>Toán 10</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/luyentoan.html?grade=11"><i data-icon="maths"></i><span>Toán 11</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/luyentoan.html?grade=12"><i data-icon="maths"></i><span>Toán 12</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/hoc_hoahoc_online.html"><i data-icon="flask"></i><span>Hóa học</span><i data-icon="arrow"></i></a>
              </div>
              <div class="cluster"><strong>Lập trình</strong>
                <a href="/teenschools-preview/hoc_python.html"><i data-icon="code"></i><span>Python cơ bản</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/hoc_python_dsa.html"><i data-icon="tree"></i><span>Python DSA</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/hoc_scratch.html"><i data-icon="blocks"></i><span>Scratch 3.0</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/hoc_gophim.html"><i data-icon="keys"></i><span>Gõ phím</span><i data-icon="arrow"></i></a>
              </div>
              <div class="resource">
                <a href="/teenschools-preview/index.html#cac-cap-hoc"><i data-icon="play"></i><span>Học miễn phí</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/founder.html"><i data-icon="cap"></i><span>Thầy Kiểm</span><i data-icon="arrow"></i></a>
              </div>
            </div>
          </div>
        </details>
        <details data-nav-key="luyen-thi">
          <summary${markCur('luyen-thi')}>Luyện thi<i data-icon="down"></i></summary>
          <div class="fly" style="--columns:2">
            <a class="spotlight" href="/teenschools-preview/luyen_thi.html">
              <i data-icon="target"></i>
              <strong>Thi thử THPT</strong>
              <span>Làm đề theo thời gian thi và xem lời giải sau khi nộp bài.</span>
              <b>Vào phòng thi<i data-icon="arrow"></i></b>
            </a>
            <div class="choices">
              <div class="cluster"><strong>Luyện theo môn</strong>
                <a href="/teenschools-preview/luyenvatly.html"><i data-icon="physics"></i><span>Luyện Vật lý</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/luyentoan.html"><i data-icon="maths"></i><span>Luyện Toán</span><i data-icon="arrow"></i></a>
              </div>
              <div class="cluster"><strong>Thành tích</strong>
                <a href="/teenschools-preview/bang_vang.html"><i data-icon="trophy"></i><span>Bảng vàng</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/dangkyltdh.html?subject=physics"><i data-icon="pencil"></i><span>Đăng ký ôn thi</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/index.html#rewardShowcaseSection"><i data-icon="coin"></i><span>Điểm TeenCoin</span><i data-icon="arrow"></i></a>
              </div>
            </div>
          </div>
        </details>
        <details data-nav-key="phong-lab">
          <summary${markCur('phong-lab')}>Lab &amp; Giải trí<i data-icon="down"></i></summary>
          <div class="fly" style="--columns:3">
            <a class="spotlight" href="/teenschools-preview/giai_tri.html">
              <i data-icon="gamepad"></i>
              <strong>Giải trí</strong>
              <span>Chọn một ván cờ, thử phản xạ hoặc thi đấu theo môn học.</span>
              <b>Chọn trò chơi<i data-icon="arrow"></i></b>
            </a>
            <div class="choices">
              <div class="cluster"><strong>Phòng lab</strong>
                <a href="/teenschools-preview/lab_vatly_3d.html"><i data-icon="expand"></i><span>Lab Vật lý 3D</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/mophong_vatly.html"><i data-icon="labPotion"></i><span>Mô phỏng Vật lý</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/he_mat_troi.html"><i data-icon="orbit"></i><span>Hệ Mặt Trời</span><i data-icon="arrow"></i></a>
              </div>
              <div class="cluster"><strong>Thi đấu</strong>
                <a href="/teenschools-preview/dau_truong_vat_ly.html"><i data-icon="physics"></i><span>Đấu trường Vật lý</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/nu_hoang_toan_hoc.html"><i data-icon="maths"></i><span>Nữ hoàng Toán học</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/vua_ban_phim.html"><i data-icon="keys"></i><span>Vua bàn phím</span><i data-icon="arrow"></i></a>
              </div>
              <div class="cluster"><strong>Trò chơi</strong>
                <a href="/teenschools-preview/co_vua.html"><i data-icon="trophy"></i><span>Cờ vua</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/camap.html"><i data-icon="wave"></i><span>Cá mập</span><i data-icon="arrow"></i></a>
              </div>
              <div class="resource">
                <a href="/teenschools-preview/python.html"><i data-icon="code"></i><span>Python Studio</span></a>
                <a href="/teenschools-preview/scratch.html"><i data-icon="blocks"></i><span>Scratch Studio</span></a>
                <a href="/teenschools-preview/vatly_doisong.html"><i data-icon="physicsLife"></i><span>Vật lý đời sống</span></a>
              </div>
            </div>
          </div>
        </details>
        <details data-nav-key="edufit">
          <summary${markCur('edufit')}>EduFit AI<i data-icon="down"></i></summary>
          <div class="fly" style="--columns:1">
            <a class="spotlight" href="/teenschools-preview/edufit_assessment.html">
              <i data-icon="edufitCompass"></i>
              <strong>Khảo sát ngành học</strong>
              <span>Tìm nhóm ngành phù hợp với sở thích qua sáu nhóm RIASEC.</span>
              <b>Làm khảo sát<i data-icon="arrow"></i></b>
            </a>
            <div class="choices">
              <div class="cluster"><strong>Tìm hiểu thêm</strong>
                <a href="/teenschools-preview/edufit_by_school.html"><i data-icon="target"></i><span>Dự phóng theo trường</span><i data-icon="arrow"></i></a>
                <a href="/teenschools-preview/edufit_methodology.html"><i data-icon="book"></i><span>Cơ sở khoa học</span><i data-icon="arrow"></i></a>
              </div>
            </div>
          </div>
        </details>
        <a href="/teenschools-preview/roadmap.html"${markCur('roadmap')}>Lộ trình</a>
        <a href="/teenschools-preview/tai_lieu.html"${markCur('docs')}>Tài liệu</a>
        <a class="mobile-login" href="/teenschools-preview/login.html">Đăng nhập</a>
        <span class="track" aria-hidden="true"></span>
      </nav>
      <div class="tools">
        <button class="round" id="tsTopSearchBtn" type="button" aria-label="Tìm nhanh bài học (Ctrl+K)" title="Tìm nhanh (Ctrl+K)">
          ${icon('search')}
        </button>
        <div class="notif-wrap">
          <button class="round notif-btn" id="notifBellBtn" type="button" aria-label="Thông báo" aria-expanded="false" aria-controls="notifPopover">
            <i data-icon="bell"></i>
            <span class="notif-badge" id="notifBadge" hidden>0</span>
          </button>
          <div class="notif-popover" id="notifPopover" role="region" aria-label="Thông báo TeenSchools" hidden>
            <div class="notif-head"><strong>Nhắc nhở học tập</strong></div>
            <div id="notifList"></div>
          </div>
        </div>
        <button class="round" id="pinThemeBtn" type="button" aria-label="Đổi chế độ sáng tối" aria-pressed="false" title="Sáng / Tối">
          <svg class="pts-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>
          <svg class="pts-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-15.66 5.66-1.41 1.41m14.14-14.14-1.41 1.41"/></svg>
        </button>
        <button class="round" id="tsTopPrefsBtn" type="button" aria-label="Cài đặt hiển thị" title="Hiển thị">
          ${icon('settings')}
        </button>
        <a class="login" href="/teenschools-preview/login.html"><span>Đăng nhập</span><i data-icon="signIn"></i></a>
        <button class="round" id="hamburger" type="button" aria-label="Mở menu điều hướng" aria-expanded="false" aria-controls="navigation">
          ${icon('menu')}
        </button>
      </div>
    </div>
  `
  document.body.prepend(hdr)

  const nav = hdr.querySelector('#navigation')
  const detailsList = [...nav.querySelectorAll('details')]
  const topTargets = [...nav.querySelectorAll('details > summary, :scope > a')]
  const track = nav.querySelector('.track')
  const bell = hdr.querySelector('#notifBellBtn')
  const pop = hdr.querySelector('#notifPopover')
  const burger = hdr.querySelector('#hamburger')
  let closeTimer = 0

  const isDesk = () => matchMedia('(min-width: 1024px)').matches
  const canHover = () => isDesk() && matchMedia('(hover: hover)').matches

  const placeTrack = target => {
    if (!track || !isDesk()) return
    const navRect = nav.getBoundingClientRect()
    const el = target || nav.querySelector('[aria-current="page"]')
    if (!el) {
      track.style.opacity = '0'
      return
    }
    const r = el.getBoundingClientRect()
    if (!r.width) {
      track.style.opacity = '0'
      return
    }
    track.style.opacity = '1'
    nav.style.setProperty('--start', `${(r.left - navRect.left - nav.clientLeft).toFixed(1)}px`)
    nav.style.setProperty('--span', `${r.width.toFixed(1)}px`)
  }

  const closeAll = () => {
    clearTimeout(closeTimer)
    detailsList.forEach(d => { d.open = false })
    placeTrack(null)
  }

  const openMenu = d => {
    clearTimeout(closeTimer)
    for (const btn of hdr.querySelectorAll('.tools [aria-expanded="true"]:not(#hamburger)')) {
      document.getElementById(btn.getAttribute('aria-controls')).hidden = true
      btn.setAttribute('aria-expanded', 'false')
    }
    detailsList.forEach(other => { if (other !== d) other.open = false })
    d.open = true
    placeTrack(d.querySelector('summary'))
  }

  detailsList.forEach(d => {
    const sum = d.querySelector('summary')
    let openedByHover = false
    d.addEventListener('mouseenter', () => {
      if (!canHover()) return
      openedByHover = !d.open
      openMenu(d)
    })
    d.addEventListener('mouseleave', () => {
      if (!isDesk()) return
      clearTimeout(closeTimer)
      closeTimer = setTimeout(() => {
        d.open = false
        if (!detailsList.some(x => x.open)) placeTrack(null)
      }, 170)
    })
    d.addEventListener('toggle', () => {
      if (d.open) {
        detailsList.forEach(other => { if (other !== d) other.open = false })
        placeTrack(sum)
      } else if (!detailsList.some(x => x.open)) {
        placeTrack(null)
      }
    })
    // Hover opens before the first pointer click. Keep that click from closing the panel.
    sum.addEventListener('click', e => {
      if (e.detail && openedByHover && d.open) e.preventDefault()
      openedByHover = false
    })
  })

  topTargets.forEach(el => {
    el.addEventListener('focus', () => { if (isDesk()) placeTrack(el) })
    el.addEventListener('mouseenter', () => { if (isDesk() && el.tagName === 'A') placeTrack(el) })
  })
  nav.addEventListener('mouseleave', () => {
    if (isDesk() && !detailsList.some(x => x.open)) placeTrack(null)
  })

  // Mobile drawer toggle
  burger?.addEventListener('click', () => {
    const open = hdr.classList.toggle('menu-open')
    burger.setAttribute('aria-expanded', String(open))
  })
  nav.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hdr.classList.remove('menu-open')
      burger?.setAttribute('aria-expanded', 'false')
    })
  })

  // Scroll compact shadow
  const onScroll = () => hdr.classList.toggle('compact', window.scrollY > 36)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', () => {
    if (isDesk()) {
      hdr.classList.remove('menu-open')
      burger?.setAttribute('aria-expanded', 'false')
    }
    placeTrack(null)
  }, { passive: true })
  onScroll()
  new ResizeObserver(() => placeTrack(nav.querySelector('details[open] summary'))).observe(nav)
  requestAnimationFrame(() => placeTrack(null))

  // Outside click & Escape
  document.addEventListener('click', e => {
    if (!nav.contains(e.target) && !burger.contains(e.target)) {
      closeAll()
      hdr.classList.remove('menu-open')
      burger?.setAttribute('aria-expanded', 'false')
    }
    if (pop && !pop.hidden && !pop.contains(e.target) && !bell?.contains(e.target)) {
      pop.hidden = true
      bell?.setAttribute('aria-expanded', 'false')
    }
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (hdr.classList.contains('menu-open')) burger.focus()
      else nav.querySelector('details[open] summary')?.focus()
      closeAll()
      hdr.classList.remove('menu-open')
      burger?.setAttribute('aria-expanded', 'false')
      if (pop && !pop.hidden) {
        pop.hidden = true
        bell?.setAttribute('aria-expanded', 'false')
      }
    }
  })

  hdr.querySelector('#tsTopSearchBtn')?.addEventListener('click', openSearch)
  hdr.querySelector('#tsTopPrefsBtn')?.addEventListener('click', openPrefs)

  if (bell && pop) {
    const badge = hdr.querySelector('#notifBadge')
    const listEl = hdr.querySelector('#notifList')
    const renderNotifs = () => {
      const items = computeNotifications()
      if (badge) {
        if (items.length > 0 && getLS('ts:notif-read-v3') !== String(items.length)) {
          badge.textContent = String(items.length)
          badge.hidden = false
        } else {
          badge.hidden = true
        }
      }
      if (!listEl) return
      if (!items.length) {
        listEl.innerHTML = `<div class="notif-empty">Bạn đang bắt kịp tiến độ — chưa có nhắc nhở mới.</div>`
      } else {
        listEl.innerHTML = items.map(it => `
          <a class="notif-item" href="${escHtml(safeRelUrl(it.url))}">
            <i data-icon="${escHtml(it.ico)}">${icon(it.ico)}</i>
            <div><strong>${escHtml(it.title)}</strong><span>${escHtml(it.desc)}</span></div>
          </a>
        `).join('')
      }
    }
    renderNotifs()
    bell.addEventListener('click', () => {
      const open = pop.hidden
      if (open) renderNotifs()
      pop.hidden = !open
      bell.setAttribute('aria-expanded', String(open))
      if (open && badge) {
        badge.hidden = true
        setLS('ts:notif-read-v3', String(computeNotifications().length))
      }
    })
  }

  mountPinUIThemeSwitch(hdr.querySelector('#pinThemeBtn'))
}

function mountPinUIThemeSwitch(btn) {
  if (!btn) return
  let sw = null
  const getFx = () => {
    const f = getLS('ts:themeFx', 'droplet')
    return (f === 'rain' || f === 'diwali') ? f : 'droplet'
  }
  const applyTheme = next => {
    setLS('ts:theme', next)
    setLS('teenschools_theme', next)
    theme = next
    syncTheme()
    btn.setAttribute('aria-pressed', String(next === 'dark'))
    syncPrefButtons()
  }
  btn.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'))
  try {
    const host = document.createElement('div')
    host.id = 'pinuiSwitchHost'
    host.className = 'pts-host'
    document.body.appendChild(host)
    sw = createThemeSwitch({
      host,
      toggleButton: btn,
      initialTheme: root.dataset.theme === 'dark' ? 'dark' : 'light',
      initialMode: getFx(),
      onCommit: next => applyTheme(next),
    })
  } catch {
    sw = null
  }
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
    if (root.dataset.motion === 'off' || !sw) {
      applyTheme(next)
      return
    }
    sw.setMode?.(getFx())
    sw.trigger?.(next)
  })
  window.__tsSetTheme = next => {
    if (root.dataset.theme === next) return
    if (root.dataset.motion === 'off' || !sw) {
      applyTheme(next)
    } else {
      sw.setMode?.(getFx())
      sw.trigger?.(next)
    }
  }
}

function toggleFocus() {
  const on = root.dataset.focus !== 'on'
  if (on) root.dataset.focus = 'on'
  else delete root.dataset.focus
  setTimeout(() => window.dispatchEvent(new Event('resize')), 240)
}

// Lightweight Void Cosmic Stardust Canvas (Dark Mode only, skipped on lab/lite/reduced-motion)
function mountVoidCosmosLite() {
  if (kind === 'lab' || document.getElementById('voidCosmosCanvas')) return
  const canvas = document.createElement('canvas')
  canvas.id = 'voidCosmosCanvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.prepend(canvas)

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  let cw = 0
  let ch = 0
  let stars = []
  let raf = 0

  const seed = () => {
    const count = cw < 640 ? 26 : 44
    stars = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      r: 0.7 + (i % 3) * 0.52,
      vy: 3 + Math.random() * 5.5,
      vx: (Math.random() - 0.5) * 2.2,
      a: 0.25 + Math.random() * 0.5,
      ph: Math.random() * Math.PI * 2,
      sky: i % 3 === 0,
    }))
  }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    cw = window.innerWidth
    ch = window.innerHeight
    canvas.width = Math.max(1, Math.round(cw * dpr))
    canvas.height = Math.max(1, Math.round(ch * dpr))
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    seed()
  }

  let last = performance.now()
  const draw = now => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const dark = root.dataset.theme === 'dark'
    const calm = root.dataset.lite === 'on' || root.dataset.motion === 'off'
    ctx.clearRect(0, 0, cw, ch)
    if (dark && !calm) {
      for (const s of stars) {
        s.x = (s.x + s.vx * dt + cw) % cw
        s.y = (s.y + s.vy * dt + ch) % ch
        const tw = 0.72 + 0.28 * Math.sin(now * 0.0014 + s.ph)
        ctx.fillStyle = s.sky
          ? `rgba(186,230,253,${(s.a * tw).toFixed(3)})`
          : `rgba(255,255,255,${(s.a * tw).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    } else {
      raf = 0
    }
  }

  const kick = () => {
    if (root.dataset.theme === 'dark' && root.dataset.lite !== 'on' && root.dataset.motion !== 'off') {
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(draw)
      }
    } else if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
      ctx.clearRect(0, 0, cw, ch)
    }
  }

  resize()
  kick()
  window.addEventListener('resize', resize, { passive: true })
  new MutationObserver(kick).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-lite', 'data-motion'] })
}

// Global Pin-UI Search Card (Ctrl+K / /)
let lessonsCache = null
let searchDlg = null
function buildSearchDialog() {
  if (searchDlg) return searchDlg
  const dlg = document.createElement('dialog')
  dlg.id = 'subQuickSearch'
  dlg.setAttribute('aria-label', 'Tìm nhanh bài học và trang')
  dlg.innerHTML = `
    <div class="psearch__bar">
      <span class="psearch__glass" data-icon="search" aria-hidden="true">${icon('search')}</span>
      <input class="psearch__input" id="subSearchInput" type="search" placeholder="Tìm bài học, môn học, phòng lab, đề thi..." aria-label="Tìm nhanh">
      <kbd class="psearch__kbd" aria-hidden="true">Esc</kbd>
      <button type="button" class="psearch__close" id="subSearchClose" aria-label="Đóng">${icon('close')}</button>
    </div>
    <div class="psearch__chips" id="subSearchChips" role="group" aria-label="Lọc nhóm">
      <button type="button" class="psearch__chip" data-grp="" aria-pressed="true">Tất cả <span class="psearch__count">${ALL_PAGES.length}</span></button>
      <button type="button" class="psearch__chip" data-grp="Bài học" aria-pressed="false">Bài học</button>
      <button type="button" class="psearch__chip" data-grp="Luyện thi" aria-pressed="false">Luyện thi</button>
      <button type="button" class="psearch__chip" data-grp="Phòng Lab" aria-pressed="false">Phòng Lab</button>
      <button type="button" class="psearch__chip" data-grp="Trò chơi" aria-pressed="false">Trò chơi</button>
      <button type="button" class="psearch__chip" data-grp="Hướng nghiệp" aria-pressed="false">EduFit</button>
    </div>
    <div class="psearch__panel">
      <div id="subSearchResults" aria-live="polite"></div>
    </div>
  `
  document.body.appendChild(dlg)
  searchDlg = dlg

  const input = dlg.querySelector('#subSearchInput')
  const list = dlg.querySelector('#subSearchResults')
  const chips = [...dlg.querySelectorAll('.psearch__chip')]
  let activeGrp = ''
  let activeIdx = 0

  const getPool = () => {
    const base = ALL_PAGES.map(p => ({ title: p.label, cat: p.group, url: safeRelUrl(p.url), key: normVi(p.label + ' ' + p.group + ' ' + p.url) }))
    if (lessonsCache) {
      for (const l of lessonsCache) {
        base.push({ title: l.title, cat: l.courseLabel || 'Bài học', url: safeRelUrl(l.url), key: normVi(l.title + ' ' + (l.courseLabel || '')) })
      }
    }
    return base
  }

  const render = () => {
    const q = normVi(input.value)
    const rows = getPool().filter(item => {
      if (activeGrp && item.cat !== activeGrp && !(activeGrp === 'Bài học' && (item.cat === 'Lập trình' || item.cat.includes('Vật lý') || item.cat.includes('Python') || item.cat.includes('Scratch')))) return false
      return !q || item.key.includes(q)
    }).slice(0, 40)
    activeIdx = Math.min(activeIdx, Math.max(0, rows.length - 1))
    if (!rows.length) {
      list.innerHTML = `<div style="padding:28px 16px;text-align:center;color:var(--os-muted);font-size:13.5px;">Không tìm thấy kết quả phù hợp với “${escHtml(input.value)}”.</div>`
      return
    }
    list.innerHTML = rows.map((r, i) => `
      <a href="${escHtml(safeRelUrl(r.url))}" class="${i === activeIdx ? 'is-kbd-active' : ''}">
        <div class="res-main">
          <span class="res-cat">${escHtml(r.cat)}</span>
          <span class="res-title">${escHtml(r.title)}</span>
        </div>
      </a>
    `).join('')
  }

  input.addEventListener('input', () => { activeIdx = 0; render() })
  chips.forEach(c => {
    c.addEventListener('click', () => {
      activeGrp = c.dataset.grp || ''
      chips.forEach(x => x.setAttribute('aria-pressed', String(x === c)))
      activeIdx = 0
      render()
    })
  })
  dlg.querySelector('#subSearchClose')?.addEventListener('click', () => dlg.close())
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
  dlg.addEventListener('keydown', e => {
    const links = [...list.querySelectorAll('a')]
    if (e.key === 'Escape') { e.preventDefault(); dlg.close(); return }
    if (!links.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      activeIdx = (activeIdx + 1) % links.length
      links.forEach((l, i) => l.classList.toggle('is-kbd-active', i === activeIdx))
      links[activeIdx]?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      activeIdx = (activeIdx - 1 + links.length) % links.length
      links.forEach((l, i) => l.classList.toggle('is-kbd-active', i === activeIdx))
      links[activeIdx]?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter' && links[activeIdx]) {
      e.preventDefault()
      location.href = safeRelUrl(links[activeIdx].getAttribute('href'))
    }
  })

  if (!lessonsCache) {
    fetch('/teenschools-preview/assets/academy/lessons.json').then(r => r.ok ? r.json() : {}).then(data => {
      const courseName = k => {
        if (k.includes('toan10')) return 'Toán 10'
        if (k.includes('vatly10')) return 'Vật lý 10'
        if (k.includes('vatly11')) return 'Vật lý 11'
        if (k.includes('vatly12')) return 'Vật lý 12'
        if (k.includes('python_dsa')) return 'Python DSA'
        if (k.includes('python')) return 'Python'
        if (k.includes('scratch')) return 'Scratch 3.0'
        return 'Bài học'
      }
      if (Array.isArray(data)) {
        lessonsCache = data.map(d => ({
          title: d.title || d.name || '',
          courseLabel: d.courseLabel || d.course || 'Bài học',
          url: d.url || d.href || '/teenschools-preview/index.html',
        }))
      } else if (data && typeof data === 'object') {
        lessonsCache = Object.entries(data).map(([k, title]) => ({
          title: String(title || ''),
          courseLabel: courseName(k),
          url: k.startsWith('/') ? k : '/' + k,
        }))
      }
      if (lessonsCache && lessonsCache.length) {
        const countEl = dlg.querySelector('.psearch__count')
        if (countEl) countEl.textContent = String(ALL_PAGES.length + lessonsCache.length)
        if (dlg.open) render()
      }
    }).catch(() => {})
  }
  dlg._render = render
  return dlg
}

function openSearch() {
  const dlg = buildSearchDialog()
  if (!dlg.open) dlg.showModal()
  dlg._render?.()
  const inp = dlg.querySelector('#subSearchInput')
  setTimeout(() => inp?.focus(), 20)
}

// Preferences Dialog (3 useful settings: Font size, Festival atmosphere, Reduce motion)
function syncPrefButtons() {
  const dlg = document.getElementById('preferences')
  if (!dlg) return
  const fs = getLS('ts:font', '100%')
  dlg.querySelectorAll('[data-font]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.font === fs)))
  const seasonSel = dlg.querySelector('#seasonPrefSelect')
  if (seasonSel) {
    try { seasonSel.value = getSeasonState().choice || 'auto' } catch { seasonSel.value = 'auto' }
  }
  const motion = dlg.querySelector('#motionReduce')
  if (motion) motion.checked = root.dataset.motion === 'off'
}

function buildPrefsDialog() {
  let dlg = document.getElementById('preferences')
  if (!dlg) {
    const seasonOpts = Object.entries(SEASON_NAMES)
      .map(([val, label]) => `<option value="${escHtml(val)}">${escHtml(label)}</option>`)
      .join('')
    dlg = document.createElement('dialog')
    dlg.id = 'preferences'
    dlg.setAttribute('aria-labelledby', 'prefs-heading')
    dlg.innerHTML = `
      <div class="pref-head">
        <h2 id="prefs-heading">Hiển thị</h2>
        <button type="button" class="ts-os-iconbtn" data-close-prefs aria-label="Đóng">${icon('close')}</button>
      </div>
      <div class="pref-row">
        <span class="pref-label">Cỡ chữ</span>
        <div class="pref-seg" role="group" aria-label="Chọn cỡ chữ">
          <button type="button" data-font="92%" aria-pressed="false">Nhỏ</button>
          <button type="button" data-font="100%" aria-pressed="true">Chuẩn</button>
          <button type="button" data-font="110%" aria-pressed="false">Lớn</button>
        </div>
      </div>
      <div class="pref-row">
        <label class="pref-label" for="seasonPrefSelect">Không khí lễ hội</label>
        <select class="pref-select" id="seasonPrefSelect" aria-label="Không khí lễ hội">
          ${seasonOpts}
        </select>
      </div>
      <label class="pref-switch">
        <span>Giảm chuyển động<small>Dịu hiệu ứng nền, giữ nguyên phòng Lab 3D</small></span>
        <input type="checkbox" role="switch" id="motionReduce">
      </label>
    `
    document.body.appendChild(dlg)
  }
  if (!dlg.dataset.wired) {
    dlg.dataset.wired = '1'
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
    dlg.querySelectorAll('[data-close-prefs]').forEach(b => b.addEventListener('click', () => dlg.close()))
    dlg.querySelectorAll('[data-font]').forEach(b => b.addEventListener('click', () => {
      setLS('ts:font', b.dataset.font)
      root.style.fontSize = b.dataset.font
      syncPrefButtons()
    }))
    dlg.querySelector('#seasonPrefSelect')?.addEventListener('change', e => {
      try { setSeasonChoice(e.target.value) } catch {}
    })
    dlg.querySelector('#motionReduce')?.addEventListener('change', e => {
      const off = e.target.checked
      setLS('academy.motion', off ? 'off' : 'on')
      root.dataset.motion = off ? 'off' : 'on'
    })
    window.addEventListener('ts:season-change', syncPrefButtons)
  }
  syncPrefButtons()
  return dlg
}

function openPrefs() {
  const dlg = buildPrefsDialog()
  if (!dlg.open) dlg.showModal()
}

// Offline Modal
function buildOfflineUI() {
  if (document.getElementById('tsOfflineModal')) return
  const dlg = document.createElement('dialog')
  dlg.id = 'tsOfflineModal'
  dlg.innerHTML = `
    <div class="offline-art" aria-hidden="true">
      <svg viewBox="0 0 64 64" width="64" height="64" fill="none">
        <rect x="4" y="4" width="56" height="56" rx="16" fill="currentColor" fill-opacity="0.08"/>
        <path d="M18 30c8-7.5 20-7.5 28 0" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.34"/>
        <path d="M24 37.5c4.5-4.2 11.5-4.2 16 0" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.62"/>
        <circle cx="32" cy="44" r="3.5" fill="currentColor"/>
        <path d="M19 19 45 45" stroke="#dc2626" stroke-width="3.6" stroke-linecap="round"/>
      </svg>
    </div>
    <h2>Mất kết nối mạng</h2>
    <p class="offline-desc">Đường truyền tạm gián đoạn. Em có thể thử tải lại hoặc tiếp tục đọc nội dung đã mở.</p>
    <div class="offline-actions">
      <button type="button" class="ts-btn ts-btn--primary" id="offlineRetryBtn">Thử lại</button>
      <button type="button" class="ts-btn" id="offlineContinueBtn">Dùng offline</button>
    </div>
  `
  document.body.appendChild(dlg)
  const toast = document.createElement('div')
  toast.id = 'tsOnlineToast'
  toast.setAttribute('role', 'status')
  toast.hidden = true
  toast.textContent = 'Đã kết nối mạng trở lại'
  document.body.appendChild(toast)

  dlg.querySelector('#offlineRetryBtn')?.addEventListener('click', () => {
    if (navigator.onLine) { dlg.close(); location.reload() }
  })
  dlg.querySelector('#offlineContinueBtn')?.addEventListener('click', () => dlg.close())
  window.addEventListener('offline', () => { if (!dlg.open) dlg.showModal() })
  window.addEventListener('online', () => {
    if (dlg.open) dlg.close()
    toast.hidden = false
    setTimeout(() => { toast.hidden = true }, 2800)
  })
}

function resolveWaveTheme(f) {
  if (f === '/teenschools-preview/index.html' || isHome) return 'home'
  if (/vatly|mophong|lab_vatly|he_mat_troi/.test(f)) return 'physics'
  if (/toan10|luyentoan|luyen_thi|dangkyltdh/.test(f)) return 'math'
  if (/hoahoc/.test(f)) return 'chem'
  if (/python|scratch|gophim/.test(f)) return 'code'
  if (/dau_truong|nu_hoang|vua_ban_phim|co_vua|camap|giai_tri|bang_vang/.test(f)) return 'arena'
  if (/tai_lieu|download_document/.test(f)) return 'docs'
  if (/edufit/.test(f)) return 'edufit'
  return 'editorial'
}

function mountWaveBackdrop() {
  document.querySelectorAll('#tsReadBar, #tsForensicWmLayer, #tsProtShieldOverlay, #simBrandStamp').forEach(el => el.remove())
  root.dataset.tsWave = resolveWaveTheme(file)
  const existing = document.getElementById('tsWaveBackdrop')
  if (existing) {
    if (!existing.querySelector('.ts-atmo-motif')) {
      const motif = document.createElement('div')
      motif.className = 'ts-atmo-motif'
      existing.insertBefore(motif, existing.querySelector('.ts-atmo-grain'))
    }
    return
  }
  const wrap = document.createElement('div')
  wrap.id = 'tsWaveBackdrop'
  wrap.setAttribute('aria-hidden', 'true')
  wrap.innerHTML = `
    <div class="ts-atmo-wash is-primary"></div>
    <div class="ts-atmo-wash is-secondary"></div>
    <div class="ts-atmo-motif"></div>
    <div class="ts-atmo-grain"></div>
  `
  document.body.prepend(wrap)
}

function docCategoryMeta(text) {
  const t = normVi(text)
  if (/vat ly|quang dien|hat nhan|dien xoay chieu|co hoc|song/.test(t)) {
    return {
      cls: 'is-physics',
      label: 'Vật lí',
      svg: '<svg class="ts-cover-art" viewBox="0 0 120 88" fill="none" aria-hidden="true"><ellipse cx="66" cy="44" rx="40" ry="15" transform="rotate(-22 66 44)" stroke="currentColor" stroke-width="2" opacity="0.72"/><ellipse cx="66" cy="44" rx="34" ry="13" transform="rotate(24 66 44)" stroke="currentColor" stroke-width="1.6" opacity="0.45"/><circle cx="66" cy="44" r="7" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.8"/><circle cx="34" cy="56" r="3.5" fill="currentColor"/></svg>',
    }
  }
  if (/tin hoc|python|sql|csdl|giai thuat|olympic|lap trinh/.test(t)) {
    return {
      cls: 'is-code',
      label: 'Tin học',
      svg: '<svg class="ts-cover-art" viewBox="0 0 120 88" fill="none" aria-hidden="true"><rect x="18" y="14" width="84" height="60" rx="10" stroke="currentColor" stroke-width="1.8" opacity="0.55"/><path d="M18 30h84" stroke="currentColor" stroke-width="1.4" opacity="0.35"/><path d="M44 43 32 53l12 10M76 43l12 10-12 10M64 40 56 66" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/></svg>',
    }
  }
  if (/tuyen sinh|riasec|edufit|huong nghiep|o\*net|holland/.test(t)) {
    return {
      cls: 'is-riasec',
      label: 'Tuyển sinh & RIASEC',
      svg: '<svg class="ts-cover-art" viewBox="0 0 120 88" fill="none" aria-hidden="true"><circle cx="66" cy="44" r="30" stroke="currentColor" stroke-width="1.8" opacity="0.45"/><circle cx="66" cy="44" r="18" stroke="currentColor" stroke-width="1.5" opacity="0.3"/><polygon points="66,22 76,48 66,66 56,48" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/><circle cx="66" cy="44" r="3.5" fill="currentColor"/></svg>',
    }
  }
  return {
    cls: 'is-math',
    label: 'Toán',
    svg: '<svg class="ts-cover-art" viewBox="0 0 120 88" fill="none" aria-hidden="true"><path d="M18 66h86M32 72V16" stroke="currentColor" stroke-width="1.5" opacity="0.38"/><path d="M22 60c18-34 32 10 48-24s24-12 34-18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity="0.82"/><polygon points="62,66 94,66 94,36" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5"/></svg>',
  }
}

function decorateDocCard(card) {
  if (!card || card.querySelector('.ts-doc-cover')) return
  const titleEl = card.querySelector('h3')
  const descEl = card.querySelector('p')
  if (!titleEl) return
  const catSrc = card.querySelector('.uppercase.tracking-wider')?.textContent || ''
  const meta = docCategoryMeta(catSrc || (card.textContent || '').slice(0, 260))
  const textAll = card.textContent || ''
  const gradeMatch = textAll.match(/Khối\s*\d+|Toàn cấp THPT|Lớp\s*\d+/i)
  const gradeTxt = gradeMatch ? gradeMatch[0] : 'THPT'
  const fmtMatch = textAll.match(/\b(DOCX|PDF|PPTX)\b/i)
  const fmtTxt = fmtMatch ? fmtMatch[1].toUpperCase() : 'DOCX'

  const cover = document.createElement('div')
  cover.className = `ts-doc-cover ${meta.cls}`
  cover.innerHTML = `
    <div class="ts-doc-cover-meta">
      <span class="ts-doc-seal">${escHtml(fmtTxt)}</span>
      <span class="ts-doc-grade">${escHtml(gradeTxt)}</span>
    </div>
    <span class="ts-doc-cat">${escHtml(meta.label)}</span>
    ${meta.svg}
  `

  const body = document.createElement('div')
  body.className = 'ts-doc-body'
  while (card.firstChild) body.appendChild(card.firstChild)
  card.appendChild(cover)
  card.appendChild(body)
  card.classList.add('ts-doc-card')
  if (descEl) descEl.classList.add('ts-doc-desc')
}

function decorateExamCard(card) {
  if (!card || card.querySelector('.ts-exam-banner')) return
  const subjCode = String(card.dataset.subject || '')
  const subjText = card.querySelector('.wb-subject')?.textContent || ''
  const titleText = card.querySelector('h2')?.textContent || ''
  const keyText = normVi(`${subjText} ${titleText}`)
  let cls = 'is-math'
  let chip = subjText.replace(/#\d+/g, '').trim().split(/\s{2,}/)[0] || 'Toán học'
  let art = '<svg class="ts-exam-art" viewBox="0 0 92 64" fill="none" aria-hidden="true"><path d="M10 48c16-30 28 8 42-22s22-8 30-14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="52" cy="26" r="4" fill="currentColor" opacity="0.5"/></svg>'

  if (subjCode === '2' || /vat ly|quang|dien|song|nhiet/.test(keyText)) {
    cls = 'is-physics'
    art = '<svg class="ts-exam-art" viewBox="0 0 92 64" fill="none" aria-hidden="true"><ellipse cx="48" cy="32" rx="34" ry="12" transform="rotate(-18 48 32)" stroke="currentColor" stroke-width="1.8"/><ellipse cx="48" cy="32" rx="28" ry="10" transform="rotate(20 48 32)" stroke="currentColor" stroke-width="1.5" opacity="0.65"/><circle cx="48" cy="32" r="5" fill="currentColor" fill-opacity="0.45"/></svg>'
  } else if (subjCode === '3' || /hoa hoc/.test(keyText)) {
    cls = 'is-chem'
    art = '<svg class="ts-exam-art" viewBox="0 0 92 64" fill="none" aria-hidden="true"><polygon points="46,10 64,20 64,42 46,52 28,42 28,20" stroke="currentColor" stroke-width="1.9" fill="currentColor" fill-opacity="0.12"/><circle cx="46" cy="31" r="6" stroke="currentColor" stroke-width="1.6"/></svg>'
  } else if (subjCode === '6' || /tin hoc|python|lap trinh/.test(keyText)) {
    cls = 'is-code'
    art = '<svg class="ts-exam-art" viewBox="0 0 92 64" fill="none" aria-hidden="true"><path d="M30 20 16 32l14 12M62 20l14 12-14 12M52 16 40 48" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  }

  const dur = parseInt(card.dataset.duration || '', 10)
  const qs = parseInt(card.dataset.questions || '', 10)
  const heroStat = `${Number.isFinite(dur) && dur > 0 ? `${dur}'` : '—'} · ${Number.isFinite(qs) && qs > 0 ? `${qs} câu` : 'Đề thi'}`
  const grade = card.dataset.grade ? `Lớp ${card.dataset.grade}` : ''
  const chipLabel = grade && !chip.includes(card.dataset.grade) ? `${chip.split(' ')[0]} ${card.dataset.grade}` : chip.slice(0, 22)

  const banner = document.createElement('div')
  banner.className = `ts-exam-banner ${cls}`
  banner.innerHTML = `
    <div class="ts-exam-banner-left">
      <span class="ts-exam-stat ts-tabular">${escHtml(heroStat)}</span>
      <span class="ts-exam-chip">${escHtml(chipLabel)}</span>
    </div>
    ${art}
  `
  card.prepend(banner)
  card.classList.add('has-exam-banner')
}

function mountTrackCVisuals() {
  if (file === '/teenschools-preview/tai_lieu.html') {
    const runDocs = () => {
      const grid = document.getElementById('docsGridView')
      if (!grid) return
      grid.querySelectorAll(':scope > div').forEach(decorateDocCard)
    }
    runDocs()
    const obsDocs = new MutationObserver(runDocs)
    const attachDocs = () => {
      const grid = document.getElementById('docsGridView')
      if (grid) obsDocs.observe(grid, { childList: true })
    }
    attachDocs()
    setTimeout(() => { runDocs(); attachDocs() }, 400)
  }

  if (file === '/teenschools-preview/luyen_thi.html') {
    let rafId = 0
    const runExams = () => {
      rafId = 0
      const pending = document.querySelectorAll('#examCardsGrid > article.wb-card:not(.has-exam-banner)')
      if (pending.length) pending.forEach(decorateExamCard)
    }
    const schedule = () => { if (!rafId) rafId = requestAnimationFrame(runExams) }
    runExams()
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true })
    setTimeout(runExams, 500)
  }
}

// Home-matched Editorial Footer (3 link columns + calligraphic TeenSchools signature)
function mountSubFooter() {
  if (isHome || kind === 'lab' || file === '/teenschools-preview/take_exam.html' || document.querySelector('.ts-os-subfooter')) return
  const f = document.createElement('footer')
  f.className = 'ts-os-subfooter'
  f.innerHTML = `
    <div class="ts-os-subfooter__in">
      <div class="ts-os-subfooter__top">
        <div class="ts-os-subfooter__lead">
          <h2>Học đúng cách,<br><em>vững bước tương lai.</em></h2>
          <p>Đồng hành cùng học sinh THPT chinh phục Toán, Vật lý, lập trình và chọn đúng ngành Đại học.</p>
          <a class="ts-btn ts-btn--primary ts-btn--sm" href="/teenschools-preview/dangkyltdh.html">Đăng ký học ${icon('arrow')}</a>
        </div>
        <div class="ts-os-subfooter__cols">
          <div class="ts-os-subfooter__col">
            <strong>Học tập</strong>
            <a href="/teenschools-preview/hoc_vatly12_online.html">Vật lý 10–12</a>
            <a href="/teenschools-preview/luyentoan.html">Toán 10–12</a>
            <a href="/teenschools-preview/python.html">Python &amp; Scratch</a>
            <a href="/teenschools-preview/tai_lieu.html">Kho tài liệu</a>
          </div>
          <div class="ts-os-subfooter__col">
            <strong>Thực hành &amp; AI</strong>
            <a href="/teenschools-preview/edufit_assessment.html">EduFit AI</a>
            <a href="/teenschools-preview/he_mat_troi.html">Hệ Mặt Trời 3D</a>
            <a href="/teenschools-preview/mophong_vatly.html">Lab Vật lý 3D</a>
            <a href="/teenschools-preview/dau_truong_vat_ly.html">Đấu trường Game</a>
          </div>
          <div class="ts-os-subfooter__col">
            <strong>Học viện</strong>
            <a href="/teenschools-preview/roadmap.html">Lộ trình 4 chặng</a>
            <a href="/teenschools-preview/founder.html">Thầy Kiểm</a>
            <a href="/teenschools-preview/index.html#rewardShowcaseSection">Quỹ TeenCoin</a>
            <a href="/teenschools-preview/dangkyltdh.html">Tư vấn &amp; Liên hệ</a>
          </div>
        </div>
      </div>
      <div class="ts-os-subfooter__sig-wrap foot-graffiti">
        <a href="/teenschools-preview/index.html" class="foot-sig" aria-label="TeenSchools, về trang chủ">
          <span class="foot-sig-text" data-text="TeenSchools">TeenSchools</span>
          <svg class="foot-sig-flourish" viewBox="0 0 1200 76" fill="none" aria-hidden="true" preserveAspectRatio="none">
            <path class="foot-sig-path" d="M 10 50 C 310 68, 760 12, 1148 24 C 980 38, 690 54, 420 58 C 720 44, 980 34, 1126 44" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
            <path class="foot-sig-star" d="M1164 10 L1168 20 L1178 24 L1168 28 L1164 38 L1160 28 L1150 24 L1160 20 Z" fill="currentColor"/>
          </svg>
        </a>
      </div>
      <div class="ts-os-subfooter__base">
        <span>TeenSchools Academy · Đà Nẵng</span>
        <span>2026 – 2027</span>
      </div>
    </div>
  `
  document.body.appendChild(f)
  const footSig = f.querySelector('.foot-sig')
  if (footSig && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    footSig.addEventListener('pointermove', e => {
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
}

function mountSplitPanes() {
  document.querySelectorAll('.ts-split').forEach(split => {
    const handle = split.querySelector('.ts-split__handle')
    if (!handle || handle.dataset.wired) return
    handle.dataset.wired = '1'
    let dragging = false
    handle.addEventListener('pointerdown', e => {
      dragging = true
      handle.classList.add('is-dragging')
      handle.setPointerCapture(e.pointerId)
    })
    handle.addEventListener('pointermove', e => {
      if (!dragging) return
      const r = split.getBoundingClientRect()
      const pct = Math.max(25, Math.min(75, ((e.clientX - r.left) / r.width) * 100))
      split.style.setProperty('--split-pos', pct.toFixed(1) + '%')
      window.dispatchEvent(new Event('resize'))
    })
    const stop = () => { dragging = false; handle.classList.remove('is-dragging') }
    handle.addEventListener('pointerup', stop)
    handle.addEventListener('pointercancel', stop)
  })
}

document.addEventListener('keydown', e => {
  const tag = (e.target?.tagName || '').toLowerCase()
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    openSearch()
  } else if (!typing && root.dataset.world !== 'typing' && kind !== 'game' && e.key === '/') {
    e.preventDefault()
    openSearch()
  } else if (e.altKey && e.key.toLowerCase() === 'f' && (kind === 'lesson' || kind === 'exam')) {
    e.preventDefault()
    toggleFocus()
  }
})

function removeLegacyNavbar() {
  document.querySelectorAll('#mainNavbar, #mobileMenu, #mobileMenuDropdown, #mobileMenuBackdrop, #ts-nav-panel-style')
    .forEach(el => el.remove())
  document.querySelectorAll('body > footer:not(.ts-os-subfooter):not(:has(#saveStatus))').forEach(el => el.remove())
}

function mountInlineTrialChip() {
  const tools = document.querySelector('header#top.ts-sub-top .tools')
  if (!tools || tools.querySelector('.ts-trial-chip')) return

  const banner = [...document.querySelectorAll('div.max-w-7xl > div[class*="border-emerald-400/35"]')]
    .find(el => /Học thử miễn phí/i.test(el.textContent) && !el.closest('dialog, [role="dialog"]'))
  if (!banner) return

  const badgeEl = banner.querySelector('[data-ts-guest-quota-badge]')
  const readQuota = () => {
    const m = (badgeEl?.textContent || banner.textContent || '').match(/(\d+\s*\/\s*\d+)/)
    return m ? m[1].replace(/\s+/g, '') : '0/3'
  }
  const enrollLink = banner.querySelector('a[onclick*="openCourseEnrollModal"], a[href*="dangkyltdh"]')
  const loginLink = banner.querySelector('a[href*="/teenschools-preview/login.html"]')
  const courseLabel = activeMeta?.label || 'khóa học này'

  const wrap = document.createElement('div')
  wrap.className = 'ts-trial-wrap'
  wrap.innerHTML = `
    <button class="ts-trial-chip" id="tsTrialChipBtn" type="button" aria-expanded="false" aria-controls="tsTrialPop" title="Học thử miễn phí">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>
      <span class="ts-trial-chip-lbl">Thử</span> <b class="ts-trial-chip-val ts-tabular">${escHtml(readQuota())}</b>
    </button>
    <div class="ts-trial-pop" id="tsTrialPop" role="region" aria-label="Thông tin học thử" hidden>
      <div class="ts-trial-pop-head">
        <strong>Học thử miễn phí</strong>
        <span class="ts-trial-pop-quota ts-tabular">${escHtml(readQuota())}</span>
      </div>
      <p>${escHtml(courseLabel)}</p>
      <div class="ts-trial-lessons"></div>
      <div class="ts-trial-pop-actions">
        ${loginLink ? `<a class="ts-trial-pop-sec" href="${escHtml(loginLink.getAttribute('href') || '/teenschools-preview/login.html')}">Đăng nhập</a>` : ''}
        <a class="ts-trial-pop-cta" href="${escHtml(enrollLink?.getAttribute('href') || '/teenschools-preview/dangkyltdh.html')}">Đăng ký học</a>
      </div>
    </div>
  `
  const loginBtn = tools.querySelector('.login')
  if (loginBtn) tools.insertBefore(wrap, loginBtn)
  else tools.prepend(wrap)

  const btn = wrap.querySelector('#tsTrialChipBtn')
  const pop = wrap.querySelector('#tsTrialPop')
  const valEl = wrap.querySelector('.ts-trial-chip-val')
  const qEl = wrap.querySelector('.ts-trial-pop-quota')
  // Keep the teacher's shortcut links and the existing enrollment handler intact.
  const shortcuts = wrap.querySelector('.ts-trial-lessons')
  for (const link of banner.querySelectorAll('a[href*="bai="], a[href*="#hoc-thu-mien-phi"]')) {
    if (link.hash === '#hoc-thu-mien-phi') {
      link.href = '/teenschools-preview/index.html#cac-cap-hoc'
      link.textContent = 'Khóa khác'
    }
    link.className = ''
    shortcuts.append(link)
  }
  if (enrollLink) {
    enrollLink.className = 'ts-trial-pop-cta'
    enrollLink.textContent = 'Đăng ký học'
    wrap.querySelector('.ts-trial-pop-cta').replaceWith(enrollLink)
    enrollLink.addEventListener('click', () => {
      pop.hidden = true
      btn.setAttribute('aria-expanded', 'false')
    })
  }
  if (badgeEl) {
    badgeEl.hidden = true
    badgeEl.className = ''
    wrap.append(badgeEl)
  }
  const outer = banner.parentElement
  banner.remove()
  if (!outer.childElementCount) outer.remove()

  btn.addEventListener('click', () => {
    const open = pop.hidden
    pop.hidden = !open
    btn.setAttribute('aria-expanded', String(open))
  })
  document.addEventListener('click', e => {
    if (!pop.hidden && !wrap.contains(e.target)) {
      pop.hidden = true
      btn.setAttribute('aria-expanded', 'false')
    }
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !pop.hidden) {
      btn.focus()
      pop.hidden = true
      btn.setAttribute('aria-expanded', 'false')
    }
  })

  if (badgeEl) {
    new MutationObserver(() => {
      const q = readQuota()
      if (valEl) valEl.textContent = q
      if (qEl) qEl.textContent = q
    }).observe(badgeEl, { childList: true, characterData: true, subtree: true })
  }
}

function revealBoot() {
  clearTimeout(window.__tsBootTimer)
  requestAnimationFrame(() => root.classList.remove('ts-booting'))
}

function init() {
  if (isHome) return
  removeLegacyNavbar()
  mountWaveBackdrop()
  mountVoidCosmosLite()
  buildHomeNavbar()
  mountInlineTrialChip()
  buildPrefsDialog()
  buildOfflineUI()
  mountSubFooter()
  mountSplitPanes()
  mountTrackCVisuals()
  hydrateIcons(document)
  try { mountSeasons() } catch {}
  try { mountSeasonalAmbient() } catch {}
  try { mountSubpageCraft() } catch {}
  try { mountCustomSelects() } catch {}

  if (getLS('academy.pet') === 'on' && root.dataset.lite !== 'on' && root.dataset.motion !== 'off') {
    import('./pet.js').then(m => m.mountPet?.()).catch(() => {})
  }

  if (kind === 'lesson' && !document.getElementById('tsWorkbench')) {
    const fallback = setTimeout(revealBoot, 450)
    window.addEventListener('ts:workbench-ready', () => {
      clearTimeout(fallback)
      revealBoot()
    }, { once: true })
  } else {
    revealBoot()
  }

  window.tsOS = { openSearch, openPrefs, toggleFocus, hydrateIcons }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true })
} else {
  init()
}
