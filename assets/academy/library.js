import { icon } from './icons.js'

async function snapshot(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(response.status)
  return new DOMParser().parseFromString(await response.text(), 'text/html')
}

// The unparameterized download URL was captured as a school landing page.
// Keep its sections accessible and reuse the actual catalog and download links.
async function downloadIndex() {
  const hero = document.querySelector('#hero')
  if (!hero) return
  const more = document.createElement('details')
  more.className = 'lib-school'
  more.innerHTML = '<summary>Giới thiệu trường</summary>'
  const main = document.createElement('main')
  main.className = 'lib-index'
  main.innerHTML = '<h1>Tải tài liệu</h1><a href="/teenschools-preview/tai_lieu.html">Kho tài liệu</a>'
  hero.before(main, more)
  more.append(...document.querySelectorAll('body > section'))
  const heading = hero.querySelector('h1')
  const subheading = document.createElement('h2')
  subheading.append(...heading.childNodes)
  heading.replaceWith(subheading)
  document.title = 'Tải tài liệu · TeenSchools'
  const catalog = await snapshot('/teenschools-preview/tai_lieu.html')
  const tabs = catalog.querySelector('.cat-tab').parentElement
  tabs.className = 'lib-tabs'
  for (const tab of tabs.children) tab.href = '/teenschools-preview/tai_lieu.html' + tab.search
  main.lastElementChild.replaceWith(tabs, catalog.querySelector('#docsGridView'))
  await completeShelf(main)
}

// The all-subject snapshot only includes the six newest documents.
async function completeShelf(main) {
  const grid = main.querySelector('#docsGridView')
  const list = main.querySelector('.custom-doc-scrollbar')
  const ids = new Set([...grid.querySelectorAll('a')].map(a => a.search))
  for (const cat of ['vat_ly', 'toan']) {
    const source = await snapshot('/teenschools-preview/tai_lieu.html?cat=' + cat + '&view=grid')
    for (const card of [...source.querySelector('#docsGridView').children]) {
      const link = card.querySelector('a')
      if (ids.has(link.search)) continue
      ids.add(link.search)
      const row = source.querySelector(`.custom-doc-scrollbar a[href="${link.getAttribute('href')}"]`)
      if (row) list?.append(row.closest('.card-glass-dark'))
      grid.append(card)
    }
  }
}

function bindSearch(main, video) {
  const input = main.querySelector('input[name="q"]')
  const form = input.form
  const count = main.querySelector(video ? '#video-grid strong' : '.lib-count')
  const cards = main.querySelectorAll(video ? '[data-pv-card]' : '#docsGridView > div')
  const rows = main.querySelectorAll('.custom-doc-scrollbar > div')
  const empty = document.createElement('p')
  empty.setAttribute('role', 'status')
  empty.textContent = 'Không có kết quả. Hãy thử từ khóa khác.'
  form.after(empty)
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
  const render = () => {
    const query = normalize(input.value.trim())
    let total = 0
    cards.forEach((card, i) => {
      const match = normalize(card.textContent).includes(query)
      card.classList.toggle('lib-match', match && !!query)
      card.hidden = !match
      if (rows[i]) rows[i].hidden = !match
      if (match) total++
    })
    if (video && main.querySelector('#pvMore')) main.querySelector('#pvMore').hidden = !!query
    if (count) count.textContent = video ? total : total + ' tài liệu'
    empty.hidden = total > 0 || !cards.length
  }
  input.setAttribute('aria-label', video ? 'Tìm video' : 'Tìm tài liệu')
  const submit = form.querySelector('[type="submit"]')
  submit.setAttribute('aria-label', 'Tìm kiếm')
  submit.innerHTML = icon('search')
  form.addEventListener('submit', event => {
    event.preventDefault()
    render()
  })
  input.addEventListener('input', render)
  render()
}

export async function enhanceLibrary(page) {
  if (page === 'download_document') {
    await downloadIndex().catch(() => {})
    fixFileLinks()
    return
  }
  const main = document.querySelector('main')
  if (!main || !['tai_lieu', 'vatly_doisong'].includes(page)) return
  main.classList.add('lib-index')
  const video = page === 'vatly_doisong'
  const hero = document.querySelector(video ? '.physics-hero-card' : 'body > section:has(h1)')
  hero.classList.add('lib-head')
  main.prepend(hero)
  const tabs = main.querySelector(video ? '#video-grid > div:last-child' : '.cat-tab').closest('div')
  tabs.classList.add('lib-tabs')
  tabs.querySelector('.active, .bg-cyan-600')?.setAttribute('aria-current', 'page')
  if (video) {
    hero.querySelector('a[target] span').textContent = 'Theo dõi'
    for (const badge of main.querySelectorAll('.pv-thumb-stage .bottom-3')) {
      badge.textContent = badge.textContent.replace(/[^\d:]/g, '')
    }
    for (const play of main.querySelectorAll('.play-btn-pulse')) play.innerHTML = icon('play')
    document.querySelector('#cinemaModal button').setAttribute('aria-label', 'Đóng')
    document.querySelector('#modalFacebookBtnText').textContent = 'Mở Facebook'
    if (location.pathname.startsWith('/pages/')) {
      for (const poster of main.querySelectorAll('img[src^="assets/"]')) {
        poster.src = '/' + poster.getAttribute('src')
        poster.style.removeProperty('display')
      }
      for (const link of main.querySelectorAll('a[href^="/teenschools-preview/vatly_doisong.html"]')) link.href = '/teenschools-preview/vatly_doisong.html' + link.search
    }
  } else {
    const form = tabs.closest('form')
    form.parentElement.classList.add('lib-controls')
    form.querySelector('select').setAttribute('aria-label', 'Khối lớp')
    const stats = form.parentElement.nextElementSibling
    stats.classList.add('lib-views')
    stats.firstElementChild.classList.add('lib-count')
    for (const button of stats.querySelectorAll('button')) button.setAttribute('aria-label', button.title)
    if (form.elements.cat.value === 'all' && form.elements.grade.value === 'all') {
      await completeShelf(main).catch(() => {})
    }
    fixFileLinks()
  }
  bindSearch(main, video)
}

function fixFileLinks() {
  if (!location.pathname.startsWith('/pages/')) return
  for (const link of document.querySelectorAll('.lib-index a[href^="/teenschools-preview/download_document.html"]')) {
    link.href = '/teenschools-preview/download_document.html' + link.search
  }
  for (const link of document.querySelectorAll('.lib-index a[href*="?cat="]')) link.href = '/teenschools-preview/tai_lieu.html' + link.search
  document.querySelector('.lib-index form')?.setAttribute('action', '/teenschools-preview/tai_lieu.html')
}
