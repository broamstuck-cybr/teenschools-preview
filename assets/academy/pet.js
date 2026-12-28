import { DOG_FRAMES, DOG_EMOTES, DOG_PALETTE } from './pet/shiba.js'

const hats = {
  christmas: ['...KKKKK', '..KKMQQMK', '.KKMMMMMK', 'WWKMMMMMKK', 'WLWMMMMMMK', 'SSSWWWWWWWS', '..SSSSSSSSS'],
  tet: ['....KKKKK', '..KKMMMMMKK', '.KMMKFFFKMMK', 'KMMKFIFIFKMMK', 'KMMMKFFFKMMMK', '.KMMMKFKMMMK', '..FYYFYYFYY'],
  valentine: ['.MMM.....MMM', 'MQQPM...MPQPM', 'MPPQPMKMPPPPM', '.MPPMQQQMPPM', '..MMMKPKMMM', '...MM...MM'],
  women: ['...QQ.QQ', '..QPMPMPQ', '.QMPQYQPMQ', '..QPYYYPMQ', '...QMYMQXX', '.XX.QQQZZ', '..ZZVZ'],
  kings: ['.F....Y....F', '.YF..YFY..FY', '.YFYYFYFYYFY', '.FFIFFMFFIFF', '.GFFFGGGFFFG', '.MMKKKFKKKMM', '.FYYFYYFYYF'],
  liberation: ['..KKKKKKKKK', '.KMMMMYMMMMK', 'KMMMYYYYYMMMK', 'KMMMMYYYMMMMK', 'KMMMYMMMYMMMK', '.KKKKKKKKKKK'],
  children: ['.TTT..Y..MMM', '....YYYYY', '..TTTYYYMMM', '.TTTTYYYMMMM', 'NTTTTYYYMMMMK', 'BBBBNNNNNNBBB'],
  midautumn: ['..WW.....WW', '.WPW.....WPW', '.WPW.....WPW', '.WPPW...WPPW', '..WPPW.WPPW', '...WWW.WWW', '...FFYYFF', '..YFFYYFFY'],
  national: ['.FFMMMMMMMMM', '.FFMMMMYMMMM', '.FFMMYYYYYMM', '.FFMMMYYYMMM', '.FFMMYMMMYMM', '.FFMMMMMMMMM', '.FF', '.FF', '.FF'],
  teachers: ['.....NNN', '..NNNBBBNNN', 'NNBBBBYBBBBNN', '..BBNNNYYBB.F', '...BBBBBBBY.F', '...NNNNNNN.FYF'],
  halloween: ['...MM', '..BBBJ', '....BBJ', '...BNBBJ', '..BNBBBBJ', '..FFYYFFF', '.BBBBBBBBJ', 'JNNBBBBBBBJJJ']
}

const props = {
  ...DOG_EMOTES,
  ball: ['...WWWWW', '..WMMWWWK', '.WMMMMMWWK', '.WMMMMMMWK', '.KMMMMMMWK', '.KMMMMMMWK', '..KMMMMMK', '...KKKKK'],
  cookie: ['...DDDDD', '..DHHHGGD', '.DHGDDGHGD', '.DHGDDGGGD', '.DGGGGGDGD', '.DGDDGGGCD', '..DGGGCCD', '...DDDDD'],
  butterfly: ['.TT.....TT', 'TUUT.J.TUUT', 'TUTTNJNTTUT', '.NTTTJTTTN', '..BNNJNNB', '.NNBNJNBNN', '..NN...NN'],
  paw: ['...WW.WW', 'WW.WS.WS.WW', 'WS.......WS', '....WWW', '...WPQPW', '..WQPPPQW', '..WQQQQQW', '...SS.SS']
}

const jump = [[0, 0], [0, 2], [0, -24], [0, 0], [0, -6], [0, 0]]
const stretch = [[0, 0], [0, 0, -5], [0, 0, 5], [0, 0]]
const roll = [[0, 0], [-10, 0, -10], [4, 0, 8], [0, 0]]
const running = 'run0 run1 run0 run1 run0 run1 run0 run1'
const tumbling = 'bellyRoll0 bellyRoll1 bellyRoll2 bellyRoll1'

// 25 natural random behaviors (roaming + stationary)
const routines = [
  { poses: 'trot0 trot1 trot2 trot3 trot0 trot1 trot2 trot3', step: 140, roam: 95 },
  { poses: running, step: 105, roam: 165 },
  { poses: 'sit0 sitBlink sit1 sit0', step: 170 },
  { poses: 'sit0 sitTilt sitTilt sit0', prop: 'curious' },
  { poses: 'sit1 sitEar sit1 sitEar sit1' },
  { poses: 'sniff0 sniff1 sniff0 sniff1', step: 205 },
  { poses: 'sniff1 sneeze0 sneeze1 sneeze1 sitBlink', step: 190, prop: 'alert', path: stretch },
  { poses: 'stalk0 stalk1 stalk0 stalk1 stalk0', roam: 80 },
  { poses: 'stalk0 pounce0 pounce1 bow', step: 170, path: jump },
  { poses: tumbling, path: roll },
  { poses: 'scratchEar0 scratchEar1 scratchEar0 scratchEar1 scratchEar0', step: 155 },
  { poses: 'yawnStretch0 yawnStretch0 yawnStretch1', step: 440 },
  { poses: 'trot1 bow bow trot1', prop: 'heart' },
  { poses: 'bow hop trot1 hop bow', path: jump, step: 165 },
  { poses: 'nap0 nap1 nap0 nap1', prop: 'zzz', step: 780 },
  { poses: 'sitEar sitTilt sitEar sitBlink', prop: 'note', path: stretch },
  { poses: 'sit0 sitBlink sitEar sitTilt', prop: 'sparkle', step: 410 },
  { poses: 'sitEar sniff0 sniff1 stalk0 sitTilt', prop: 'curious', roam: 70 },
  { poses: 'bow trot1 hop sitEar hop bow', prop: 'note', path: jump, step: 200 },
  { poses: 'sit0 sitEar pounce0 pounce1 sitEar', prop: 'alert', path: jump, step: 160 },
  { poses: 'stalk0 stalk1 pounce0 pounce1 sniff0 sniff1', prop: 'butterfly', roam: 135, step: 190 },
  { poses: 'trot1 run1 run0 run1 run0 bow', prop: 'ball', roam: 150, step: 155 },
  { poses: 'nap0 nap1 yawnStretch0 yawnStretch1 sitBlink', step: 440 },
  { poses: 'sitTilt sit1 sitTilt sit1', prop: 'paw', path: stretch },
  { poses: 'sitEar sit0 sitEar sit0 sitEar sit0', path: roll, step: 165 }
]

// Direct natural reactions (click cycles, dblclick jumps, right-click belly rubs, hover curious)
const clickReactions = [
  { poses: 'sitTilt sitBlink sitTilt sitBlink sit0', prop: 'heart', path: stretch },
  { poses: 'sit0 pounce0 pounce1 pounce0 sitEar', prop: 'paw', path: [[0, 0], [0, -10], [0, 0]] },
  { poses: 'sitEar sniff0 sniff1 sniff0 sitBlink', prop: 'cookie', step: 220 },
  { poses: 'sitEar ' + running + ' bow', prop: 'ball', roam: 120, step: 135 },
  { poses: 'stalk0 run0 run1 pounce1 pounce0 bow', prop: 'butterfly', roam: 140, step: 160 },
  { poses: 'sitEar sitTilt sitBlink sitTilt sitEar', prop: 'sparkle', step: 260 }
]

const bellyRub = { poses: tumbling + ' ' + tumbling, path: roll, prop: 'heart', step: 195 }
const bigJump = { poses: 'bow bow hop hop pounce0 bow', prop: 'sparkle', path: [[0, 0], [0, 2], [0, -56], [0, -46], [0, -4], [0, 0]], step: 150 }
const hoverPeek = { poses: 'sitEar sitTilt sitEar', prop: 'curious', step: 210 }

function paint(context, grid, left, top) {
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '.') continue
      context.fillStyle = DOG_PALETTE[row[x]]
      context.fillRect(left + x, top + y, 1, 1)
    }
  })
}

function drawDog(context, pose, season) {
  const rows = DOG_FRAMES[pose]
  context.clearRect(0, 0, 32, 38)
  paint(context, rows, 0, 10)
  const hat = hats[season]
  if (!hat || pose.startsWith('belly')) return
  const top = rows.findIndex(row => row.indexOf('O', 13) !== -1)
  const ear = rows[top].indexOf('O', 13)
  const tilt = pose.startsWith('scratchEar') || pose === 'sitTilt'
  paint(context, hat, ear + (tilt ? 6 : 4) - Math.floor(Math.max(...hat.map(row => row.length)) / 2), top + 12 - hat.length)
}

function animate(target, path, duration) {
  target.animate(path.map(([x, y, angle = 0]) => ({
    transform: `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg)`,
    easing: 'cubic-bezier(.35,0,.2,1)'
  })), { duration })
}

export function mountPet() {
  if (document.getElementById('pet-dock')) return
  const root = document.documentElement
  const dock = document.createElement('div')
  dock.id = 'pet-dock'
  dock.className = 'pet-dock'
  dock.innerHTML = `
    <button type="button" class="pet-toggle" aria-label="Chó Shiba" title="Bấm để chơi · Kéo để bế · Nhấp đôi để nhảy">
      <span class="pet-stage">
        <canvas class="pet-dog" aria-hidden="true" width="32" height="38"></canvas>
        <canvas class="pet-prop" hidden aria-hidden="true" width="11" height="11"></canvas>
      </span>
    </button>`
  document.body.append(dock)

  const toggle = dock.querySelector('.pet-toggle')
  const dog = toggle.querySelector('.pet-dog')
  const prop = toggle.querySelector('.pet-prop')
  const context = dog.getContext('2d')
  const fx = prop.getContext('2d')
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const paused = () => document.hidden || root.dataset.pet === 'off'
  const reduced = () => media.matches || root.dataset.motion === 'off'

  const margin = 16
  let x = Math.max(margin, window.innerWidth - 110)
  let y = 18
  let facing = -1 // -1 facing left (default sprite direction), 1 facing right
  let clickIdx = 0
  let timer, bag = [], dragging = false, moved = false, startX = 0, startY = 0, origX = 0, origY = 0

  function applyPos(transitionMs = 0) {
    const w = dock.offsetWidth || 68
    x = Math.max(margin, Math.min(window.innerWidth - w - margin, x))
    y = Math.max(12, Math.min(window.innerHeight - 96, y))
    dock.style.transition = transitionMs && !reduced() ? `left ${transitionMs}ms cubic-bezier(.35,0,.2,1), bottom ${transitionMs}ms cubic-bezier(.35,0,.2,1)` : 'none'
    dock.style.left = `${Math.round(x)}px`
    dock.style.bottom = `${Math.round(y)}px`
    dock.classList.toggle('pet-flip', facing > 0)
  }

  function stop() {
    clearTimeout(timer)
    for (const target of [dog, prop]) target.getAnimations().forEach(a => a.cancel())
    prop.hidden = true
  }

  function rest() {
    stop()
    drawDog(context, 'sit0', root.dataset.season)
    if (paused() || reduced() || dragging) return
    timer = setTimeout(() => {
      if (!bag.length) bag = routines.slice()
      play(bag.splice(Math.floor(Math.random() * bag.length), 1)[0])
    }, 2800 + Math.random() * 4200)
  }

  function play(action) {
    stop()
    const frames = action.poses.split(' ')
    const step = action.step || 260
    const duration = step * frames.length
    if (action.prop) {
      fx.clearRect(0, 0, 11, 11)
      paint(fx, props[action.prop], 0, 0)
      prop.hidden = false
      const effects = {
        cookie: [[0, -8], [26, 18], [34, 34], [34, 34]],
        ball: [[0, 0], [-36, 20], [-60, 4], [-38, 34], [14, 28], [30, 38]],
        butterfly: [[0, 0], [-34, -22], [-66, 8], [-40, -14], [-22, -36]],
        sparkle: [[-48, -36], [-20, -14], [6, -4], [4, -14]],
        paw: [[0, 10], [0, -6, -10], [0, 4, 10], [0, 2]]
      }
      if (!reduced()) animate(prop, effects[action.prop] || [[0, 10], [-4, -4], [2, -16]], duration)
    }
    if (reduced()) {
      drawDog(context, frames[Math.floor(frames.length / 2)], root.dataset.season)
      timer = setTimeout(rest, duration)
      return
    }
    if (action.roam) {
      const w = dock.offsetWidth || 68
      const maxX = Math.max(margin, window.innerWidth - w - margin)
      const dir = x < margin + 90 ? 1 : x > maxX - 90 ? -1 : (Math.random() < 0.5 ? -1 : 1)
      facing = dir
      x = Math.max(margin, Math.min(maxX, x + dir * (action.roam + Math.random() * 110)))
      y = 18 // settle back along floor when roaming
      applyPos(duration)
    }
    if (action.path) animate(dog, action.path, duration)
    let i = 0
    function next() {
      drawDog(context, frames[i++], root.dataset.season)
      timer = setTimeout(i < frames.length ? next : rest, step)
    }
    next()
  }

  // Natural direct interactions (zero menu GUI!)
  toggle.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    dragging = true
    moved = false
    startX = event.clientX
    startY = event.clientY
    origX = x
    origY = y
    stop()
    dock.classList.add('pet-grabbed')
    toggle.setPointerCapture?.(event.pointerId)
  })
  toggle.addEventListener('pointermove', event => {
    if (!dragging) return
    const dx = event.clientX - startX
    const dy = event.clientY - startY
    if (Math.hypot(dx, dy) > 6) moved = true
    if (!moved) return
    facing = dx >= 0 ? 1 : -1
    x = origX + dx
    y = origY - dy
    applyPos(0)
    drawDog(context, 'hop', root.dataset.season)
  })
  function releaseDrag() {
    if (!dragging) return
    dragging = false
    dock.classList.remove('pet-grabbed')
    if (moved) {
      if (y > 26 && !reduced()) {
        // Playful gentle settle after drop
        play({ poses: 'pounce0 pounce1 bow', prop: 'sparkle', step: 160 })
      } else {
        rest()
      }
    }
  }
  toggle.addEventListener('pointerup', releaseDrag)
  toggle.addEventListener('pointercancel', releaseDrag)

  toggle.addEventListener('click', event => {
    if (moved) {
      event.preventDefault()
      moved = false
      return
    }
    const reaction = clickReactions[clickIdx++ % clickReactions.length]
    play(reaction)
  })
  toggle.addEventListener('dblclick', event => {
    event.preventDefault()
    play(bigJump)
  })
  toggle.addEventListener('contextmenu', event => {
    event.preventDefault()
    play(bellyRub)
  })
  toggle.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !dragging) {
      play(hoverPeek)
    }
  })

  window.addEventListener('resize', () => applyPos(0), { passive: true })
  media.addEventListener('change', rest)
  document.addEventListener('visibilitychange', rest)
  new MutationObserver(() => rest()).observe(root, { attributes: true, attributeFilter: ['data-pet', 'data-season', 'data-motion'] })

  applyPos(0)
  rest()
}
