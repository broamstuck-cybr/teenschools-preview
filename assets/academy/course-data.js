// The mirror has three kinds of catalogues. Keep native lesson launchers,
// grading and permissions authoritative, including after progress reloads.
export function readCourse() {
  const page = document.documentElement.dataset.tsPage
  if (page === 'hoc_hoahoc_online') return chemistry()
  if (window.__tsCourseData) return window.__tsCourseData
  if (page === 'hoc_python_dsa') {
    const groups = new Map()
    for (const id of DSA_LESSON_IDS) {
      const title = DSA_CATALOG[id].category
      if (!groups.has(title)) groups.set(title, { title, index: groups.size + 1, lesson_ids: [] })
      groups.get(title).lesson_ids.push(id)
    }
    return {
      courseTitle: 'Python DSA', CHAPTERS: [...groups.values()], LESSON_META: DSA_CATALOG,
      get resumeId() { return getRecommendedLessonAndStep().id },
      getStepsForLesson: () => STEP_META,
      getLessonProgress: id => ({ is_completed: progressData.lessons[id]?.is_passed, steps: progressData.lessons[id]?.steps_done }),
      isUnlocked: id => IS_TEACHER || INIT_TRIAL_IDS.includes(id) || !progressData.lessons[id] || progressData.lessons[id].unlocked
    }
  }
  const titles = { hoc_gophim: 'Gõ phím', hoc_python: 'Python cơ bản', hoc_scratch: 'Scratch 3.0' }
  if (!titles[page]) return
  const typing = page === 'hoc_gophim'
  const status = typing ? getLessonStatus : getLessonProgressInfo
  const steps = typing
    ? [{ key: 'guide', label: 'Hướng dẫn' }, { key: 'practice', label: 'Luyện gõ' }, { key: 'gradebook', label: 'Bảng điểm' }]
    : ['Lý thuyết', 'Ví dụ', 'Thực hành', 'Kiểm tra', 'Bài tập'].map((label, i) => ({ key: i + 1, label }))
  return {
    courseTitle: titles[page], CHAPTERS: typing ? CHAPTERS : CHAPTERS_META,
    LESSON_META: page === 'hoc_scratch' ? LESSONS_DATA : ALL_LESSONS,
    get resumeId() { return recommendedLessonId },
    getStepsForLesson: () => steps,
    getLessonProgress(id) {
      const info = status(id)
      return { is_completed: info.isDone || info.isPassed }
    },
    isUnlocked: id => (typing && id === 1) || status(id).isUnlocked,
    firstStep: id => typing ? 'guide' : getRecommendedStepForLesson(id),
    openLesson: (id, step) => openLearnerLesson(id, typing ? step : Number(step))
  }
}

const formulaNotes = {
  10: [
    ['Na|Nguyên tử natri', 'e⁻|Electron do natri nhường'],
    ['P|Phốt pho', 'O|Oxi'],
    ['H|Hiđro', '···|Liên kết hiđro giữa hai phân tử nước'],
    ['Cu|Đồng kim loại', 'NO|Khí nitơ monoxit'],
    ['CH₄|Khí metan', 'ΔᵣH°|Biến thiên enthalpy chuẩn của phản ứng (J)'],
    ['MnO₂|Mangan đioxit', 'Cl₂|Khí clo']
  ],
  11: [
    ['N₂|Khí nitơ', 'NH₃|Amoniac'],
    ['Cu|Đồng kim loại', 'SO₂|Khí lưu huỳnh đioxit'],
    ['–COOH|Nhóm cacboxyl', '–OH|Nhóm hiđroxyl'],
    ['Br₂|Brom', 'C=C|Liên kết đôi giữa hai nguyên tử cacbon'],
    ['C₂H₅OH|Etanol', 'H₂SO₄|Axit sunfuric đặc, chất xúc tác']
  ],
  12: [
    ['NaOH|Natri hiđroxit', 'C₂H₅OH|Etanol tạo ra khi thủy phân este'],
    ['C₆H₁₂O₆|Glucose', 'CO₂|Khí cacbon đioxit thoát ra'],
    ['n|Số mắt xích trong mạch polime', 'H₂O|Nước tách ra khi trùng ngưng'],
    ['Zn|Kẽm, điện cực âm', 'E°|Suất điện động chuẩn của pin (V)'],
    ['Al|Nhôm, chất khử', 'Fe|Sắt tạo thành sau phản ứng']
  ]
}

// Chemistry ships as chapter outlines. Reuse the original equation node so
// MathJax keeps its glyph references even when a topic is opened repeatedly.
function chemistry() {
  const main = document.querySelector('main')
  const sections = [...main.querySelectorAll('[id^="chuong-"]')]
  if (!sections.length) return
  const grade = Number(main.querySelector('h1').textContent.match(/1[012]/)?.[0] || 12)
  const lessons = {}
  let n = 0
  const chapters = sections.map((section, index) => {
    const title = section.querySelector('h3').textContent.trim()
    const lesson_ids = [...section.querySelectorAll('li span:last-child')].map(topic => {
      const copy = topic.cloneNode(true)
      copy.querySelectorAll('mjx-container').forEach(el => el.remove())
      const label = copy.textContent.replace(/\$[^$]+\$/g, '').trim()
      lessons[++n] = { title: label, topic, index, number_label: 'Mục ' + n }
      return n
    })
    return { title, index: index + 1, lesson_ids, equation: section.lastElementChild.lastElementChild }
  })
  const key = 'ts:chem-topics:' + grade
  let done = new Set()
  try { done = new Set(JSON.parse(localStorage.getItem(key) || '[]')) } catch {}
  main.id = 'viewCourseHome'
  const learner = document.createElement('section')
  learner.id = 'viewLearner'
  learner.className = 'hidden'
  learner.innerHTML = '<aside id="learnerSidebar" aria-label="Chủ đề"></aside><section id="learnerCanvas"><div id="learnerStepBody"></div></section>'
  main.after(learner)
  const rail = learner.querySelector('aside')
  const body = learner.querySelector('#learnerStepBody')
  window.showCourseHome = () => {
    learner.classList.add('hidden')
    main.classList.remove('hidden')
    window.scrollTo(0, 0)
  }
  function openTopic(id) {
    const item = lessons[id]
    const ch = chapters[item.index]
    const article = document.createElement('article')
    article.className = 'chem-reading'
    article.innerHTML = '<small></small><h2></h2><p>Phương trình tiêu biểu của chương</p><div class="chem-equation"></div><div class="ts-sym-row"></div><p aria-live="polite"></p>'
    article.querySelector('small').textContent = ch.title
    article.querySelector('h2').append(item.topic)
    article.querySelector('.chem-equation').append(ch.equation)
    const notes = article.querySelector('.ts-sym-row')
    for (const pair of formulaNotes[grade][item.index]) {
      const [symbol, meaning] = pair.split('|')
      const button = document.createElement('button')
      button.className = 'ts-sym-chip'
      button.textContent = symbol
      button.onclick = () => {
        for (const b of notes.children) b.setAttribute('aria-pressed', String(b === button))
        article.lastElementChild.textContent = meaning
      }
      notes.append(button)
    }
    notes.firstChild.click()
    const finish = document.createElement('div')
    finish.dataset.zenDone = ''
    finish.innerHTML = '<button class="ts-zen-btn is-primary">Đã xem</button>'
    finish.firstChild.onclick = () => {
      done.add(id)
      try { localStorage.setItem(key, JSON.stringify([...done])) } catch {}
      if (lessons[id + 1]) openTopic(id + 1)
      else window.showCourseHome()
    }
    rail.querySelectorAll('button').forEach(b => b.classList.toggle('is-active', Number(b.value) === id))
    body.replaceChildren(article, finish)
    main.classList.add('hidden')
    learner.classList.remove('hidden')
    window.scrollTo(0, 0)
  }
  for (const [id, topic] of Object.entries(lessons)) {
    const button = document.createElement('button')
    button.className = 'cs-rail-item'
    button.value = id
    button.textContent = id + '. ' + topic.title
    button.onclick = () => openTopic(Number(id))
    rail.append(button)
  }
  window.openLesson = openTopic
  return {
    courseTitle: 'Hóa học ' + grade, grade, CHAPTERS: chapters, LESSON_META: lessons,
    get resumeId() { return chapters.flatMap(ch => ch.lesson_ids).find(id => !done.has(id)) || 1 },
    getLessonProgress: id => ({ is_completed: done.has(id) })
  }
}
