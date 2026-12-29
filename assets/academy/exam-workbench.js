// The mirror contains rendered pages, including separate list/grid copies of each exam.
// Read a single record per exam and keep the original links, filter values and rank order.
import { icon } from './icons.js'

const main = document.querySelector('main')
const page = document.documentElement.dataset.tsPage
const $ = (selector, parent = document) => parent.querySelector(selector)
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)]
const words = node => node.textContent.trim().replace(/\s+/g, ' ')
const fold = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim()
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const params = new URLSearchParams(location.search)
const snapshot = location.pathname.split('__')[1]
if (snapshot && !location.search) {
  for (const [key, value] of new URLSearchParams(snapshot.replaceAll('_', '&'))) params.set(key, value)
}

const glyphs = {
  list: 'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  reset: 'M4 4v6h6M4 10a8 8 0 1 1 1 7',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
  fin: 'M2 18q4-3 8-3Q12 8 20 4q-2 6 1 12M2 20q3-2 6 0t6 0 7 0',
  chess: 'M5 20h14l-2-4H7zm3-4 1-7h6l1 7M6 9V4h3v2h2V4h2v2h2V4h3v5z',
}
function svg(name) {
  return glyphs[name] ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>` : icon(name)
}
const tool = (id, name, label) => `<button class="wb-btn wb-tool" type="button" id="${id}" aria-label="${label}" title="${label}">${svg(name)}</button>`
const searchBox = (id, label) => `<label class="wb-search">${svg('search')}<input type="search" id="${id}" aria-label="${label}" placeholder="${label}"></label>`

function dialog(title) {
  const el = document.createElement('dialog')
  el.className = 'wb-dialog'
  el.setAttribute('aria-label', title)
  el.innerHTML = `<div class="wb-line"><h2>${title}</h2>${tool('wbClose', 'close', 'Đóng')}</div><div class="wb-content"></div>`
  el.onclick = e => { if (e.target === el || e.target.closest('#wbClose')) el.close() }
  el.onclose = () => el.remove()
  document.body.append(el)
  el.showModal()
  return $('.wb-content', el)
}

// Each medal has its own metal, turned rim and recessed numeral.
function medal(rank) {
  const id = 'metal-' + rank
  const [edge, face, light, ink] = [
    ['#99520a', '#ffc958', '#fff7c6', '#603300'],
    ['#576981', '#c3d2e5', '#f5faff', '#263958'],
    ['#884229', '#eca57a', '#ffe7ce', '#592612'],
  ][rank - 1]
  return `<svg class="wb-medal" viewBox="0 0 104 108" role="img" aria-label="Hạng ${rank}">
    <defs>
      <linearGradient id="${id}" x2="0.88" y2="1">
        <stop stop-color="${face}"/><stop offset=".24" stop-color="${light}"/><stop offset=".47" stop-color="${face}"/>
        <stop offset=".68" stop-color="${edge}"/><stop offset=".86" stop-color="${light}"/><stop offset="1" stop-color="${edge}"/>
      </linearGradient>
      <linearGradient id="${id}-face" x2=".48" y2="1">
        <stop stop-color="${edge}"/><stop offset=".18" stop-color="${face}"/><stop offset=".65" stop-color="${light}"/><stop offset="1" stop-color="${face}"/>
      </linearGradient>
    </defs>
    <circle cx="52" cy="55" r="49" fill="${edge}"/>
    <circle cx="52" cy="51" r="49" fill="url(#${id})" stroke="${edge}"/>
    <circle cx="52" cy="51" r="44" fill="none" stroke="${edge}" stroke-width="5" stroke-dasharray="1 3.32" opacity=".65"/>
    <circle cx="52" cy="51" r="39" fill="url(#${id}-face)" stroke="${light}" stroke-width="2"/>
    <circle cx="52" cy="51" r="36" fill="none" stroke="${edge}"/>
    <path d="m52 19 2.1 4.5 5 .6-3.7 3.4 1 5-4.4-2.4-4.4 2.4 1-5-3.7-3.4 5-.6zM38 73q14 9 28 0-14 15-28 0" fill="${edge}"/>
    <text x="52" y="65" font-size="36" font-weight="800" text-anchor="middle" fill="${ink}">0${rank}</text>
  </svg>`
}

function podium(rows) {
  return `<div class="wb-podium">${rows.slice(0, 3).map(({rank, name, score}) =>
    `<div class="wb-plinth" data-rank="${rank}">${medal(rank)}<b>${escape(name)}</b><span>${escape(score)}</span></div>`).join('')}</div>`
}

function table(headings, rows, label) {
  return `<div class="wb-scroll" tabindex="0" role="region" aria-label="${label}"><table aria-label="${label}">
    <thead><tr>${headings.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`
}

function readRanking(source) {
  return all('section ol li', source).map(row => {
    const [rank, player, score] = row.children
    return { rank: Number(words(rank)), name: words(player.firstElementChild), result: words(player.lastElementChild),
      score: words(score.firstElementChild), date: words(score.lastElementChild) }
  })
}

async function leaderboard() {
  const selected = params.get('game')
  const requested = params.get('period')
  const key = ['all', 'week', 'month'].includes(requested) ? requested : 'all'
  // The static URL map only matches exact query strings. Recover the right game's
  // saved page when a scope filter or today's date caused a fallback to Physics.
  if (['math','typing','chess','camap','physics'].includes(selected) &&
      (selected !== $('input[name=game]', main).value || ['week','all'].includes(requested) && requested !== $('select[name=period]', main).value)) {
    try {
      const response = await fetch(`/bang_vang.php?game=${selected}&period=${key}`)
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
      const correct = $('main', doc)
      if ($('input[name=game]', correct).value !== selected) throw Error()
      main.replaceChildren(...correct.children)
    } catch {
      main.className = 'wb'
      main.innerHTML = '<p class="wb-empty">Chưa tải được bảng vàng. <button class="wb-btn">Thử lại</button></p>'
      $('button', main).onclick = () => location.reload()
      return
    }
  }
  const game = $('input[name=game]', main).value
  const period = $('select[name=period]', main)
  const scope = $('select[name=scope]', main)
  const games = all('nav a', main)
  const board = $('section', main)
  const play = $('a', board)
  if (requested === 'today') period.value = 'today'
  scope.value = params.get('scope') || ''
  scope.removeAttribute('onchange')
  scope.className = 'wb-field'
  scope.setAttribute('aria-label', 'Phạm vi')
  const initialRows = readRanking(main)
  const heading = words($('h2', board))
  const url = (key, time) => `/bang_vang.php?game=${key}&period=${time}`
  const symbols = {physics:'physics', math:'maths', typing:'keys', chess:'chess', camap:'fin'}
  main.className = 'wb wb-board'
  main.innerHTML = `
    <div class="wb-line wb-head"><div><h1>Bảng vàng</h1><p>${escape(words($('p', main)))}</p></div>
      <a class="wb-btn wb-primary" href="/${play.getAttribute('href')}">${svg('play')} Vào chơi</a></div>
    <nav class="wb-games" aria-label="Chọn trò chơi">${games.map(a => {
      const key = new URL(a.href).searchParams.get('game')
      return `<a class="wb-btn" href="${url(key, period.value)}" ${key === game ? 'aria-current="page"' : ''}>${svg(symbols[key])}${escape(words(a))}</a>`
    }).join('')}</nav>
    <form class="wb-line wb-options" method="get" action="/teenschools-preview/bang_vang.html" aria-label="Lọc bảng vàng">
      <input type="hidden" name="game" value="${game}">
      <input type="hidden" name="period" value="${period.value}">
      <div class="wb-periods">${[...period.options].reverse().map(o =>
      `<a class="wb-btn" href="${url(game, o.value)}" ${o.selected ? 'aria-current="page"' : ''}>${o.value === 'all' ? 'Tất cả' : o.text}</a>`).join('')}</div></form>
    <section class="wb-standings" aria-label="${escape(heading)}"></section>`
  $('.wb-options').append(scope)
  const area = $('.wb-standings')
  function render(rows, message = '') {
    area.innerHTML = `${rows.length ? podium(rows) : ''}
      <div class="wb-line wb-ranking-title"><h2>${escape(heading)} <small>${rows.length}</small></h2>
      ${rows.length ? searchBox('rankSearch', 'Tìm học sinh') : ''}</div>
      ${rows.length ? table(['Hạng', 'Học sinh', 'Kết quả', 'Ngày thi', 'Điểm'],
        rows.map(r => [String(r.rank).padStart(2, '0'), r.name, r.result, r.date, r.score]), heading) : ''}
      <p class="wb-empty" role="status" ${rows.length ? 'hidden' : ''}>${message || 'Chưa có điểm trong phạm vi này. Hãy chọn thời gian hoặc khối khác.'}</p>
      <p class="wb-footnote">${escape(words(board.lastElementChild))}</p>`
    if (!rows.length) return
    const list = all('tbody tr', area)
    $('#rankSearch').oninput = e => {
      const query = fold(e.target.value)
      list.forEach((tr, i) => { tr.hidden = !fold(rows[i].name).includes(query) })
      const count = list.filter(tr => !tr.hidden).length
      $('small', area).textContent = count
      $('.wb-empty', area).hidden = count > 0
      $('.wb-empty', area).textContent = 'Không tìm thấy học sinh. Thử tên khác.'
    }
  }
  let request
  async function update() {
    request?.abort()
    const grade = scope.value.slice(1)
    if (!grade && period.value !== 'today') return render(initialRows)
    const byGrade = ['math', 'physics'].includes(game)
    if (grade && !byGrade) return render([], 'Bản lưu chưa có xếp hạng theo khối cho trò chơi này. Hãy chọn Toàn trường.')
    // These two games have no dated entries in the school snapshot.
    if (!byGrade && game !== 'typing') return render(initialRows.filter(r => r.date === '26/12/2026'))
    const time = period.value === 'all' ? 'all_time' : period.value
    const suffix = byGrade ? 'grade_' + (grade || 'all') : 'school'
    request = new AbortController()
    area.innerHTML = '<p role="status" class="wb-empty">Đang tải bảng vàng…</p>'
    try {
      const res = await fetch(`/api/${game}_game/leaderboard_${time}_${suffix}.json`, {signal: request.signal})
      const data = await res.json()
      render(data.leaderboard.map((r, i) => ({
        rank: i + 1, name: r.player_name, date: r.created_at.slice(0, 10).split('-').reverse().join('/'),
        score: byGrade ? Number(r.score).toLocaleString('vi') + ' Điểm' : r.wpm + ' WPM',
        result: byGrade ? `Qua ${r.level_reached}/${r.questions_count} câu` : 'Chính xác ' + Number(r.accuracy).toFixed(1).replace('.', ',') + '%',
      })))
    } catch (error) {
      if (error.name === 'AbortError') return
      area.innerHTML = '<p class="wb-empty">Chưa tải được bảng vàng. <button class="wb-btn">Thử lại</button></p>'
      $('button', area).onclick = update
    }
  }
  function syncScope() {
    const links = all('.wb-games a, .wb-periods a')
    for (const link of links) {
      const target = new URL(link.href)
      if (scope.value) target.searchParams.set('scope', scope.value)
      else target.searchParams.delete('scope')
      link.href = target
    }
  }
  scope.onchange = () => {
    syncScope()
    history.replaceState(null, '', $('.wb-periods [aria-current]').href)
    update()
  }
  syncScope()
  update()
}

async function examRanking(id, start) {
  const body = dialog('Xếp hạng đề thi')
  body.innerHTML = '<p role="status">Đang tải kết quả…</p>'
  try {
    const res = await fetch('/teenschools-preview/api/exam_leaderboard.html?exam_id=' + id)
    const {exam, stats, leaderboard, current_user_rank: user} = await res.json()
    const rows = leaderboard.map(r => ({rank: r.rank, name: r.student_name, score: r.score_text}))
    body.innerHTML = `<h3>${escape(exam.title)}</h3>
      <p>${stats.total_candidates} thí sinh · Cao nhất ${escape(stats.top_score)} · Trung bình ${escape(stats.avg_score)} · Đạt mục tiêu ${stats.achieved_count}</p>
      ${rows.length ? podium(rows) + table(['Hạng', 'Học sinh', 'Mã', 'Thời gian', 'Mục tiêu', 'Điểm'],
        leaderboard.map(r => [r.rank, r.student_name, r.student_code, r.duration_text, r.target_achieved ? 'Đạt 8+' : 'Rèn luyện', r.score_text]), 'Kết quả thi')
        : '<p>Chưa có bài nộp cho đề này.</p>'}
      <div class="wb-line">${user ? `Hạng của bạn #${user.rank} · ${user.score}/${user.max}` :
        '<a href="/teenschools-preview/login.html?from=vatly">Đăng nhập để xem hạng</a>'}
      <button class="wb-btn wb-primary">Làm bài</button></div>`
    $('button', body).onclick = () => { body.closest('dialog').close(); start.click() }
  } catch {
    body.innerHTML = '<p>Chưa tải được kết quả.</p><button class="wb-btn">Thử lại</button>'
    $('button', body).onclick = () => { body.closest('dialog').close(); examRanking(id, start) }
  }
}

function examCard(source, catalog) {
  const d = source.dataset
  const title = $('h3', source)
  const heading = title.previousElementSibling
  const tags = all('span', heading).filter(s => !s.children.length && words(s)).map(words)
  const action = $(catalog ? 'a' : 'button[onclick^="handleStartExam"]', source)
  const id = catalog ? d.id : action.getAttribute('onclick').match(/\d+/)[0]
  const meta = catalog ? all('div > span:last-child', title.parentElement.lastElementChild)
    : all('strong', title.nextElementSibling)
  const [duration, questions, attempts, best] = (catalog ? meta : meta.slice(1)).map(words)
  const subject = catalog ? tags[0] : 'Vật lý ' + d.grade
  const symbol = catalog ? {1:'maths', 2:'physics', 6:'code'}[d.subject] : 'physics'
  const card = document.createElement('article')
  card.className = 'wb-card ' + (catalog ? 'exam-item-card' : 'exam-item')
  Object.assign(card.dataset, d, {id, questions: parseInt(questions, 10)})
  const rank = catalog ? null : $('button[onclick^="openLeaderboardModal"]', source)
  const lead = catalog ? best : words(rank.previousElementSibling.lastElementChild)
  const timing = catalog ? [] : all('div', source.children[1]).map(words)
  card.innerHTML = `
    <div class="wb-summary">
      <div class="wb-subject">${svg(symbol)}${escape(subject)} <span>#${id}</span>
        <span>${catalog ? escape(tags[1]) : escape(words(heading.lastElementChild))}</span></div>
      <h2>${escape(words(title))}</h2>
      <p>${catalog ? escape(words(title.nextElementSibling)) + ' · ' + escape(tags[2])
        : escape(words(meta[0])) + ' · GV ' + escape(words(meta[3]))}</p>
    </div>
    <div class="wb-facts">
      <div>${svg('clock')}${escape(duration)}</div><div>${svg('test')}${escape(questions)}</div>
      ${catalog ? `<div>${svg('people')}${escape(attempts)}</div>` : ''}
    </div>
    ${catalog ? '' : `<div class="wb-times">${timing.map(t => `<span>${escape(t)}</span>`).join('')}</div>`}
    <div class="wb-bottom"><span>${svg('chart')}${escape(lead)}</span><div class="wb-actions"></div></div>`
  action.textContent = 'Làm bài'
  action.className = 'wb-btn wb-primary'
  if (catalog) action.href = '/' + action.getAttribute('href')
  if (rank) {
    rank.className = 'wb-btn'
    rank.innerHTML = svg('people') + 'BXH ' + (words(rank).match(/\(\d+\)/)?.[0] || '')
    rank.removeAttribute('onclick')
    rank.onclick = () => examRanking(id, action)
    $('.wb-actions', card).append(rank)
  }
  $('.wb-actions', card).append(action)
  return card
}

function guide(catalog, topics) {
  const body = dialog(catalog ? 'Hướng dẫn luyện thi' : 'Nội dung theo khối')
  if (catalog) {
    const steps = $('#guideModal h3').parentElement.nextElementSibling
    for (const step of steps.children) {
      const copy = step.cloneNode(true)
      for (const el of [copy, ...all('*', copy)]) el.removeAttribute('class')
      body.append(copy)
    }
    body.insertAdjacentHTML('beforeend', '<div class="wb-line"><a href="/teenschools-preview/login.html?redirect=luyen_thi.php">Đăng nhập</a><a class="wb-btn" href="/teenschools-preview/edufit_by_school.html">EduFit AI</a></div>')
  } else {
    topics.forEach((list, i) => {
      body.insertAdjacentHTML('beforeend', `<h3>Khối ${10 + i}</h3>`)
      list.className = ''
      body.append(list)
    })
  }
}

// Keep the snapshot's sign-in decision and exact redirect for the assigned exam.
// Native dialogs also restore focus to the card after Escape.
function accessDialog() {
  const original = $('#authRequiredModal')
  const modal = document.createElement('dialog')
  modal.id = original.id
  modal.className = 'wb-dialog wb-access hidden'
  modal.setAttribute('aria-labelledby', 'accessTitle')
  modal.innerHTML = `<div class="wb-line"><h2 id="accessTitle">Tài khoản học sinh</h2>${tool('accessClose','close','Đóng')}</div>
    <div class="wb-content"><p>${escape(words($('p', original)))}</p>
      <p>Tài khoản mới cần giáo viên Vật lý phê duyệt trong vòng 24 giờ.</p><div class="wb-actions"></div></div>`
  for (const link of all('a', original)) {
    const login = link.id === 'loginRedirectBtn'
    link.textContent = login ? 'Đăng nhập' : 'Đăng ký'
    link.className = login ? 'wb-btn wb-primary' : 'wb-btn'
    $('.wb-actions', modal).append(link)
  }
  original.replaceWith(modal)
  modal.onclick = e => { if (e.target === modal || e.target.closest('#accessClose')) modal.close() }
  modal.onclose = () => modal.classList.add('hidden')
  main.addEventListener('click', () => {
    if (modal.open || modal.classList.contains('hidden')) return
    for (const link of all('a', modal)) link.href = new URL(link.getAttribute('href'), location.origin)
    modal.showModal()
  })
}

function assistantTools() {
  const trigger = $('#assistantTriggerBtn')
  if (!trigger) return
  trigger.className = 'wb-btn wb-tool'
  all(':scope > span:not([id])', trigger).forEach(el => el.remove())
  $('.wb-toolbar .wb-actions').prepend(trigger)
  const modal = $('#assistantChatModal')
  const header = modal.firstElementChild
  const actions = header.lastElementChild
  header.innerHTML = '<h2>Trợ lý TeenSchools</h2>'
  header.className = 'wb-line'
  header.append(actions)
  actions.className = 'wb-actions'
  actions.firstElementChild.innerHTML = svg('reset')
  actions.lastElementChild.innerHTML = svg('close')
  for (const btn of actions.children) btn.className = 'wb-btn wb-tool'
  $('#assistantSendBtn').className = 'wb-btn wb-tool'
  $('#assistantSendBtn').setAttribute('aria-label', 'Gửi')
  $('#assistantInputText').placeholder = 'Nhập câu hỏi…'
  const messages = $('#assistantChatMessages')
  const choices = all('a,button', messages)
  const labels = ['Kho đề', 'EduFit AI', 'Hướng dẫn', 'Vật lý 12', 'Điểm chuẩn', 'RIASEC', 'Tư vấn riêng']
  const quick = $('#assistantQuickPrompts')
  const typing = $('#assistantTypingIndicator')
  quick.className = ''
  choices.forEach((btn, i) => {
    btn.title = words(btn)
    btn.textContent = labels[i]
    btn.className = 'wb-btn'
    if (btn.tagName === 'A') btn.href = '/teenschools-preview/luyen_thi.html'
    quick.append(btn)
  })
  messages.innerHTML = '<p>Bạn muốn bắt đầu từ đâu?</p>'
  messages.append(quick, typing)
}

function workbench() {
  const catalog = page === 'luyen_thi'
  const math = page === 'luyentoan'
  const title = catalog ? 'Kho đề thi' : math ? 'Luyện Toán' : 'Luyện Vật lý'
  const topics = all('ul', main)
  const cards = all(catalog ? '.exam-item-card' : '.exam-item-list', main).map(row => examCard(row, catalog))
  const filters = all('#examSection select', main)
  const gradeButtons = all('.filter-tab-btn', main)
  const viewKey = catalog ? 'teenschools_exam_view' : 'vatly_view_mode'
  let view = catalog ? 'grid' : 'list'
  try { view = localStorage.getItem(viewKey) || view } catch {}
  let grade = params.get('grade') || '0'
  if (!catalog) main.previousElementSibling?.querySelector('a[href="/teenschools-preview/luyen_thi.html"]')?.closest('body > div')?.remove()
  main.className = 'wb wb-exams'
  main.innerHTML = `
    <div class="wb-line wb-head">
      <div><div class="wb-path"><a href="/teenschools-preview/index.html">Trang chủ</a> / <a href="${catalog ? '#examSection' : '/teenschools-preview/luyen_thi.html'}">Luyện thi</a> / ${catalog ? 'THPT' : 'Mục tiêu 8+'}</div>
      <h1>${title}</h1></div>
      <div class="wb-counts" role="status">
        <div><span>Đề thi</span><b id="countDisplay"></b></div>
        <div><span>Câu hỏi</span><b id="questionCount"></b></div>
        <div><span>Tiến độ</span><a href="/teenschools-preview/login.html?redirect=luyen_thi.php">Đăng nhập</a></div>
      </div>
    </div>
    <section id="${catalog ? 'examSection' : 'examListSection'}">
      <div class="wb-line wb-toolbar">
        ${searchBox('examSearchInput', 'Tìm tên đề, mã đề…')}
        <div class="wb-grades"></div>
        <div class="wb-actions">${tool('wbInfo','info','Hướng dẫn')}${tool('wbReset','reset','Đặt lại')}
        ${tool('wbList','list','Danh sách')}${tool('wbGrid','grid','Dạng lưới')}</div>
      </div>
      <div class="wb-filters"></div>
      <div class="wb-cards" id="examCardsGrid"></div>
      <div id="noExamsNotice" class="wb-empty" role="status">
        ${math ? `<img src="/teenschools-preview/assets/academy/3d-icons/math_prism_3d.svg" alt="" width="96" height="96">
          <h2>Chưa có đề Toán được giao</h2><p>Bạn có thể luyện với đề thi thử hoặc ôn lại bài học Toán 10.</p>
          <div class="wb-actions"><a class="wb-btn" href="/teenschools-preview/hoc_toan10_online.html?bai=1">Học thử</a>
          <a class="wb-btn wb-primary" href="/teenschools-preview/luyen_thi.html?subject=1">Đề thi thử</a></div>` :
          '<h2>Chưa tìm thấy đề</h2><p>Thử từ khóa hoặc bộ lọc khác.</p><button class="wb-btn">Bỏ lọc</button>'}
      </div>
    </section>
    <div class="wb-links" id="learningRoadmapSection">${catalog ?
      '<a href="#examSection">Kho đề</a><a href="/teenschools-preview/login.html?redirect=luyen_thi.php">Lộ trình</a><a href="/teenschools-preview/edufit_by_school.html">EduFit AI</a>' :
      math ? '<a href="/teenschools-preview/hoc_toan10_online.html">Toán 10</a><a href="/teenschools-preview/luyen_thi.html">Kho đề</a>' : '<a href="/teenschools-preview/luyen_thi.html">Kho đề</a>'}</div>`
  const grid = $('#examCardsGrid')
  const search = $('#examSearchInput')
  const empty = $('#noExamsNotice')
  grid.append(...cards)
  $('#wbInfo').onclick = () => guide(catalog, topics)

  function counts() {
    const visible = cards.filter(card => !card.hidden && !card.classList.contains('hidden'))
    $('#countDisplay').textContent = visible.length
    $('#questionCount').textContent = visible.reduce((sum, card) => sum + Number(card.dataset.questions), 0)
    empty.hidden = visible.length > 0
  }

  function refresh() {
    if (catalog) {
      // Use the snapshot's semester/target rules and original chapter data.
      window.applyFilters()
    } else {
      for (const btn of gradeButtons) btn.setAttribute('aria-pressed', btn.id === 'tabBtn' + grade)
      const query = fold(search.value)
      for (const card of cards) {
        card.hidden = (grade !== '0' && grade !== card.dataset.grade) || !fold(words($('.wb-summary', card))).includes(query)
      }
    }
    if (math) $('h2', empty).textContent = grade === '0' ? 'Chưa có đề Toán được giao' : `Khối ${grade} chưa có đề Toán`
    counts()
  }

  if (catalog) {
    const compact = {
      filterGrade: ['Tất cả khối', 'Lớp 10', 'Lớp 11', 'Lớp 12'],
      filterSemester: ['Tất cả các kỳ', 'Học kỳ I', 'Học kỳ II'],
      filterTarget: ['Mọi mục tiêu', '6 – 7 điểm', '7 – 8 điểm', '8+ điểm', '9 – 10 điểm'],
      filterSort: ['Mới nhất', 'Phổ biến', 'Mục tiêu cao', 'Ngắn nhất', 'Dài nhất'],
    }
    const names = ['Môn học', 'Khối lớp', 'Học kỳ', 'Chương', 'Mục tiêu', 'Sắp xếp']
    filters.forEach((select, i) => {
      const label = document.createElement('label')
      label.textContent = names[i]
      select.className = 'wb-field'
      select.removeAttribute('onchange')
      if (compact[select.id]) [...select.options].forEach((opt, j) => {
        opt.title = opt.text
        opt.label = compact[select.id][j]
      })
      label.append(select)
      $('.wb-filters').append(label)
    })
    // Chemistry course links use subject 3 even when the archive contains no chemistry exams.
    $('#filterSubject').add(new Option('Hóa học', '3'))
    for (const select of filters) {
      const key = select.id.slice(6).toLowerCase()
      const value = params.get(key)?.replace(/ $/, '+')
      if (value && [...select.options].some(opt => opt.value === value)) select.value = value
      if (select.selectedIndex < 0) select.selectedIndex = 0
      select.onchange = () => {
        if (['subject','grade'].includes(key)) window.updateTopicOptions()
        if (key === 'sort') sort()
        refresh()
      }
    }
    window.updateTopicOptions()
    assistantTools()
  } else {
    if (!math) accessDialog()
    for (const btn of gradeButtons) {
      const key = btn.id.slice(6)
      btn.className = 'wb-btn'
      btn.removeAttribute('onclick')
      btn.textContent = key === '0' ? 'Tất cả' : 'Khối ' + key
      btn.onclick = () => { grade = key; refresh() }
      $('.wb-grades').append(btn)
    }
    if (math) {
      search.closest('label').remove()
      $('#wbGrid').remove()
      $('#wbList').remove()
    }
  }

  function sort() {
    const mode = $('#filterSort').value
    const weights = {'6-7':1, '7-8':2, '8+':3, '9-10':4}
    const weight = ({dataset:d}) => {
      if (mode === 'popular') return Number(d.attempts)
      if (mode === 'target_desc') return weights[d.target] || 0
      if (mode === 'duration_asc') return -Number(d.duration)
      if (mode === 'duration_desc') return Number(d.duration)
      return Number(d.id)
    }
    grid.append(...[...cards].sort((a,b) => weight(b) - weight(a)))
  }
  function switchView(mode) {
    grid.dataset.view = mode
    $('#wbGrid').setAttribute('aria-pressed', mode === 'grid')
    $('#wbList').setAttribute('aria-pressed', mode === 'list')
    try { localStorage.setItem(viewKey, mode) } catch {}
  }
  search.oninput = refresh
  $('#wbReset').onclick = () => {
    search.value = ''
    grade = '0'
    if (catalog) {
      filters.forEach(s => { s.selectedIndex = 0 })
      window.updateTopicOptions()
      sort()
    }
    refresh()
  }
  if (!math) {
    $('button', empty).onclick = $('#wbReset').onclick
    $('#wbGrid').onclick = () => switchView('grid')
    $('#wbList').onclick = () => switchView('list')
    switchView(view)
  }
  refresh()
}

// Let each snapshot finish restoring its original query parameters first.
document.addEventListener('DOMContentLoaded', () => {
  if (page === 'bang_vang') leaderboard()
  else workbench()
}, {once:true})
