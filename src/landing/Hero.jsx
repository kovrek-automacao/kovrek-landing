import {useEffect, useRef, useState} from 'react'
import {createFlow} from './dataFlow'
import {Icon} from './Artwork'

const moments = [
  ['chat','O pedido chega','Posso visitar o imóvel?'],
  ['map','A regra organiza','Há um corretor responsável?'],
  ['team','A equipe confirma','Vamos escolher quem atende.']
]

function DataFlow({motion}) {
  const ref=useRef(null)
  const elapsed=useRef(0)
  const [fallback,setFallback]=useState(false)
  const [renderer,setRenderer]=useState(null)
  useEffect(()=>{
    let alive=true
    if(new URLSearchParams(location.search).get('hero')==='cycles'){
      setRenderer('cycles')
    }else{
      import('./solidFlow').then(module=>{if(alive)setRenderer(module)})
        .catch(()=>{if(alive)setFallback(true)})
    }
    return ()=>{alive=false}
  },[])
  useEffect(()=>{
    if(!fallback && (!renderer || renderer==='cycles'))return
    const canvas=ref.current
    const hero=canvas.closest('section')
    const flow=createFlow(canvas,fallback ? null : renderer.createSolidFlow)
    if(!flow){setFallback(true);return}
    const lost=()=>setFallback(true)
    canvas.addEventListener('webglcontextlost',lost)
    let frame=0,last=0,visible=true,target=0,tilt=0
    let pointer=500,aim=500
    function paint() {
      flow.draw(elapsed.current,tilt,pointer,motion ? Math.min(1,elapsed.current/1.35) : 1)
    }
    function tick(now) {
      const dt=Math.max(0,Math.min(.065,(now-last)/1000))
      last=now
      elapsed.current+=dt
      tilt+=(target-tilt)*(1-Math.exp(-dt*4))
      pointer+=(aim-pointer)*(1-Math.exp(-dt*6))
      paint()
      frame=requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if(!motion || !visible || document.hidden) return
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
    function move(event) {
      if(event.pointerType!=='mouse') return
      aim=event.clientX/innerWidth*1000
      target=event.clientY/innerHeight*2-1
    }
    const leave=()=>{target=0;aim=500}
    function resize() {
      flow.resize()
      paint()
    }
    const observer=new IntersectionObserver(entries=>{
      visible=entries.at(-1).isIntersecting
      sync()
    })
    resize()
    sync()
    const size=new ResizeObserver(resize)
    size.observe(canvas)
    if(motion) {
      observer.observe(canvas)
      hero.addEventListener('pointermove',move)
      hero.addEventListener('pointerleave',leave)
      document.addEventListener('visibilitychange',sync)
      window.addEventListener('pageshow',sync)
    }
    return ()=>{
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      hero.removeEventListener('pointermove',move)
      hero.removeEventListener('pointerleave',leave)
      document.removeEventListener('visibilitychange',sync)
      window.removeEventListener('pageshow',sync)
      canvas.removeEventListener('webglcontextlost',lost)
      flow.dispose()
    }
  },[motion,fallback,renderer])

  if(renderer==='cycles' && !fallback){
    const avif=new URLSearchParams(location.search).get('format')==='avif'
    return <div className="wave-art wave-still" aria-hidden="true">
      <picture>
        {avif && <source type="image/avif" srcSet="assets/fita-cycles.avif"/>}
        <img src="assets/fita-cycles.webp" alt="" onError={()=>setFallback(true)}/>
      </picture>
    </div>
  }

  return <div className="wave-art" aria-hidden="true"><canvas key={String(fallback)} ref={ref}/></div>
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
        <Icon name={icon}/><span>{caption}</span><span className="wave-plus" aria-hidden="true">+</span>
      </button>
      <aside id={'moment-'+i} hidden={i!==open}>
        <strong>{caption}</strong>
        <p>{message}</p>
      </aside>
    </div>)}
  </div>
}

export function Hero({motion}) {
  return <section className="hero wave" aria-labelledby="headline">
    <DataFlow motion={motion}/>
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
    <Example />
  </section>
}
