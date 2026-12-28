/**
 * TeenSchools 2027 — Interactive 3D Observatory Stage (Three.js)
 * Renders tactile geometric sculptures for Math Queen (Tetrahedron / Octahedron / Icosahedron)
 * and Physics Arena (Quantum Nucleus + Harmonic Orbital Rings).
 * Uses local vendored Three.js module; theme-reactive across Apple/Notion Light & Graphite Dark.
 */
import * as THREE from '/teenschools-preview/vendor/three-0.169.0/build/three.module.min.js'

const PALETTES = {
  dark: {
    core: 0x38bdf8,
    coreEmissive: 0x1d4ed8,
    wire: 0x7dd3fc,
    ringA: 0x38bdf8,
    ringB: 0x60a5fa,
    ringC: 0xfbbf24,
    node: 0xfbbf24,
    stars: 0xe0f2fe,
    fog: 0x040712,
    key: 0xffffff,
    rim: 0x38bdf8,
    fill: 0xfbbf24,
  },
  light: {
    core: 0x154dce,
    coreEmissive: 0x0e3ea8,
    wire: 0x0284c7,
    ringA: 0x154dce,
    ringB: 0x0284c7,
    ringC: 0xd97706,
    node: 0xd97706,
    stars: 0x4b6182,
    fog: 0xf8fbff,
    key: 0xffffff,
    rim: 0x38bdf8,
    fill: 0xf59e0b,
  },
}

function makeFallbackSVG(variant) {
  if (variant === 'physics') {
    return `
      <svg class="ts-obs-fallback" viewBox="0 0 280 280" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="tsPhysCore" cx="38%" cy="34%" r="68%">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.06"/>
          </radialGradient>
        </defs>
        <circle cx="140" cy="140" r="102" fill="url(#tsPhysCore)"/>
        <ellipse cx="140" cy="140" rx="108" ry="38" transform="rotate(-24 140 140)" stroke="currentColor" stroke-width="2.2" opacity=".48"/>
        <ellipse cx="140" cy="140" rx="108" ry="38" transform="rotate(34 140 140)" stroke="currentColor" stroke-width="2" opacity=".32"/>
        <circle cx="140" cy="140" r="28" fill="currentColor" fill-opacity=".2"/>
        <circle cx="140" cy="140" r="12" fill="currentColor"/>
        <circle cx="222" cy="102" r="7" fill="currentColor"/>
        <circle cx="62" cy="176" r="5" fill="currentColor" fill-opacity=".75"/>
      </svg>`
  }
  return `
    <svg class="ts-obs-fallback" viewBox="0 0 280 280" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="tsMathFacet" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="currentColor" stop-opacity="0.08"/>
        </linearGradient>
      </defs>
      <polygon points="140,34 228,88 228,192 140,246 52,192 52,88" fill="url(#tsMathFacet)"/>
      <polygon points="140,34 228,88 140,140 52,88" fill="currentColor" fill-opacity="0.22"/>
      <polygon points="140,140 228,88 228,192 140,246" fill="currentColor" fill-opacity="0.14"/>
      <polygon points="140,140 52,88 52,192 140,246" fill="currentColor" fill-opacity="0.08"/>
      <circle cx="140" cy="140" r="11" fill="currentColor"/>
    </svg>`
}

function getThemeName() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function mountArenaStage3D(container, options = {}) {
  const variant = options.variant === 'physics' ? 'physics' : 'math'
  let activeTier = Number(options.initialTier || (variant === 'math' ? 15 : 10))
  let activeGrade = String(options.initialGrade || '10')
  const isLite = document.documentElement.dataset.lite === 'on'
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!container) return { setTier() {}, setGrade() {}, destroy() {} }
  container.innerHTML = ''

  if (isLite) {
    container.innerHTML = makeFallbackSVG(variant)
    return { setTier() {}, setGrade() {}, destroy() {} }
  }

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    container.innerHTML = makeFallbackSVG(variant)
    return { setTier() {}, setGrade() {}, destroy() {} }
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.className = 'ts-obs-canvas'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
  camera.position.set(0, 0.25, 6.2)

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
  keyLight.position.set(4, 5, 5)
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.5)
  rimLight.position.set(-5, -2, 3)
  scene.add(rimLight)

  const fillLight = new THREE.PointLight(0xfbbf24, 1.2, 16)
  fillLight.position.set(0, -3.5, 2.5)
  scene.add(fillLight)

  const ambient = new THREE.AmbientLight(0xffffff, 0.72)
  scene.add(ambient)

  const rootGroup = new THREE.Group()
  scene.add(rootGroup)

  const pal = () => PALETTES[getThemeName()]

  // Materials (mutated cleanly on theme flip)
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: pal().core,
    emissive: pal().coreEmissive,
    emissiveIntensity: getThemeName() === 'dark' ? 0.34 : 0.14,
    metalness: 0.22,
    roughness: 0.18,
    transmission: 0.16,
    transparent: true,
    opacity: getThemeName() === 'dark' ? 0.76 : 0.82,
    flatShading: true,
  })
  const wireMat = new THREE.LineBasicMaterial({
    color: pal().wire,
    transparent: true,
    opacity: getThemeName() === 'dark' ? 0.78 : 0.56,
  })
  const ringMats = [
    new THREE.MeshBasicMaterial({ color: pal().ringA, transparent: true, opacity: 0.58 }),
    new THREE.MeshBasicMaterial({ color: pal().ringB, transparent: true, opacity: 0.44 }),
    new THREE.MeshBasicMaterial({ color: pal().ringC, transparent: true, opacity: 0.46 }),
  ]
  const nodeMat = new THREE.MeshStandardMaterial({
    color: pal().node,
    emissive: pal().node,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.4,
  })

  // Ambient mathematical/orbital dust particles
  const starGeo = new THREE.BufferGeometry()
  const starCount = 110
  const starPos = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const r = 2.0 + Math.random() * 2.1
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    starPos[i * 3 + 1] = r * Math.cos(phi)
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const starMat = new THREE.PointsMaterial({
    color: pal().stars,
    size: 0.045,
    transparent: true,
    opacity: getThemeName() === 'dark' ? 0.65 : 0.36,
    sizeAttenuation: true,
  })
  const stars = new THREE.Points(starGeo, starMat)
  scene.add(stars)

  // Sculptures
  let sculptureGroup = new THREE.Group()
  rootGroup.add(sculptureGroup)
  let orbitRings = []
  let orbitNodes = []
  let morphPulse = 0

  function disposeGroup(grp) {
    grp.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose()
    })
    while (grp.children.length) grp.remove(grp.children[0])
  }

  function buildMathSculpture(tier) {
    disposeGroup(sculptureGroup)
    orbitRings = []
    orbitNodes = []

    const geo = tier === 5
      ? new THREE.TetrahedronGeometry(1.18, 0)
      : tier === 10
        ? new THREE.OctahedronGeometry(1.12, 0)
        : new THREE.IcosahedronGeometry(1.06, 0)

    const core = new THREE.Mesh(geo, coreMat)
    sculptureGroup.add(core)

    const edgeGeo = new THREE.EdgesGeometry(geo)
    const wire = new THREE.LineSegments(edgeGeo, wireMat)
    wire.scale.setScalar(1.025)
    sculptureGroup.add(wire)

    // Outer dual geodesic frame for 15-question crown mode
    if (tier === 15) {
      const dualGeo = new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.42, 0))
      const dualWire = new THREE.LineSegments(dualGeo, wireMat)
      dualWire.material = wireMat.clone()
      dualWire.material.opacity = getThemeName() === 'dark' ? 0.28 : 0.2
      sculptureGroup.add(dualWire)
    }

    const ringCount = tier === 5 ? 1 : tier === 10 ? 2 : 3
    const ringConfigs = [
      { r: 1.72, tiltX: 1.15, tiltZ: 0.25, speed: 0.45 },
      { r: 1.98, tiltX: 0.72, tiltZ: -0.58, speed: -0.34 },
      { r: 2.22, tiltX: 1.48, tiltZ: 0.85, speed: 0.26 },
    ]
    for (let i = 0; i < ringCount; i++) {
      const cfg = ringConfigs[i]
      const pivot = new THREE.Group()
      pivot.rotation.set(cfg.tiltX, 0, cfg.tiltZ)
      const rGeo = new THREE.TorusGeometry(cfg.r, 0.014, 10, 96)
      const ring = new THREE.Mesh(rGeo, ringMats[i])
      pivot.add(ring)

      const node = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), nodeMat)
      node.position.set(cfg.r, 0, 0)
      pivot.add(node)
      orbitNodes.push({ node, pivot, speed: cfg.speed, r: cfg.r, phase: i * 2.1 })
      orbitRings.push({ pivot, speed: cfg.speed })
      sculptureGroup.add(pivot)
    }

    morphPulse = 1
  }

  function buildPhysicsSculpture(grade) {
    disposeGroup(sculptureGroup)
    orbitRings = []
    orbitNodes = []

    // Multi-nucleon core cluster
    const nucleus = new THREE.Group()
    const gNum = Number(grade) || 10
    const coreScale = gNum === 12 ? 1.08 : gNum === 11 ? 1.02 : 0.96
    const mainSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56 * coreScale, 2), coreMat)
    nucleus.add(mainSphere)
    const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.84 * coreScale, 0)), wireMat)
    nucleus.add(cage)
    sculptureGroup.add(nucleus)

    const tiltPreset = gNum === 12
      ? [[1.22, 0.48], [0.58, -0.78], [1.46, 1.1]]
      : gNum === 11
        ? [[1.05, 0.25], [1.05, -0.82], [0.42, 0.65]]
        : [[1.3, 0.18], [0.68, -0.52], [1.18, 0.98]]

    tiltPreset.forEach((tilt, i) => {
      const r = 1.48 + i * 0.34
      const pivot = new THREE.Group()
      pivot.rotation.set(tilt[0], 0, tilt[1])
      const rGeo = new THREE.TorusGeometry(r, 0.015, 10, 96)
      const ring = new THREE.Mesh(rGeo, ringMats[i])
      pivot.add(ring)

      const count = i === 2 ? 2 : 1
      for (let k = 0; k < count; k++) {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), nodeMat)
        pivot.add(node)
        orbitNodes.push({ node, r, speed: (i % 2 === 0 ? 1 : -1) * (0.95 - i * 0.18), phase: i * 1.9 + k * Math.PI })
      }
      orbitRings.push({ pivot, speed: (i % 2 === 0 ? 0.16 : -0.14) })
      sculptureGroup.add(pivot)
    })

    morphPulse = 1
  }

  function applyTheme() {
    const p = pal()
    const isDark = getThemeName() === 'dark'
    coreMat.color.setHex(p.core)
    coreMat.emissive.setHex(p.coreEmissive)
    coreMat.emissiveIntensity = isDark ? 0.34 : 0.14
    coreMat.opacity = isDark ? 0.78 : 0.84
    wireMat.color.setHex(p.wire)
    wireMat.opacity = isDark ? 0.78 : 0.56
    ringMats[0].color.setHex(p.ringA)
    ringMats[1].color.setHex(p.ringB)
    ringMats[2].color.setHex(p.ringC)
    nodeMat.color.setHex(p.node)
    nodeMat.emissive.setHex(p.node)
    starMat.color.setHex(p.stars)
    starMat.opacity = isDark ? 0.65 : 0.36
  }

  if (variant === 'physics') buildPhysicsSculpture(activeGrade)
  else buildMathSculpture(activeTier)

  // Pointer tilt + drag interaction
  let dragging = false
  let targetRotX = 0.22
  let targetRotY = -0.35
  let lastX = 0
  let lastY = 0
  let hoverX = 0
  let hoverY = 0

  const onDown = e => {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    container.style.cursor = 'grabbing'
  }
  const onMove = e => {
    const r = container.getBoundingClientRect()
    hoverX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2
    hoverY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2
    if (dragging) {
      targetRotY += (e.clientX - lastX) * 0.009
      targetRotX += (e.clientY - lastY) * 0.009
      targetRotX = Math.max(-1.1, Math.min(1.1, targetRotX))
      lastX = e.clientX
      lastY = e.clientY
    }
  }
  const onUp = () => {
    dragging = false
    container.style.cursor = 'grab'
  }
  container.style.cursor = 'grab'
  container.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)

  // ResizeObserver
  function resize() {
    const w = Math.max(160, container.clientWidth || 320)
    const h = Math.max(160, container.clientHeight || 280)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()

  const themeObs = new MutationObserver(() => {
    applyTheme()
    if (reduced) renderer.render(scene, camera)
  })
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  let rafId = 0
  let clock = 0
  let lastT = performance.now()

  function tick(now) {
    rafId = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - lastT) / 1000)
    lastT = now
    clock += dt

    if (!dragging) {
      targetRotY += dt * 0.24
    }
    const desiredX = targetRotX + hoverY * 0.16
    const desiredY = targetRotY + hoverX * 0.18
    rootGroup.rotation.x += (desiredX - rootGroup.rotation.x) * Math.min(1, dt * 6)
    rootGroup.rotation.y += (desiredY - rootGroup.rotation.y) * Math.min(1, dt * 6)
    rootGroup.position.y = Math.sin(clock * 1.1) * 0.08

    if (morphPulse > 0) {
      morphPulse = Math.max(0, morphPulse - dt * 2.8)
      const s = 1 + Math.sin(morphPulse * Math.PI) * 0.11
      sculptureGroup.scale.setScalar(s)
    }

    orbitNodes.forEach(item => {
      const a = clock * item.speed + item.phase
      item.node.position.set(Math.cos(a) * item.r, Math.sin(a) * item.r, 0)
    })
    orbitRings.forEach(r => {
      r.pivot.rotation.z += dt * r.speed * 0.25
    })
    stars.rotation.y -= dt * 0.045

    renderer.render(scene, camera)
  }

  if (reduced) {
    rootGroup.rotation.set(0.24, -0.4, 0)
    renderer.render(scene, camera)
  } else {
    rafId = requestAnimationFrame(tick)
  }

  return {
    setTier(tier) {
      const t = Number(tier)
      if (variant !== 'math' || t === activeTier) return
      activeTier = t
      buildMathSculpture(activeTier)
      if (reduced) renderer.render(scene, camera)
    },
    setGrade(grade) {
      const g = String(grade)
      if (variant !== 'physics' || g === activeGrade) return
      activeGrade = g
      buildPhysicsSculpture(activeGrade)
      if (reduced) renderer.render(scene, camera)
    },
    destroy() {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      themeObs.disconnect()
      container.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      disposeGroup(sculptureGroup)
      starGeo.dispose()
      renderer.dispose()
    },
  }
}
