import {icon} from './icons.js'
import {mountSeasons} from './seasonal-theme.js'
import {mountPet} from './pet.js'
import {mountSolar} from './sky.js'

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const root = document.documentElement
const hero = $('.hero')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const read = (key, session = false) => {
  try { return (session ? sessionStorage : localStorage).getItem('academy.' + key) }
  catch { return null }
}
function write(key,value,session = false) {
  try { (session ? sessionStorage : localStorage).setItem('academy.' + key,value) }
  catch { return false }
}
function setMotion() {
  const isLite = root.dataset.lite === 'on'
  root.dataset.motion = reduced.matches || isLite || read('motion') === 'off' ? 'off' : 'on'
  const motionInput = $('#motion')
  if (motionInput) {
    motionInput.disabled = reduced.matches || isLite
    motionInput.checked = root.dataset.motion === 'on'
    motionInput.parentElement.title = reduced.matches ? 'Thiết bị đang bật giảm chuyển động' : ''
  }
  $('.vista')?.style.removeProperty('--lift')
}
setMotion()
root.dataset.pet = read('pet') === 'off' ? 'off' : 'on'
if ($('#pet')) $('#pet').checked = root.dataset.pet === 'on'
if ($('#motion')) $('#motion').onchange = event => {
  write('motion',event.target.checked ? 'on' : 'off')
  setMotion()
}
if ($('#pet')) $('#pet').onchange = event => {root.dataset.pet = event.target.checked ? 'on' : 'off'}
new MutationObserver(() => {
  if ($('#pet')) $('#pet').checked = root.dataset.pet === 'on'
  write('pet',root.dataset.pet)
}).observe(root,{attributes:true,attributeFilter:['data-pet']})
new MutationObserver(setMotion).observe(root,{attributes:true,attributeFilter:['data-lite']})
reduced.addEventListener('change',setMotion)
all('[data-icon]').forEach(el => {el.innerHTML = icon(el.dataset.icon)})
const header = $('#top')
const toggle = $('#hamburger')
const menu = $('#navigation')
function closeGroups(keep) {
  menu.querySelectorAll('details[open]').forEach(item => {
    if(item !== keep) item.open = false
  })
}
function toggleMenu(open) {
  header.classList.toggle('menu-open',open)
  toggle.setAttribute('aria-expanded',String(open))
  toggle.setAttribute('aria-label',open ? 'Đóng menu' : 'Mở menu')
  toggle.innerHTML = icon(open ? 'close':'menu')
  if(!open) closeGroups()
}
toggle.onclick = () => toggleMenu(!header.classList.contains('menu-open'))
document.addEventListener('click',event => {
  if(toggle.contains(event.target)) return
  if(menu.contains(event.target) && !event.target.closest('a')) {
    closeGroups(event.target.closest('details'))
  } else if(header.classList.contains('menu-open')) toggleMenu(false)
  else closeGroups()
})
header.addEventListener('focusout',e => {if(e.relatedTarget && !header.contains(e.relatedTarget)) toggleMenu(false)})
matchMedia('(max-width:1023px)').addEventListener('change',()=>toggleMenu(false))
document.addEventListener('keydown',e => {
  if(e.key !== 'Escape' || $('dialog[open]')) return
  const group = $('nav details[open]')
  if(group) {closeGroups(); group.querySelector('summary').focus()}
  else if(header.classList.contains('menu-open')) {toggleMenu(false);toggle.focus()}
  else if(hero.classList.contains('opening')) finishIntro()
  else if(hero.classList.contains('expanded')) $('#expand')?.click()
})
const track=document.createElement('span')
track.className='track'
track.setAttribute('aria-hidden','true')
menu.prepend(track)
const items=all('nav>a,nav summary')
const areas=[$('#chuong-trinh'),$('#cac-cap-hoc'),$('#rewardShowcaseSection'),$('#doi-ngu')].filter(Boolean)
let preview
function updateTrack(){
  const position=areas.filter(section=>section.getBoundingClientRect().top<innerHeight*.43).length-1
  const current=items[[2,0,1,5][position]]
  items.forEach(el=>{
    if(el===current)el.setAttribute('aria-current','location')
    else el.removeAttribute('aria-current')
  })
  const active=preview||$('nav details[open] summary')||current
  track.hidden=!active
  if(!active)return
  const bounds=active.getBoundingClientRect()
  track.style.setProperty('--start',bounds.left-menu.getBoundingClientRect().left-1+'px')
  track.style.setProperty('--span',bounds.width+'px')
}
items.forEach(item=>{
  item.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'){preview=item;updateTrack()}
  })
  item.addEventListener('pointerleave',()=>{preview=null;updateTrack()})
})
// Smooth desktop hover-to-open mega menus with 160ms intent delay
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  menu.querySelectorAll('details').forEach(det => {
    let closeT = 0
    det.addEventListener('pointerenter', () => {
      clearTimeout(closeT)
      closeGroups(det)
      det.open = true
      updateTrack()
    })
    det.addEventListener('pointerleave', () => {
      clearTimeout(closeT)
      closeT = setTimeout(() => {
        det.open = false
        updateTrack()
      }, 160)
    })
  })
}
items.forEach((item,i)=>item.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  closeGroups()
  items[(i+(e.key==='ArrowLeft'?-1:1)+items.length)%items.length].focus()
}))
menu.addEventListener('toggle',updateTrack,true)
new ResizeObserver(updateTrack).observe(menu)
document.fonts.ready.then(updateTrack)
const vista = $('.vista')
function scrollFrame(){
  header.classList.toggle('compact',scrollY > 45)
  updateTrack()
  if(scrollY < hero.clientHeight && root.dataset.motion === 'on') vista.style.setProperty('--lift',scrollY*.13+'px')
}
scrollFrame()
window.addEventListener('scroll',scrollFrame,{passive:true})
const observer = new IntersectionObserver(entries => entries.forEach(entry=>{
  if(entry.isIntersecting) {
    entry.target.classList.add('revealed')
    observer.unobserve(entry.target)
  }
}),{threshold:.1})
all('.rise').forEach(el=>observer.observe(el))

const grades = (base, suffix='', label='Lớp') => [10,11,12].map(n=>[label+' '+n,'/'+base+n+suffix])
const learning = {
  tieuhoc:[
    ['maths','Toán tư duy',[['Xem khóa học','/teenschools-preview/course_detail.html?course=toan_tuduy']]],
    ['code','Lập trình Scratch',[['Scratch 3.0','/teenschools-preview/hoc_scratch.html'],['Thực hành','/teenschools-preview/scratch.html']]]
  ],
  thcs:[
    ['maths','Toán THCS',[['Xem khóa học','/teenschools-preview/course_detail.html?course=toan_thcs']]],
    ['physics','Khoa học tự nhiên',[['Xem khóa học','/teenschools-preview/course_detail.html?course=khtn_thcs']]],
    ['code','Lập trình Python',[['Python cơ bản','/teenschools-preview/hoc_python.html'],['Thực hành','/teenschools-preview/python.html']]]
  ],
  thpt:[
    ['physics','Vật lý',[['Lớp 10 · 32 bài','/teenschools-preview/hoc_vatly10_online.html'],['Lớp 11 · 34 bài','/teenschools-preview/hoc_vatly11_online.html'],['Lớp 12 · 37 bài','/teenschools-preview/hoc_vatly12_online.html']]],
    ['maths','Toán học',[['Lớp 10','/teenschools-preview/hoc_toan10_online.html'],...grades('/teenschools-preview/luyentoan.html?grade=').slice(1)]],
    ['flask','Hóa học',grades('/teenschools-preview/hoc_hoahoc_online.html?grade=')],
    ['code','Lập trình',[['Python · 2 bài','/teenschools-preview/hoc_python.html'],['DSA · 2 bài','/teenschools-preview/hoc_python_dsa.html'],['Scratch · 2 bài','/teenschools-preview/hoc_scratch.html']]]
  ]
}
function chooseLevel(level) {
  all('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===level)))
  $('#road').href='/teenschools-preview/roadmap.html?level='+level
  $('#courses').innerHTML=learning[level].map(([symbol,name,links],index)=>
    `<details name="subject"${index===0?" open":""}><summary><i data-icon="${symbol}">${icon(symbol)}</i>${name}<i data-icon="plus">${icon('plus')}</i></summary><div>${links.map(([text,url])=>`<a href="${url}">${text}</a>`).join('')}</div></details>`).join('')
}
chooseLevel('thpt')
const levels=all('[data-level]')
levels.forEach((el,i)=>{
  el.onclick=()=>chooseLevel(el.dataset.level)
  el.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault()
    const next=levels[(i+(e.key==='ArrowLeft'?-1:1)+levels.length)%levels.length]
    next.focus()
    next.click()
  }
})
let lessons
let activeCourse = ''
const search = $('#libSearch')
const chips = all('#libChips button')
const libClose = $('#libClose')
const results = $('#results')
const courseNames = {
  vatly10_online: 'Vật lý 10',
  vatly11_online: 'Vật lý 11',
  vatly12_online: 'Vật lý 12',
  python: 'Python',
  python_dsa: 'Python DSA',
  scratch: 'Scratch'
}
const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu,'').replaceAll('đ','d')
function setCourseChip(course){
  activeCourse = course || ''
  chips.forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.course === activeCourse)))
}
function listLessons(){
  if(!lessons) return
  const q=fold(search.value.trim())
  const fragment = document.createDocumentFragment()
  for(const [url,title] of Object.entries(lessons)){
    const id=url.split('.')[0].slice(4)
    const course=courseNames[id] || id
    if(activeCourse && activeCourse!==id || !fold(course+' '+title).includes(q)) continue
    const a=document.createElement('a')
    const wrap=document.createElement('div')
    wrap.className='res-main'
    const label=document.createElement('span')
    label.textContent=course
    wrap.append(label,title)
    a.href='/'+url
    a.append(wrap)
    fragment.append(a)
  }
  if(!fragment.childNodes.length){
    const empty=document.createElement('div')
    empty.className='psearch__empty'
    empty.textContent='Không thấy bài phù hợp. Thử tên khác hoặc đổi môn học.'
    fragment.append(empty)
  }
  results.replaceChildren(fragment)
  results.scrollTop=0
}
search.oninput=listLessons
chips.forEach(btn=>{
  btn.onclick=()=>{setCourseChip(btn.dataset.course);listLessons()}
})
if(libClose) libClose.onclick=()=>$('#library').close()
search.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    e.preventDefault()
    e.stopPropagation()
    if(search.value){search.value='';listLessons()}
    else $('#library').close()
  }
})
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault()
    const dlg=$('#library')
    if(dlg.open) dlg.close()
    else {search.value='';setCourseChip('');dlg.showModal();library()}
  }
})
async function library(){
  if(!lessons){
    results.textContent='Đang mở danh sách…'
    try{
      const response=await fetch('/teenschools-preview/assets/academy/lessons.json')
      if(!response.ok)throw new Error('Missing lessons')
      lessons=await response.json()
    }catch{
      results.innerHTML='Chưa tải được bài học. <button class="inline">Thử lại</button>'
      results.querySelector('button').onclick=library
      return
    }
  }
  listLessons()
  search.focus()
}
const movie=$('#cinema video')
movie.onerror=()=>{$('#cinema p').hidden=false}
$('#cinema').onclose=()=>movie.pause()
all('dialog').forEach(dialog=>{
  const close=document.createElement('button')
  close.className='round close'
  close.setAttribute('aria-label','Đóng')
  close.innerHTML=icon('close')
  close.onclick=()=>dialog.close()
  dialog.prepend(close)
  dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom))dialog.close()
  }
})
all('[data-modal]').forEach(trigger=>{trigger.onclick=()=>{
  const type=trigger.dataset.modal
  $('#'+type).showModal()
  if(type==='cinema')movie.play().catch(()=>{movie.controls=true})
  if(type==='library'){
    search.value=''
    setCourseChip(trigger.dataset.course || '')
    library()
  }
}})
$('#consultForm').onsubmit=event=>{
  event.preventDefault()
  const form=event.currentTarget.elements
  const message=[
    'Họ tên: '+form.fullname.value.trim(),
    'Điện thoại: '+form.phone.value.trim(),
    'Khối lớp: '+form.grade.selectedOptions[0].textContent,
    'Chương trình: '+form.program.value,
    form.notes.value.trim()
  ].join('\n')
  location.href='mailto:contact@teenschools.edu.vn?subject='+encodeURIComponent('Tư vấn học thử')+'&body='+encodeURIComponent(message)
}
const stars=$('.glints')
for(let i=1;i<=90;i++){
  const star=document.createElement('b')
  const rand=n=>Math.abs(Math.sin((i+n)*123.45)*43758.5453)%1
  star.style.cssText=`left:${rand(1)*100}%;top:${rand(179)*100}%;--size:${i%15===0?4:rand(219)*1.6+.8}px;animation-delay:-${rand(0)*5}s`
  stars.append(star)
}
function meteorShower(){
  if(root.dataset.motion==='off'||$('.meteor'))return
  for(let n=0;n<12;n++){
    const el=document.createElement('span')
    el.className='meteor'
    el.style.cssText=`left:${20+Math.random()*95}%;top:${Math.random()*30}%;animation-delay:${n*.105}s`
    el.onanimationend=()=>el.remove()
    stars.append(el)
  }
}
let taps=0,timer
$('.brand').onclick=()=>{
  clearTimeout(timer)
  if(++taps===3){meteorShower();taps=0}
  timer=setTimeout(()=>{taps=0},1200)
}
document.addEventListener('keydown',e=>{
  if(e.altKey && e.shiftKey && e.code==='KeyS' && !$('dialog[open]')) {
    hero.scrollIntoView()
    meteorShower()
  }
})
mountSeasons()
mountPet()
new IntersectionObserver(([entry])=>{
  document.body.classList.toggle('reading',!entry.isIntersecting)
}).observe($('.stage'))
let endIntro,leavingIntro=false
function finishIntro(event){
  if(event){event.preventDefault();event.stopPropagation()}
  if(leavingIntro || !hero.classList.contains('opening'))return
  leavingIntro=true
  clearTimeout(endIntro)
  window.__TS_SHOULD_PLAY_INTRO=false
  if(event) window.tsSolar3DEndIntro?.()
  const introEl=$('#intro')
  requestAnimationFrame(()=>{
    introEl.classList.add('leaving')
    hero.classList.remove('opening')
    root.classList.add('ready')
    header.inert=false
    all('main>section:not(.hero),footer,.pet-dock').forEach(el=>{el.inert=false})
    write('intro','yes',true)
  })
  setTimeout(()=>{
    introEl.hidden=true
    introEl.classList.remove('leaving')
    leavingIntro=false
  },430)
}
window.addEventListener('ts:introcomplete',()=>finishIntro())
function intro(){
  if(hero.classList.contains('expanded')) $('#expand')?.click()
  hero.classList.add('opening')
  header.inert=true
  all('main>section:not(.hero),footer,.pet-dock').forEach(el=>{el.inert=true})
  root.classList.remove('ready')
  $('#intro').hidden=false
  $('#pass').focus({preventScroll:true})
  endIntro=setTimeout(()=>finishIntro(),hero.classList.contains('painted')?4600:6500)
}
$('#pass').addEventListener('click',finishIntro)
const dismissBoot = () => root.classList.remove('ts-booting')
setTimeout(dismissBoot, 850)
const atTop = () => (window.scrollY || document.documentElement.scrollTop || 0) < 120
if(root.dataset.motion==='on' && root.dataset.lite!=='on' && !location.hash && !new URLSearchParams(location.search).has('themes') && atTop()) intro()
else { root.classList.add('ready'); dismissBoot() }

// Allow scrolling with wheel/touch to gracefully dismiss the intro too (never lock the user!)
window.addEventListener('wheel',()=>{
  if(hero.classList.contains('opening')) finishIntro()
},{passive:true})
window.addEventListener('touchmove',()=>{
  if(hero.classList.contains('opening')) finishIntro()
},{passive:true})

hero.addEventListener('skyready',()=>{
  dismissBoot()
  if(hero.classList.contains('opening')){
    clearTimeout(endIntro)
    // Safety fallback only; primary trigger is ts:introcomplete locked to the exact 3D camera arrival frame
    endIntro=setTimeout(()=>finishIntro(),4500)
  }
})
mountSolar(hero)
