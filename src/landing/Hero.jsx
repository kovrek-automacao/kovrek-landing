import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {cycleLabels} from '../data/bottlenecks'
import {BrandGlyph as Icon} from './BrandGlyph'

const changes = [
  ['Tarefa repetida','automatizada'],
  ['Informação espalhada','centralizada'],
  ['Demanda parada','com quem resolve'],
  ['Etapa esquecida','lembrada no prazo'],
  ['Retrabalho','feito uma vez só']
]

const moments = [
  ['chat','O gargalo aparece','Posso visitar o imóvel?'],
  ['map','A automação organiza','Há um corretor responsável?'],
  ['team','A equipe decide','Vamos escolher quem atende.']
]

function useStageTilt(motion) {
  const stage=useRef(null)
  useEffect(()=>{
    if(!motion)return
    const el=stage.current
    const media=matchMedia('(hover:hover) and (pointer:fine)')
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
      el.style.transform=''
      area.removeEventListener('pointermove',aim)
      area.removeEventListener('pointerleave',reset)
      media.removeEventListener('change',reset)
    }
  },[motion])
  return stage
}

const cover='assets/hero-ceramic-cover.webp'
const poster='assets/hero-ceramic-still.png'

function smooth(time,start,end) {
  const t=Math.min(1,Math.max(0,(time-start)/(end-start)))
  return t*t*(3-2*t)
}

// Capture the presented frame, never advance labels on an independent timer.
// One three-sector group per film. Both sides read the very same records.
function followVideo(video,{frames,fps,events}) {
  const stage=video.closest('.wave-art')
  const badges=[...stage.querySelectorAll('.m-label')]
  const native=typeof video.requestVideoFrameCallback==='function'
  let last=-1,cycle=0,token
  let trio=cycleLabels(0)[0]
  function paint(mediaTime){
    const frame=Math.max(0,Math.min(frames.length-1,Math.round(mediaTime*fps)))
    if(frame===last)return
    if(last>=frames.length-fps && frame<fps){
      cycle=(cycle+1)%14
      trio=cycleLabels(Math.floor(cycle/2))[cycle%2]
    }
    last=frame
    stage.dataset.frame=String(frame)
    stage.dataset.cycle=String(cycle)
    const {problems,solutions,t}=frames[frame]
    badges.forEach((badge,i)=>{
      const {entry,absorbed,landing,dissolve}=events[i]
      const out=!!solutions[i]
      const point=solutions[i]||problems[i]
      const appear=out?smooth(t,landing-.14,landing+.16):smooth(t,entry+.87,entry+1.09)
      const disappear=out?smooth(t,dissolve,dissolve+.47):smooth(t,absorbed-.91,absorbed-.56)
      const opacity=appear*(1-disappear)
      if(!point||!opacity){
        if(!badge.hidden)badge.hidden=true
        return
      }
      const key=cycle+':'+(out?'out':'in')
      if(badge.dataset.phase!==key){
        badge.dataset.phase=key
        badge.dataset.pair=String(cycle*3+i)
        badge.dataset.full=trio[i].full
        badge.className='m-label '+(out?'m-resolved':'m-issue')
        badge.lastElementChild.textContent=out?trio[i].resolved:trio[i].short
      }
      badge.hidden=false
      badge.style.left=(out?point[0]:Math.max(.218,point[0]))*100+'%'
      badge.style.top=point[1]*100+'%'
      badge.style.opacity=opacity
      badge.style.filter=opacity===1?'none':`blur(${(1-opacity)*6}px)`
      badge.style.setProperty('--label-scale',out ? .82+.18*opacity : 1-.65*disappear)
    })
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
    delete stage.dataset.frame
    delete stage.dataset.cycle
  }
}

function AnimatedMark({timeline,onError}){
  const ref=useRef(null)
  useLayoutEffect(()=>{
    const video=ref.current
    video.muted=true
    const stop=followVideo(video,timeline)
    let visible=false
    function sync(){
      if(!visible||document.hidden)video.pause()
      else if(video.paused)video.play().catch(error=>{
        if(error.name==='NotAllowedError')video.controls=true
      })
    }
    const observer=new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting
      sync()
    })
    observer.observe(video)
    document.addEventListener('visibilitychange',sync)
    const guard=()=>{if(!visible||document.hidden)video.pause()}
    video.addEventListener('playing',guard)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('visibilitychange',sync)
      video.removeEventListener('playing',guard)
      video.pause()
      stop()
    }
  },[timeline])
  return <>
    <video ref={ref} width="1920" height="1280" poster={cover}
      autoPlay muted loop playsInline preload="auto" onError={onError}>
      <source src="assets/hero-ceramic.mp4" type="video/mp4"/>
      <source src="assets/hero-ceramic.webm" type="video/webm"/>
    </video>
    {[0,1,2].map(i=><span key={i} hidden className="m-label" data-lane={i}>
      <Icon name="check"/><span/>
    </span>)}
  </>
}

function ModularMark({motion}) {
  const [allow,setAllow]=useState(false)
  const [failed,setFailed]=useState(false)
  const [timeline,setTimeline]=useState(null)
  const animate=motion&&allow&&!failed
  const stage=useStageTilt(animate)
  useLayoutEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const sync=()=>setAllow(!media.matches)
    sync()
    media.addEventListener('change',sync)
    return ()=>media.removeEventListener('change',sync)
  },[])
  useEffect(()=>{
    if(!animate||timeline)return
    const controller=new AbortController()
    const {signal}=controller
    fetch('assets/hero-ceramic.json',{signal})
      .then(response=>response.ok?response.json():null)
      .then(data=>{
        if(!signal.aborted&&data?.frames?.length===480&&data.events?.length===3)setTimeline(data)
        else if(!signal.aborted)setFailed(true)
      })
      .catch(()=>{if(!signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[animate,timeline])
  return <div className="wave-art" role="img"
    aria-label="Três gargalos entram pelo nó coral, percorrem o M da MaatUp e saem organizados em três blocos turquesa.">
    <div className="m-plane" ref={stage} aria-hidden="true">
      {animate&&timeline?<AnimatedMark timeline={timeline} onError={()=>setFailed(true)}/>:
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet={poster}/>
          <img src={failed?poster:cover} fetchPriority="high" width="1920" height="1280" alt=""/>
        </picture>}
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

export function Hero({motion}) {
  const copy = useRef(null)
  useLayoutEffect(()=>{
    let cleanup, disposed = false
    import('./heroTitle').then(({startHeroTitle})=>{
      if (!disposed) cleanup = startHeroTitle(copy.current)
    }).catch(()=>document.documentElement.classList.remove('title-pending'))
    return ()=>{
      disposed = true
      cleanup?.()
    }
  },[])
  return <section className="hero wave" aria-labelledby="headline">
    <div className="m-stage">
      <div className="wave-copy" ref={copy}>
        <h1 id="headline" aria-label="Do gargalo ao processo em ordem.">
          <span className="wave-rise" aria-hidden="true">Do gargalo ao processo</span>{' '}
          <span className="wave-result">
            <span className="wave-fold" aria-hidden="true">
              {['e','m'].map(c=><span className="fold-text-segment" key={c}>
                <span className="fold-text-piece" data-fold-text={c}>{c}</span>
              </span>)}
            </span>{' '}
            <span className="kw-3d">
              <span className="sr-only">ordem.</span>
              <picture aria-hidden="true">
                <source type="image/webp" srcSet="assets/brand/ordem-3d@2x.webp 2x, assets/brand/ordem-3d@3x.webp 3x"/>
                <img src="assets/brand/ordem-3d.png" alt="" width="660" height="198" fetchPriority="high"/>
              </picture>
            </span>
          </span>
        </h1>
        <p className="wave-changes">
          {changes.map(([before,after],i)=><span key={before} aria-hidden={i!==0}>
            <span>{before}</span> <span>→</span> <span>{after}</span>
          </span>)}
        </p>
        <p className="wave-lede">A MaatUp encontra onde sua operação trava e cria automações sob medida que recebem, organizam e encaminham cada demanda no tempo certo. Sua equipe para de apagar incêndio e volta a decidir.</p>
        <div className="wave-actions">
          <a href="#setores">Encontrar meus gargalos <Icon name="arrow"/></a>
          <a href="#contato">Falar com a MaatUp <Icon name="up"/></a>
        </div>
      </div>
      <ModularMark motion={motion}/>
    </div>
    <Example />
  </section>
}
