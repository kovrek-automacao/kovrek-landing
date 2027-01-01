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
  go:'M5 4H20V19H17V9.1L5.6 20.5L3.5 18.4L14.9 7H5Z',
  close:'M4 6L6 4L12 10L18 4L20 6L14 12L20 18L18 20L12 14L6 20L4 18L10 12Z',
}
function Badge({name,tone='#111113'}){
  return <span className="lens-badge" style={{'--tone':tone}} aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d={glyphs[name]} fill="#fff" fillRule="evenodd"/></svg>
  </span>
}
const filters=[
  ['all','Todos','all','#111113'],
  ['protection','Proteção','shield','#00BDE5'],
  ['sectors','Setores & Comércio','building','#00546C']
]
const groups=Object.fromEntries(filters.map(([key])=>[
  key,items.filter(item=>key==='all'||item.group===key)
]))

function Details({item,contact,close}){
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
      <a href={contact} onClick={close}>Conversar <Badge name="go"/></a>
    </div>
  </dialog>
}

export function LensShowcase({motion,contact='#preco'}){
  const [selection,setSelection]=useState({filter:'all',start:0})
  const [near,setNear]=useState(false)
  const {filter}=selection
  const [detail,open]=useState(null)
  const root=useRef()
  const controller=useRef()
  const group=groups[filter]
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
  },[])

  useLayoutEffect(()=>{
    if(!near)return
    const view=mountLens(root.current,open)
    controller.current=view
    return ()=>view.destroy()
  },[near])
  useLayoutEffect(()=>{
    controller.current?.configure(group,selection,motion,!!detail)
  },[near,group,selection,motion,detail])

  return <section ref={root} className="lens" id="setores" aria-labelledby="lens-title">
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
      <canvas className="fc-canvas" aria-hidden="true"/>
      <div className="fc-flat" aria-hidden="true"/>
      <div className="fc-sources" hidden>
        {near&&items.map(item=><div key={item.id} data-id={item.id}>
          <picture>
            <source type="image/avif" srcSet={'assets/s03/'+item.image+'.avif'}/>
            <img width="1800" height="2400" decoding="async" src={'assets/s03/'+item.image+'.webp'} alt={item.alt}/>
          </picture>
          <span className="fc-label">{item.label} · {item.id}</span>
          <span className="fc-title">{item.title}</span>
        </div>)}
      </div>
      <ul className="fc-access" onBlur={()=>controller.current?.focus(null)}
        onKeyDown={e=>{
          if(!['ArrowLeft','ArrowRight'].includes(e.key))return
          e.preventDefault()
          const buttons=[...e.currentTarget.querySelectorAll('button')]
          const next=buttons.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)
          buttons[(next+buttons.length)%buttons.length].focus({preventScroll:true})
        }}>
        {group.map((item,index)=><li key={item.id}>
          <button type="button" aria-label={'Ver detalhes de '+item.title}
            aria-describedby={'fc-desc-'+item.id} onFocus={()=>controller.current?.focus(index)}
            onClick={()=>open(item)}>{item.title}</button>
          <span id={'fc-desc-'+item.id}>{item.alt}</span>
        </li>)}
      </ul>
      <p className="lens-message">Segurança e operação<span>Feitas sob medida</span></p>
    </div>
    {detail&&<Details item={detail} close={()=>open(null)} contact={contact}/>}
  </section>
}
