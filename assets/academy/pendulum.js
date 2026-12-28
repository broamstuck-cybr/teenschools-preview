import {icon} from './icons.js'

export function mountPendulum(figure) {
  const part = id => figure.querySelector('#'+id)
  const length = part('length')
  const play = part('swing')
  const angle = Math.PI / 18
  const format = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2})
  const swing = part('string').animate(Array.from({length:61},(_,i)=>({
    transform:'rotate('+(10 * Math.cos(2*Math.PI*i/60))+'deg)'
  })),{duration:1000,iterations:Infinity})
  const motionAllowed = () => document.documentElement.dataset.motion === 'on'
  let running = motionAllowed()
  let visible = false
  function sync() {
    if (running && visible) swing.play()
    else swing.pause()
    play.setAttribute('aria-label',running?'Tạm dừng con lắc':'Chạy con lắc')
    play.innerHTML = icon(running?'pause':'play')
  }
  function measure() {
    const metres = Number(length.value)/100
    const radius = metres * 145
    const period = 2 * Math.PI * Math.sqrt(metres/9.81)
    const freq = 1 / period
    const omega = (2 * Math.PI) / period
    const x = radius*Math.sin(angle), y = 22+radius*Math.cos(angle)
    part('thread').setAttribute('d','M210 22v'+radius)
    part('weight').setAttribute('cy',22+radius)
    part('arc').setAttribute('d','M'+(210-x)+' '+y+'a'+radius+' '+radius+' 0 0 0 '+(2*x)+' 0')
    part('metres').value = format.format(metres)+' m'
    length.setAttribute('aria-valuetext',part('metres').value)
    part('period').value = format.format(period)+' s'
    const labT = document.getElementById('labT')
    const labF = document.getElementById('labF')
    const labW = document.getElementById('labW')
    if (labT) labT.value = format.format(period) + ' s'
    if (labF) labF.value = format.format(freq) + ' Hz'
    if (labW) labW.value = format.format(omega) + ' rad/s'
    const osc = document.getElementById('oscWave')
    if (osc) {
      const pts = []
      for (let px = 0; px <= 380; px += 4) {
        const tSec = (px / 380) * 6.5
        const py = 23 - Math.cos((2 * Math.PI * tSec) / period) * 16
        pts.push((px === 0 ? 'M' : 'L') + px + ' ' + py.toFixed(1))
      }
      osc.setAttribute('d', pts.join(' '))
    }
    document.querySelectorAll('#labPresets button').forEach(btn => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.len) === Number(length.value)))
    })
    swing.updatePlaybackRate(1/period)
  }
  document.querySelectorAll('#labPresets button').forEach(btn => {
    btn.addEventListener('click', () => {
      length.value = btn.dataset.len
      measure()
    })
  })
  length.oninput = measure
  play.onclick = () => {running=!running;sync()}
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(figure)
  new MutationObserver(()=>{running=motionAllowed();sync()}).observe(document.documentElement,{attributeFilter:['data-motion']})
  measure()
  sync()
}
