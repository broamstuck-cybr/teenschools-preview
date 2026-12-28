// The mirror rebuilds the timeline whenever a level, grade or target changes.
function milestones(list) {
  const labels = ['Nền tảng', 'Phân dạng', 'Luyện đề', 'Bứt phá']
  const rail = document.createElement('nav')
  rail.className = 'rm-expedition'
  rail.setAttribute('aria-label', 'Chọn chặng')
  list.before(rail)
  function select(index) {
    Array.from(rail.children).forEach((station, i) => {
      station.setAttribute('aria-current', i === index ? 'step' : 'false')
    })
  }
  const decorate = () => {
    const stages = list.querySelectorAll(':scope > .relative')
    rail.replaceChildren()
    rail.hidden = !stages.length
    stages.forEach((row, index) => {
      const body = row.querySelector('.rm-glass')
      const title = body?.querySelector('h3')
      if (!title || row.querySelector('details')) return

      const details = document.createElement('details')
      details.className = 'rm-stage'
      details.open = index === 0
      details.id = list.id + '-stage-' + (index + 1)
      const summary = document.createElement('summary')
      const station = document.createElement('button')
      station.type = 'button'
      station.setAttribute('aria-controls', details.id)
      station.innerHTML = '<b>C' + (index + 1) + '</b><span>' + labels[index] + '</span>'
      station.onclick = () => {
        details.open = true
        select(index)
        summary.focus({ preventScroll: true })
        details.scrollIntoView({ block: 'start' })
      }
      details.ontoggle = () => {
        station.setAttribute('aria-expanded', String(details.open))
        if (details.open) select(index)
        else if (station.getAttribute('aria-current') === 'step') {
          select(Array.from(stages).findIndex(item => item.querySelector('details[open]')))
        }
      }
      rail.append(station)
      body.querySelectorAll('a.group').forEach((link, i) => {
        link.parentElement.classList.add('rm-stops')
        const status = link.lastElementChild
        status.className = 'rm-status'
        status.dataset.free = String(status.textContent === 'Miễn phí')
        const number = document.createElement('b')
        number.className = 'rm-number'
        number.textContent = String(i + 1).padStart(2, '0')
        link.prepend(number)
      })
      const heading = title.parentElement
      const actions = heading.nextElementSibling
      const description = heading.querySelector('p')
      if (description) body.firstElementChild.prepend(description)
      summary.append(heading)
      actions?.classList.add('rm-links')
      body.replaceWith(details)
      details.append(summary, body)
    })

    select(0)
    const pane = list.closest('section')
    const text = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT)
    while (text.nextNode()) {
      const node = text.currentNode
      const clean = node.data.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
      if (clean !== node.data) node.data = clean
    }
    const icon = pane.querySelector('[id$="SummaryCard"] span.w-12')
    if (icon) {
      const title = pane.querySelector('[id$="SummaryCard"] :is(h2,h3)').textContent
      const subject = /toán/i.test(title) ? 'math_prism' :
        /python|scratch|tin học/i.test(title) ? 'code_cube' : 'phys_atom'
      const image = new Image()
      image.className = 'ts-rm-3d-badge'
      image.alt = ''
      image.src = '/teenschools-preview/assets/academy/3d-icons/' + subject + '_3d.svg'
      icon.replaceWith(image)
    }
    pane.querySelectorAll('[id$="SummaryCard"] a,.rm-links a').forEach(link => {
      if (link.textContent.includes('chi tiết khóa học')) link.textContent = 'Chi tiết'
      if (link.textContent.includes('Đăng ký nhận đề')) link.textContent = 'Nhận đề'
      if (link.textContent.includes('Vào học thử miễn phí')) link.textContent = 'Học thử'
    })
  }
  decorate()
  new MutationObserver(decorate).observe(list, { childList: true })
}

function assessment(form) {
  const bar = form.previousElementSibling
  const steps = bar.querySelectorAll(':scope > .grid > div')
  if (steps.length === 3) {
    bar.classList.add('ed-steps')
    bar.setAttribute('role', 'list')
    const labels = [form.id === 'edufitSchoolForm' ? 'Chọn trường' : 'Nguyện vọng', 'RIASEC', 'Dự phóng']
    steps.forEach((step, i) => {
      step.setAttribute('role', 'listitem')
      const text = step.querySelector('.truncate')
      text.title = text.textContent
      text.textContent = labels[i]
    })
    const survey = form.querySelector('#step2Section, div.border-t:has(.riasec-tab-panel)')
    if (survey) {
      const track = () => {
        const active = survey.getBoundingClientRect().top < innerHeight / 2 ? 1 : 0
        steps.forEach((step, i) => {
          if (i === active) step.setAttribute('aria-current', 'step')
          else step.removeAttribute('aria-current')
        })
      }
      track()
      new IntersectionObserver(track, { rootMargin: '0px 0px -50% 0px' }).observe(survey)
    }
  }

  // Keyboard activation goes through the same handlers as pointer activation.
  form.querySelectorAll('.question-card,.university-card').forEach(card => {
    card.tabIndex = 0
    card.setAttribute('role', 'button')
    card.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      if (!event.repeat) card.click()
    })
  })
  reflectSelection(form.querySelectorAll('.question-card,.university-card,.quick-pill,[onclick^="switchRiasecTab"],#fieldChecklist button'))
}

// The school scripts own the selection, including programmatic grade changes.
function reflectSelection(controls) {
  const sync = control => control.setAttribute('aria-pressed', String(control.matches(
    '.is-active,.is-active-amber,.school-card-selected,.question-card-selected,.tab-btn-active,.pill-active,.field-chip-selected'
  )))
  const states = new MutationObserver(records => records.forEach(({target}) => sync(target)))
  controls.forEach(control => {
    sync(control)
    states.observe(control, { attributes: true, attributeFilter: ['class'] })
  })
}

export function enhanceDiagnostic(page) {
  if (page === 'roadmap') {
    reflectSelection(document.querySelectorAll('.rm-tab-btn,.rm-pill,.rm-pill-gold'))
    document.querySelectorAll('[id$="TimelineContainer"]').forEach(milestones)
  } else {
    document.querySelectorAll('#edufitSchoolForm,#edufitAssessmentForm').forEach(assessment)
  }
}
