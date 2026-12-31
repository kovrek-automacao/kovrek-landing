import {geometry,contour,lens} from './lens'

const mod=(i,n)=>(i%n+n)%n
// Invert the x component of cubic-bezier(.65,0,.35,1).
function ease(t){
  let lo=0, hi=1
  for(let k=0;k<14;k++){
    const u=(lo+hi)/2
    if(3*u*(1-u)*(.65-.30*u)+u**3<t)lo=u
    else hi=u
  }
  return lo*lo*(3-2*lo)
}

export function mountLens(root,items,folder,open,initial=0){
  const area=root.querySelector('.lens-window')
  const canvas=area.querySelector('canvas')
  const fallback=area.querySelector('.lens-fallback')
  const slots=Array.from(area.querySelectorAll('.lens-tile'),(tile,i)=>({
    tile, label:tile.firstElementChild, caption:tile.lastElementChild,
    line:area.querySelectorAll('.lens-rules path')[i],
    clip:fallback.querySelectorAll('path')[i],
    photo:fallback.querySelectorAll('image')[i]
  }))
  let dims,renderer,frame,timer,position=initial,target=initial,drag,disposed=false
  let suppressClick=false
  let automatic=false,visible=false,paused=false,hover=false,opened=false,focus=false
  const photos=items.map(item=>{
    const img=new Image()
    img.src=folder+item.image+'.webp'
    img.onerror=()=>{
      img.onerror=null
      img.src=folder+item.image+'.png'
    }
    return img
  })
  function paint(){
    const {w,h,width,height,pitch,project,mobile}=dims
    renderer?.begin(dims)
    const center=Math.round(position)
    root.dataset.current=items[mod(center,items.length)].id
    slots.forEach(({tile,label,caption,line,clip,photo},k)=>{
      // Recycle only offscreen slots, retaining focus on the same physical card.
      const delta=mod(k-center+3,7)-3
      const index=mod(center+delta,items.length)
      const item=items[index]
      const x=(center+delta-position)*pitch
      const hidden=Math.abs(x)>w*.5+pitch*.5
      tile.hidden=hidden
      line.style.display=hidden?'none':''
      if(!renderer)photo.style.display=hidden?'none':''
      if(hidden)return
      if(tile.dataset.id!==item.id){
        tile.dataset.id=item.id
        label.textContent=item.label+' · '+item.id
        caption.textContent=item.title
        tile.setAttribute('aria-label','Ver detalhes de '+item.title)
      }
      tile.tabIndex=delta===0?0:-1
      const [left,top]=project(x-width/2,-height/2)
      const [right,end]=project(x+width/2,-height/2)
      const [cx,cy]=project(x,-height/2)
      const tilt=Math.atan2(end-top,right-left)
      const extra=mobile ? 21:24
      const y=Math.min(cy,(top+end)/2)
      tile.style.cssText='left:'+left+'px;width:'+(right-left)+'px;top:'+cy+'px;height:'+(h-2*cy)+'px'
      const dx=cx-left
      label.style.transform='translate('+(dx)+'px,'+(y-cy-extra)+'px) translate(-50%,-50%) rotate('+tilt+'rad)'
      const clearance=Math.min(cx,w-cx)
      const gutter=mobile ? 58 : Math.min(w*.076,118)
      label.style.opacity=Math.max(0,Math.min(1,(clearance-gutter*.73)/(gutter*.42)))
      caption.style.transform='translate('+dx+'px,'+(h-2*cy+32)+'px) translate(-50%,-50%)'
      caption.style.opacity=Math.max(0,1-Math.abs(x/pitch))**1.5
      const edge=x-pitch*.5
      const [ex,ey]=project(edge,-height/2-17)
      const [mx]=project(edge,0)
      line.setAttribute('d','M'+ex+','+ey+' Q'+(2*mx-ex)+','+h/2+' '+ex+','+(h-ey))
      if(renderer){
        renderer.draw(index,x)
      }else{
        clip.setAttribute('d',contour(dims,x))
        const src=photos[index].src
        if(photo.getAttribute('href')!==src)photo.setAttribute('href',src)
        const t=Math.min(top,end,cy)
        photo.setAttribute('x',left-2)
        photo.setAttribute('y',t-1)
        photo.setAttribute('width',right-left+4)
        photo.setAttribute('height',h-2*t+2)
      }
    })
  }
  function resize(){
    dims=geometry(area.clientWidth,area.clientHeight)
    if(dims.w>0)paint()
  }
  function schedule(){
    clearTimeout(timer)
    if(automatic&&visible&&!paused&&!hover&&!focus&&!opened&&!drag&&!frame&&!document.hidden&&items.length>1)
      timer=setTimeout(()=>move(target+1),850)
  }
  function move(next){
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    target=next
    const from=position,start=performance.now()
    function tick(now){
      const t=automatic?Math.min(1,Math.max(0,(now-start)/560)):1
      position=t===1?target:from+(target-from)*ease(t)
      paint()
      if(t<1)frame=requestAnimationFrame(tick)
      else{
        frame=0
        if(focus&&area.contains(document.activeElement))
          area.querySelector('.lens-tile[tabindex="0"]')?.focus({preventScroll:true})
        schedule()
      }
    }
    tick(start)
  }

  const ro=new ResizeObserver(resize)
  const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()})
  ro.observe(area)
  io.observe(root)
  const events=new AbortController()
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:events.signal})
  on(document,'visibilitychange',schedule)
  on(area,'pointermove',e=>{
    if(e.pointerType==='mouse'&&!drag){
      const over=!!e.target.closest('.lens-tile')
      if(over!==hover){hover=over;schedule()}
    }
  })
  on(area,'pointerleave',()=>{hover=false;schedule()})
  on(root,'focusin',e=>{focus=e.target.matches(':focus-visible');schedule()})
  on(root,'focusout',()=>{focus=false;schedule()})
  on(area,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    const tile=e.target.closest('.lens-tile')
    if(!tile)return
    cancelAnimationFrame(frame)
    frame=0
    suppressClick=false
    drag={x:e.clientX,start:position,id:e.pointerId,moved:false}
    tile.setPointerCapture(e.pointerId)
    schedule()
  })
  on(area,'pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x
    if(!drag.moved&&Math.abs(dx)<6)return
    drag.moved=true
    position=drag.start-dx/dims.pitch
    paint()
  })
  function release(e){
    if(!drag||e.pointerId!==drag.id)return
    const {start,moved}=drag
    drag=null
    if(moved||e.type==='pointercancel'){
      suppressClick=true
      const distance=position-start
      move(Math.round(position+Math.sign(distance)*.24))
    }else{
      move(Math.round(position))
    }
  }
  on(area,'pointerup',release)
  on(area,'pointercancel',release)
  on(area,'click',e=>{
    const tile=e.target.closest('.lens-tile')
    // On touch devices opening at pointerup would send the subsequent click
    // to the new dialog backdrop, immediately closing the detail.
    if(!tile||(suppressClick&&e.detail!==0))return
    open(items.find(item=>item.id===tile.dataset.id))
  })
  function setRenderer(next){
    renderer=next
    root.dataset.renderer=renderer?'webgl2':'svg'
    fallback.style.display=renderer?'none':'block'
    canvas.hidden=!renderer
    resize()
  }
  on(canvas,'webglcontextlost',event=>{event.preventDefault();setRenderer(null)})
  on(canvas,'webglcontextrestored',()=>setRenderer(lens(canvas,photos)))
  resize()
  Promise.all(photos.map(img=>img.decode())).then(()=>{
    if(!disposed)setRenderer(lens(canvas,photos))
  }).catch(()=>{if(!disposed)setRenderer(null)})
  return {
    shift(dir){move(target+dir)},
    configure(motion,hold,detail){
      automatic=motion
      paused=hold
      opened=detail
      if(!motion&&frame)move(target)
      schedule()
    },
    destroy(){
      disposed=true
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      events.abort()
      renderer?.destroy()
    }
  }
}
