// Keep the shell entry point and native permission/progress adapters stable.
import { readCourse } from './course-data.js'
import { mountSubjectWorkbench } from './subject-workbench.js'

export function mountDuoCoursePath() {
  const page = document.documentElement.dataset.tsPage
  if (!page?.startsWith('hoc_') || document.getElementById('tsWorkbench')) return
  const data = readCourse()
  if (!data?.CHAPTERS?.length) return
  window.__tsCourseData = data
  const home = document.querySelector('#viewCourseHome, #viewOverview')
  if (!home) return

  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.href = new URL('./subject-workbench.css', import.meta.url)
  const stylesReady = new Promise(resolve => {
    css.onload = css.onerror = resolve
  })
  document.head.append(css)

  const ids = data.CHAPTERS.flatMap(ch => ch.lesson_ids)
  function resumeId() {
    const id = Number(data.resumeId)
    if (data.LESSON_META[id] && (!data.isUnlocked || data.isUnlocked(id) || data.preview)) return id
    return ids.find(id => data.isUnlocked?.(id)) || ids[0]
  }
  function firstStep(id) {
    if (data.firstStep) return data.firstStep(id)
    const steps = data.getStepsForLesson?.(id) || []
    const progress = data.getLessonProgress(id)?.steps || {}
    return steps.find(step => !progress[step.key])?.key || steps[0]?.key || 'theory'
  }
  function start(id, step) {
    const open = data.openLesson || window.openLesson
    open(id, step ?? firstStep(id))
  }
  const { root, refresh } = mountSubjectWorkbench({ page, home, data, resumeId, start, stylesReady })
  const update = new MutationObserver(() => {
    if (!home.classList.contains('hidden')) refresh()
  })
  update.observe(home, { attributes: true, attributeFilter: ['class'] })
  const progress = document.querySelector('#homeModulesContainer, #ovRingPct')
  if (progress) update.observe(progress, { childList: true })

  // Python restores its own deep links once native progress arrives.
  const params = new URLSearchParams(location.search)
  const requested = Number(params.get('bai'))
  if (data.LESSON_META[requested] && !data.grade && page !== 'hoc_python') {
    let interacted = false
    root.addEventListener('click', () => { interacted = true }, { once: true, capture: true })
    const restore = () => {
      if (interacted || home.classList.contains('hidden')) return
      if (!data.preview && !data.isUnlocked(requested)) return
      const step = data.getStepsForLesson(requested).find(item => String(item.key) === params.get('step'))
      start(requested, step?.key)
    }
    if (document.readyState === 'complete') restore()
    else window.addEventListener('load', restore, { once: true })
  }
}
