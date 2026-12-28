// Editorial Swiss / Bauhaus Hardcover Book Cover & Spine Renderer
// Pure tactile print design (Penguin / Phaidon / Josef Müller-Brockmann style):
// matte cotton paper grain, crisp geometric diagrams, bold color blocking, zero AI neon slop.

export const BOOKS = [
  { num: '01', cat: 'TÀI LIỆU', title: 'Kho Đề & PDF', sub: 'Tải về miễn phí', bg: '#f4f0e6', ink: '#181412', muted: '#5e554d', spine: '#c62420', accent: '#c62420', motif: 'sunGrid', href: '/teenschools-preview/tai_lieu.html' },
  { num: '02', cat: 'HƯỚNG NGHIỆP', title: 'Dự Phóng ĐH', sub: '100+ trường ĐH', bg: '#0b44b8', ink: '#f7f4ec', muted: '#c7d6f5', spine: '#08328a', accent: '#f3cf4a', motif: 'arches', href: '/teenschools-preview/edufit_by_school.html' },
  { num: '03', cat: 'TRÒ CHƠI', title: 'Nữ Hoàng Toán', sub: 'Tốc độ & logic', bg: '#f3cf4a', ink: '#141218', muted: '#4f4419', spine: '#1c1a22', accent: '#141218', motif: 'fibonacci', href: '/teenschools-preview/nu_hoang_toan_hoc.html' },
  { num: '04', cat: 'KÉO THẢ', title: 'Scratch 3.0', sub: 'Khối lệnh sáng tạo', bg: '#df533b', ink: '#fbf5e8', muted: '#f8d2c8', spine: '#b53c27', accent: '#f9dc6d', motif: 'blocks', href: '/teenschools-preview/scratch.html' },
  { num: '05', cat: 'TRÒ CHƠI', title: 'Vật Lý Vương', sub: 'Đấu trí bạn bè', bg: '#134734', ink: '#ecf5ef', muted: '#a9cebe', spine: '#0d3325', accent: '#f0b849', motif: 'rings', href: '/teenschools-preview/dau_truong_vat_ly.html' },
  { num: '06', cat: 'THUẬT TOÁN', title: 'Python DSA', sub: 'Cấu trúc dữ liệu', bg: '#f1eee7', ink: '#141828', muted: '#565d73', spine: '#1858d6', accent: '#1858d6', motif: 'tree', href: '/teenschools-preview/hoc_python_dsa.html?bai=1' },
  { num: '07', cat: 'LẬP TRÌNH', title: 'Python Cơ Bản', sub: 'Tư duy từ gốc', bg: '#122347', ink: '#f7f4ec', muted: '#a7b8dc', spine: '#0b1730', accent: '#f0c451', motif: 'brackets', href: '/teenschools-preview/python.html' },
  { num: '08', cat: 'LUYỆN THI', title: 'Phòng Luyện Thi', sub: '11.133+ đề THPT', bg: '#be2327', ink: '#f8f2e7', muted: '#f4c7c8', spine: '#8d181b', accent: '#f8f2e7', motif: 'target', href: '/teenschools-preview/luyen_thi.html' },
  { num: '09', cat: 'MÔ PHỎNG 3D', title: 'Lab Vật Lý 3D', sub: '28 thí nghiệm ảo', bg: '#15141c', ink: '#f6f3ee', muted: '#aba6bc', spine: '#22212d', accent: '#45eeff', motif: 'prism', href: '/teenschools-preview/mophong_vatly.html' },
  { num: '10', cat: 'HƯỚNG NGHIỆP', title: 'EduFit AI', sub: '6 nhóm RIASEC', bg: '#f6dce4', ink: '#4d183b', muted: '#7b4368', spine: '#8c285e', accent: '#c92a49', motif: 'radar', href: '/teenschools-preview/edufit_assessment.html' },
  { num: '11', cat: 'THIÊN VĂN 3D', title: 'Hệ Mặt Trời', sub: 'Xoay & khám phá', bg: '#161e42', ink: '#f8f3e8', muted: '#aeb8df', spine: '#0e142f', accent: '#f3c969', motif: 'orbit', href: '/teenschools-preview/he_mat_troi.html' },
  { num: '12', cat: 'TOÁN HỌC', title: 'Toán 10–12', sub: 'Mục tiêu 8+ / 9+ / 10', bg: '#d6e2d5', ink: '#153322', muted: '#436350', spine: '#235238', accent: '#c63d2f', motif: 'parabola', href: '/teenschools-preview/luyentoan.html' },
  { num: '13', cat: 'VẬT LÝ 12', title: 'Vật Lý 12', sub: '37 bài trọng tâm', bg: '#e9dcc6', ink: '#3a1f14', muted: '#6e4e3f', spine: '#a6461c', accent: '#a6461c', motif: 'oscillator', href: '/teenschools-preview/hoc_vatly12_online.html?bai=1' },
  { num: '14', cat: 'VẬT LÝ 11', title: 'Dao Động & Sóng', sub: '34 bài trực quan', bg: '#2c5675', ink: '#f4efe6', muted: '#bdd2e0', spine: '#1e3e56', accent: '#f2cc5c', motif: 'standingWave', href: '/teenschools-preview/hoc_vatly11_online.html?bai=1' },
  { num: '15', cat: 'HỌC BỔNG', title: 'Quỹ TeenCoin', sub: '5.000.000₫+ quà', bg: '#1d152b', ink: '#fbf6ea', muted: '#c7bddb', spine: '#3d2859', accent: '#f5c754', motif: 'medal', href: '#rewardShowcaseSection' },
  { num: '16', cat: 'NGƯỜI DẪN ĐƯỜNG', title: 'Thầy Kiểm', sub: '20+ năm giảng dạy', bg: '#efe9dd', ink: '#1c2f59', muted: '#526282', spine: '#1c2f59', accent: '#b83227', motif: 'lens', href: '/teenschools-preview/founder.html' }
]

let grainPattern = null
function applyPaperGrain(ctx, W, H, lightBg) {
  if (!grainPattern) {
    const g = document.createElement('canvas')
    g.width = 96
    g.height = 96
    const gc = g.getContext('2d')
    const img = gc.createImageData(96, 96)
    let seed = 1337
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand() > 0.5 ? 255 : 18
      img.data[i] = v
      img.data[i + 1] = v
      img.data[i + 2] = v
      img.data[i + 3] = Math.floor(rand() * 14)
    }
    gc.putImageData(img, 0, 0)
    grainPattern = g
  }
  ctx.save()
  ctx.globalAlpha = lightBg ? 0.55 : 0.35
  const pat = ctx.createPattern(grainPattern, 'repeat')
  ctx.fillStyle = pat
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

function isLightHex(hex) {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return (r * 0.299 + g * 0.587 + b * 0.114) > 150
}

function drawMotif(ctx, book) {
  const cx = 256
  const cy = 446
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  switch (book.motif) {
    case 'sunGrid': {
      ctx.fillStyle = book.accent
      ctx.beginPath()
      ctx.arc(cx, cy - 16, 118, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = book.bg
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(104, cy + 44 + i * 20, 304, 5 + i * 0.6)
      }
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(86, cy + 126)
      ctx.lineTo(426, cy + 126)
      ctx.stroke()
      break
    }
    case 'arches': {
      const radii = [164, 126, 88, 50]
      radii.forEach((r, i) => {
        ctx.strokeStyle = i === 1 ? book.accent : book.ink
        ctx.lineWidth = i === 1 ? 14 : 6
        ctx.beginPath()
        ctx.arc(cx, cy + 128, r, Math.PI, 0, false)
        ctx.stroke()
      })
      ctx.fillStyle = book.accent
      ctx.beginPath()
      ctx.arc(cx, cy - 84, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = book.ink
      ctx.fillRect(92, cy + 128, 328, 6)
      break
    }
    case 'fibonacci': {
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 4
      ctx.strokeRect(106, cy - 102, 300, 186)
      ctx.beginPath()
      ctx.moveTo(291, cy - 102); ctx.lineTo(291, cy + 84)
      ctx.moveTo(291, cy + 13); ctx.lineTo(406, cy + 13)
      ctx.moveTo(335, cy + 13); ctx.lineTo(335, cy + 84)
      ctx.stroke()
      ctx.fillStyle = book.ink
      ctx.beginPath()
      ctx.moveTo(106, cy + 84)
      ctx.arc(291, cy + 84, 185, Math.PI, Math.PI * 1.5, false)
      ctx.lineTo(291, cy + 84)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = book.bg
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.arc(291, cy + 13, 115, Math.PI * 1.5, 0, false)
      ctx.stroke()
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.arc(335, cy + 13, 71, 0, Math.PI * 0.5, false)
      ctx.stroke()
      break
    }
    case 'blocks': {
      const shapes = [
        { x: 108, y: cy - 102, w: 138, h: 72, r: 16, c: book.ink },
        { x: 146, y: cy - 18, w: 224, h: 72, r: 16, c: book.accent },
        { x: 108, y: cy + 66, w: 296, h: 72, r: 16, c: '#1f2336' }
      ]
      for (const s of shapes) {
        ctx.fillStyle = s.c
        ctx.beginPath()
        ctx.roundRect(s.x, s.y, s.w, s.h, s.r)
        ctx.fill()
      }
      ctx.fillStyle = book.bg
      ctx.beginPath(); ctx.arc(290, cy - 66, 30, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = book.accent
      ctx.beginPath(); ctx.arc(160, cy + 102, 12, 0, Math.PI * 2); ctx.fill()
      break
    }
    case 'rings': {
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = i === 2 ? book.accent : 'rgba(236,245,239,0.72)'
        ctx.lineWidth = i === 2 ? 12 : 4
        ctx.beginPath()
        ctx.arc(cx, cy, 32 + i * 26, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = book.accent
      ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill()
      break
    }
    case 'tree': {
      const nodes = [
        [256, 326], [168, 412], [344, 412], [118, 502], [218, 502], [294, 502], [394, 502]
      ]
      const edges = [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]]
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 4.5
      for (const [a, b] of edges) {
        ctx.beginPath()
        ctx.moveTo(nodes[a][0], nodes[a][1])
        ctx.lineTo(nodes[b][0], nodes[b][1])
        ctx.stroke()
      }
      nodes.forEach(([x, y], i) => {
        ctx.fillStyle = i === 0 || i === 4 ? book.accent : book.ink
        ctx.beginPath()
        ctx.arc(x, y, i === 0 ? 22 : 16, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.strokeStyle = 'rgba(20,24,40,0.22)'
      ctx.lineWidth = 2.5
      ctx.strokeRect(86, 548, 340, 26)
      ctx.fillStyle = book.accent
      ctx.fillRect(86, 548, 128, 26)
      break
    }
    case 'brackets': {
      ctx.strokeStyle = book.accent
      ctx.lineWidth = 22
      ctx.beginPath()
      ctx.moveTo(192, cy - 102); ctx.lineTo(106, cy); ctx.lineTo(192, cy + 102)
      ctx.moveTo(320, cy - 102); ctx.lineTo(406, cy); ctx.lineTo(320, cy + 102)
      ctx.stroke()
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.moveTo(286, cy - 122); ctx.lineTo(226, cy + 122)
      ctx.stroke()
      break
    }
    case 'target': {
      const rings = [
        [152, book.ink], [114, book.bg], [78, book.ink], [42, book.bg], [16, book.ink]
      ]
      for (const [r, c] of rings) {
        ctx.fillStyle = c
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
      }
      ctx.strokeStyle = book.bg
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(cx - 170, cy); ctx.lineTo(cx + 170, cy)
      ctx.moveTo(cx, cy - 170); ctx.lineTo(cx, cy + 170)
      ctx.stroke()
      break
    }
    case 'prism': {
      // Fine architectural prism dispersion lines
      ctx.strokeStyle = 'rgba(246,243,238,0.82)'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(56, cy + 18); ctx.lineTo(202, cy - 8)
      ctx.stroke()
      const rays = ['#45eeff', '#88caff', '#d796ff', '#ff6ca8', '#ffcf69']
      rays.forEach((col, i) => {
        ctx.strokeStyle = col
        ctx.lineWidth = 4.5
        ctx.beginPath()
        ctx.moveTo(298, cy - 14 + i * 8)
        ctx.lineTo(458, cy - 66 + i * 38)
        ctx.stroke()
      })
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.strokeStyle = '#f6f3ee'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(cx, cy - 134)
      ctx.lineTo(cx + 128, cy + 104)
      ctx.lineTo(cx - 128, cy + 104)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      break
    }
    case 'radar': {
      const hex = (rad) => {
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + i * (Math.PI / 3)
          const x = cx + Math.cos(a) * rad
          const y = cy + Math.sin(a) * rad
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        ctx.closePath()
      }
      ;[148, 108, 68].forEach(r => {
        hex(r)
        ctx.strokeStyle = 'rgba(77,24,59,0.28)'
        ctx.lineWidth = 3
        ctx.stroke()
      })
      const vals = [0.88, 0.94, 0.62, 0.72, 0.85, 0.56]
      ctx.beginPath()
      vals.forEach((v, i) => {
        const a = -Math.PI / 2 + i * (Math.PI / 3)
        const x = cx + Math.cos(a) * 148 * v
        const y = cy + Math.sin(a) * 148 * v
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = 'rgba(201,42,73,0.72)'
      ctx.fill()
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 4
      ctx.stroke()
      break
    }
    case 'orbit': {
      ctx.fillStyle = book.accent
      ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill()
      ;[[92, 42, -0.35], [132, 62, 0.22], [168, 78, -0.1]].forEach(([rx, ry, rot], i) => {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(rot)
        ctx.strokeStyle = i === 1 ? book.accent : 'rgba(248,243,232,0.58)'
        ctx.lineWidth = 3
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke()
        const a = i * 2.1 + 0.6
        ctx.fillStyle = i === 0 ? '#67e8f9' : i === 1 ? '#f8f3e8' : '#ff9cc7'
        ctx.beginPath(); ctx.arc(Math.cos(a) * rx, Math.sin(a) * ry, 10 - i * 1.2, 0, Math.PI * 2); ctx.fill()
        ctx.restore()
      })
      break
    }
    case 'parabola': {
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 2.6
      const steps = 16
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        ctx.beginPath()
        ctx.moveTo(100, cy - 126 + t * 252)
        ctx.lineTo(100 + t * 312, cy + 126)
        ctx.stroke()
      }
      ctx.fillStyle = book.accent
      ctx.beginPath(); ctx.arc(360, cy - 78, 36, 0, Math.PI * 2); ctx.fill()
      break
    }
    case 'oscillator': {
      ctx.strokeStyle = 'rgba(58,31,20,0.28)'
      ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(76, cy); ctx.lineTo(436, cy); ctx.stroke()
      ctx.strokeStyle = book.accent
      ctx.lineWidth = 8
      ctx.beginPath()
      for (let x = 0; x <= 360; x += 3) {
        const t = x / 360
        const y = cy - Math.sin(t * Math.PI * 5) * Math.exp(-t * 2.1) * 126
        x === 0 ? ctx.moveTo(76 + x, y) : ctx.lineTo(76 + x, y)
      }
      ctx.stroke()
      ctx.fillStyle = book.ink
      ctx.beginPath(); ctx.arc(106, cy - 102, 16, 0, Math.PI * 2); ctx.fill()
      break
    }
    case 'standingWave': {
      for (let k = -2; k <= 2; k++) {
        ctx.strokeStyle = k === 0 ? book.accent : 'rgba(244,239,230,0.72)'
        ctx.lineWidth = k === 0 ? 7 : 3.5
        ctx.beginPath()
        for (let x = 0; x <= 360; x += 4) {
          const t = x / 360
          const amp = (k * 28) + Math.sin(t * Math.PI * 3) * 58
          const y = cy + amp * 0.72
          x === 0 ? ctx.moveTo(76 + x, y) : ctx.lineTo(76 + x, y)
        }
        ctx.stroke()
      }
      break
    }
    case 'medal': {
      ctx.strokeStyle = book.accent
      ctx.lineWidth = 3
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96)
        ctx.lineTo(cx + Math.cos(a) * 136, cy + Math.sin(a) * 136)
        ctx.stroke()
      }
      ctx.fillStyle = book.accent
      ctx.beginPath(); ctx.arc(cx, cy, 80, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = book.bg
      ctx.lineWidth = 5
      ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = book.bg
      ctx.font = '800 58px Montserrat, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('T', cx, cy + 4)
      break
    }
    case 'lens': {
      // Optical convex lens rays diagram
      ctx.strokeStyle = 'rgba(28,47,89,0.22)'
      ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(70, cy); ctx.lineTo(442, cy); ctx.stroke()
      ;[-72, -36, 36, 72].forEach(dy => {
        ctx.strokeStyle = Math.abs(dy) === 72 ? book.accent : book.ink
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(72, cy + dy)
        ctx.lineTo(cx, cy + dy)
        ctx.lineTo(432, cy - dy * 0.45)
        ctx.stroke()
      })
      ctx.fillStyle = 'rgba(28,47,89,0.12)'
      ctx.strokeStyle = book.ink
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.ellipse(cx, cy, 34, 132, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      break
    }
  }
  ctx.restore()
}

export function paintCover(canvas, book) {
  const W = canvas.width
  const H = canvas.height
  const ctx = canvas.getContext('2d')
  const light = isLightHex(book.bg)

  ctx.fillStyle = book.bg
  ctx.fillRect(0, 0, W, H)

  // Subtle top cloth binding shadow near left spine edge
  const hinge = ctx.createLinearGradient(0, 0, 28, 0)
  hinge.addColorStop(0, 'rgba(0,0,0,0.24)')
  hinge.addColorStop(0.55, 'rgba(0,0,0,0.06)')
  hinge.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = hinge
  ctx.fillRect(0, 0, 28, H)

  // Crisp Swiss geometric illustration
  drawMotif(ctx, book)

  // Subtle editorial matte grain across whole cover
  applyPaperGrain(ctx, W, H, light)

  // Top & bottom crisp print rules
  ctx.fillStyle = book.ink
  ctx.globalAlpha = light ? 0.16 : 0.22
  ctx.fillRect(42, 92, W - 84, 2)
  ctx.fillRect(42, 646, W - 84, 2)
  ctx.globalAlpha = 1

  // Category & Number
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = book.muted
  ctx.font = '700 18px Montserrat, system-ui, sans-serif'
  ctx.fillText(book.cat, 42, 68)

  ctx.textAlign = 'right'
  ctx.fillStyle = book.ink
  ctx.font = '800 20px Montserrat, system-ui, sans-serif'
  ctx.fillText(book.num, W - 42, 68)

  // Bold Editorial Title
  ctx.textAlign = 'left'
  ctx.fillStyle = book.ink
  ctx.font = '800 50px Montserrat, system-ui, sans-serif'
  const words = book.title.split(' ')
  let line = ''
  let y = 156
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > W - 84 && line) {
      ctx.fillText(line, 42, y)
      line = w
      y += 56
    } else {
      line = test
    }
  }
  if (line) ctx.fillText(line, 42, y)

  // Subtitle & Press colophon
  ctx.fillStyle = book.ink
  ctx.font = '700 24px Montserrat, system-ui, sans-serif'
  ctx.fillText(book.sub, 42, 688)

  ctx.fillStyle = book.muted
  ctx.font = '700 15px Montserrat, system-ui, sans-serif'
  ctx.fillText('TEENSCHOOLS PRESS · ĐÀ NẴNG', 42, 722)
}

export function paintSpine(canvas, book) {
  const W = canvas.width
  const H = canvas.height
  const ctx = canvas.getContext('2d')
  const light = isLightHex(book.spine)
  const fg = light ? '#141218' : '#faf6ee'

  ctx.fillStyle = book.spine
  ctx.fillRect(0, 0, W, H)

  // Subtle rounded spine shading
  const shade = ctx.createLinearGradient(0, 0, W, 0)
  shade.addColorStop(0, 'rgba(0,0,0,0.3)')
  shade.addColorStop(0.25, 'rgba(255,255,255,0.08)')
  shade.addColorStop(0.75, 'rgba(255,255,255,0.02)')
  shade.addColorStop(1, 'rgba(0,0,0,0.28)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, W, H)

  // Top accent bands & volume number
  ctx.fillStyle = book.accent === book.spine ? fg : book.accent
  ctx.fillRect(0, 42, W, 12)
  ctx.fillRect(0, H - 96, W, 8)

  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '800 32px Montserrat, system-ui, sans-serif'
  ctx.fillText(book.num, W / 2, 98)

  // Vertical title (top to bottom reading direction)
  ctx.save()
  ctx.translate(W / 2, H / 2 - 12)
  ctx.rotate(Math.PI / 2)
  ctx.fillStyle = fg
  ctx.font = '700 36px Montserrat, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(book.title.toUpperCase(), 0, 2)
  ctx.restore()

  // Bottom TS mark
  ctx.fillStyle = fg
  ctx.globalAlpha = 0.85
  ctx.font = '800 22px Montserrat, system-ui, sans-serif'
  ctx.fillText('TS', W / 2, H - 48)
  ctx.globalAlpha = 1

  applyPaperGrain(ctx, W, H, light)
}
