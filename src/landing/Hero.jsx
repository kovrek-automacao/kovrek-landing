import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {cycleLabels} from '../data/bottlenecks'
import {BrandGlyph as Icon} from './BrandGlyph'

const moments = [
  ['chat','O pedido chega','Posso visitar o imóvel?'],
  ['map','A regra organiza','Há um corretor responsável?'],
  ['team','A equipe confirma','Vamos escolher quem atende.']
]

function useStageTilt() {
  const stage=useRef(null)
  useEffect(()=>{
    const el=stage.current
    const media=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    let frame=0,x=0,y=0,tx=0,ty=0
    function tick(){
      x+=(tx-x)*.105
      y+=(ty-y)*.105
      const settled=Math.abs(tx-x)+Math.abs(ty-y)<.006
      if(settled){x=tx;y=ty}
      el.style.transform=x||y ? `perspective(1300px) rotateX(${x}deg) rotateY(${y}deg)` : ''
      frame=settled?0:requestAnimationFrame(tick)
    }
    function aim(e){
      if(!media.matches||e.pointerType==='touch')return
      const {left,top,width,height}=el.parentElement.getBoundingClientRect()
      const limit=v=>Math.max(-3,Math.min(3,v))
      tx=limit(3-6*(e.clientY-top)/height)
      ty=limit(6*(e.clientX-left)/width-3)
      if(!frame)frame=requestAnimationFrame(tick)
    }
    function reset(){
      tx=ty=0
      if(!media.matches)x=y=0
      if(!frame)frame=requestAnimationFrame(tick)
    }
    const area=el.parentElement
    area.addEventListener('pointermove',aim)
    area.addEventListener('pointerleave',reset)
    media.addEventListener('change',reset)
    return ()=>{
      cancelAnimationFrame(frame)
      area.removeEventListener('pointermove',aim)
      area.removeEventListener('pointerleave',reset)
      media.removeEventListener('change',reset)
    }
  },[])
  return stage
}

const poster='assets/header-m-poster.webp?v=m-vortex-1'

function smooth(time,start,end) {
  const t=Math.min(1,Math.max(0,(time-start)/(end-start)))
  return t*t*(3-2*t)
}

// Every badge and cube uses the presented frame, including after a seek,
// background-tab suspension or dropped frames. Never run a second clock.
function followVideo(video,timeline) {
  const stage=video.closest('.wave-art')
  const badges=[...stage.querySelectorAll('.m-label')]
  const {frames,fps,windows,seconds}=timeline
  let last=-1,cycle=0,token,active=''
  const native=typeof video.requestVideoFrameCallback==='function'
  function paint(mediaTime){
    const frame=Math.min(frames.length-1,Math.max(0,Math.round(mediaTime*fps)))
    if(frame===last)return
    // Chrome can present frame zero while the loop's internal seek is pending.
    // Count the wrap on the presented frame, regardless of the seek event order.
    if(last>=frames.length-fps&&frame<fps)cycle=(cycle+1)%7
    last=frame
    stage.dataset.frame=String(frame)
    stage.dataset.cycle=String(cycle)
    const t=frame/fps
    const lift=smooth(t,11.4,windows[0][3])*(1-smooth(t,windows[1][6],seconds))
    stage.style.setProperty('--lift-art',lift)
    stage.style.setProperty('--intake',smooth(t,0,.8)*(1-smooth(t,windows[1][1],windows[1][2])))
    // In the short handoffs, finish one set of labels before showing the next.
    const batch=frames[frame].find(({kind,group})=>{
      const [enter,,arrival,release,read,,end]=windows[group]
      return kind==='in' ? t>=enter && t<arrival-.2 : t>=read-(read-release)*.44 && t<end
    })
    if(!batch){
      if(active)badges.forEach(el=>{el.hidden=true})
      active=''
      return
    }
    const {group,kind,points}=batch
    const out=kind==='out'
    const [enter,move,arrival,release,read,fade,end]=windows[group]
    const key=cycle+':'+group+kind
    if(active!==key){
      active=key
      const trio=cycleLabels(cycle)[group]
      badges.forEach((el,i)=>{
        const {short,resolved,full}=trio[i]
        el.className='m-label '+(out?'m-resolved':'m-issue')
        el.dataset.pair=String(cycle*6+group*3+i)
        el.dataset.full=full
        el.lastElementChild.textContent=out?resolved:short
        el.hidden=false
      })
    }
    const entering=out?smooth(t,read-(read-release)*.44,read):smooth(t,enter,enter+.8)
    const leaving=out?smooth(t,fade,end):smooth(t,move,arrival-.2)
    const opacity=entering*(1-leaving)
    const scale=out ? .68+.32*opacity : 1-.65*leaving
    for(const [i,el] of badges.entries()){
      let [x,y]=points[i]
      // Keep the three lanes distinct while the cubes wind inward. Follow the
      // projected anchor exactly on the settled frames, including both exits.
      if(!out){
        const [homeX,homeY]=frames[Math.round((enter+.8)*fps)][0].points[i]
        x=Math.max(homeX-.008,Math.min(homeX+.105,x))
        y=Math.max(homeY-.009,Math.min(homeY+.009,y))
      }
      el.style.left=x*100+'%'
      el.style.top=y*100+'%'
      el.style.opacity=opacity
      el.style.filter=opacity===1?'none':`blur(${(1-opacity)*8}px)`
      el.style.setProperty('--label-scale',scale)
    }
  }
  function next(){
    token=native?video.requestVideoFrameCallback((_,info)=>{
      paint(info.mediaTime)
      next()
    }):requestAnimationFrame(()=>{
      if(video.readyState>=2)paint(video.currentTime)
      next()
    })
  }
  function seek(){paint(Math.floor(video.currentTime*fps+.0001)/fps)}
  video.addEventListener('seeked',seek)
  video.addEventListener('loadeddata',seek)
  if(video.readyState>=2)seek()
  next()
  return ()=>{
    video.removeEventListener('seeked',seek)
    video.removeEventListener('loadeddata',seek)
    if(native)video.cancelVideoFrameCallback(token)
    else cancelAnimationFrame(token)
    stage.style.removeProperty('--lift-art')
    stage.style.removeProperty('--intake')
  }
}

function AnimatedMark({timeline,onError}){
  const ref=useRef(null)
  useLayoutEffect(()=>followVideo(ref.current,timeline),[timeline])
  return <>
    <video ref={ref} width="1200" height="800" poster={poster}
      autoPlay muted loop playsInline preload="auto" onError={onError}>
      <source src="assets/header-m-vortex.mp4" type="video/mp4"/>
      <source src="assets/header-m-vortex.webm" type="video/webm"/>
    </video>
    {[0,1,2].map(i=><span key={i} hidden className="m-label" data-lane={i}>
      <Icon name="check"/><span/>
    </span>)}
  </>
}

function ModularMark() {
  const stage=useStageTilt()
  const [timeline,setTimeline]=useState(null)
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    let controller
    function load(){
      controller?.abort()
      if(motion.matches){
        setTimeline(null)
        return
      }
      controller=new AbortController()
      const {signal}=controller
      fetch('assets/header-m-anchors.json',{signal})
        .then(response=>response.ok?response.json():null)
        .then(data=>{if(!signal.aborted&&data?.frames?.length)setTimeline(data)})
        .catch(()=>{if(!signal.aborted)setTimeline(null)})
    }
    load()
    motion.addEventListener('change',load)
    return ()=>{
      controller?.abort()
      motion.removeEventListener('change',load)
    }
  },[])
  return <div className="wave-art" role="img"
    aria-label="Gargalos de clínicas, energia solar e imobiliárias se organizam no M da MaatUp. Cada pedido recebe uma resposta.">
    <div className="m-plane" ref={stage} aria-hidden="true">
      {timeline?<AnimatedMark timeline={timeline} onError={()=>setTimeline(null)}/>:
        <img src={poster} fetchPriority="high" width="1800" height="1200" alt=""/>}
    </div>
  </div>
}

function Example() {
  const [open,setOpen] = useState(-1)
  const group = useRef(null)
  useEffect(() => {
    if (open < 0) return
    function dismiss(event) {
      if (event.type === 'keydown' ? event.key === 'Escape' : !group.current.contains(event.target)) setOpen(-1)
    }
    const events = ['pointerdown','focusin','keydown']
    events.forEach(name => document.addEventListener(name,dismiss))
    return () => events.forEach(name => document.removeEventListener(name,dismiss))
  },[open])
  return <div ref={group} className="wave-steps" role="group" aria-label="Exemplo de um pedido de visita em três momentos">
    {moments.map(([icon,caption,message],i) => <div key={icon} className="wave-step">
      <button type="button" aria-expanded={i===open} aria-controls={'moment-'+i}
        onClick={()=>setOpen(i===open ? -1 : i)}>
        <Icon name={icon}/><span>{caption}</span><Icon name="plus" className="wave-plus"/>
      </button>
      <aside id={'moment-'+i} hidden={i!==open}>
        <strong>{caption}</strong>
        <p>{message}</p>
      </aside>
    </div>)}
  </div>
}

export function Hero() {
  return <section className="hero wave" aria-labelledby="headline">
    <div className="m-stage">
      <div className="wave-copy">
        <h1 id="headline">
          <span><b>Dados em ordem.</b></span>{' '}
          <span><b>O trabalho <em>flui.</em></b></span>
        </h1>
        <p className="wave-lede">Automação sob medida para organizar seus dados e deixar as decisões com sua equipe.</p>
        <div className="wave-actions">
          <a href="#setores">Testar exemplos <Icon name="arrow"/></a>
          <a href="#contato">Conte seu desafio <Icon name="up"/></a>
        </div>
      </div>
      <ModularMark/>
    </div>
    <Example />
  </section>
}
