// The switcher and the random generator share a single source of samples.
// Fresh exercises exclude the last sample, even when replayed after reload.
function choose(ctx, labels) {
  const previous = Number.isInteger(ctx.previous?.index) && labels[ctx.previous.index] ? ctx.previous.index : 0
  const index = ctx.problem?.index ?? (ctx.fresh
    ? (previous + ctx.rand(1, labels.length - 1)) % labels.length : 0)
  ctx.remember({ index })
  ctx.root.innerHTML = '<div class="wb-visual wb-chem"></div>'
  const samples = document.createElement('div')
  samples.className = 'wb-controls wb-samples'
  for (const [i, label] of labels.entries()) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.setAttribute('aria-pressed', String(i === index))
    button.onclick = () => { if (i !== index) ctx.restart({ index: i }) }
    samples.append(button)
  }
  ctx.root.append(samples)
  return { index, visual: ctx.root.firstElementChild }
}

const decimal = n => n.toFixed(2).replace('.', ',').replace('-', '−')
const scene = (description, content) => `
  <svg role="img" aria-label="${description}" viewBox="0 0 560 240" text-anchor="middle">
    <rect x="4" y="4" width="552" height="232" rx="16" fill="var(--wb-paper, currentColor)" fill-opacity="0.04"/>
    ${content}
  </svg>`

// Rounded standard reduction potentials at 25 °C, relative to the SHE.
const metals = {
  Zn: { E: -0.76, ion: 'Zn²⁺', color: '#9caec0', solution: '#94c8ce' },
  Cu: { E: 0.34, ion: 'Cu²⁺', color: '#e18341', solution: '#209df4' },
  Fe: { E: -0.44, ion: 'Fe²⁺', color: '#879299', solution: '#7ec982' },
  Mg: { E: -2.37, ion: 'Mg²⁺', color: '#a4b8c9', solution: '#94c8ce' },
  Ag: { E: 0.80, ion: 'Ag⁺', color: '#bccbd5', solution: '#94c8ce' }
}

function electrode(symbol, i, active) {
  const { color, solution, ion } = metals[symbol]
  return `<g transform="translate(${i ? 430 : 130} 0)" ${active ? '' : `data-electrode="${i}"`}>
    <defs>
      <linearGradient id="wb-plate-${i}">
        <stop stop-color="${color}"/>
        <stop offset=".36" stop-color="#fff"/>
        <stop offset=".72" stop-color="${color}"/>
        <stop offset="1" stop-color="${color}"/>
      </linearGradient>
    </defs>
    <ellipse cy="207" rx="104" ry="8" fill="currentColor" opacity=".09"/>
    <path d="M-94 86 V190 Q-94 206 -78 206 H78 Q94 206 94 190 V86"
      stroke="var(--wb-ink, currentColor)" fill="var(--wb-paper)" fill-opacity=".72" stroke-width="2.4" opacity=".78"/>
    <ellipse cy="86" rx="94" ry="7" fill="var(--wb-paper)" fill-opacity=".35" stroke="var(--wb-ink, currentColor)" stroke-width="2" opacity=".52"/>
    <path d="M-90 122 H90 V190 Q90 202 78 202 H-78 Q-90 202 -90 190 Z" fill="${solution}" opacity=".43"/>
    <ellipse cy="122" rx="90" ry="6" fill="${solution}" opacity=".65"/>
    <path d="M-80 133h18m-18 15h10m-10 15h18m-18 15h10" stroke="currentColor" stroke-width="2" opacity=".55"/>
    <rect x="-19" y="55" width="43" height="128" rx="4" fill="${color}"/>
    <rect class="chem-plate" x="-24" y="54" width="43" height="127" rx="4"
      stroke="var(--wb-ink, currentColor)" fill="url(#wb-plate-${i})" stroke-width="1.4"/>
    <rect x="-12" y="46" width="24" height="14" rx="4" fill="currentColor"/>
    <text class="chem-data" x="-2" y="101" fill="#111d2e">${symbol}</text>
    <text y="234">${ion}</text>
  </g>`
}

function cell(ctx) {
  const pairs = [['Zn', 'Cu'], ['Fe', 'Cu'], ['Mg', 'Ag']]
  const { index, visual } = choose(ctx, pairs.map(pair => pair.join('/')))
  const [anode, cathode] = pairs[index]
  const a = metals[anode]
  const c = metals[cathode]
  const volts = decimal(c.E - a.E) + ' V'
  const order = (ctx.problem || ctx.fresh) && ctx.rand(0, 1) ? [cathode, anode] : [anode, cathode]
  const right = order[0] === anode
  const wire = right ? 'M130 50 V37 Q130 26 141 26 H419 Q430 26 430 37 V50'
    : 'M430 50 V37 Q430 26 419 26 H141 Q130 26 130 37 V50'
  const notation = `${anode} | ${a.ion} || ${c.ion} | ${cathode}`
  function draw(on) {
    visual.innerHTML = scene(on ? `${notation}, ${volts}` : `Pin ${order.join(' và ')}`, `
      <path d="${wire}" fill="none" stroke="currentColor" stroke-width="5"/>
      ${on ? `<path d="${wire}" fill="none" class="chem-pulse"/>
        <text x="180" y="61">${right ? 'e⁻ →' : '← e⁻'}</text>
        <text x="380" y="61">${right ? 'e⁻ →' : '← e⁻'}</text>` : ''}
      <rect x="213" y="4" width="134" height="46" rx="12" fill="var(--wb-ink)"/>
      <text x="280" y="35" class="chem-data" fill="var(--wb-paper)">${on ? volts : '? V'}</text>
      ${order.map((symbol, i) => electrode(symbol, i, on)).join('')}
      <path d="M193 153 V99 Q193 75 217 75 H343 Q367 75 367 99 V153"
        fill="none" stroke="var(--wb-muted)" stroke-width="20"/>
      <path d="M193 153 V99 Q193 75 217 75 H343 Q367 75 367 99 V153"
        fill="none" stroke="#c2e6de" stroke-width="14"/>
      <text x="280" y="116">KNO₃</text>
      ${on ? `<text x="280" y="156">${right ? '← NO₃⁻' : 'NO₃⁻ →'}</text>
        <text x="280" y="187">${right ? 'K⁺ →' : '← K⁺'}</text>` : ''}
    `)
  }
  draw(false)
  ctx.choices('Chạm vào điện cực âm (anode) của pin.', order, pick => {
    ctx.predict(order[pick] === anode)
    draw(true)
    ctx.explain(`${notation}. ${anode} có thế khử thấp hơn, nhường electron cho mạch ngoài. Electron đi từ ${anode} đến ${cathode}. E°_pin = E°(cathode) − E°(anode) = ${decimal(c.E)} − (${decimal(a.E)}) = ${volts}.`)
  })
  visual.onclick = event => {
    const target = event.target.closest('[data-electrode]')
    if (target) ctx.root.querySelectorAll('.wb-options button')[target.dataset.electrode].click()
  }
}

const solutions = [
  ['HCl', 'HCl + H₂O → H₃O⁺ + Cl⁻', 'Axit mạnh phân li hoàn toàn.'],
  ['CH₃COOH', 'CH₃COOH + H₂O ⇌ CH₃COO⁻ + H₃O⁺', 'Axit yếu chỉ phân li một phần.'],
  ['H₂O', '2H₂O ⇌ H₃O⁺ + OH⁻', 'Nồng độ H₃O⁺ và OH⁻ bằng nhau.'],
  ['NH₃', 'NH₃ + H₂O ⇌ NH₄⁺ + OH⁻', 'Bazơ yếu chỉ phản ứng một phần với nước.'],
  ['NaOH', 'NaOH → Na⁺ + OH⁻', 'Bazơ mạnh phân li hoàn toàn.']
]

function ph(ctx) {
  const { index, visual } = choose(ctx, solutions.map(([name]) => name))
  const [name, reaction, reason] = solutions[index]
  const concentration = ctx.fresh ? 10 ** -ctx.rand(1, 3) : 0.01
  // Ideal dilute solutions. For the two weak electrolytes solve x² = K(C − x).
  const K = 1.8e-5
  const strong = -Math.log10(concentration)
  const weak = -Math.log10((Math.sqrt(K ** 2 + 4 * K * concentration) - K) / 2)
  const pH = [strong, weak, 7, 14 - weak, 14 - strong][index]
  const sample = index === 2 ? 'Nước tinh khiết' : `${name} ${String(concentration).replace('.', ',')} M`
  const colors = ['Vàng', 'Xanh lá', 'Xanh lam']
  const result = pH < 6 ? 0 : pH > 7.6 ? 2 : 1
  const pigments = ['#edba18', '#3ab766', '#2989e6']
  function draw(tested) {
    const color = tested ? pigments[result] : '#90b8c8'
    visual.innerHTML = scene(tested ? `${sample}, pH ≈ ${decimal(pH)}, ${colors[result]}` : sample, `
      <ellipse cx="124" cy="218" rx="100" ry="10" fill="currentColor" opacity=".1"/>
      <path d="M93 20 H155 M99 20 V80 L37 187 Q23 214 52 214 H196 Q225 214 211 187 L149 80 V20"
        stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="var(--wb-paper)"/>
      <path d="M80 126 Q112 111 145 124 T168 126 L206 190 Q217 208 196 208 H52 Q31 208 42 190Z"
        fill="${color}" fill-opacity=".86"/>
      <path d="M110 36 V81 L56 179" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/>
      <path d="M143 40 h-18 M143 56 h-10 M143 72 h-18 M150 95 h-10" stroke="currentColor" stroke-width="2"/>
      ${tested ? '' : '<path d="M124 76 Q100 109 124 109 Q148 109 124 76" fill="var(--wb-accent)"/>'}
      <text x="386" y="50">${sample}</text>
      <text class="chem-data" x="386" y="96">pH ${tested ? '≈ ' + decimal(pH) : '= ?'}</text>
      ${Array.from({ length: 15 }, (_, i) => `<rect x="${244 + i * 19}" y="140" width="17" height="24" rx="4"
        fill="${pigments[i < 6 ? 0 : i > 7 ? 2 : 1]}"/>`).join('')}
      ${tested ? `<path d="M${252 + pH * 19} 137 l-10 -16 h20z"/>` : ''}
      <text x="252" y="194">0</text><text x="385" y="194">7</text><text x="518" y="194">14</text>
    `)
  }
  draw(false)
  ctx.choices(`Nhỏ chỉ thị BTB vào ${sample} ở 25 °C, màu nào sẽ xuất hiện?`, colors, pick => {
    ctx.predict(pick === result)
    draw(true)
    ctx.explain(`${reaction}. ${reason} pH ≈ ${decimal(pH)}. BTB màu vàng dưới pH 6,0, xanh lá gần pH 7 và xanh lam trên pH 7,6.`)
  })
}

const atoms = [
  ['Na', 'Na trong NaCl', [2, 8, 1], [2, 8], ['−1', '+1', '+2'], 1, 'Na nhường 1 electron tạo Na⁺. Số oxi hóa của Na là +1.'],
  ['Cl', 'Cl trong NaCl', [2, 8, 7], [2, 8, 8], ['−1', '+1', '+7'], 0, 'Cl nhận 1 electron tạo Cl⁻. Số oxi hóa của Cl là −1.'],
  ['Fe²⁺', 'Fe trong Fe²⁺', [2, 8, 14, 2], [2, 8, 14], ['+3', '−2', '+2'], 2, 'Fe nhường 2 electron ở phân lớp 4s tạo Fe²⁺. Số oxi hóa bằng điện tích ion, tức +2.'],
  ['Fe³⁺', 'Fe trong Fe³⁺', [2, 8, 14, 2], [2, 8, 13], ['+3', '+2', '−3'], 0, 'Fe nhường 2 electron ở 4s và 1 ở 3d tạo Fe³⁺. Số oxi hóa của Fe là +3.'],
  ['H₂SO₄', 'S trong H₂SO₄', [2, 8, 6], null, ['+4', '+6', '−2'], 1, 'H là +1, O là −2. Phân tử trung hòa nên 2(+1) + x + 4(−2) = 0. Suy ra x = +6. Đây là số oxi hóa hình thức, không có ion S⁶⁺ tự do.']
]

function oxidation(ctx) {
  const { index, visual } = choose(ctx, atoms.map(([name]) => name))
  const [, label, atom, ion, options, answer, reason] = atoms[index]
  const symbol = label.split(' ')[0]
  function draw(verified) {
    const shells = verified && ion ? ion : atom
    const display = verified && ion ? symbol + ['⁺', '⁻', '²⁺', '³⁺'][index] : symbol
    const total = shells.reduce((sum, count) => sum + count, 0)
    visual.innerHTML = scene(`${display}, ${total} electron, phân bố ${shells.join(', ')}`, `
      <g transform="translate(137 120)">
        <circle r="32" fill="var(--wb-ink)"/>
        <text fill="var(--wb-paper)" y="8">${display}</text>
        ${shells.map((count, layer) => {
          const radius = 45 + layer * (62 / (shells.length - 1))
          return `<circle r="${radius}" stroke="currentColor" stroke-width="2" opacity=".4" fill="none"/>
            ${Array.from({ length: count }, (_, n) => `<circle class="chem-ion" cy="-${radius}" r="7"
              transform="rotate(${360 * n / count + 15 * layer})"/>`).join('')}`
        }).join('')}
      </g>
      <text x="399" y="53">${ion && verified ? 'Ion' : 'Nguyên tử'} ${display}</text>
      <text x="399" y="92" class="chem-data">${total} e⁻</text>
      <text x="399" y="141">Phân bố theo lớp</text>
      <text x="399" y="182" class="chem-data">${shells.join(' · ')}</text>
    `)
  }
  draw(false)
  ctx.choices(`Số oxi hóa của ${label} là bao nhiêu?`, options, pick => {
    ctx.predict(pick === answer)
    draw(true)
    ctx.explain(`Bước 1. Phân bố electron của nguyên tử ${symbol} là ${atom.join(', ')}. Bước 2. ${reason}`)
  })
}

export const labs = { oxidation, ph, cell }
