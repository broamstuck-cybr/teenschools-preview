// Universal artisan dropdown upgrading native <select> elements across TeenSchools subpages.
// Keeps the real <select> in the DOM (visually hidden) so forms, cascading filters, and legacy
// onchange handlers continue working identically.

const CHEVRON_SVG = `<svg class="ts-cselect-chev" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>`
const CHECK_SVG = `<svg class="ts-cselect-check" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-6.5"/></svg>`

let openInstance = null
let mounted = false
let scanQueued = false
const instances = new WeakMap()

function shouldSkip(sel) {
  if (!sel || sel.tagName !== 'SELECT') return true
  if (sel.dataset.nativeSelect !== undefined) return true
  if (sel.multiple || Number(sel.size) > 1) return true
  if (sel.classList.contains('ts-cselect-native')) return true
  if (sel.closest('.wb-find label, .ts-cselect')) return true
  if (sel.closest('[hidden]') && sel.id !== 'seasonPrefSelect') return true
  const cs = getComputedStyle(sel)
  if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return true
  return false
}

function getSelectedLabel(sel) {
  const opt = sel.selectedOptions?.[0] || sel.options?.[sel.selectedIndex] || sel.options?.[0]
  return (opt?.textContent || '').trim()
}

function closeOpen(restoreFocus = false) {
  if (!openInstance) return
  const inst = openInstance
  openInstance = null
  inst.wrap.classList.remove('is-open', 'is-up')
  inst.btn.setAttribute('aria-expanded', 'false')
  inst.menu.hidden = true
  if (restoreFocus) inst.btn.focus({ preventScroll: true })
}

function positionMenu(inst) {
  const rect = inst.btn.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom - 14
  const spaceAbove = rect.top - 14
  const wantUp = spaceBelow < 220 && spaceAbove > spaceBelow
  inst.wrap.classList.toggle('is-up', wantUp)
  const maxH = Math.max(140, Math.min(280, wantUp ? spaceAbove : spaceBelow))
  inst.menu.style.maxHeight = `${maxH}px`
}

function buildOptions(inst) {
  const { sel, menu, btnLabel, btn } = inst
  const curLabel = getSelectedLabel(sel)
  btnLabel.textContent = curLabel || 'Chọn...'
  btn.disabled = !!sel.disabled
  inst.wrap.classList.toggle('is-disabled', !!sel.disabled)

  const frag = document.createDocumentFragment()
  let optIdx = 0

  const appendOption = (opt, parent) => {
    const item = document.createElement('div')
    item.className = 'ts-cselect-opt'
    item.setAttribute('role', 'option')
    item.tabIndex = opt.disabled ? -1 : -1
    item.dataset.value = opt.value
    item.dataset.idx = String(optIdx++)
    const selected = opt.selected || opt.value === sel.value
    item.setAttribute('aria-selected', String(selected))
    if (opt.disabled) {
      item.setAttribute('aria-disabled', 'true')
      item.classList.add('is-disabled')
    }
    if (selected) item.classList.add('is-selected')

    const textSpan = document.createElement('span')
    textSpan.className = 'ts-cselect-opt-lbl'
    textSpan.textContent = (opt.textContent || '').trim()
    item.append(textSpan)

    if (selected) {
      const checkWrap = document.createElement('span')
      checkWrap.innerHTML = CHECK_SVG
      item.append(checkWrap.firstChild)
    }

    item.addEventListener('click', e => {
      e.preventDefault()
      e.stopPropagation()
      if (opt.disabled) return
      selectValue(inst, opt.value)
    })
    parent.append(item)
  }

  for (const child of sel.children) {
    if (child.tagName === 'OPTGROUP') {
      const grp = document.createElement('div')
      grp.className = 'ts-cselect-grp'
      grp.setAttribute('role', 'group')
      if (child.label) {
        const title = document.createElement('div')
        title.className = 'ts-cselect-grp-lbl'
        title.textContent = child.label
        grp.append(title)
      }
      for (const opt of child.children) {
        if (opt.tagName === 'OPTION') appendOption(opt, grp)
      }
      frag.append(grp)
    } else if (child.tagName === 'OPTION') {
      appendOption(child, frag)
    }
  }

  menu.replaceChildren(frag)
}

function selectValue(inst, val) {
  const { sel } = inst
  const prev = sel.value
  sel.value = val
  if (prev !== val || sel.classList.contains('wb-jump')) {
    sel.dispatchEvent(new Event('input', { bubbles: true }))
    sel.dispatchEvent(new Event('change', { bubbles: true }))
  }
  buildOptions(inst)
  closeOpen(true)
}

function openMenu(inst) {
  if (inst.sel.disabled) return
  if (openInstance && openInstance !== inst) closeOpen(false)
  buildOptions(inst)
  inst.menu.hidden = false
  positionMenu(inst)
  inst.wrap.classList.add('is-open')
  inst.btn.setAttribute('aria-expanded', 'true')
  openInstance = inst
  requestAnimationFrame(() => {
    const active = inst.menu.querySelector('.ts-cselect-opt.is-selected')
    active?.scrollIntoView({ block: 'nearest' })
  })
}

function upgradeSelect(sel) {
  if (instances.has(sel) || shouldSkip(sel)) return

  const wrap = document.createElement('div')
  wrap.className = 'ts-cselect'
  if (sel.classList.contains('wb-jump')) wrap.classList.add('is-compact', 'is-wb-jump')
  if (sel.classList.contains('pref-select')) wrap.classList.add('is-pref')
  if (sel.classList.contains('wb-field')) wrap.classList.add('is-compact')

  // Mirror full-width intent cleanly
  const cs = getComputedStyle(sel)
  if (sel.classList.contains('w-full') || sel.parentElement?.classList.contains('filter-group')) {
    wrap.classList.add('is-full')
  }
  if (cs.minWidth && parseFloat(cs.minWidth) > 0 && !wrap.classList.contains('is-full')) {
    wrap.style.minWidth = cs.minWidth
  }

  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'ts-cselect-btn'
  btn.setAttribute('aria-haspopup', 'listbox')
  btn.setAttribute('aria-expanded', 'false')
  if (sel.getAttribute('aria-label')) btn.setAttribute('aria-label', sel.getAttribute('aria-label'))
  else if (sel.id) {
    const lbl = document.querySelector(`label[for="${CSS.escape(sel.id)}"]`)
    if (lbl) btn.setAttribute('aria-label', lbl.textContent.replace(/\*/g, '').trim())
  }

  const btnLabel = document.createElement('span')
  btnLabel.className = 'ts-cselect-lbl'
  const chevWrap = document.createElement('span')
  chevWrap.className = 'ts-cselect-chev-wrap'
  chevWrap.innerHTML = CHEVRON_SVG
  btn.append(btnLabel, chevWrap.firstChild)

  const menu = document.createElement('div')
  menu.className = 'ts-cselect-menu'
  menu.setAttribute('role', 'listbox')
  menu.hidden = true

  sel.parentNode.insertBefore(wrap, sel)
  sel.classList.add('ts-cselect-native')
  sel.setAttribute('tabindex', '-1')
  sel.setAttribute('aria-hidden', 'true')
  wrap.append(sel, btn, menu)

  const inst = { sel, wrap, btn, btnLabel, menu }
  instances.set(sel, inst)
  buildOptions(inst)

  btn.addEventListener('click', e => {
    e.preventDefault()
    e.stopPropagation()
    if (openInstance === inst) closeOpen(false)
    else openMenu(inst)
  })

  btn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      if (openInstance !== inst) {
        e.preventDefault()
        openMenu(inst)
        const first = menu.querySelector('.ts-cselect-opt:not(.is-disabled)')
        first?.focus({ preventScroll: true })
      }
    } else if (e.key === 'Escape' && openInstance === inst) {
      e.preventDefault()
      closeOpen(true)
    }
  })

  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('.ts-cselect-opt:not(.is-disabled)')]
    if (!items.length) return
    const cur = items.indexOf(document.activeElement)
    if (e.key === 'Enter' || e.key === ' ') {
      const active = document.activeElement
      if (active?.classList.contains('ts-cselect-opt') && active.getAttribute('aria-disabled') !== 'true') {
        e.preventDefault()
        selectValue(inst, active.dataset.value ?? '')
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(cur + 1) % items.length].focus({ preventScroll: true })
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(cur - 1 + items.length) % items.length].focus({ preventScroll: true })
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0].focus({ preventScroll: true })
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1].focus({ preventScroll: true })
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      closeOpen(true)
    } else if (e.key === 'Tab') {
      closeOpen(false)
    }
  })

  // Keep synced when external code updates options, disabled state, or value
  sel.addEventListener('change', () => {
    btnLabel.textContent = getSelectedLabel(sel) || 'Chọn...'
    if (openInstance === inst) buildOptions(inst)
  })

  const obs = new MutationObserver(() => {
    buildOptions(inst)
  })
  obs.observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] })
}

export function scanCustomSelects(scope = document) {
  scope.querySelectorAll('select').forEach(upgradeSelect)
}

export function mountCustomSelects() {
  scanCustomSelects(document)
  if (mounted) return
  mounted = true

  document.addEventListener('click', e => {
    if (openInstance && !openInstance.wrap.contains(e.target)) closeOpen(false)
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openInstance) {
      e.stopPropagation()
      closeOpen(true)
    }
  }, true)
  window.addEventListener('resize', () => {
    if (openInstance) positionMenu(openInstance)
  }, { passive: true })
  window.addEventListener('scroll', e => {
    if (openInstance && !openInstance.menu.contains(e.target)) closeOpen(false)
  }, { passive: true, capture: true })

  new MutationObserver(() => {
    if (scanQueued) return
    scanQueued = true
    requestAnimationFrame(() => {
      scanQueued = false
      scanCustomSelects(document)
    })
  }).observe(document.body, { childList: true, subtree: true })

  // Also refresh when season or dialog changes programmatically
  window.addEventListener('ts:season-change', () => {
    requestAnimationFrame(() => {
      const sel = document.getElementById('seasonPrefSelect')
      const inst = sel && instances.get(sel)
      if (inst) buildOptions(inst)
    })
  })
}
