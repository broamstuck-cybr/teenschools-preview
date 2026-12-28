// 4 Randomized MotionSites.ai 3D Bookshelf Designs
// Modes:
//   0: Folio Ngang (folio-books-hero.md) — wide horizontal row with spring-wave cursor lift
//   1: Kệ Gáy Vasari (vasari-vhs-hero.md) — spine-out shelf, active volume slides out & turns 90°
//   2: Vòng Cung Archive (vhs-archive.md) — concave curved bowl arc, active volume faces viewer
//   3: Xếp Nghiêng Opaque (card-stack.md) — leaning gallery row, active volume glides forward
import * as THREE from '/teenschools-preview/vendor/three-0.169.0/build/three.module.min.js'
import { BOOKS, paintCover, paintSpine } from './book-covers.js'

const MODES = [
  { id: 'folio', label: 'Folio Ngang' },
  { id: 'vasari', label: 'Kệ Gáy Vasari' },
  { id: 'archive', label: 'Vòng Cung Archive' },
  { id: 'opaque', label: 'Xếp Nghiêng Opaque' }
]

const MODE_KEY = 'ts:lastShelfMode'

function pickInitialMode() {
  const qp = new URLSearchParams(location.search).get('shelf')
  if (qp !== null && /^[0-3]$/.test(qp)) return Number(qp)
  let prev = -1
  try {
    const raw = sessionStorage.getItem(MODE_KEY)
    if (raw !== null && /^[0-3]$/.test(raw)) prev = Number(raw)
  } catch { /* ignore storage restrictions */ }
  const pool = [0, 1, 2, 3].filter(i => i !== prev)
  const chosen = pool[Math.floor(Math.random() * pool.length)]
  try { sessionStorage.setItem(MODE_KEY, String(chosen)) } catch { /* ignore */ }
  return chosen
}

function makePaperTexture(horizontal) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#efe7d6'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 256; i += 2) {
    const a = 0.06 + ((i * 17) % 13) / 110
    ctx.fillStyle = `rgba(110, 82, 52, ${a.toFixed(3)})`
    if (horizontal) ctx.fillRect(0, i, 256, 1)
    else ctx.fillRect(i, 0, 1, 256)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function damp(curr, target, lambda, dt) {
  return curr + (target - curr) * (1 - Math.exp(-lambda * dt))
}

function initFolioBooks() {
  const stage = document.getElementById('folioBooksStage')
  const canvas = document.getElementById('folioBooksCanvas')
  if (!stage || !canvas) return

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    stage.classList.remove('is-loading')
    stage.classList.add('is-fallback')
    return
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.1, 60)

  // Clean museum gallery lighting for crisp matte print covers & spines
  const key = new THREE.DirectionalLight('#fff8ee', 2.0)
  key.position.set(-2.5, 5.5, 9)
  scene.add(key)

  const rim = new THREE.DirectionalLight('#b9e9ff', 0.95)
  rim.position.set(6, 3.5, -2.5)
  scene.add(rim)

  const fill = new THREE.DirectionalLight('#ffe4f0', 0.65)
  fill.position.set(-5.5, 1.5, 5)
  scene.add(fill)

  scene.add(new THREE.HemisphereLight('#f8f6ff', '#1b142c', 1.12))

  // Slightly thicker editorial hardcover proportions (1.0 x 1.5 x 0.24) so spines are crisp & readable
  const geo = new THREE.BoxGeometry(1, 1.5, 0.24)
  const foreMat = new THREE.MeshStandardMaterial({ map: makePaperTexture(true), roughness: 0.92 })
  const endMat = new THREE.MeshStandardMaterial({ map: makePaperTexture(false), roughness: 0.92 })
  const maxAniso = renderer.capabilities.getMaxAnisotropy()

  const entries = BOOKS.map((book, i) => {
    const coverCanvas = document.createElement('canvas')
    coverCanvas.width = 512
    coverCanvas.height = 768
    paintCover(coverCanvas, book)
    const coverTex = new THREE.CanvasTexture(coverCanvas)
    coverTex.colorSpace = THREE.SRGBColorSpace
    coverTex.anisotropy = Math.min(8, maxAniso)

    const spineCanvas = document.createElement('canvas')
    spineCanvas.width = 160
    spineCanvas.height = 768
    paintSpine(spineCanvas, book)
    const spineTex = new THREE.CanvasTexture(spineCanvas)
    spineTex.colorSpace = THREE.SRGBColorSpace
    spineTex.anisotropy = Math.min(8, maxAniso)

    const spineMat = new THREE.MeshPhysicalMaterial({ map: spineTex, roughness: 0.52, clearcoat: 0.18 })
    const backMat = new THREE.MeshPhysicalMaterial({ color: book.spine, roughness: 0.68 })
    const coverMat = new THREE.MeshPhysicalMaterial({
      map: coverTex,
      roughness: 0.46,
      clearcoat: 0.22,
      clearcoatRoughness: 0.4
    })

    // Face order: +x fore-edge, -x spine, +y top paper, -y bottom paper, +z cover, -z back
    const mesh = new THREE.Mesh(geo, [foreMat, spineMat, endMat, endMat, coverMat, backMat])
    mesh.userData = { index: i, book }

    const group = new THREE.Group()
    group.position.set(0, -3, 0)
    group.add(mesh)
    scene.add(group)

    return {
      book, group, mesh,
      coverCanvas, coverTex, spineCanvas, spineTex,
      gx: 0, gy: -3, gz: 0, rx: 0, ry: 0, sc: 1,
      my: 0, mvy: 0, mz: 0, mvz: 0
    }
  })

  // Instant crisp render, then re-paint once Montserrat webfont is fully ready for diacritics
  stage.classList.remove('is-loading')
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      for (const e of entries) {
        paintCover(e.coverCanvas, e.book)
        paintSpine(e.spineCanvas, e.book)
        e.coverTex.needsUpdate = true
        e.spineTex.needsUpdate = true
      }
    })
  }

  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2(-10, -10)
  const projVec = new THREE.Vector3()
  const meshes = entries.map(e => e.mesh)

  let width = 1
  let height = 1
  let mode = pickInitialMode()
  let activeIdx = 8 // Lab Vật Lý 3D centered initially
  let focusPos = activeIdx // smoothed continuous scroll/focus index
  let hoverIdx = -1
  let enteredAt = 0

  const syncModeUI = () => {
    const m = MODES[mode]
    stage.dataset.shelfMode = m.id
  }

  const setActive = idx => {
    activeIdx = Math.max(0, Math.min(BOOKS.length - 1, idx))
  }

  const updateCamera = () => {
    const portrait = width < height
    camera.aspect = width / height
    if (mode === 0) {
      // Wide spacious horizontal Folio row
      camera.fov = portrait ? 42 : 26
      camera.position.set(0, portrait ? 0.72 : 0.62, portrait ? 10.6 : 11.8)
      camera.lookAt(0, portrait ? -0.32 : -0.3, 0)
    } else if (mode === 1) {
      // Vasari horizontal spine-out library shelf
      camera.fov = portrait ? 40 : 25
      camera.position.set(0, portrait ? 0.56 : 0.42, portrait ? 10.2 : 9.4)
      camera.lookAt(0, portrait ? -0.26 : -0.26, 0)
    } else if (mode === 2) {
      // Curved concave bowl archive
      camera.fov = portrait ? 42 : 26
      camera.position.set(0, portrait ? 0.68 : 0.52, portrait ? 10.4 : 9.2)
      camera.lookAt(0, portrait ? -0.28 : -0.26, -0.4)
    } else {
      // Opaque leaning gallery row
      camera.fov = portrait ? 40 : 24
      camera.position.set(0.25, portrait ? 0.72 : 0.6, portrait ? 10.4 : 9.8)
      camera.lookAt(0, portrait ? -0.28 : -0.28, 0)
    }
    camera.updateProjectionMatrix()
  }

  const resize = () => {
    const r = stage.getBoundingClientRect()
    width = Math.max(1, r.width)
    height = Math.max(1, r.height)
    renderer.setSize(width, height, false)
    updateCamera()
  }

  syncModeUI()
  setActive(activeIdx)
  resize()
  window.addEventListener('resize', resize, { passive: true })

  const stepActive = delta => {
    const next = (activeIdx + delta + BOOKS.length) % BOOKS.length
    setActive(next)
  }

  // Pointer & drag interaction
  let pointerX = -9999
  let pointerY = -9999
  let lastPointerAt = -9999
  let pointerInside = false
  let dragging = false
  let dragStartX = 0
  let dragStartFocus = 0
  let dragMoved = 0

  canvas.addEventListener('pointerdown', e => {
    dragging = true
    dragStartX = e.clientX
    dragStartFocus = activeIdx
    dragMoved = 0
  })

  window.addEventListener('pointermove', e => {
    if (!dragging) return
    const dx = e.clientX - dragStartX
    dragMoved = Math.max(dragMoved, Math.abs(dx))
    if (dragMoved > 10) {
      const steps = Math.round(-dx / 72)
      setActive(dragStartFocus + steps)
    }
  }, { passive: true })

  window.addEventListener('pointerup', () => { dragging = false })

  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect()
    pointerX = e.clientX - r.left
    pointerY = e.clientY - r.top
    ndc.x = (pointerX / width) * 2 - 1
    ndc.y = -(pointerY / height) * 2 + 1
    pointerInside = true
    lastPointerAt = performance.now()
    if (dragging && dragMoved > 10) return
    raycaster.setFromCamera(ndc, camera)
    const hit = raycaster.intersectObjects(meshes, false)
    if (hit.length) {
      const idx = hit[0].object.userData.index
      hoverIdx = idx
      canvas.style.cursor = 'pointer'
      if (mode === 0) setActive(idx)
    } else {
      hoverIdx = -1
      canvas.style.cursor = dragging ? 'grabbing' : 'grab'
    }
  }, { passive: true })

  stage.addEventListener('pointerleave', () => {
    pointerInside = false
    hoverIdx = -1
    canvas.style.cursor = 'default'
  })

  canvas.addEventListener('click', e => {
    if (dragMoved > 12) return
    const r = stage.getBoundingClientRect()
    ndc.x = ((e.clientX - r.left) / width) * 2 - 1
    ndc.y = -((e.clientY - r.top) / height) * 2 + 1
    raycaster.setFromCamera(ndc, camera)
    const hit = raycaster.intersectObjects(meshes, false)
    if (!hit.length) return
    const { index, book } = hit[0].object.userData
    // On spine-out / gallery modes, first click pulls book to focus; second click navigates
    if (mode !== 0 && index !== activeIdx) {
      setActive(index)
      return
    }
    setActive(index)
    if (book.href.startsWith('#')) {
      document.querySelector(book.href)?.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.location.href = book.href
    }
  })

  // Global Keyboard Left/Right (& Enter) browsing whenever the 3D Bookshelf is visible on screen
  let lastKbSelectAt = 0
  window.addEventListener('keydown', e => {
    if (!visible) return
    if (document.querySelector('dialog[open]')) return
    const tag = document.activeElement?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return
    if (e.key === 'ArrowRight') {
      pointerInside = false
      stepActive(1)
      lastKbSelectAt = performance.now()
      e.preventDefault()
    } else if (e.key === 'ArrowLeft') {
      pointerInside = false
      stepActive(-1)
      lastKbSelectAt = performance.now()
      e.preventDefault()
    } else if (e.key === 'Enter' && (performance.now() - lastKbSelectAt < 6000 || stage.matches(':hover'))) {
      const book = BOOKS[activeIdx]
      if (!book) return
      if (book.href.startsWith('#')) document.querySelector(book.href)?.scrollIntoView({ behavior: 'smooth' })
      else window.location.href = book.href
    }
  })

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = matchMedia('(pointer: coarse)').matches
  let visible = false
  let raf = 0
  let lastTime = performance.now()

  const projectPoint = e => {
    projVec.set(0, 0.08, 0)
    e.mesh.localToWorld(projVec)
    projVec.project(camera)
    return {
      sx: (projVec.x * 0.5 + 0.5) * width,
      sy: (-projVec.y * 0.5 + 0.5) * height
    }
  }

  function computeLayout(i, rel, tSec, portrait) {
    const isAct = i === activeIdx
    const isHov = i === hoverIdx

    if (mode === 0) {
      // Wide horizontal Folio row with crisp front-to-back shingle depth (zero corner clipping)
      const spread = portrait ? 0.74 : 0.8
      const edgeBias = pointerInside ? ((pointerX / width) - 0.5) * 1.1 : (focusPos - 7.5) * spread * 0.42
      const x = (i - (BOOKS.length - 1) / 2) * spread - (portrait ? (focusPos - 7.5) * spread : edgeBias)
      const z = (i - 7.5) * -0.18 + (isAct ? 0.42 : 0)
      const y = -0.48 + (isAct ? 0.22 : 0)
      const ry = isAct ? 0.04 : 0.16
      return { x, y, z, rx: 0, ry, sc: isAct ? 1.07 : 1.0 }
    }

    if (mode === 1) {
      // Vasari horizontal spine-out shelf: active book glides out & rotates 90° to reveal cover!
      const spineStep = portrait ? 0.34 : 0.38
      const part = rel === 0 ? 0 : Math.sign(rel) * 0.66
      const x = rel * spineStep + part
      if (isAct) {
        return { x: 0, y: -0.24, z: 1.32, rx: -0.02, ry: -0.05, sc: 0.98 }
      }
      const hoverPop = isHov ? 0.22 : 0
      return { x, y: -0.34 + hoverPop * 0.45, z: -0.22 + hoverPop, rx: 0, ry: Math.PI / 2, sc: 1.0 }
    }

    if (mode === 2) {
      // Curved concave bowl archive: spines bend around viewer, center turns face-on
      const aStep = portrait ? 0.16 : 0.142
      const angle = rel * aStep
      const radius = 5.6
      if (isAct) {
        return { x: 0, y: -0.24, z: 1.32, rx: -0.02, ry: 0, sc: 0.98 }
      }
      const part = Math.sign(rel) * 0.42
      const x = Math.sin(angle) * radius + part
      const z = (Math.cos(angle) - 1) * 3.1 - 0.18 + (isHov ? 0.24 : 0)
      const y = -0.36 - Math.abs(rel) * 0.045 + (isHov ? 0.12 : 0)
      // Rotate inward along bowl arc keeping spine face facing viewer
      const ry = Math.PI / 2 - angle * 0.85
      return { x, y, z, rx: 0, ry, sc: Math.max(0.84, 1 - Math.abs(rel) * 0.02) }
    }

    // Mode 3: Opaque leaning-card diagonal horizontal row
    const xStep = portrait ? 0.62 : 0.72
    const x = rel * xStep + (isAct ? 0.06 : 0)
    const z = rel * 0.1 + (isAct ? 0.86 : isHov ? 0.34 : 0)
    const y = -0.44 + rel * 0.025 + (isAct ? 0.18 : isHov ? 0.16 : 0)
    const ry = isAct ? -0.05 : isHov ? -0.26 : -0.44
    return { x, y, z, rx: 0, ry, sc: isAct ? 0.96 : 0.98 }
  }

  function frame(now) {
    if (!visible) return
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
    lastTime = now
    const tSec = (now - enteredAt) / 1000
    const portrait = width < height

    focusPos = damp(focusPos, activeIdx, 8, dt)

    // Virtual sweeping wave cursor for Mode 0 idle / touch
    let wx = pointerX
    let wy = pointerY
    if (mode === 0 && !reduced && (coarse || !pointerInside || now - lastPointerAt > 3600)) {
      const a = projectPoint(entries[1])
      const b = projectPoint(entries[BOOKS.length - 2])
      const u = (Math.sin(tSec * 0.48) + 1) * 0.5
      wx = a.sx + (b.sx - a.sx) * u
      wy = a.sy + (b.sy - a.sy) * u
    }

    const spread = Math.max(width, height) * 0.085
    const K = 70
    const C = 12.5
    const h = dt / 4

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      const rel = i - focusPos
      const target = computeLayout(i, rel, tSec, portrait)
      const introReady = reduced || tSec > 0.08 + i * 0.028

      const ty = introReady ? target.y : -3.2
      const lam = reduced ? 30 : 9.2
      e.gx = damp(e.gx, target.x, lam, dt)
      e.gy = damp(e.gy, ty, lam, dt)
      e.gz = damp(e.gz, target.z, lam, dt)
      e.rx = damp(e.rx, target.rx, lam, dt)
      e.ry = damp(e.ry, target.ry, lam, dt)
      e.sc = damp(e.sc, target.sc, lam, dt)

      e.group.position.set(e.gx, e.gy, e.gz)
      e.group.rotation.set(e.rx, e.ry, 0)
      e.group.scale.setScalar(e.sc)

      // Sub-stepped pointer wave springs on Mode 0 (Folio Ngang)
      let lift = 0
      if (mode === 0 && !reduced) {
        const pt = projectPoint(e)
        const dx = pt.sx - wx
        const dy = (pt.sy - wy) * 0.58
        lift = 0.62 * Math.exp(-(dx * dx + dy * dy) / (spread * spread))
      }
      const tz = mode === 0 ? lift * 0.28 : 0
      for (let s = 0; s < 4; s++) {
        e.mvy += ((lift - e.my) * K - e.mvy * C) * h
        e.my += e.mvy * h
        e.mvz += ((tz - e.mz) * K - e.mvz * C) * h
        e.mz += e.mvz * h
      }
      e.mesh.position.set(0, e.my, e.mz)
      e.mesh.rotation.x = -e.mvy * 0.011
    }

    renderer.render(scene, camera)
  }

  const io = new IntersectionObserver(list => {
    const on = list[0].isIntersecting
    if (on && !visible) {
      visible = true
      if (!enteredAt) enteredAt = performance.now()
      lastTime = performance.now()
      raf = requestAnimationFrame(frame)
    } else if (!on && visible) {
      visible = false
      cancelAnimationFrame(raf)
    }
  }, { threshold: 0.06 })
  io.observe(stage)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFolioBooks, { once: true })
} else {
  initFolioBooks()
}
