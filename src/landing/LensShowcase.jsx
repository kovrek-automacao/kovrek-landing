import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {items} from '../data/section03-items'
import {mountLens} from './lensController'

// Each silhouette occupies a 24-unit grid, with transparent counters where needed.
const glyphs={
  all:'M3 3H11V11H3ZM13 3H21V11H13ZM3 13H11V21H3ZM13 13H21V21H13Z',
  shield:'M12 1.5Q16 4 21 4.8V10Q21 17.5 12 22.5Q3 17.5 3 10V4.8Q8 4 12 1.5ZM6.9 12L10.8 15.9L17.5 9.2L16 7.7L10.8 12.9L8.4 10.5Z',
  building:'M2 21V8L13 3V21H9V16H6V21ZM6 9V12H9V9ZM15 9H21V21H15ZM17 12V15H19V12Z',
  wall:'M2 3H11V8H2ZM13 3H22V8H13ZM2 10H6V14H2ZM8 10H16V14H8ZM18 10H22V14H18ZM2 16H11V21H2ZM13 16H22V21H13Z',
  clinic:'M9 2H15V9H22V15H15V22H9V15H2V9H9Z',
  key:'M9.5 11A6.7 6.7 0 1 1 13 14.5L10 17H7V20H4V22H2V18ZM15 7A2 2 0 1 0 19 7A2 2 0 1 0 15 7Z',
  sun:'M6 12A6 6 0 1 0 18 12A6 6 0 1 0 6 12ZM10 4L12 0L14 4ZM16 5L21 3L19 8ZM20 10L24 12L20 14ZM19 16L21 21L16 19ZM14 20L12 24L10 20ZM8 19L3 21L5 16ZM4 14L0 12L4 10ZM5 8L3 3L8 5Z',
  shop:'M4 3H20L23 9Q22 14 18 11Q15 14 12 11Q9 14 6 11Q2 14 1 9ZM4 14H20V22H4ZM7 16V20H13V16Z',
  modules:'M12 1L22 6L12 11L2 6ZM2 8L11 13V23L2 18ZM13 13L22 8V18L13 23Z',
  next:'M2 10.5H16.3L10.9 5.1L13 3L22 12L13 21L10.9 18.9L16.3 13.5H2Z',
  back:'M22 10.5H7.7L13.1 5.1L11 3L2 12L11 21L13.1 18.9L7.7 13.5H22Z',
  go:'M5 4H20V19H17V9.1L5.6 20.5L3.5 18.4L14.9 7H5Z',
  close:'M4 6L6 4L12 10L18 4L20 6L14 12L20 18L18 20L12 14L6 20L4 18L10 12Z',
  pause:'M5 4H10V20H5ZM14 4H19V20H14Z',
  play:'M6 3L21 12L6 21Z'
}
function Badge({name,tone='#111113'}){
  return <span className="lens-badge" style={{'--tone':tone}} aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d={glyphs[name]} fill="#fff" fillRule="evenodd"/></svg>
  </span>
}
const filters=[
  ['all','Todos','all','#D63B13'],
  ['protection','Proteção','shield','#19B882'],
  ['sectors','Setores & Comércio','building','#587CA1']
]
const slots=[0,1,2,3,4,5,6]
const byFilter=items=>Object.fromEntries(filters.map(([key])=>[key,items.filter(i=>key==='all'||i.group===key)]))

const groups=byFilter(items)
const pilots=byFilter(items.slice(0,2))

function Details({item,contact,close,onContact}){
  const dialog=useRef()
  useEffect(()=>{
    const el=dialog.current
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog className="lens-detail" ref={dialog} aria-labelledby="lens-name"
    onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div>
      <Badge name={item.icon} tone={item.color}/>
      <button type="button" aria-label="Fechar" onClick={close}><Badge name="close"/></button>
      <h3 id="lens-name">{item.title}</h3>
      <p>{item.detail}</p>
      <a href={contact} onClick={()=>{
        if(item.ramo)onContact?.({ramo:item.ramo,area:item.area})
        close()
      }}>Conversar <Badge name="go"/></a>
    </div>
  </dialog>
}

export function LensShowcase({motion,onContact,pilot=false,folder='assets/s03/',contact='#contato'}){
  const [selection,setSelection]=useState({filter:'all',start:0})
  const [near,setNear]=useState(false)
  const {filter,start}=selection
  const [paused,pause]=useState(false)
  const [detail,open]=useState(null)
  const root=useRef()
  const controller=useRef()
  const group=(pilot?pilots:groups)[filter]
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){
        setNear(true)
        observer.disconnect()
      }
    },{rootMargin:'650px'})
    observer.observe(root.current)
    return ()=>observer.disconnect()
  },[])

  // Existing sector links open their matching example, even on a repeat visit.
  useEffect(()=>{
    if(pilot)return
    let frame
    function follow(event){
      const hash=location.hash.slice(1)
      const index=items.findIndex(item=>item.anchor===hash)
      if(index>=0){
        setSelection({filter:'all',start:index})
        open(items[index])
      }else{
        open(null)
        if(!['setores','galeria','explorar-setores'].includes(hash))return
      }
      if(event){
        if(hash!=='setores')root.current.scrollIntoView()
      }else{
        // The animated photo gallery above changes height on hydration.
        frame=requestAnimationFrame(()=>{
          if(location.hash==='#'+hash)root.current.scrollIntoView({behavior:'instant'})
        })
      }
    }
    function repeat(e){
      if(!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&
        e.target.closest('a[href^="#"]')?.hash===location.hash)follow(e)
    }
    follow()
    window.addEventListener('hashchange',follow)
    document.addEventListener('click',repeat)
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('hashchange',follow)
      document.removeEventListener('click',repeat)
    }
  },[pilot])

  useLayoutEffect(()=>{
    if(!near)return
    const view=mountLens(root.current,group,folder,open,start)
    controller.current=view
    return ()=>view.destroy()
  },[near,group,folder,selection])
  useLayoutEffect(()=>{
    controller.current?.configure(motion,paused,!!detail)
  },[near,group,folder,selection,motion,paused,detail])

  const shift=dir=>controller.current?.shift(dir)
  return <section ref={root} className="lens" id="setores" aria-labelledby="lens-title" aria-roledescription="carrossel"
    onKeyDown={e=>{
      if(detail||group.length<2)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        shift(e.key==='ArrowLeft'?-1:1)
      }
    }}>
    <div className="lens-intro">
      <div>
        <p className="lens-eye">01 · Proteção &amp; setores</p>
        <h2 id="lens-title">Proteção real, <em>em cada setor.</em></h2>
      </div>
      <div className="lens-copy">
        <p>Da segurança da operação ao atendimento diário: empresas tradicionais e comércios fora de nicho.</p>
        <div role="group" aria-label="Filtrar cenários" className="lens-filters">
          {filters.map(([id,label,name,tone])=><button key={id} type="button"
            aria-pressed={filter===id} onClick={()=>{if(id!==filter)setSelection({filter:id,start:0})}}><Badge name={name} tone={tone}/>{label}</button>)}
        </div>
      </div>
    </div>
    <div className="lens-window" aria-label="Infraestrutura e segmentos atendidos · Cenários ilustrativos" role="group">
      <canvas aria-hidden="true"/>
      <svg className="lens-fallback" aria-hidden="true">
        <defs>{slots.map(i=><clipPath key={i} id={'lens-'+i}><path/></clipPath>)}</defs>
        {slots.map(i=><image key={i} clipPath={'url(#lens-'+i+')'} preserveAspectRatio="xMidYMid slice"/>)}
      </svg>
      <svg aria-hidden="true" className="lens-rules">{slots.map(i=><path key={i}/>)}</svg>
      {slots.map(i=><button hidden className="lens-tile" type="button" key={i}>
        <span/><span/>
      </button>)}
      <p className="lens-message">Segurança e operação<span>Feitas sob medida</span></p>
    </div>
    <div className="lens-foot">
      <p>Infraestrutura e segmentos atendidos <span>· Cenários ilustrativos</span></p>
      {group.length>1&&<div role="group" aria-label="Navegar pelos cenários">
        <button type="button" aria-label="Anterior" onClick={()=>shift(-1)}><Badge name="back"/></button>
        {motion&&<button type="button" aria-label={paused?'Retomar carrossel':'Pausar carrossel'}
          onClick={()=>pause(!paused)}><Badge name={paused?'play':'pause'}/></button>}
        <button type="button" aria-label="Próximo" onClick={()=>shift(1)}><Badge name="next"/></button>
      </div>}
    </div>
    {detail&&<Details onContact={onContact} item={detail} close={()=>open(null)} contact={contact}/>}
  </section>
}
