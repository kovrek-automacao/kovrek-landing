import {createLens,optics} from './lens'

const SPEED=45 // CSS pixels per second at 1440px
const GAP=12, SQUEEZE=.2
const mod=(value,length)=>((value%length)+length)%length

function measure(stage){
  const width=stage.clientWidth,height=stage.clientHeight
  const mobile=width<=767
  const cardHeight=mobile?Math.min(width*.61*4/3,height*.76):(height-63)/1.34
  const cardWidth=cardHeight*.75
  const dpr=Math.min(devicePixelRatio,2,Math.sqrt(4500000/(width*height)))
  const top=mobile?13:24,bottom=mobile?13:32
  for(const [key,value] of Object.entries({w:cardWidth,h:cardHeight,top,bottom})){
    stage.style.setProperty('--fc-'+key,value+'px')
  }
  return {...optics(width,height),cardHeight,cardWidth,pitch:cardWidth+GAP,
    dpr,top,bottom,margin:44,speed:Math.max(24,SPEED*width/1440)}
}

export function mountLens(root,open){
  const stage=root.querySelector('.lens-window')
  const canvas=stage.querySelector('.fc-canvas')
  const flat=stage.querySelector('.fc-flat')
  const originals=new Map([...stage.querySelectorAll('.fc-sources>div')].map(el=>[el.dataset.id,el]))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const events=new AbortController()
  const {signal}=events
  let dim,renderer,group,selection,drag,pendingClick,focusIndex=null,slots=[],offset=0,velocity=0,scale=1
  let visible=false,motion=false,modal=false,raf=0,last=null

  function enabled(){
    return motion&&!reduced.matches&&document.documentElement.classList.contains('motion')
  }
  function running(){
    return visible&&!document.hidden&&enabled()&&!modal&&focusIndex===null&&!drag
  }
  function layout(){
    // Tile the infinite strip by index, even when a filter is shorter than the viewport.
    const {pitch,width}=dim
    const length=pitch*group.length
    if(Math.abs(offset)>length*8)offset=mod(offset,length)
    const count=Math.ceil(width/(2*pitch))+1
    const center=Math.round(offset/pitch)
    slots=[]
    for(let i=center-count;i<=center+count;i++){
      const x=i*pitch-offset
      const item=group[mod(i,group.length)]
      slots.push({id:item.id,item,x,caption:Math.max(0,Math.min(1, (.6-Math.abs(x)/pitch)*5))})
    }
  }
  function draw(){
    if(!dim||!visible||document.hidden)return
    layout()
    scale=enabled()?1-SQUEEZE*Math.min(1,Math.abs(velocity)/1500):1
    if(renderer)renderer.draw(slots,dim,scale)
    else {
      // HTML fallback uses the same frame clock and CSS transforms.
      for(const [i,{x,id,caption}] of slots.entries()){
        let el=flat.children[i]
        if(el?.dataset.id!==id){
          const copy=originals.get(id).cloneNode(true)
          if(el)el.replaceWith(copy)
          else flat.append(copy)
          el=copy
        }
        el.style.transform='translate3d('+x+'px,0,0) scale('+scale+')'
        el.lastElementChild.style.opacity=caption
      }
      while(flat.childElementCount>slots.length)flat.lastChild.remove()
    }
  }
  function tick(now){
    raf=0
    if(!running()||!dim)return
    const dt=(now-(last??now))/1000
    last=now
    const decay=Math.exp(-6*dt)
    offset+=dim.speed*dt+velocity*(1-decay)/6
    velocity*=decay
    draw()
    raf=requestAnimationFrame(tick)
  }
  function refresh(){
    cancelAnimationFrame(raf)
    last=null
    if(!enabled())velocity=0
    draw()
    if(dim&&running())raf=requestAnimationFrame(tick)
  }
  function resize(){
    if(!stage.clientWidth||!stage.clientHeight)return
    const units=dim?offset/dim.pitch:offset
    dim=measure(stage)
    offset=units*dim.pitch
    renderer?.resize(dim)
    refresh()
  }
  function snapshot(){
    // Capture before swapping the group. No second WebGL context during the fade.
    if(!dim||!visible||document.hidden||!enabled()||!stage.animate)return
    let layer
    if(renderer){
      draw()
      layer=canvas.cloneNode(false)
      layer.getContext('2d').drawImage(canvas,0,0)
    }else layer=flat.cloneNode(true)
    layer.classList.add('fc-fade')
    stage.querySelector('.fc-fade')?.remove()
    flat.after(layer)
    const animation=layer.animate([{opacity:1},{opacity:0}],{duration:600,easing:'ease-out'})
    animation.onfinish=()=>layer.remove()
  }
  function configure(next,choice,allow,dialog){
    motion=allow
    modal=dialog
    if(choice!==selection){
      selection=choice
      if(group&&next!==group)snapshot()
      group=next
      offset=choice.start*(dim?.pitch??1)
      velocity=0
      focusIndex=null
      drag=null
    }
    refresh()
  }
  function focus(index){
    focusIndex=index
    if(index!==null){
      offset=index*(dim?.pitch??1)
      velocity=0
    }
    refresh()
  }

  function pick(event){
    const rect=stage.getBoundingClientRect()
    const x=event.clientX-rect.left-dim.width/2,y=dim.height/2-event.clientY+rect.top
    const [sx,sy]=renderer?dim.source(x,y):[x,y]
    if(Math.abs(sy)>dim.cardHeight*scale/2)return
    return slots.find(s=>Math.abs(sx-s.x)<dim.cardWidth*scale/2)?.item
  }
  stage.addEventListener('pointerdown',e=>{
    pendingClick=null
    if(!dim||!e.isPrimary||e.button!==0)return
    const item=pick(e)
    if(!item)return
    stage.setPointerCapture(e.pointerId)
    drag={item,id:e.pointerId,start:e.clientX,x:e.clientX,y:e.clientY,at:e.timeStamp}
    velocity=0
    refresh()
  },{signal})
  stage.addEventListener('pointermove',e=>{
    if(!dim)return
    if(!drag){
      stage.style.cursor=pick(e)?'pointer':''
      return
    }
    if(e.pointerId!==drag.id)return
    if(!drag.moved&&Math.hypot(drag.start-e.clientX,drag.y-e.clientY)<6)return
    drag.moved=true
    const dx=drag.x-e.clientX
    offset+=dx
    velocity=Math.max(-1500,Math.min(1500,dx*1000/Math.max(8,e.timeStamp-drag.at)))
    drag.x=e.clientX
    drag.at=e.timeStamp
    draw()
  },{signal})
  function release(e){
    if(!drag||drag.id!==e.pointerId)return
    const {moved,item,at}=drag
    drag=null
    if(e.timeStamp-at>90||e.type!=='pointerup')velocity=0
    if(!moved&&e.type==='pointerup'&&pick(e)===item)pendingClick=item
    refresh()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    stage.addEventListener(name,release,{signal})
  }
  // On touch the browser dispatches click after pointerup. Opening earlier
  // would send that same click to the newly created dialog's backdrop.
  stage.addEventListener('click',e=>{
    if(pendingClick&&e.target===stage)open(pendingClick)
    pendingClick=null
  },{signal})
  const intersection=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    refresh()
  })
  const observer=new ResizeObserver(()=>{
    if(!dim||dim.width!==stage.clientWidth||dim.height!==stage.clientHeight)resize()
  })
  intersection.observe(stage)
  reduced.addEventListener('change',refresh,{signal})
  document.addEventListener('visibilitychange',refresh,{signal})
  function setup(){
    if(signal.aborted)return
    const loaded=[...originals.values()].every(el=>el.querySelector("img").naturalWidth)
    try{renderer=loaded?createLens(canvas,originals):null}
    catch{renderer=null}
    canvas.hidden=!renderer
    flat.replaceChildren()
    resize()
  }
  canvas.hidden=true
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    renderer=null
    canvas.hidden=true
    refresh()
  },{signal})
  canvas.addEventListener('webglcontextrestored',setup,{signal})
  async function load(el){
    const img=el.querySelector('img')
    try{await img.decode()}
    catch{
      el.querySelector('source')?.remove()
      await img.decode().catch(()=>{}) // Keep remaining cards and accessible text available.
    }
  }
  Promise.all([document.fonts.ready,...Array.from(originals.values(),load)]).then(()=>{
    if(signal.aborted)return
    setup()
    observer.observe(stage)
  })
  return {configure,focus,destroy(){
    events.abort()
    intersection.disconnect()
    observer.disconnect()
    cancelAnimationFrame(raf)
    renderer?.destroy()
  }}
}
