import {icon} from './icons.js'

const bodies=[
  ['all','Toàn cảnh','Chọn hành tinh hoặc kéo để xoay'],
  ['sun','Mặt Trời','Ngôi sao ở trung tâm Hệ Mặt Trời'],
  ['mercury','Sao Thủy','Hành tinh gần Mặt Trời nhất'],
  ['venus','Sao Kim','Tự quay ngược chiều Trái Đất'],
  ['earth','Trái Đất','Hành tinh thứ ba tính từ Mặt Trời'],
  ['mars','Sao Hỏa','Một năm dài khoảng 1,88 năm Trái Đất'],
  ['jupiter','Sao Mộc','Hành tinh lớn nhất Hệ Mặt Trời'],
  ['saturn','Sao Thổ','Vành đai gồm vô số hạt băng và đá'],
  ['uranus','Sao Thiên Vương','Trục tự quay nghiêng gần 98°'],
  ['neptune','Sao Hải Vương','Hành tinh xa Mặt Trời nhất']
]
export function mountSolar(hero){
  const root=document.documentElement
  const field=hero.querySelector('#tsHeroSlideSolar')
  const mount=hero.querySelector('#tsSolar3DMount')
  const controls=hero.querySelector('#solar-controls')
  const expand=hero.querySelector('#expand')
  const tip=hero.querySelector('#tip')
  let open=false,frozen=false,timeout
  function sync(){
    if(!window.tsSolar3DTogglePause)return
    const off=root.dataset.motion==='off'
    if(off!==frozen){
      window.tsSolar3DTogglePause()
      frozen=off
    }
    field.classList.add('is-active')
    clearTimeout(timeout)
    if(off) timeout=setTimeout(()=>field.classList.remove('is-active'),400)
  }
  const dock=controls.querySelector('[aria-live]')
  function select(index){
    window.tsSolar3DFocus?.(bodies[(index+bodies.length)%bodies.length][0])
    sync()
  }
  function toggle(){
    open=!open
    if(open)window.scrollTo({top:0,behavior:'instant'})
    hero.classList.toggle('expanded',open)
    controls.hidden=!open
    tip.hidden=true
    if (expand) {
      expand.setAttribute('aria-pressed',String(open))
      expand.querySelector('span').textContent=open?'Quay lại':'Hệ Mặt Trời'
      expand.lastElementChild.innerHTML=icon(open?'close':'expand')
    }
    select(0)
  }
  if (expand) expand.onclick=toggle
  controls.querySelectorAll('[data-step]').forEach(btn=>{
    btn.onclick=()=>{
      const id=dock.querySelector('.is-active')?.dataset.bodyId
      const selected=Math.max(0,bodies.findIndex(entry=>entry[0]===id))
      select(selected+Number(btn.dataset.step))
    }
  })
  let x=0,y=0
  mount.addEventListener('pointermove',e=>{
    const box=mount.getBoundingClientRect()
    x=e.clientX-box.left
    y=e.clientY-box.top
    tip.hidden=true
  },true)
  mount.addEventListener('pointerleave',()=>{tip.hidden=true})
  mount.addEventListener('pointerup',()=>{tip.hidden=true;sync()})
  mount.addEventListener('wheel',e=>{if(!open)e.stopPropagation()},{capture:true,passive:true})
  window.setSolarHud=text=>{
    const [name,...info]=text.split(' · ')
    if(!open || dock.querySelector('[data-body-id="all"].is-active')){
      tip.textContent=[name,...info.slice(0,2)].join(' · ')
      tip.hidden=false
      const edge=Math.min(mount.clientWidth,innerWidth-mount.getBoundingClientRect().left)
      const left=Math.max(8,Math.min(x+14,edge-tip.offsetWidth-8))
      const top=Math.max(8,Math.min(y+14,mount.clientHeight-tip.offsetHeight-8))
      tip.style.transform='translate('+left+'px,'+top+'px)'
    }
  }
  window.resetSolarHud=()=>{tip.hidden=true}
  function ready(){
    if(hero.classList.contains('painted'))return
    if(mount.querySelector('canvas')){
      dock.id='tsSolar3DFullDock'
      dock.replaceChildren(...bodies.map(([id,name,info])=>{
        const entry=document.createElement('span')
        entry.dataset.bodyId=id
        entry.classList.toggle('is-active',id==='all')
        const title=document.createElement('strong')
        title.textContent=name
        entry.append(title,info)
        return entry
      }))
    }
    hero.classList.add('painted')
    hero.dispatchEvent(new Event('skyready'))
    sync()
  }
  const watch=new MutationObserver(()=>{
    if(!mount.querySelector('canvas') && !document.querySelector('#tsSolarCssFallback').style.display)return
    watch.disconnect()
    requestAnimationFrame(()=>requestAnimationFrame(ready))
  })
  watch.observe(field,{childList:true,subtree:true,attributes:true,attributeFilter:['style']})
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-motion']})
  new ResizeObserver(sync).observe(mount)
  let loaded=false
  function start(){
    if(loaded)return
    loaded=true
    window.__TS_SHOULD_PLAY_INTRO=hero.classList.contains('opening')
    import('/teenschools-preview/assets/js/solar_system_3d.js')
  }
  start()
}
