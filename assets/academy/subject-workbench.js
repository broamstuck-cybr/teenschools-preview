import { mountBlitz } from './course-blitz.js'
import { chemistryLab } from './world-playgrounds.js'
import { courseGlyphs, getChapterEmblem } from './course-glyphs.js'
import { getStudyStreak, recordStudyActivity } from './bigtech-lesson-engine.js'

const courses = {
  hoc_vatly10_online: ['motion', 'Độ dịch chuyển và quãng đường', 'Bài 4'],
  hoc_vatly11_online: ['pendulum', 'Chu kì con lắc đơn'],
  hoc_vatly12_online: ['boyle', 'Định luật Boyle'],
  hoc_toan10_online: ['parabola', 'Đỉnh của parabol', 'Bài 9'],
  hoc_python: ['python', 'Theo dấu chương trình', 'Bài 5'],
  hoc_python_dsa: ['dsa', 'Tìm kiếm nhị phân'],
  hoc_scratch: ['scratch', 'Đường bay của nhân vật'],
  hoc_gophim: ['typing', 'Gõ tiếng Việt trong 10 giây']
}
const chemistry = {
  oxidation: 'Số oxi hóa và lớp electron',
  ph: 'Màu chỉ thị và pH',
  cell: 'Pin điện hóa'
}
const icons = {
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  shield: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  tick: 'm5 12 4 4 10-10',
  flask: 'M9 3h6m-5 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  close: 'M6 6l12 12M6 18 18 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
  next: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  down: 'm6 9 6 6 6-6',
  shuffle: 'M3 6h3c5 0 7 12 12 12h3l-3-3m3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3l-3-3m3 3-3 3',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  filter: 'M3 6h10m4 0h4M3 18h4m4 0h10M13 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0'
}
const icon = key => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`
const emblems = {
  phys: '<ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(35 12 12)" fill="currentColor" fill-opacity=".14"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-35 12 12)" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
  chem: '<path d="M7.5 14.4h9l2.4 4.8a1.4 1.4 0 0 1-1.2 2H6.3a1.4 1.4 0 0 1-1.2-2l2.4-4.8Z" fill="currentColor" fill-opacity=".18" stroke="none"/><path d="M9 3h6m-4.9 0v5.7L4.9 19.1A1.45 1.45 0 0 0 6.2 21.2h11.6a1.45 1.45 0 0 0 1.3-2.1L13.9 8.7V3"/><path d="M7.5 14.4h9"/>',
  math: '<polygon points="12,3 20,12 12,21 4,12" fill="currentColor" fill-opacity=".14"/><path d="M12 3v18M4 12l8 3 8-3"/>',
  py: '<path d="M12 3 20 7.6v8.8L12 21l-8-4.6V7.6L12 3Z" fill="currentColor" fill-opacity=".14"/><path d="m8.2 10.6 2.4 2.1-2.4 2.1m4.4 0h3"/>',
  scratch: '<rect x="3.4" y="3.4" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity=".22"/><rect x="13.4" y="3.4" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity=".08"/><rect x="13.4" y="13.4" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity=".22"/><rect x="3.4" y="13.4" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity=".08"/>',
  typing: '<rect x="3" y="4.5" width="18" height="15" rx="3.4" fill="currentColor" fill-opacity=".14"/><path d="M16 9.5v2.6a1.4 1.4 0 0 1-1.4 1.4H8.8m2.2-2.2L8.6 13.5 11 15.7"/>',
  trophy: '<path d="M6.8 4H17.2v5.4a5.2 5.2 0 0 1-10.4 0V4Z" fill="currentColor" fill-opacity=".18"/><path d="M6.8 6H4.6a2 2 0 0 0 0 4h2.4M17.2 6h2.2a2 2 0 0 1 0 4h-2.4"/><path d="M12 14.6v3.4M8 20.6h8l-.9-2.6H8.9L8 20.6Z"/>'
}
const emblem = key => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" shape-rendering="geometricPrecision" aria-hidden="true">${emblems[key] || emblems.phys}</svg>`
const worldDiorama = {
  phys: ['compass_3d.png', 'magnet_3d.png'],
  chem: ['alembic_3d.png', 'test_tube_3d.png'],
  math: ['triangular_ruler_3d.png', 'abacus_3d.png'],
  pcb: ['laptop_3d.png', 'keyboard_3d.png']
}
const getDiorama = world => worldDiorama[['phys', 'chem', 'math'].includes(world) ? world : 'pcb']
const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim()
const clean = s => String(s).replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27bf\ufe0f]/gu, '').trim()
const cleanChapter = s => {
  const name = clean(s).replace(/^chương\s+[ivx0-9]+\s*[:·–-]\s*/i, '').trim()
  if (!name) return ''
  return (name === name.toUpperCase() ? name[0] + name.slice(1).toLowerCase() : name)
    .replace(/\bpython\b/gi, 'Python')
    .replace(/\bscratch\b/gi, 'Scratch')
}
const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
const reducedMotion = () => document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches

function getSparkDeck(world, page) {
  if (world === 'chem') return {
    tag: 'Hóa học',
    items: [
      { eq: 'n = m / M', note: 'Lượng chất từ khối lượng', syms: [{ s: 'n', m: 'Lượng chất (mol)' }, { s: 'm', m: 'Khối lượng (g)' }, { s: 'M', m: 'Khối lượng mol (g/mol)' }] },
      { eq: 'c = n / V', note: 'Nồng độ mol của dung dịch', syms: [{ s: 'c', m: 'Nồng độ mol (mol/L)' }, { s: 'n', m: 'Số mol chất tan' }, { s: 'V', m: 'Thể tích dung dịch (L)' }] },
      { eq: 'E°pin = E°(+) − E°(−)', note: 'Suất điện động chuẩn của pin', syms: [{ s: 'E°(+)', m: 'Thế điện cực chuẩn cathode' }, { s: 'E°(−)', m: 'Thế điện cực chuẩn anode' }] }
    ]
  }
  if (world === 'typing') return {
    tag: 'Bàn phím',
    items: [
      { eq: 'ASDF · JKL;', note: 'Vị trí nghỉ ở hàng cơ sở', syms: [{ s: 'F', m: 'Đặt ngón trỏ trái lên gờ F' }, { s: 'J', m: 'Đặt ngón trỏ phải lên gờ J' }] },
      { eq: 'dd → đ · s → sắc', note: 'Quy tắc gõ dấu Telex nhanh', syms: [{ s: 'dd', m: 'Gõ hai phím d để tạo chữ đ' }, { s: 's', m: 'Thêm dấu sắc cho nguyên âm' }] }
    ]
  }
  if (world === 'math') return {
    tag: 'Công thức',
    items: [
      { eq: 'I(−b/2a ; −Δ/4a)', note: 'Đỉnh của parabol bậc hai', syms: [{ s: 'a, b', m: 'Hệ số của x², x trong ax² + bx + c' }, { s: 'Δ', m: 'Biệt thức Δ = b² − 4ac' }] },
      { eq: 'a² = b² + c² − 2bc·cos A', note: 'Định lý Côsin trong tam giác', syms: [{ s: 'a, b, c', m: 'Độ dài 3 cạnh tam giác' }, { s: 'A', m: 'Góc đối diện cạnh a' }] },
      { eq: 'u⃗ · v⃗ = x₁x₂ + y₁y₂', note: 'Tích vô hướng hai vectơ', syms: [{ s: 'x₁, y₁', m: 'Tọa độ vectơ u⃗' }, { s: 'x₂, y₂', m: 'Tọa độ vectơ v⃗' }] }
    ]
  }
  if (page === 'hoc_python_dsa') return {
    tag: 'Big O',
    items: [
      { eq: 'O(1) — n(n+1)/2', note: 'Tổng Gauss không cần vòng lặp', syms: [{ s: 'O(1)', m: 'Thời gian chạy cố định' }, { s: 'n', m: 'Số phần tử đầu vào' }] },
      { eq: 'O(log N) — bisect', note: 'Chia đôi mảng đã sắp xếp', syms: [{ s: 'log N', m: 'Số lần chia đôi tối đa' }, { s: 'bisect', m: 'Module tìm kiếm nhị phân' }] },
      { eq: 'O(V + E) — BFS', note: 'Đường đi ít cạnh nhất', syms: [{ s: 'V', m: 'Số đỉnh của đồ thị' }, { s: 'E', m: 'Số cạnh nối giữa các đỉnh' }] }
    ]
  }
  if (world === 'py') return {
    tag: 'Cú pháp',
    items: [
      { eq: 'for i in range(n):', note: 'Lặp từ 0 đến n − 1', syms: [{ s: 'i', m: 'Biến chạy tăng mỗi vòng' }, { s: 'n', m: 'Số lần lặp (dừng trước n)' }] },
      { eq: '[v*v for v in a]', note: 'Tạo danh sách nhanh một dòng', syms: [{ s: 'v', m: 'Từng phần tử của mảng a' }, { s: 'a', m: 'Danh sách đầu vào' }] },
      { eq: 'def f(x): return x', note: 'Định nghĩa hàm trả giá trị', syms: [{ s: 'f', m: 'Tên hàm để gọi lại' }, { s: 'return', m: 'Trả kết quả ra ngoài hàm' }] }
    ]
  }
  if (world === 'scratch') return {
    tag: 'Khối lệnh',
    items: [
      { eq: 'lặp lại 4 { đi 10, xoay 90° }', note: 'Vẽ nhanh hình vuông đều', syms: [{ s: '4', m: 'Số cạnh của hình vuông' }, { s: '90°', m: 'Góc quay ngoài mỗi đỉnh' }] },
      { eq: 'phát tin → khi nhận', note: 'Kết nối nhiều nhân vật', syms: [{ s: 'phát tin', m: 'Gửi tín hiệu đi toàn sân khấu' }, { s: 'khi nhận', m: 'Kích hoạt kịch bản tương ứng' }] }
    ]
  }
  if (page === 'hoc_vatly11_online') return {
    tag: 'Công thức',
    items: [
      { eq: 'T = 2π √(l / g)', note: 'Chu kì con lắc đơn', syms: [{ s: 'T', m: 'Chu kì dao động (s)' }, { s: 'l', m: 'Chiều dài dây treo (m)' }, { s: 'g', m: 'Gia tốc trọng trường (m/s²)' }] },
      { eq: 'v = λ · f', note: 'Tốc độ truyền sóng', syms: [{ s: 'v', m: 'Tốc độ truyền sóng (m/s)' }, { s: 'λ', m: 'Bước sóng (m)' }, { s: 'f', m: 'Tần số sóng (Hz)' }] }
    ]
  }
  if (page === 'hoc_vatly12_online') return {
    tag: 'Công thức',
    items: [
      { eq: 'p₁V₁ = p₂V₂', note: 'Định luật Boyle (đẳng nhiệt)', syms: [{ s: 'p', m: 'Áp suất khí (Pa)' }, { s: 'V', m: 'Thể tích khí (m³)' }] },
      { eq: 'Q = m · c · ΔT', note: 'Nhiệt lượng thu vào / tỏa ra', syms: [{ s: 'm', m: 'Khối lượng vật (kg)' }, { s: 'c', m: 'Nhiệt dung riêng' }, { s: 'ΔT', m: 'Độ biến thiên nhiệt độ (K)' }] }
    ]
  }
  return {
    tag: 'Công thức',
    items: [
      { eq: 'v = v₀ + a · t', note: 'Vận tốc biến đổi đều', syms: [{ s: 'v₀', m: 'Vận tốc ban đầu (m/s)' }, { s: 'a', m: 'Gia tốc chuyển động (m/s²)' }, { s: 't', m: 'Thời gian chuyển động (s)' }] },
      { eq: 'F = m · a', note: 'Định luật II Newton', syms: [{ s: 'F', m: 'Hợp lực tác dụng (N)' }, { s: 'm', m: 'Khối lượng vật (kg)' }, { s: 'a', m: 'Gia tốc của vật (m/s²)' }] },
      { eq: 'Wđ = ½ · m · v²', note: 'Động năng của vật', syms: [{ s: 'Wđ', m: 'Động năng (J)' }, { s: 'm', m: 'Khối lượng (kg)' }, { s: 'v', m: 'Tốc độ của vật (m/s)' }] }
    ]
  }
}

function curriculum(root, { data, page, resumeId }, start) {
  const trialCourse = page === 'hoc_gophim' ? 'typing' : page.slice(4).replace(/_online$/, '')
  const rail = root.querySelector('.wb-rail')
  const drawer = root.querySelector('dialog')
  const trigger = root.querySelector('.wb-jump')
  const chapters = rail.querySelector('.wb-chapters')
  const search = rail.querySelector('input')
  const filter = rail.querySelector('select')
  trigger.addEventListener('change', () => {
    if (trigger.value !== 'catalogue') return
    drawer.showModal()
    search.focus()
    search.select()
  })
  drawer.onclick = e => { if (e.target === drawer) drawer.close() }
  root.querySelector('.wb-close').onclick = () => drawer.close()
  root.addEventListener('click', e => {
    const button = e.target.closest('[data-lesson]')
    if (!button) return
    if (drawer.open) drawer.close()
    start(Number(button.dataset.lesson) || resumeId())
  })

  const groups = data.CHAPTERS.map((chapter, index) => {
    const group = document.createElement('details')
    const heading = document.createElement('summary')
    const displayName = cleanChapter(chapter.title) || 'Chương ' + (index + 1)
    heading.innerHTML = `<small></small><span></span>${icon('down')}`
    heading.firstChild.textContent = String(index + 1).padStart(2, '0')
    heading.querySelector('span').textContent = displayName
    group.append(heading)
    chapters.append(group)
    const rows = chapter.lesson_ids.map(id => {
      const meta = data.LESSON_META[id]
      const number = lessonNumber(meta, id)
      const row = document.createElement('button')
      row.className = 'wb-row'
      row.dataset.lesson = id
      row.innerHTML = '<small></small><span></span><b></b>'
      row.firstChild.textContent = number
      row.querySelector('span').textContent = clean(meta.title)
      group.append(row)
      return { id, row, keywords: normalize(`${meta.title} ${number} bài ${Number(meta.number) || id}`) }
    })
    return { group, rows }
  })

  let savedOpen, current
  function refresh() {
    const resume = resumeId()
    const viewed = new Set(window.TSGuestTrial?.getViewed?.() || [])
    const query = normalize(search.value).replace(/^bai\s*0*(\d+)$/, 'bai $1')
    const numberQuery = /^bai (\d+)$/.exec(query)
    const filtering = query || filter.value !== 'all'
    if (filtering && !savedOpen) savedOpen = groups.map(({ group }) => group.open)
    let count = 0
    groups.forEach(({ group, rows }, index) => {
      let matches = 0
      for (const { id, row, keywords } of rows) {
        const progress = data.getLessonProgress(id)
        const done = !!Number(progress?.is_completed)
        const locked = data.isUnlocked?.(id) === false && !data.preview
        const status = done ? 'done' : locked ? 'locked' : 'open'
        const matchesQuery = numberQuery
          ? Number(data.LESSON_META[id].number || id) === Number(numberQuery[1])
          : keywords.includes(query)
        row.hidden = !matchesQuery || (filter.value !== 'all' && filter.value !== status)
        if (!row.hidden) matches++
        const active = id === resume && !done
        row.setAttribute('aria-current', String(active))
        const pill = row.lastElementChild
        const started = viewed.has(trialCourse + ':' + id) || Number(progress?.steps_done_count) > 0 ||
          Object.values(progress?.steps || {}).some(v => v === true)
        if (locked && !done) pill.innerHTML = icon('lock') + '<span class="wb-sr">Đang khóa</span>'
        else if (done) pill.textContent = 'Đã học'
        else if (started) pill.textContent = 'Đang học'
        else pill.textContent = data.preview && !data.isUnlocked(id) ? 'Xem trước' : 'Miễn phí'
        pill.dataset.state = status
      }
      group.hidden = !matches
      count += matches
      if (filtering) group.open = !!matches
      else if (savedOpen) group.open = savedOpen[index]
      else if (current !== resume) group.open = rows.some(({ id }) => id === resume)
    })
    if (!filtering) savedOpen = null
    const meta = data.LESSON_META[resume]
    const next = root.querySelector('.wb-next span')
    next.textContent = (meta.number_label || 'Bài ' + (meta.number || resume)) + ' · ' + clean(meta.title)
    next.title = next.textContent
    current = resume
    rail.querySelector('.wb-empty').hidden = !!count
    filter.parentElement.classList.toggle('is-filtered', filter.value !== 'all')
  }
  search.oninput = e => { if (!e.isComposing) refresh() }
  search.oncompositionend = filter.onchange = refresh
  rail.querySelector('.wb-empty button').onclick = () => {
    search.value = ''
    filter.value = 'all'
    refresh()
    search.focus()
  }
  refresh()
  return refresh
}

function choices(root, question, labels, onPick) {
  const panel = document.createElement('div')
  panel.innerHTML = '<div class="wb-question"></div><div class="wb-options"></div>'
  panel.firstChild.textContent = question
  const options = panel.lastChild
  labels.forEach((label, i) => {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => {
      for (const item of options.children) {
        item.disabled = true
        item.setAttribute('aria-pressed', String(item === button))
      }
      onPick(i)
    }
    options.append(button)
  })
  root.append(panel)
  return panel
}

const symbols = {
  motion: { d: 'Độ dịch chuyển có dấu, tính bằng mét (m).', s: 'Tổng quãng đường đi được, tính bằng mét (m).' },
  pendulum: { T: 'Thời gian một dao động toàn phần, tính bằng giây (s).', l: 'Chiều dài dây (m).', g: 'Gia tốc trọng trường, lấy 9,81 m/s².' },
  boyle: { P: 'Áp suất tuyệt đối. 1 kPa = 1 000 Pa.', V: 'Thể tích khí. 1 L = 0,001 m³.' },
  cell: { 'E°': 'Thế điện cực chuẩn, tính bằng vôn (V).', 'e⁻': 'Electron đi qua mạch ngoài từ anode sang cathode.' },
  ph: { pH: 'Đại lượng không có đơn vị, cho biết mức độ axit của dung dịch.', BTB: 'Bromothymol blue, chất chỉ thị đổi màu theo pH.' },
  oxidation: { 'e⁻': 'Electron mang một điện tích âm cơ bản.', Z: 'Số hiệu nguyên tử bằng số proton trong hạt nhân.' },
  parabola: { h: 'Hoành độ đỉnh, dịch sang phải nếu h dương.', k: 'Tung độ đỉnh, dịch lên trên nếu k dương.', 'Δ': 'Biệt thức b² − 4ac của phương trình ax² + bx + c = 0.' }
}

function addSymbols(feedback, concept) {
  if (!symbols[concept]) return
  const notes = document.createElement('div')
  notes.className = 'wb-symbols'
  const explanation = document.createElement('span')
  for (const [symbol, meaning] of Object.entries(symbols[concept])) {
    const button = document.createElement('button')
    button.textContent = symbol
    button.setAttribute('aria-pressed', 'false')
    button.onclick = () => {
      for (const item of notes.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === button))
      explanation.textContent = meaning
    }
    notes.append(button)
  }
  notes.append(explanation)
  feedback.append(notes)
}

function practice(root, course, concept, title, render, record, missed) {
  const retryId = missed?.conceptId
  const lab = root.querySelector('.wb-lab')
  const feedback = root.querySelector('.wb-feedback')
  const problemKey = id => 'ts:problem:' + course + ':' + id
  let controller, variant, previous

  function launch(fresh, mode, retry, problem) {
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller
    variant = mode
    lab.replaceChildren()
    feedback.hidden = true
    let result, saved = retry && missed?.problem
    if (retry && !saved) {
      try { saved = JSON.parse(localStorage.getItem(problemKey(retry))) } catch {}
    }
    // Replay the generator inputs, including teacher-selected samples and sliders.
    const rolls = []
    if (saved) {
      const inputs = {
        motion: [saved.a, saved.b], pendulum: [saved.from / 10, saved.to / 10],
        boyle: [saved.from, saved.to], parabola: [saved.x, saved.y, saved.factor ?? 0],
        python: [saved.start, saved.step, saved.index], dsa: [saved.start, saved.step, saved.index],
        scratch: [saved.size / 10, saved.loops], typing: [saved.index]
      }
      rolls.push(...(inputs[concept] || []))
      if (chemistry[concept] && Number.isInteger(saved.index)) {
        problem = { index: saved.index }
        fresh = !!saved.concentration
        if (fresh) rolls.push(saved.concentration)
      }
    }
    let factor, concentration
    render({
      root: lab, fresh, variant, previous: retry ? undefined : previous, signal, problem,
      rand(min, max) {
        const roll = rolls.shift()
        const value = Number.isInteger(roll) && roll >= min && roll <= max ? roll : rand(min, max)
        if (concept === 'parabola' && min === 0) factor = value
        if (concept === 'ph' && min === 1 && max === 3) concentration = value
        return value
      },
      switchVariant: next => launch(true, next),
      restart: selection => launch(false, mode, undefined, selection),
      choices: (...args) => choices(lab, ...args),
      remember(value) { previous = value },
      predict(correct, conceptId = concept, label = title) {
        if (signal.aborted) return
        result = correct
        const snapshot = { ...previous, factor, concentration }
        try {
          const key = problemKey(conceptId)
          if (!correct) localStorage.setItem(key, JSON.stringify(snapshot))
          else if (localStorage.getItem(key) === JSON.stringify(snapshot)) localStorage.removeItem(key)
        } catch {}
        record(correct, conceptId, label, { problem: snapshot })
      },
      explain(text) {
        if (signal.aborted) return
        feedback.hidden = false
        feedback.dataset.correct = String(result)
        feedback.firstChild.textContent = result ? 'Chính xác! ' : 'Cùng xem lại. '
        feedback.querySelector('span').textContent = text
        feedback.querySelector('.wb-symbols')?.remove()
        addSymbols(feedback, concept)
      }
    })
  }
  const freshButton = root.querySelector('.wb-fresh')
  if (freshButton) freshButton.onclick = () => launch(true, variant)
  launch(!!retryId, retryId === concept ? undefined : retryId, retryId)
  return () => controller?.abort()
}

// Local Monday, shared across subjects. Never assign undated lifetime totals to this week.
function weeklyGoal(root) {
  const gauge = root.querySelector('.wb-week')
  let key, count = 0
  function update(increment = 0) {
    const monday = new Date()
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7)
    const next = 'ts:weekly:' + [monday.getFullYear(), monday.getMonth() + 1, monday.getDate()]
      .map(n => String(n).padStart(2, '0')).join('-')
    if (key !== next) {
      key = next
      count = 0
    }
    try {
      const raw = localStorage.getItem(key)
      if (raw === null && !count) {
        // Before weekly tracking, each dated study day proves at least one step.
        const streak = JSON.parse(localStorage.getItem('ts:streak'))
        const days = 1 + (Date.parse(streak?.last) - Date.parse(key.slice(-10))) / 86400000
        if (Number.isInteger(days) && days > 0 && days <= 7) count = Math.min(days, getStudyStreak())
      } else if (Number.isSafeInteger(Number(raw)) && Number(raw) >= 0) {
        count = Math.max(count, Number(raw))
      }
    } catch {}
    if (increment) {
      count += increment
      try { localStorage.setItem(key, String(count)) } catch {}
      recordStudyActivity()
    }
    root.querySelector('.dp-streak b').textContent = String(getStudyStreak())
    const percent = Math.min(100, count * 20)
    gauge.querySelector('.wb-arc').style.strokeDashoffset = 100 - percent
    gauge.querySelector('.wb-gauge strong').textContent = percent + '%'
    gauge.querySelector('.wb-tally').textContent = count + ' / 5 bước tuần này'
    gauge.querySelector('.wb-shield').hidden = count < 3
  }
  window.addEventListener('storage', e => { if (e.key === key) update() })
  window.addEventListener('focus', () => update())
  return update
}

// Native grading is synchronous. A tentative choice in the lesson theater
// has no .ok until the student confirms it.
function watchQuickChecks(record) {
  const graded = new WeakSet()
  document.addEventListener('click', event => {
    const button = event.target.closest('.tsqc-o')
    const question = button?.closest('.tsqc-q')
    if (!question || graded.has(question)) return
    const correct = question.querySelector('.tsqc-o.ok')
    if (!correct) return
    graded.add(question)
    const prompt = question.querySelector('.tsqc-t').textContent.replace(/^\d+\.\s*/, '')
    const buttons = [...question.querySelectorAll('.tsqc-o')]
    const options = buttons.map(item => item.querySelector('span').textContent)
    const answer = buttons.indexOf(correct)
    record(button === correct, 'quick:' + prompt, prompt, { options, answer })
  })
}

export function mountSubjectWorkbench(context) {
  const { home, page, data } = context
  const world = document.documentElement.dataset.world || 'phys'
  const chem = data.grade && chemistryLab(data.grade)
  const [concept, title, lesson] = data.grade ? [chem, chemistry[chem]] : courses[page]
  const course = page + (data.grade ? '-' + data.grade : '')
  const exam = world === 'phys' ? '/teenschools-preview/luyenvatly.html' : world === 'math' ? '/teenschools-preview/luyentoan.html'
    : data.grade ? '/teenschools-preview/luyen_thi.html?subject=3&grade=' + data.grade : '/teenschools-preview/luyen_thi.html'
  const [dioramaMain, dioramaSub] = getDiorama(world)
  const root = document.createElement('div')
  root.id = 'tsWorkbench'
  root.dataset.lab = concept
  root.innerHTML = `
    <div class="ea-bar">
      <button type="button" class="ea-back" hidden>${icon('back')} Quay lại hành trình</button>
      <div class="ea-modes" role="group" aria-label="Chế độ học" hidden>
        <i class="ea-indicator" aria-hidden="true"></i>
        <button data-mode="map">${icon('map')} Hành trình</button>
        <button data-mode="lab">${icon('flask')} Thực hành 5s</button>
        <button data-mode="blitz">${icon('bolt')} Đấu nhanh 45s</button>
      </div>
      <div class="ea-tools">
        <div class="ea-progress"><div class="ea-meter"><i style="width:0%"></i></div><span class="ea-count" aria-live="polite"></span></div>
        <select class="wb-jump" aria-label="Chọn chương">
          <option value="" disabled selected>Chọn chương</option>
          <option value="catalogue">Mục lục và bộ lọc</option>
        </select>
      </div>
    </div>
    <dialog id="wbDrawer" aria-label="Tìm bài">
    <aside class="wb-rail" aria-label="Mục lục bài học">
      <div class="wb-heading">${icon('book')} Mục lục bài học<button class="wb-close" aria-label="Đóng">${icon('close')}</button></div>
      ${data.grade ? `<div class="wb-grades">${[10,11,12].map(g => `<a href="/teenschools-preview/hoc_hoahoc_online.html?grade=${g}" aria-current="${data.grade === g ? 'page' : 'false'}">Hóa ${g}</a>`).join('')}</div>` : ''}
      <div class="wb-find">
        <label>${icon('search')}<input type="search" autofocus placeholder="Tìm tên bài hoặc Bài 9" aria-label="Tìm bài"></label>
        <label title="Lọc tiến độ">${icon('filter')}<select aria-label="Lọc tiến độ">
          <option value="all">Tất cả</option><option value="open">Đang mở</option>
          <option value="done">Đã học</option><option value="locked">Đang khóa</option>
        </select></label>
      </div>
      <div class="wb-chapters"></div>
      <div class="wb-empty" hidden>Không tìm thấy bài phù hợp.<button>Xóa bộ lọc</button></div>
    </aside></dialog>
    <div class="cm-layout dp-stage">
      <aside class="dp-left" aria-label="Thông tin khóa học">
        <div class="ea-diorama" aria-hidden="true">
          <div class="ea-diorama-glow"></div>
          <img class="ea-diorama-main" src="/teenschools-preview/assets/academy/fluent-3d/${dioramaMain}" alt="" width="120" height="120" loading="eager">
          <img class="ea-diorama-sub" src="/teenschools-preview/assets/academy/fluent-3d/${dioramaSub}" alt="" width="68" height="68" loading="eager">
        </div>
        <div class="dp-status">
          <small class="dp-course-tag"></small>
          <h1 class="dp-course-title"></h1>
          <div class="dp-streak"><img src="/teenschools-preview/assets/academy/fluent-3d/fire_3d.png" alt="" width="20" height="20"><b>0</b><span>ngày liên tiếp</span></div>
          <button type="button" class="wb-primary dp-resume-btn" data-lesson="">Học tiếp ${icon('next')}</button>
        </div>
      </aside>
      <section class="dp-main" aria-label="Hành trình bài học"></section>
      <aside class="dp-right" aria-label="Công cụ nhanh">
        <div class="dp-spark">
          <div class="dp-spark-head"><small></small><button type="button" class="dp-spark-next" aria-label="Đổi công thức" title="Đổi công thức">${icon('shuffle')}</button></div>
          <div class="dp-spark-eq"></div>
          <p class="dp-spark-note"></p>
          <div class="dp-spark-syms"></div>
          <div class="dp-spark-hint" hidden></div>
        </div>
        <section class="wb-week" aria-label="Mục tiêu tuần">
          <div class="wb-gauge" aria-hidden="true">
            <svg viewBox="0 0 100 100" fill="none" stroke-width="8" stroke-linecap="round">
              <circle cx="50" cy="50" r="39"/>
              <circle class="wb-arc" cx="50" cy="50" r="39" pathLength="100" transform="rotate(-90 50 50)"/>
            </svg>
            <strong></strong>
          </div>
          <div><strong>Mục tiêu tuần</strong><div class="wb-tally" role="status"></div>
            <span class="wb-shield" hidden>${icon('shield')} 1 khiên giữ chuỗi</span>
          </div>
        </section>
      </aside>
    </div>
    <section class="wb-sheet bz-game" hidden></section>
    <div class="wb-stage" hidden>
      <div class="wb-sheet">
        <div class="wb-head">
          <span class="wb-emblem">${emblem(world)}</span>
          <div><div class="wb-subject"></div><h1>${title}</h1></div>
          <button class="wb-fresh">${icon('shuffle')} Câu tương tự</button>
        </div>
        <div class="wb-lab" tabindex="-1" aria-label="${title}" role="group">Đang mở bài thực hành…</div>
        <div class="wb-feedback" role="status" hidden><strong></strong><span></span></div>
      </div>
      <div class="wb-next"><span>Học tiếp</span><button data-lesson="">Vào bài học</button><a href="${exam}">Luyện đề ${icon('next')}</a></div>
    </div>
    <div class="wb-replay"><div><strong>Ôn lại câu từng sai</strong><span></span></div><button aria-haspopup="dialog">Ôn lại</button></div>
    <dialog class="wb-review" aria-labelledby="wbReviewTitle">
      <div class="wb-heading"><strong id="wbReviewTitle"></strong><button class="wb-close" aria-label="Đóng">${icon('close')}</button></div>
      <div class="wb-review-body"></div>
    </dialog>`
  root.querySelector('.wb-subject').textContent = [data.courseTitle, lesson].filter(Boolean).join(' · ')
  root.querySelector('.dp-course-title').textContent = clean(data.courseTitle)
  root.querySelector('.dp-course-tag').textContent = data.grade ? `Hóa học ${data.grade}` : 'Lộ trình học'

  for (const panel of home.children) {
    if (panel.querySelector('#homeModulesContainer, #ovRingPct, #ovSearchInput, [id^="chuong-"]') ||
       (data.grade && panel.matches('section') && panel.querySelector('h1'))) {
      panel.classList.add('wb-native-catalogue')
    }
  }
  home.prepend(root)
  const module = world === 'phys' ? 'physics' : data.grade ? 'chemistry' : world === 'math' ? 'math' : 'computing'
  const get = selector => root.querySelector(selector)
  const replay = get('.wb-replay')
  const key = 'ts:mistakes:' + course
  const map = get('.cm-layout')
  const stage = get('.wb-stage')
  const game = get('.bz-game')
  const weekly = weeklyGoal(root)
  const review = get('.wb-review')
  const body = get('.wb-review-body')
  let mistakes = [], mode, stop, generation = 0, stopReview, reviewToken = 0
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) mistakes = saved.filter(item => typeof item?.conceptId === 'string')
  } catch {}

  function pending() {
    return mistakes.filter(({ conceptId: id, options, answer }) =>
      id === concept || (concept === 'python' && ['range', 'sum', 'index'].includes(id)) ||
      /^blitz:[0-5]$/.test(id) || (id.startsWith('quick:') && Array.isArray(options) && typeof options[answer] === 'string'))
  }
  function retention() {
    const count = pending().length
    replay.querySelector('span').textContent = count ? count + ' câu cần ôn' : 'Chưa có câu sai'
  }

  function record(correct, conceptId, label, details = {}) {
    if (correct) weekly(1)
    // Different numbers in the same lab are independent questions.
    mistakes = mistakes.filter(item => item.conceptId !== conceptId ||
      (item.problem && JSON.stringify(item.problem) !== JSON.stringify(details.problem)))
    if (!correct) mistakes.push({ conceptId, label, ts: Date.now(), ...details })
    try { localStorage.setItem(key, JSON.stringify(mistakes)) } catch {}
    retention()
  }
  watchQuickChecks(record)

  // The timed game reports misses directly and marks a successful pick in its live status.
  game.addEventListener('click', e => {
    if (!e.target.closest('.bz-keys button') || game.querySelector('.bz-note')?.dataset.state !== 'right') return
    const question = game.querySelector('h2').textContent
    const missed = mistakes.find(item => item.conceptId.startsWith('blitz:') && item.label === question)
    if (missed) record(true, missed.conceptId, question)
    else weekly(1)
  })

  function finishReview() {
    stopReview?.()
    stopReview = null
    reviewToken++
  }
  review.onclose = () => { if (!review.open) finishReview() }
  // The arena deliberately ignores keyboard shortcuts while a dialog is open.
  review.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || !/^[1-4]$/.test(event.key)) return
    const button = body.querySelector('.bz-keys')?.children[Number(event.key) - 1]
    if (button && !button.disabled) button.click()
  })
  review.querySelector('.wb-close').onclick = () => review.close()
  review.onclick = event => { if (event.target === review) review.close() }
  replay.querySelector('button').onclick = () => {
    review.showModal()
    showReview()
  }
  function advanceReview() {
    if (pending().length) showReview()
    else review.close()
  }
  async function showReview() {
    finishReview()
    const token = reviewToken
    const missed = pending().at(-1)
    const id = missed?.conceptId || 'blitz:' + rand(0, 5)
    get('#wbReviewTitle').textContent = missed ? 'Ôn lại câu từng sai' : 'Luyện thử · Kho Đấu nhanh'
    review.scrollTop = 0
    review.querySelector('.wb-close').focus({ preventScroll: true })
    body.classList.toggle('bz-game', id.startsWith('blitz:'))
    if (id.startsWith('blitz:')) {
      stopReview = mountBlitz(body, { course, concept, retry: id, record, replayDone: advanceReview })
      body.querySelector('.bz-replay-tag').remove()
      return
    }
    body.innerHTML = `
      <div class="wb-lab"></div>
      <div class="wb-feedback" role="status" hidden><strong></strong><span></span></div>
      <button class="wb-primary wb-continue" hidden></button>`
    const next = body.querySelector('.wb-continue')
    const onAnswer = (correct, ...args) => {
      record(correct, ...args)
      next.hidden = false
      next.textContent = correct ? (pending().length ? 'Câu tiếp' : 'Hoàn tất') : 'Thử lại'
      next.onclick = correct ? advanceReview : showReview
      if (!id.startsWith('quick:')) next.textContent = (correct ? 'Đúng · ' : '') + next.textContent
    }
    if (id.startsWith('quick:')) {
      const { label, options, answer } = missed
      choices(body.querySelector('.wb-lab'), label, options, index => {
        const correct = index === answer
        onAnswer(correct, id, label, { options, answer })
        const feedback = body.querySelector('.wb-feedback')
        feedback.hidden = false
        feedback.textContent = correct ? 'Chính xác!' : 'Chưa đúng. Đáp án là ' + options[answer]
      })
      return
    }
    body.querySelector('.wb-lab').textContent = 'Đang mở bài thực hành…'
    try {
      const { labs } = await import(`./workbench-${module}.js`)
      if (token !== reviewToken || !review.open) return
      stopReview = practice(body, course, concept, title, labs[concept], onAnswer, missed)
    } catch {
      body.textContent = 'Chưa mở được bài thực hành. '
      body.append(next)
      next.hidden = false
      next.textContent = 'Thử lại'
      next.onclick = showReview
    }
  }

  let started
  function progressCount(id) {
    const progress = data.getLessonProgress(id)
    return Math.max(Number(progress?.is_completed) || 0, Number(progress?.steps_done_count) || 0,
      Object.values(progress?.steps || {}).filter(value => value === true).length)
  }
  function start(id, step) {
    if (mode === 'blitz') switchMode('map')
    started = { id, count: progressCount(id) }
    context.start(id, step)
  }

  // Interactive Formula / Syntax Spark card
  const sparkDeck = getSparkDeck(world, page)
  let sparkIdx = 0
  const renderSpark = () => {
    const item = sparkDeck.items[sparkIdx % sparkDeck.items.length]
    get('.dp-spark-head small').textContent = sparkDeck.tag
    get('.dp-spark-eq').textContent = item.eq
    get('.dp-spark-note').textContent = item.note
    const symsEl = get('.dp-spark-syms')
    const hintEl = get('.dp-spark-hint')
    symsEl.replaceChildren()
    hintEl.hidden = true
    hintEl.textContent = ''
    item.syms.forEach(({ s, m }) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = s
      btn.setAttribute('aria-pressed', 'false')
      btn.onclick = () => {
        for (const el of symsEl.querySelectorAll('button')) el.setAttribute('aria-pressed', String(el === btn))
        hintEl.textContent = `${s}: ${m}`
        hintEl.hidden = false
      }
      symsEl.append(btn)
    })
  }
  get('.dp-spark-next').onclick = () => {
    sparkIdx = (sparkIdx + 1) % sparkDeck.items.length
    renderSpark()
  }
  renderSpark()

  get('.wb-jump').addEventListener('change', () => {
    if (mode !== 'map') switchMode('map')
  })
  const refreshSearch = curriculum(root, context, start)
  const drawPath = duolingoPath(root, { data, world, start, onLab: () => switchMode('lab'), onBoss: () => switchMode('blitz') })

  const modes = get('.ea-modes')
  const backBtn = get('.ea-back')
  const indicator = get('.ea-indicator')
  const tabs = [...modes.querySelectorAll('button')]
  backBtn.onclick = () => switchMode('map')
  function alignIndicator() {
    const selected = tabs.find(button => button.dataset.mode === mode)
    if (!selected?.offsetWidth) return
    indicator.style.width = selected.offsetWidth + 'px'
    indicator.style.transform = `translateX(${selected.offsetLeft}px)`
  }
  const tabResize = new ResizeObserver(alignIndicator)
  tabs.forEach(button => tabResize.observe(button))
  tabResize.observe(modes)

  function refresh() {
    refreshSearch()
    const resume = context.resumeId()
    get('.dp-resume-btn').dataset.lesson = resume
    const earned = started ? Math.max(0, progressCount(started.id) - started.count) : 0
    if (started) started.count += earned
    weekly(earned)
    if (mode === 'map') drawPath(resume)
  }

  async function switchMode(next) {
    stop?.()
    stop = null
    const token = ++generation
    const bar = get('.ea-bar')
    const bounds = bar.getBoundingClientRect()
    const offscreen = bounds.bottom <= 72 || bounds.top >= innerHeight
    mode = next
    const onMap = mode === 'map'
    root.dataset.mode = mode
    modes.hidden = onMap
    backBtn.hidden = onMap
    map.hidden = !onMap
    game.hidden = mode !== 'blitz'
    stage.hidden = mode !== 'lab'
    replay.hidden = !game.hidden
    if (game.hidden) (map.hidden ? stage : get('.dp-right')).append(replay)
    for (const button of tabs) button.setAttribute('aria-pressed', String(mode === button.dataset.mode))
    if (!onMap) {
      alignIndicator()
      requestAnimationFrame(alignIndicator)
    }
    retention()
    refresh()
    if (token > 1 && offscreen) {
      bar.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'nearest' })
    }
    if (!game.hidden) {
      stop = mountBlitz(game, { course, concept, record, learn: () => start(context.resumeId()) })
    } else if (!stage.hidden) {
      try {
        const [{ labs }] = await Promise.all([import(`./workbench-${module}.js`), context.stylesReady])
        if (token === generation) stop = practice(stage, course, concept, title, labs[concept], record)
      } catch (error) {
        if (token !== generation) return
        console.error(error)
        const lab = stage.querySelector('.wb-lab')
        lab.innerHTML = 'Chưa mở được bài thực hành.<button>Thử lại</button>'
        lab.lastChild.onclick = () => switchMode('lab')
      }
    }
  }

  for (const button of tabs) {
    button.onclick = () => {
      if (mode !== button.dataset.mode) switchMode(button.dataset.mode)
    }
  }
  switchMode('map')
  requestAnimationFrame(() => {
    window.dispatchEvent(new CustomEvent('ts:workbench-ready'))
  })
  return { root, refresh }
}

const lessonNumber = (meta, id) => clean(meta.number_label || 'Bài ' + (meta.number || id))

function drawTrail(track) {
  const svg = track.firstElementChild
  const rect = track.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  // Read stationary centres before writing. Pressing a key never bends the trail.
  const points = [...track.querySelectorAll('.dp-stone-wrap')].map(wrap => {
    const box = wrap.getBoundingClientRect()
    return { x: box.left - rect.left + box.width / 2, y: box.top - rect.top + box.height / 2, done: wrap.classList.contains('is-done') }
  })
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const mid = (a.y + b.y) / 2
    let path = svg.children[i - 1]
    if (!path) {
      path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.classList.add('dp-seg')
      svg.append(path)
    }
    path.setAttribute('d', `M${a.x} ${a.y} C${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`)
    path.classList.toggle('is-done', a.done)
  }
}

function duolingoPath(root, { data, world, start, onLab, onBoss }) {
  const main = root.querySelector('.dp-main')
  const jump = root.querySelector('.wb-jump')
  const glyphs = courseGlyphs(data, world)
  const resize = new ResizeObserver(entries => {
    for (const { target } of entries) {
      if (target.closest('.dp-unit.is-open')) drawTrail(target)
    }
  })
  let activeRow, initialized = false

  function setPop(row, open) {
    if (open && activeRow && row !== activeRow) setPop(activeRow, false)
    row.classList.toggle('has-pop', open)
    row.querySelector('.dp-fold').inert = !open
    for (const button of row.querySelectorAll('.dp-anchor button')) button.setAttribute('aria-expanded', String(open))
    activeRow = open ? row : null
  }
  function closePop() {
    if (activeRow) setPop(activeRow, false)
  }
  root.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !activeRow || root.querySelector('dialog[open]')) return
    activeRow.querySelector('.dp-stone').focus({ preventScroll: true })
    closePop()
  })
  document.addEventListener('click', e => {
    if (activeRow && !activeRow.contains(e.target)) closePop()
  })

  function addRow(track, glyph, small, title, onClick, kind = '') {
    const offset = Math.sin((track.childElementCount - 1) * 0.94)
    const row = document.createElement('div')
    row.className = 'dp-row'
    row.style.setProperty('--bend', offset.toFixed(4))
    row.innerHTML = `
      <div class="dp-anchor">
        <div class="dp-stone-wrap ${kind}">
          <button type="button" class="dp-stone ${kind}">${glyph}</button>
        </div>
        <button type="button" class="dp-label ${offset <= 0 ? 'is-right' : 'is-left'}">
          <small></small><strong></strong>
        </button>
      </div>`
    const stone = row.querySelector('.dp-stone')
    const label = row.querySelector('.dp-label')
    stone.setAttribute('aria-label', small + ': ' + title)
    label.firstElementChild.textContent = small
    label.lastElementChild.textContent = title
    stone.onclick = label.onclick = onClick
    track.append(row)
    return { row, stone, label }
  }

  function addLesson(track, id) {
    const meta = data.LESSON_META[id] || {}
    const number = lessonNumber(meta, id)
    const raw = clean(meta.title || number)
    const title = raw.replace(/^Bài\s*\d+\s*[:·–—-]?\s*/i, '') || raw
    const { row, stone, label } = addRow(track, glyphs.get(id), number, title, () => setPop(row, activeRow !== row))
    stone.dataset.stoneLid = label.dataset.labelLid = id
    const wrap = stone.parentElement
    wrap.insertAdjacentHTML('beforeend', `
      <span class="dp-callout" aria-hidden="true">BẮT ĐẦU</span>
      ${world === 'phys' ? '<span class="dp-orbit" aria-hidden="true"></span>' : ''}
      <span class="dp-badge is-win" aria-hidden="true">${icon('tick')}</span>
      <span class="dp-badge is-lock" aria-hidden="true">${icon('lock')}</span>
      ${/thực hành|thí nghiệm|\blab\b/i.test(number + ' ' + title) ? '<span class="dp-lab-pill">Lab</span>' : ''}`)
    row.insertAdjacentHTML('beforeend', `
      <div class="dp-fold" inert><div class="dp-clip">
        <div class="dp-pop" role="group">
          <h4></h4><p class="dp-pop-meta"></p><div class="dp-pop-steps"></div>
          <button type="button" class="wb-primary dp-pop-cta"><span></span>${icon('next')}</button>
        </div>
      </div></div>`)
    const pop = row.querySelector('.dp-pop')
    pop.id = 'wb-lesson-' + id
    pop.querySelector('h4').textContent = number + ': ' + title
    pop.setAttribute('aria-label', number + ': ' + title)
    for (const button of [stone, label]) {
      button.setAttribute('aria-controls', pop.id)
      button.setAttribute('aria-expanded', 'false')
    }
    const enter = step => { closePop(); start(id, step) }
    pop.querySelector('.dp-pop-cta').onclick = () => enter()
    const chips = pop.querySelector('.dp-pop-steps')
    const steps = data.getStepsForLesson?.(id) || []
    if (steps.length > 1) for (const step of steps) {
      const chip = document.createElement('button')
      chip.type = 'button'
      chip.className = 'dp-step-chip'
      chip.dataset.openStep = step.key
      chip.textContent = clean(step.label)
      chip.onclick = () => enter(chip.dataset.openStep)
      chips.append(chip)
    }

    let state
    return resume => {
      const done = !!Number(data.getLessonProgress(id)?.is_completed)
      const locked = !data.preview && data.isUnlocked?.(id) === false && !done
      const next = done ? 'is-done' : locked ? 'is-locked' : id === resume ? 'is-active' : 'is-open'
      if (state !== next) {
        state = next
        wrap.className = 'dp-stone-wrap ' + state
        stone.className = 'dp-stone ' + state
        label.classList.toggle('is-locked', locked)
        pop.querySelector('.dp-pop-meta').textContent = done ? 'Đã hoàn thành' : locked ? 'Cần hoàn thành bài trước' : 'Sẵn sàng học'
        chips.hidden = locked || !chips.childElementCount
        pop.querySelector('.dp-pop-cta span').textContent = done ? 'Ôn lại bài' : locked ? 'Xem điều kiện' : 'Vào học'
      }
      return Number(done)
    }
  }

  const chapters = data.CHAPTERS.map((chapter, index) => {
    const name = 'Chương ' + (index + 1)
    const ids = chapter.lesson_ids || []
    const title = cleanChapter(chapter.title) || name
    jump.add(new Option(name + ' · ' + title, index))
    const unit = document.createElement('div')
    unit.className = 'dp-unit'
    unit.innerHTML = `
      <button type="button" class="dp-unit-head" aria-controls="wb-unit-${index}" aria-expanded="false">
        <span class="dp-unit-emblem">${getChapterEmblem(chapter, index, world)}</span>
        <span class="dp-unit-text"><small>${name}</small><strong></strong></span>
        <span class="dp-unit-meta"></span>${icon('down')}
      </button>
      <div class="dp-expand" id="wb-unit-${index}" inert><div class="dp-clip">
        <div class="dp-track"><svg class="dp-trail" aria-hidden="true"></svg></div>
      </div></div>`
    const head = unit.firstElementChild
    const track = unit.querySelector('.dp-track')
    const meta = unit.querySelector('.dp-unit-meta')
    head.querySelector('strong').textContent = title
    const lessons = ids.map((id, i) => {
      const update = addLesson(track, id)
      if (ids.length >= 4 && i + 1 === Math.floor(ids.length / 2)) {
        addRow(track, `<img src="/teenschools-preview/assets/academy/fluent-3d/${getDiorama(world)[0]}" alt="" width="40" height="40">`,
          'Thực hành 5s', 'Chạm chơi mô phỏng', onLab, 'is-lab-stop').label.classList.add('is-milestone')
      }
      return update
    })
    addRow(track, '<img src="/teenschools-preview/assets/academy/fluent-3d/trophy_3d.png" alt="" width="42" height="42">',
      'Thử thách chương ' + (index + 1), 'Đấu nhanh 45s', onBoss, 'is-boss').label.classList.add('is-boss-label')

    function setOpen(open) {
      closePop()
      unit.classList.toggle('is-open', open)
      head.setAttribute('aria-expanded', String(open))
      unit.lastElementChild.inert = !open
      if (open) requestAnimationFrame(() => drawTrail(track))
    }
    head.onclick = () => setOpen(!unit.classList.contains('is-open'))
    resize.observe(track)
    main.append(unit)
    return { head, setOpen, update(resume) {
      const done = lessons.reduce((sum, update) => sum + update(resume), 0)
      const text = done + ' / ' + ids.length
      if (meta.textContent !== text) meta.textContent = text
      return done
    } }
  })

  jump.onchange = () => {
    if (jump.value === '') return
    const chapter = chapters[Number(jump.value)]
    jump.value = ''
    if (!chapter) return
    chapter.setOpen(true)
    chapter.head.focus({ preventScroll: true })
    chapter.head.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' })
  }
  const total = data.CHAPTERS.reduce((n, chapter) => n + chapter.lesson_ids.length, 0)
  return resume => {
    if (!initialized) {
      const index = data.CHAPTERS.findIndex(ch => ch.lesson_ids.includes(resume))
      chapters[Math.max(index, 0)]?.setOpen(true)
      initialized = true
    }
    const done = chapters.reduce((sum, chapter) => sum + chapter.update(resume), 0)
    root.querySelector('.ea-count').textContent = `${done} / ${total} bài`
    root.querySelector('.ea-meter i').style.width = 100 * done / Math.max(1, total) + '%'
    requestAnimationFrame(() => main.querySelectorAll('.dp-unit.is-open .dp-track').forEach(drawTrail))
  }
}
