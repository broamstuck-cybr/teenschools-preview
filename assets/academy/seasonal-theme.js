const DAY = 86400000
const VN = 7 * 3600000
const STORAGE_KEY = 'ts:season:v1'

// WHY: Civil dates in Vietnam differ from the Chinese lunar calendar. See docs/SEASONS.md.
const lunar = {
  2020: [125, 402, 1001], 2021: [212, 421, 921], 2022: [201, 410, 910], 2023: [122, 429, 929],
  2024: [210, 418, 917], 2025: [129, 407, 1006], 2026: [217, 426, 925], 2027: [206, 416, 915],
  2028: [126, 404, 1003], 2029: [213, 423, 922], 2030: [202, 412, 912], 2031: [123, 401, 1001],
  2032: [211, 419, 919], 2033: [131, 409, 908], 2034: [219, 428, 926], 2035: [208, 417, 916],
  2036: [128, 406, 1004], 2037: [215, 424, 924], 2038: [204, 413, 913], 2039: [124, 403, 1002],
  2040: [212, 420, 920], 2041: [201, 410, 909], 2042: [122, 429, 928], 2043: [210, 419, 917],
  2044: [130, 407, 1005], 2045: [217, 426, 925], 2046: [206, 415, 915], 2047: [126, 404, 1004],
  2048: [214, 422, 922], 2049: [202, 411, 911], 2050: [123, 401, 930], 2051: [211, 420, 919],
  2052: [201, 409, 907], 2053: [218, 428, 926], 2054: [208, 417, 916], 2055: [128, 406, 1005],
  2056: [215, 424, 924], 2057: [204, 413, 913], 2058: [124, 402, 1002], 2059: [212, 421, 921],
  2060: [202, 410, 909], 2061: [121, 331, 928], 2062: [209, 419, 917], 2063: [129, 408, 1006],
  2064: [217, 426, 925], 2065: [205, 415, 914], 2066: [126, 404, 1003], 2067: [214, 423, 923],
  2068: [203, 411, 911], 2069: [123, 401, 929], 2070: [211, 420, 919], 2071: [131, 409, 908],
  2072: [219, 427, 926], 2073: [207, 416, 916], 2074: [127, 405, 1005], 2075: [215, 424, 924],
  2076: [205, 413, 912], 2077: [124, 402, 1001], 2078: [212, 421, 920], 2079: [202, 411, 910],
  2080: [122, 330, 927], 2081: [209, 418, 917], 2082: [129, 407, 1006], 2083: [217, 426, 926],
  2084: [206, 414, 914], 2085: [126, 403, 1003], 2086: [214, 422, 922], 2087: [203, 412, 911],
  2088: [124, 401, 929], 2089: [210, 420, 918], 2090: [130, 409, 908], 2091: [218, 428, 927],
  2092: [207, 416, 916], 2093: [127, 405, 1005], 2094: [215, 424, 924], 2095: [205, 413, 913],
  2096: [125, 402, 930], 2097: [212, 421, 920], 2098: [201, 411, 909], 2099: [121, 429, 928],
  2100: [209, 418, 918],
}

export const SEASON_NAMES = {
  auto: 'Theo lịch Việt Nam',
  none: 'Tắt trang trí',
  tet: 'Tết Nguyên đán',
  valentine: 'Valentine',
  women: 'Quốc tế Phụ nữ 8/3',
  kings: 'Giỗ Tổ Hùng Vương',
  liberation: '30/4 và 1/5',
  children: 'Quốc tế Thiếu nhi 1/6',
  national: 'Quốc khánh 2/9',
  midautumn: 'Tết Trung thu',
  halloween: 'Halloween',
  teachers: 'Ngày Nhà giáo 20/11',
  christmas: 'Giáng sinh',
}

export function seasonFor(now = Date.now()) {
  const local = Number(now) + VN
  const year = new Date(local).getUTCFullYear()
  const day = Math.floor(local / DAY)
  const [tet, kings, midautumn] = lunar[year] || []
  const calendar = {
    tet, kings, midautumn,
    valentine: 214,
    women: 308,
    liberation: 430,
    children: 601,
    national: 902,
    halloween: 1031,
    teachers: 1120,
    christmas: 1225,
  }
  let closest = 6
  let current = 'none'
  for (const [id, date] of Object.entries(calendar)) {
    if (!date) continue
    const start = Date.UTC(year, Math.floor(date / 100) - 1, date % 100) / DAY
    const end = id === 'liberation' ? start + 1 : start
    const distance = Math.max(start - day, day - end, 0)
    if (distance < closest) {
      current = id
      closest = distance
    }
  }
  return current
}

const goldStar = `<path fill="#f7c948" stroke="#9f6308" stroke-width="0.9" stroke-linejoin="round" d="m20 4 4.2 10.6 11.4.7-8.8 7.3 2.8 11.1L20 27.6l-9.6 6.1 2.8-11.1-8.8-7.3 11.4-.7Z"/>
  <path fill="#ffe89b" opacity="0.65" d="m20 6.8 2.4 7.8L20 19.6l-4.5-4.3Z"/>`

const petalGlyph = '<path fill="#f497b0" d="M19 34C6 29 2 10 16 5l4 7 4-7c12 5 11 20-5 29"/><path fill="#ffd6e2" opacity="0.55" d="M17 14q-4 7 1 15-6-5-1-15Z"/>'

const heartFacet = `<path fill="#be123c" d="M20 35C9 27 3 20.5 3.5 13 4 5.5 13.5 3.8 20 10.5 26.5 3.8 36 5.5 36.5 13 37 20.5 31 27 20 35Z"/>
  <path fill="#f43f5e" d="M20 32.5C11 25.5 5.6 19.6 6 13.4 6.4 7.6 14 6.3 20 12.2Z"/>
  <path fill="#fb7185" d="M20 12.2 12.5 8.8 9.2 15.2 20 22.8Z" opacity="0.88"/>
  <path fill="#fda4af" d="M20 12.2 27.5 8.8 29.2 15.6 20 22.8Z" opacity="0.55"/>
  <path fill="#fff1f2" d="M9.6 12.5q.9-3 3.9-3.1-1.8 1.5-2.6 4Z" opacity="0.92"/>`

const blossomPetals = (outer, inner) => Array.from({ length: 5 }, (_, i) =>
  `<g transform="rotate(${i * 72} 20 20)">
    <ellipse cx="20" cy="10.2" rx="6.6" ry="7.8" fill="${outer}"/>
    <ellipse cx="20" cy="11.2" rx="4.2" ry="5.2" fill="${inner}" opacity="0.82"/>
  </g>`
).join('')

const dongSonRays = Array.from({ length: 12 }, (_, i) =>
  `<path transform="rotate(${i * 30} 20 20)" fill="#f5c962" d="M20 7.2 21.8 14.2 18.2 14.2Z"/>`
).join('')

const ornaments = {
  christmas: `
    <path fill="#7f1d1d" d="M5 23C6.5 6 16.5 2.5 26 8.2q8 5.2 11 21.8H11l1.6-12.5-6.6 8.8Z"/>
    <path fill="#b91c1c" d="M5 23C7 6.5 16.8 3.2 25.5 8.8q6.6 4.6 8.6 16.4H14.5l1.2-11.2Q9.6 14 5 23Z"/>
    <path fill="#dc2626" d="M10.5 18.5C13 9.2 20 6 26.8 10.6q3.2 2.2 4.8 8.2H15.5l.6-6.2q-3.2 1.8-5.6 5.9Z" opacity="0.9"/>
    <path stroke="#fca5a5" stroke-width="1.6" stroke-linecap="round" fill="none" d="M15.5 9.2q5.8-1.6 9.6 3.6" opacity="0.72"/>
    <path fill="#cbd5e1" d="M9 26.2q.8-4.8 6.4-4 8.2-1.8 16.6 0 4.6 1 4.4 6-.4 4.8-5.8 4-8.2-1.8-16.4 0-5.4.2-5.2-6Z"/>
    <path fill="#f8fafc" d="M9.8 25.5q.5-4.4 6-3.8 8.2-1.6 15.8 0 4.2.8 4 4.8-.3 4-4.8 3.6-8.4-1.6-16.8 0-4.4.2-4.2-4.6Z"/>
    <circle cx="5.4" cy="22.8" r="4.8" fill="#cbd5e1"/>
    <circle cx="5.2" cy="22" r="3.9" fill="#f8fafc"/>`,

  tet: `
    ${blossomPetals('#d97706', '#facc15')}
    <circle cx="20" cy="20" r="5.6" fill="#991b1b"/>
    <circle cx="20" cy="20" r="4.1" fill="#dc2626"/>
    <circle cx="20" cy="20" r="2.1" fill="#fde047"/>
    <g fill="#fef08a">
      <circle cx="20" cy="14.2" r="1.2"/><circle cx="25.5" cy="18.2" r="1.2"/>
      <circle cx="23.4" cy="24.7" r="1.2"/><circle cx="16.6" cy="24.7" r="1.2"/>
      <circle cx="14.5" cy="18.2" r="1.2"/>
    </g>`,

  valentine: heartFacet,

  women: `
    ${blossomPetals('#db2777', '#f9a8d4')}
    <circle cx="20" cy="20" r="4.8" fill="#831843"/>
    <circle cx="20" cy="20" r="3.2" fill="#be185d"/>
    <g fill="#fef3c7">
      <circle cx="20" cy="15.2" r="1.15"/><circle cx="24.6" cy="18.6" r="1.15"/>
      <circle cx="22.8" cy="23.9" r="1.15"/><circle cx="17.2" cy="23.9" r="1.15"/>
      <circle cx="15.4" cy="18.6" r="1.15"/>
    </g>`,

  kings: `
    <circle cx="20" cy="20" r="17" fill="#5c2d16" stroke="#f2be5c" stroke-width="2.4"/>
    <circle cx="20" cy="20" r="14.2" fill="#7c3e1d" stroke="#d99a3c" stroke-width="1"/>
    <circle cx="20" cy="20" r="12.6" fill="none" stroke="#f7d27c" stroke-width="1.4" stroke-dasharray="1.8 1.9"/>
    <circle cx="20" cy="20" r="9.6" fill="#6b3418" stroke="#e3a849" stroke-width="0.9"/>
    ${dongSonRays}
    <circle cx="20" cy="20" r="4.6" fill="#f7d27c"/>
    <circle cx="20" cy="20" r="2.2" fill="#7c3e1d"/>`,

  liberation: `
    <path fill="#b91c1c" stroke="#f7c948" stroke-width="1.8" stroke-linejoin="round" d="M5 4h30v21.5L20 36 5 25.5Z"/>
    <path fill="#dc2626" d="M7.5 6.5h25v17.4L20 33 7.5 23.9Z"/>
    <g transform="translate(8.4 6) scale(.58)">${goldStar}</g>`,

  children: `
    <path d="M20 26.5q4.8 4 .8 7t2.6 3.5" stroke="#d99a3c" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    <ellipse cx="20" cy="15.2" rx="10.8" ry="11.6" fill="#0284c7"/>
    <ellipse cx="18.2" cy="13.8" rx="8.2" ry="9.2" fill="#38bdf8" opacity="0.62"/>
    <path fill="#0369a1" d="M17.8 25.8h4.4L20 28.4Z"/>
    <path stroke="#e0f2fe" stroke-width="2.4" stroke-linecap="round" fill="none" d="M14.2 12.2q.2-4 4-4.8" opacity="0.9"/>
    <path fill="#fde047" d="m32.5 5 1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1Z"/>`,

  national: `
    <rect x="2.5" y="7" width="35" height="25" rx="3" fill="#b91c1c" stroke="#f7c948" stroke-width="1.6"/>
    <rect x="4" y="8.5" width="32" height="22" rx="2" fill="#dc2626"/>
    <g transform="translate(10.6 10.2) scale(.47)">${goldStar}</g>`,

  midautumn: `
    <circle cx="20" cy="19.5" r="16.5" fill="#fde68a" opacity="0.24"/>
    <path fill="#b45309" d="M15.2 2.5h9.6v3.6h-9.6zM15.2 29.8h9.6v3.2h-9.6z"/>
    <path stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round" d="M18.2 33v4.4M20 33v5.4M21.8 33v4.4"/>
    <ellipse cx="20" cy="18" rx="14.2" ry="12" fill="#b91c1c"/>
    <ellipse cx="20" cy="18" rx="11.2" ry="11.6" fill="#dc2626"/>
    <ellipse cx="20" cy="18" rx="6.4" ry="11.4" fill="#ea580c" stroke="#fde047" stroke-width="1.3"/>
    <path stroke="#fde047" stroke-width="1.2" d="M20 6.5v23"/>
    <path fill="#fef08a" opacity="0.6" d="M20 9q3.2 4.5 0 9-3.2-4.5 0-9Z"/>`,

  halloween: `
    <path d="M20 12.2q-1.2-5.4 4.2-7.8" fill="none" stroke="#4d7c0f" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M20 10.5 7 15.5l-2.5 11.2L12.5 34h15l8-7.3L33 15.5Z" fill="#c2410c"/>
    <path d="M20 10.5 13 15l-1.8 11.5L16.5 34h7l5.3-7.5L27 15Z" fill="#ea580c"/>
    <path d="M20 10.5 15.8 16.5 17 34h6l1.2-17.5Z" fill="#f59e0b" opacity="0.88"/>
    <path fill="#2e1065" d="m11.5 21 3.8-4.5 2.4 5.2Zm17 0-3.8-4.5-2.4 5.2Z"/>
    <path fill="#fde047" d="m12.8 20.6 2.2-2.6 1.2 2.8Zm14.4 0-2.2-2.6-1.2 2.8Z" opacity="0.9"/>
    <path fill="#2e1065" d="m12.6 25.8 3.6 1.8 3.8-1.8 3.8 1.8 3.6-1.8-2.4 4.2-5-1.2-5 1.2Z"/>`,

  teachers: `
    <path fill="#15803d" d="M20 34.5c-7 0-12.5-3.2-14.5-8.4 4.8.4 9.5 2.2 14.5 8.4Zm0 0c7 0 12.5-3.2 14.5-8.4-4.8.4-9.5 2.2-14.5 8.4Z"/>
    <path fill="#be185d" d="M20 31.8C11.5 28 8 19.6 11.8 11.5c3.4 2.2 6.2 6.6 8.2 20.3Zm0 0c8.5-3.8 12-12.2 8.2-20.3-3.4 2.2-6.2 6.6-8.2 20.3Z"/>
    <path fill="#f472b6" d="M20 31.4C13.6 24.4 13.8 12.6 20 5.5c6.2 7.1 6.4 18.9 0 25.9Z"/>
    <path fill="#fce7f3" d="M20 27.6c-3.4-5.2-3.2-12.4 0-18.2 3.2 5.8 3 13 0 18.2Z" opacity="0.88"/>
    <path fill="#f59e0b" d="M20 14.5 22.8 20 20 28.6 17.2 20Z"/>
    <circle cx="20" cy="19.6" r="1.2" fill="#451a03"/>`,
}

const snow = '<path d="M20 2v36M4.4 11l31.2 18m0-18L4.4 29M14 6l6 6 6-6M14 34l6-6 6 6M5.5 17.5l8-2-2-8m17 25-2-8 8-2M5.5 22.5l8 2-2 8m17-25-2 8 8 2" fill="none" stroke="#f3fbff" stroke-width="2.4" stroke-linecap="round"/>'
const motifs = {
  christmas: snow,
  tet: petalGlyph,
  women: petalGlyph,
  valentine: heartFacet,
  children: goldStar,
  halloween: ornaments.halloween,
  midautumn: goldStar,
  teachers: petalGlyph,
}

function svg(markup, cls, seasonId) {
  const attr = seasonId ? ` data-season-mark="${seasonId}"` : ''
  return `<svg class="${cls}"${attr} aria-hidden="true" viewBox="0 0 40 40">${markup}</svg>`
}

function readChoice() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value && Object.hasOwn(SEASON_NAMES, value)) return value
  } catch (e) {
    if (e.name !== 'SecurityError') throw e
  }
  return 'auto'
}

function persistChoice(value) {
  try {
    if (value === 'auto') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, value)
  } catch (e) {
    if (!['SecurityError', 'QuotaExceededError'].includes(e.name)) throw e
  }
}

export function getSeasonState(now = Date.now()) {
  const choice = readChoice()
  const todayAuto = seasonFor(now)
  const active = choice === 'auto' ? todayAuto : choice
  const label = active === 'none' ? 'Ngày thường' : (SEASON_NAMES[active] || active)
  return { choice, active, todayAuto, label }
}

function dispatchSeasonChange(activeOverride) {
  const state = getSeasonState()
  if ((activeOverride && Object.hasOwn(ornaments, activeOverride)) || activeOverride === 'none') {
    state.active = activeOverride
    state.label = activeOverride === 'none' ? 'Ngày thường' : SEASON_NAMES[activeOverride]
  }
  window.dispatchEvent(new CustomEvent('ts:season-change', { detail: state }))
  return state
}

function decorate(id) {
  const safeId = id === 'none' || Object.hasOwn(ornaments, id) ? id : 'none'
  const root = document.documentElement
  const logos = document.querySelectorAll('.logo-mark')
  const marksSynced =
    root.dataset.season === safeId &&
    (safeId === 'none'
      ? !document.querySelector('.season-mark')
      : logos.length === 0 || [...logos].every(logo => logo.querySelector(`.season-mark[data-season-mark="${safeId}"]`)))

  if (marksSynced) return

  root.dataset.season = safeId
  document.querySelectorAll('.season-mark,.season-sky').forEach(node => node.remove())
  if (safeId === 'none') {
    dispatchSeasonChange(safeId)
    return
  }

  const mark = svg(ornaments[safeId], 'season-mark', safeId)
  logos.forEach(logo => logo.insertAdjacentHTML('beforeend', mark))

  const hero = document.querySelector('.hero')
  if (hero && motifs[safeId]) {
    const sky = document.createElement('div')
    sky.className = 'season-sky'
    sky.setAttribute('aria-hidden', 'true')
    const winter = safeId === 'christmas'
    const count = winter ? 32 : 10
    for (let i = 0; i < count; i++) {
      const flake = document.createElement('span')
      const dot = winter && i % 5 !== 0
      if (!dot) flake.innerHTML = svg(motifs[safeId], 'season-glyph')
      flake.style.left = (100 * ((i * 0.618 + 0.031) % 1)) + '%'
      flake.style.width = (dot ? 1.5 + (i % 3) : 9 + (i % 6)) + 'px'
      flake.style.animationDuration = 14 + (i % 9) + 's'
      flake.style.animationDelay = -(2 + ((i * 7.49) % 15)) + 's'
      flake.style.setProperty('--season-drift', (i % 2 ? -1 : 1) * (15 + (i % 37)) + 'px')
      sky.append(flake)
    }
    hero.append(sky)
  }

  dispatchSeasonChange(safeId)
}

export function setSeasonChoice(val) {
  const next = typeof val === 'string' && Object.hasOwn(SEASON_NAMES, val) ? val : 'auto'
  persistChoice(next)
  const resolved = next === 'auto' ? seasonFor() : next
  decorate(resolved)
  return dispatchSeasonChange(resolved)
}

window.tsSeason = { getSeasonState, setSeasonChoice, SEASON_NAMES, seasonFor }

export function mountSeasons() {
  if (document.querySelector('dialog.season-panel')) {
    decorate(getSeasonState().active)
    return
  }

  let saved = readChoice()
  let timer
  const panel = document.createElement('dialog')
  panel.className = 'season-panel'
  panel.setAttribute('aria-labelledby', 'season-title')
  panel.innerHTML = `
    <form method="dialog">
      <div class="season-heading">
        <h2 id="season-title">Chủ đề lễ hội</h2>
        <button class="season-close" type="button" aria-label="Đóng">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none">
            <path d="M4 4 16 16M4 16 16 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
      <label for="season-select">Xem thử trên máy này</label>
      <select id="season-select" autofocus></select>
      <p role="status"></p>
      <button class="season-save" value="apply">Áp dụng</button>
    </form>`

  const selector = panel.querySelector('select')
  const status = panel.querySelector('p')
  for (const [value, name] of Object.entries(SEASON_NAMES)) selector.add(new Option(name, value))
  document.body.append(panel)

  function refresh() {
    saved = readChoice()
    const auto = seasonFor()
    const value = panel.open ? selector.value : saved
    decorate(value === 'auto' ? auto : value)
    status.textContent = 'Lịch hôm nay · ' + (auto === 'none' ? 'Ngày thường' : SEASON_NAMES[auto])
    clearTimeout(timer)
    timer = setTimeout(refresh, DAY - ((Date.now() + VN) % DAY) + 20)
  }

  function open() {
    panel.returnValue = ''
    selector.value = readChoice()
    panel.showModal()
    refresh()
  }

  selector.addEventListener('change', refresh)
  panel.querySelector('.season-close').addEventListener('click', () => panel.close('cancel'))
  panel.addEventListener('close', () => {
    if (panel.returnValue === 'apply') {
      saved = selector.value
      persistChoice(saved)
    }
    refresh()
  })
  document.addEventListener('keydown', event => {
    if (event.altKey && event.shiftKey && event.code === 'KeyT' && !event.repeat) {
      event.preventDefault()
      if (panel.open) panel.close('cancel')
      else open()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh()
  })
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY || event.key === null) {
      saved = readChoice()
      refresh()
    }
  })
  window.addEventListener('ts:season-change', () => {
    saved = readChoice()
    const auto = seasonFor()
    status.textContent = 'Lịch hôm nay · ' + (auto === 'none' ? 'Ngày thường' : SEASON_NAMES[auto])
  })

  refresh()
  import('./seasonal-ambient.js').then(m => m.mountSeasonalAmbient?.()).catch(() => {})
  if (new URLSearchParams(location.search).get('themes') === '1') open()
}
