// Adaptations of React Bits Gooey Nav, SpotlightCard, BorderGlow and Magnet.
// Native elements keep their existing activation, focus and submission logic.
;(()=>{
 const header=$('header'),menu=$('#menu'),nav=$('#principal')
 const links=all('#principal a'),liquid=$('.liquid')
 const fine=matchMedia('(hover:hover) and (pointer:fine)')
 const animate=()=>moving&&!locked&&fine.matches
 function mark(link){
  liquid.style.opacity=link?1:0
  if(!link)return
  const transform='translateX('+link.offsetLeft+'px) scaleX('+link.offsetWidth/100+')'
  for(const part of liquid.querySelectorAll('i'))part.style.transform=transform
 }
 let current=null,hovered=null
 function update(){
  header.classList.toggle('scrolled',scrollY>24)
  const y=scrollY+H*.35
  let next=null
  if(y<bottom){
   if(y>=faqTop)next=links[2]
   else if(y>=menuTop)next=links[1]
   else if(y>=galleryTop)next=null
   else if(y>=(run?(stops[0]-.35)*H:$('#processo').offsetTop))next=links[0]
  }
  if(next===current)return
  current=next
  for(const a of links){
   if(a===current)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  }
  if(!hovered)mark(current)
 }
 function showMenu(open){
  menu.setAttribute('aria-expanded',open)
  nav.classList.toggle('open',open)
  if(open){mark(current);links[0].focus({preventScroll:true})}
 }
 menu.onclick=()=>showMenu(!nav.classList.contains('open'))
 header.addEventListener('focusout',e=>{
  if(!header.contains(e.relatedTarget))showMenu(false)
 })
 document.addEventListener('pointerdown',e=>{if(!header.contains(e.target))showMenu(false)})
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){showMenu(false);menu.focus()}
 })
 header.addEventListener('click',e=>{if(e.target.closest('a'))showMenu(false)})
 for(const link of links){
  link.onpointerenter=()=>{if(animate()){hovered=link;mark(link)}}
  link.onfocus=()=>mark(link)
  // Small drops merge back into the active pill. Only explicit clicks
  // create them, never a keyboard jump or a scroll-driven section change.
  link.addEventListener('click',e=>{
   if(!animate()||!e.detail)return
   for(const side of [-1,1]){
    const drop=document.createElement('b')
    drop.style.left=link.offsetLeft+link.offsetWidth*(side<0 ? .28 : .72)-6+'px'
    drop.style.top=side<0?'5px':'calc(100% - 17px)'
    liquid.append(drop)
    drop.animate([{opacity:1},{opacity:.9,transform:'translate('+side*9+'px,'+side*10+'px)',offset:.4},
     {opacity:0,transform:'translate('+side*16+'px,0)'}],{duration:280,easing:'ease-out'}).onfinish=()=>drop.remove()
   }
  })
 }
 nav.onpointerleave=()=>{hovered=null;mark(current)}
 nav.onfocusout=()=>mark(current)
 addEventListener('scroll',update,{passive:true})
 new ResizeObserver(()=>{update();mark(current)}).observe(nav)
 new ResizeObserver(update).observe(document.body)
 addEventListener('pageshow',update)
 update()

 // One pointer sample and a shared read phase for the nearby cards.
 let frame=0
 for(const panel of all('.listen,.caption dl,.network,.questions')){
  const tiles=[...panel.querySelectorAll(':scope > :not(.routes,.tell)')]
  for(const tile of tiles){
   tile.classList.add('spotlight-card')
   if(!tile.matches('details'))tile.classList.add('border-glow')
  }
  panel.onpointermove=e=>{
   if(!animate()||e.pointerType!=='mouse')return
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    const boxes=tiles.map(el=>el.getBoundingClientRect())
    tiles.forEach(({style},i)=>{
     const {left,top,width,height}=boxes[i]
     const x=e.clientX-left,y=e.clientY-top
     const dx=x-width/2,dy=y-height/2
     const gap=Math.hypot(Math.max(-x,0,x-width),Math.max(-y,0,y-height))
     const edge=Math.max(Math.abs(dx)*2/width,Math.abs(dy)*2/height)
     const presence=clamp(1-gap/80)**2
     style.setProperty('--x',x+'px')
     style.setProperty('--y',y+'px')
     style.setProperty('--angle',Math.atan2(dy,dx)+Math.PI/2+'rad')
     style.setProperty('--light',presence)
     style.setProperty('--edge',presence*clamp((edge-.48)/.52))
    })
   })
  }
  panel.onpointerleave=panel.onpointercancel=()=>{
   cancelAnimationFrame(frame)
   for(const tile of tiles){
    tile.style.removeProperty('--light')
    tile.style.removeProperty('--edge')
   }
  }
 }

 // Only the cover tilts. Native playback controls stay on a flat surface.
 const cover=watch.parentElement
 function flatten(){
  watch.style.removeProperty('--pitch')
  watch.style.removeProperty('--yaw')
 }
 cover.onpointermove=e=>{
  if(!animate()||watch.hidden||e.pointerType!=='mouse'||watch.matches(':focus-visible'))return
  const box=cover.getBoundingClientRect()
  watch.style.setProperty('--pitch',(0.5-(e.clientY-box.top)/box.height)*4+'deg')
  watch.style.setProperty('--yaw',((e.clientX-box.left)/box.width-0.5)*6+'deg')
 }
 cover.onpointerleave=cover.onpointercancel=flatten
 pause.addEventListener('click',flatten)
 reduced.addEventListener('change',flatten)
 for(const row of all('.sector-links a')){
  row.onpointerenter=e=>{
   if(!animate()||e.pointerType!=='mouse')return
   const rect=row.getBoundingClientRect()
   row.style.setProperty('--from',e.clientY<rect.top+rect.height/2?'-100%':'100%')
  }
 }

 // Separate translate from the press scale. No per-frame layout reads.
 const magnets=all('header .ink,.actions .primary,.tell')
 let owner=null
 function release(){
  if(!owner)return
  owner.style.translate=''
  owner.style.removeProperty('--glint-x')
  owner.style.removeProperty('--glint-y')
  owner.removeAttribute('data-magnet-active')
  owner=null
 }
 for(const button of magnets){
  button.onpointermove=e=>{
   if(!animate()||button.matches(':focus-visible')||e.pointerType!=='mouse'||e.buttons)return
   if(owner!==button){release();owner=button}
   const rect=button.getBoundingClientRect()
   // Specular edge and the magnetic pull use one local pointer sample.
   const px=e.clientX-rect.left,py=e.clientY-rect.top
   button.style.setProperty('--glint-x',px+'px')
   button.style.setProperty('--glint-y',py+'px')
   const x=(px-rect.width/2)/16
   const y=(py-rect.height/2)/10
   const limit=Math.max(1,Math.hypot(x,y)/4)
   button.setAttribute('data-magnet-active','')
   button.style.translate=x/limit+'px '+y/limit+'px'
  }
  for(const event of ['pointerleave','pointercancel','focus','blur','click'])button.addEventListener(event,release)
 }
 addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')release()})
 addEventListener('scroll',release,{passive:true})
 addEventListener('blur',release)
 pause.addEventListener('click',release)
 reduced.addEventListener('change',release)
})()
