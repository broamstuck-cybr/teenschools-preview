import { icon } from './icons.js'

function account(card, page) {
  const main = card.closest('main')
  main.classList.add('account-stage')
  const intro = document.createElement('div')
  intro.className = 'account-intro'
  const title = document.querySelector('h1.ts-sr-h1') || document.createElement('h1')
  title.className = ''
  title.removeAttribute('style')
  title.textContent = page === 'python' ? 'Python Studio' : page === 'scratch' ? 'Scratch Studio' : 'Tài khoản TeenSchools'
  const image = document.createElement('img')
  image.alt = ''
  image.src = page === 'login' ? '/teenschools-preview/assets/academy/student_class.jpg' : '/teenschools-preview/assets/academy/3d-icons/code_cube_3d.svg'
  intro.append(title, image)
  const support = card.querySelector('p a[href^="tel:"]')?.closest('div')
  if (support && !support.closest('form, #pane-register, #pane-login')) intro.append(support)
  card.before(intro)

  for (const label of card.querySelectorAll('label:not([for])')) {
    const field = label.parentElement.querySelector('input, select') || label.parentElement.nextElementSibling?.querySelector('input')
    if (field?.name) {
      field.id ||= 'account-' + field.name
      label.htmlFor = field.id
    }
  }
  for (const button of card.querySelectorAll('[onclick^="togglePassword"]')) {
    button.setAttribute('aria-label', 'Hiện hoặc ẩn mật khẩu')
  }
  card.querySelector('#pane-login button[type=submit] span').textContent = 'Đăng nhập'
  card.querySelector('#pane-register button[type=submit] span').textContent = 'Đăng ký'
}

function portrait(photo) {
  const section = photo.closest('section')
  section.className = 'school-story'
  const story = section.querySelector('h1').parentElement
  const caption = section.querySelector('h3 + p')
  const frame = caption.parentElement
  caption.append(document.createElement('br'), photo.nextElementSibling.textContent.trim())
  const contacts = caption.nextElementSibling
  const [role, availability] = frame.firstElementChild.children
  photo.title = role.textContent.trim()
  contacts.setAttribute('aria-label', availability.textContent.trim())
  contacts.setAttribute('role', 'group')
  frame.className = 'school-portrait'
  photo.className = ''
  contacts.className = 'school-contacts'
  caption.className = 'portrait-caption'
  frame.replaceChildren(photo, caption, contacts)
  story.className = 'school-bio'
  const actions = story.lastElementChild
  actions.className = 'school-actions'
  for (const link of actions.querySelectorAll('a')) link.title = link.textContent.trim()
  actions.firstElementChild.textContent = 'Tư vấn ngành'
  actions.lastElementChild.textContent = 'Ôn thi THPT'
  story.querySelector('blockquote').className = 'school-quote'
  section.replaceChildren(frame, story)
}

function editor() {
  document.querySelector('header:has(#moreBtn)').classList.add('editor-strip')
  // Restore controls whose old glyphs are stripped by the shared theme.
  for (const [selector, name, label] of [
    ['button[onclick^="close"]:not([class*="px-"])', 'close', 'Đóng'],
    ['#aiChatboxWindow button[onclick^="toggleAi"]', 'close', 'Đóng'],
    ['#btnAiSend', 'arrow', 'Gửi'],
    ['button[onclick^="resetAiChat"]', 'back', 'Làm mới']
  ]) {
    for (const button of document.querySelectorAll(selector)) {
      if (button.textContent.trim() || button.querySelector('svg')) continue
      button.innerHTML = icon(name)
      button.setAttribute('aria-label', label)
    }
  }
}

export function enhanceProfile(page) {
  const card = document.getElementById('authCardContainer')
  if (card) account(card, page)
  else if (page === 'founder') portrait(document.querySelector('section img[src*="founder.png"]'))
  else if (page === 'dangkyltdh') {
    const main = document.querySelector('main')
    main.classList.add('enrolment')
    main.firstElementChild.append(main.querySelector('aside'))
    main.querySelector('#submitBtn span:last-child').textContent = 'Gửi đăng ký'
  } else if (page === 'scratch' && document.getElementById('scratchFrame')) editor()
}
