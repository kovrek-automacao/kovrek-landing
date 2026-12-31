import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {Brand, Icon} from './Artwork'
import {navigateGroup, useViewport} from './hooks'
import {steps} from './Method'

const links = [
  ['automacoes','Automações'], ['visao','A MaatUp'], ['processo','Método'], ['setores','Setores'], ['faq','Dúvidas']
]
const examples = [
  ['imobiliarias','Imobiliárias','Encaminhar pedidos de visita'],
  ['clinicas','Clínicas','Reagendar consultas'],
  ['energia','Energia solar','Preparar propostas'],
  ['empresas','Outros setores','Organizar aprovações']
]

function Automations() {
  const [preview,setPreview] = useState(0)
  return <div className="nav-examples">
    <div className="nav-options" style={{'--preview':preview}}>
      {examples.map(([id,name,detail],i)=>
        <a key={id} href={'#'+(id==='empresas'?'contato':id)}
          data-preview={i===preview} onFocus={()=>setPreview(i)}
          onPointerEnter={e=>{if(e.pointerType==='mouse')setPreview(i)}}>
          <strong>{name}</strong><span>{detail}</span><Icon name="up"/>
        </a>)}
      <div className="nav-more">
        <a href="#automacoes">Ver galeria <Icon name="arrow"/></a>
        <a href="#solucoes">Ver painéis <Icon name="arrow"/></a>
      </div>
    </div>
    <div className="nav-photo" aria-hidden="true">
      {examples.map(([id],i)=><img key={id} src={'assets/setores/'+id+'.webp'}
        alt="" decoding="async" loading="lazy" data-preview={i===preview}/>)}
    </div>
  </div>
}

function About() {
  return <div className="nav-stories">
    <a href="#visao">
      <img src="assets/setores/empresas.webp" alt="" loading="lazy"/>
      <Icon name="up"/>
      <strong>Como atuamos</strong><span>Da conversa com a equipe à regra de atendimento.</span>
    </a>
    <a href="#filme">
      <img src="assets/filme-720.webp" alt="" loading="lazy"/>
      <Icon name="play"/>
      <strong>Do pedido à ação</strong><span>Veja o filme da MaatUp em 46 segundos.</span>
    </a>
  </div>
}

function MenuContent({index,setStep}) {
  if (index===0) return <Automations/>
  if (index===1) return <About/>
  return <div className="nav-method">
    {steps.map(({name,icon},i)=><a href="#processo" key={name} onClick={()=>setStep(i)}>
      <Icon name={icon}/>{name}<Icon name="arrow"/>
    </a>)}
  </div>
}

// A critically damped spring shared by the glass and the underline. Keep
// velocity across retargets, including a reversal before the last frame.
function useGlide(ref,motion,rate) {
  const axes = useRef([])
  const frame = useRef(0)
  useLayoutEffect(()=>()=>{
    cancelAnimationFrame(frame.current)
    frame.current = 0
  },[motion])

  return useCallback((targets,instant=false)=>{
    const style = ref.current.style
    const snap = instant || !motion || !axes.current.length
    axes.current = targets.map((goal,i)=>{
      const axis = axes.current[i]
      return snap ? {goal,value:goal,speed:0} : {...axis,goal}
    })
    function paint() {
      const [x,w,h] = axes.current
      style.translate = x.value+'px 0'
      style.width = w.value+'px'
      if (h) style.height = h.value+'px'
    }
    if (snap) {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      paint()
      return
    }
    if (frame.current || axes.current.every(a=>a.value===a.goal && !a.speed)) return
    let last = performance.now()
    function tick(now) {
      const dt = Math.max(0,(now-last)/1000)
      last += dt*1000
      const decay = Math.exp(-rate*dt)
      let moving = false
      for (const axis of axes.current) {
        const delta = axis.value-axis.goal
        const slope = axis.speed+rate*delta
        axis.value = axis.goal+(delta+slope*dt)*decay
        axis.speed = (axis.speed-rate*slope*dt)*decay
        if (Math.abs(axis.value-axis.goal)<.15 && Math.abs(axis.speed)<2) {
          axis.value = axis.goal
          axis.speed = 0
        } else moving = true
      }
      paint()
      frame.current = moving ? requestAnimationFrame(tick) : 0
    }
    frame.current = requestAnimationFrame(tick)
  },[ref,motion,rate])
}

// The copper line tracks the open menu, then returns to the section in view.
function NavMarker({index,nav,motion}) {
  const marker = useRef(null)
  const glide = useGlide(marker,motion,19)
  useLayoutEffect(()=>{
    const node = marker.current
    if (index<0) {
      node.classList.remove('aligned')
      return
    }
    const link = nav.current.querySelectorAll('.nav-link')[index]
    function align() {
      const padding = parseFloat(getComputedStyle(link).paddingInlineStart)
      glide([link.offsetLeft+padding,link.offsetWidth-2*padding],getComputedStyle(node).opacity==='0')
    }
    align()
    if (!node.classList.contains('aligned')) {
      void node.offsetWidth
      node.classList.add('aligned')
    }
    const resize = new ResizeObserver(align)
    resize.observe(nav.current.parentElement)
    resize.observe(link)
    return ()=>resize.disconnect()
  },[index,nav,glide])
  return <span className="nav-marker" ref={marker} aria-hidden="true"/>
}

// One glass surface travels between triggers. Measure the contents at their
// natural size, independent of the shell's in-flight width and height.
function Flyout({active,nav,setStep,motion}) {
  const shell = useRef(null)
  const glide = useGlide(shell,motion,14.5)
  useLayoutEffect(()=>{
    const node = shell.current
    if (active<0) {
      node.classList.remove('shown')
      return
    }
    // Reversing a close should continue from the current size and opacity.
    // Only position instantly when the old surface has completely disappeared.
    const hidden = getComputedStyle(node).visibility==='hidden'
    if (hidden) node.classList.add('placing')
    const panel = node.children[active]
    const trigger = nav.current.querySelectorAll('.nav-link')[active]
    function place(instant=false) {
      const left = trigger.getBoundingClientRect().left - 14
      const x = Math.max(12,Math.min(left,document.documentElement.clientWidth-panel.offsetWidth-14))
      glide([x,panel.offsetWidth+2,panel.offsetHeight+2],instant)
    }
    place(hidden)
    if (hidden) {
      void node.offsetWidth
      node.classList.remove('placing')
    }
    node.classList.add('shown')
    const resize = new ResizeObserver(()=>place())
    const fit = ()=>place(true)
    resize.observe(panel)
    resize.observe(nav.current)
    window.addEventListener('resize',fit)
    return ()=>{
      resize.disconnect()
      window.removeEventListener('resize',fit)
    }
  },[active,nav,glide])

  return <div ref={shell} className="nav-flyout" data-visible={active>=0}>
    {links.slice(0,3).map(([id,label],i)=>
      <div className="nav-pane" key={id} id={'nav-'+id} aria-label={label} role="group"
        inert={active!==i} data-open={active===i}
        data-side={i<active?'left':'right'} onKeyDown={e=>navigateGroup(e,'a',false)}>
        <MenuContent index={i} setStep={setStep}/>
      </div>)}
  </div>
}

export function Header({motion,setStep}) {
  const [compact,setCompact] = useState(false)
  const [open,setOpen] = useState(false)
  const [active,setActive] = useState(-1)
  const [current,setCurrent] = useState(-1)
  const menu = useRef(null)
  const nav = useRef(null)
  const header = useRef(null)
  const timer = useRef(null)
  const pinned = useRef(-1)
  const cancelClose = () => clearTimeout(timer.current)
  const select = useCallback(index=>{
    clearTimeout(timer.current)
    pinned.current = -1
    setActive(index)
  },[])
  const dismiss = useCallback(()=>{
    setOpen(false)
    select(-1)
  },[select])

  useViewport(useCallback(()=>{
    const reached = id => document.getElementById(id)?.getBoundingClientRect().top <= innerHeight*.32
    setCurrent(reached('contato') ? -1 : links.findLastIndex(([id])=>reached(id)))
    header.current.classList.toggle('raised',scrollY>16)
  },[]))

  useLayoutEffect(()=>{
    const media = matchMedia('(max-width: 900px)')
    function sync() {
      dismiss()
      setCompact(media.matches)
    }
    sync()
    media.addEventListener('change',sync)
    return ()=>{
      clearTimeout(timer.current)
      media.removeEventListener('change',sync)
    }
  },[dismiss])

  useEffect(()=>{
    if (open) nav.current.querySelector('.nav-link').focus({preventScroll:true})
  },[open])

  useEffect(()=>{
    if (!open && active<0) return
    function outside(e) {
      if(!nav.current.contains(e.target) && !menu.current.contains(e.target)) dismiss()
    }
    function escape(e) {
      if (e.key!=='Escape') return
      if (active>=0) {
        select(-1)
        nav.current.querySelectorAll('.nav-link')[active].focus({preventScroll:true})
      } else {
        dismiss()
        menu.current.focus({preventScroll:true})
      }
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape)
    window.addEventListener('blur',dismiss)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape)
      window.removeEventListener('blur',dismiss)
    }
  },[open,active,dismiss,select])

  const scrollController = useRef(null)
  useLayoutEffect(()=>()=>scrollController.current?.abort(),[motion])

  function follow(event,id) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    dismiss()
    // Selecting a sector again after changing tabs doesn't fire hashchange.
    if (location.hash==='#'+id && examples.some(([key])=>key===id)) {
      event.preventDefault()
      document.querySelector('.switcher button[aria-controls="'+id+'"]')?.click()
      document.getElementById('setores').scrollIntoView()
      return
    }
    if(id!=='automacoes' || !motion)return
    const gallery=document.getElementById(id)
    if(!gallery)return
    event.preventDefault()
    if(location.hash!=='#automacoes')history.pushState(null,'','#automacoes')
    gallery.focus({preventScroll:true})
    // The browser can skip smooth scrolling even after an explicit opt-in.
    // Animate this link only, and yield immediately to manual navigation.
    scrollController.current?.abort()
    const controller=new AbortController()
    scrollController.current=controller
    const start=window.scrollY
    const travel=gallery.offsetHeight-gallery.querySelector('.show-stage').offsetHeight
    const distance=gallery.getBoundingClientRect().top-header.current.querySelector('.bar').offsetHeight+travel
    const t0=performance.now()
    const advance=now=>{
      if(controller.signal.aborted)return
      const t=Math.min(1,Math.max(0,(now-t0)/960))
      window.scrollTo({top:start+distance*t*t*(3-2*t),behavior:'instant'})
      if(t<1)requestAnimationFrame(advance)
      else controller.abort()
    }
    for(const name of ['wheel','pointerdown','touchstart','keydown','popstate','resize']){
      window.addEventListener(name,()=>controller.abort(),{passive:true,signal:controller.signal})
    }
    requestAnimationFrame(advance)
  }

  function hover(e,index) {
    if (compact || e.pointerType!=='mouse') return
    cancelClose()
    if (active===index) return
    if (index<0) timer.current=setTimeout(()=>select(-1),60)
    // Skip the intermediate panel when the pointer is just crossing a label.
    else if (motion && active>=0) timer.current=setTimeout(()=>select(index),42)
    else select(index)
  }

  function leave(e) {
    if (compact || e.pointerType!=='mouse') return
    cancelClose()
    timer.current=setTimeout(()=>{
      if (!nav.current.querySelector('.nav-pane :focus-visible')) select(-1)
    },140)
  }

  function triggerKey(e,index) {
    const down=e.key==='ArrowDown', up=e.key==='ArrowUp'
    if (down || up || (e.key==='Tab' && !e.shiftKey && active===index && !compact)) {
      e.preventDefault()
      select(index)
      requestAnimationFrame(()=>{
        const items=nav.current?.querySelectorAll('#nav-'+links[index][0]+' a')
        items?.[up ? items.length-1 : 0]?.focus()
      })
    }
  }

  function navKey(e) {
    if (compact) return
    const controls = Array.from(nav.current.querySelectorAll('.nav-link'))
    if (e.key==='Tab' && active>=0 && e.target.closest('.nav-pane')) {
      const items = e.target.closest('.nav-pane').querySelectorAll('a')
      if (e.shiftKey ? e.target===items[0] : e.target===items[items.length-1]) {
        e.preventDefault()
        controls[active+(e.shiftKey?0:1)].focus()
        select(-1)
      }
    }
    if (e.target.matches('.nav-link') && ['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
      select(-1)
      navigateGroup(e,'.nav-link',false)
    }
  }

  return <header className="wave-nav" ref={header}>
    <div className="wrap bar">
      <Brand/>
      <nav id="nav" aria-label="Principal" ref={nav} className={open?'open':''} inert={compact&&!open}
        onPointerEnter={cancelClose} onPointerLeave={leave} onKeyDown={navKey}
        onClick={event=>{
          const link=event.target.closest('a')
          if(link)follow(event,link.hash.slice(1))
        }}>
        {links.map(([id,label],i)=>{
          const props={
            className:'nav-link',
            'aria-current':i===current?'location':undefined,
            onPointerEnter:e=>hover(e,i<3?i:-1),
            onFocus:e=>{if(!compact && active!==i && e.target.matches(':focus-visible'))select(-1)}
          }
          if (i>=3) return <a key={id} href={'#'+id} {...props}>{label}<Icon name="up"/></a>
          return <div key={id} className="nav-entry">
            <button type="button" {...props} aria-expanded={active===i} aria-controls={'nav-'+id}
              onKeyDown={e=>triggerKey(e,i)}
              onClick={()=>{
                const next=active===i && (compact || pinned.current===i) ? -1 : i
                select(next)
                pinned.current=next
              }}>
              {label}
              <svg className="nav-chevron" width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
                <path d="m1.5 1.75 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {compact && <div className="nav-fold" id={'nav-'+id} inert={active!==i}>
              <div><MenuContent index={i} setStep={setStep}/></div>
            </div>}
          </div>
        })}
        {!compact && <NavMarker motion={motion} index={active<0?current:active} nav={nav}/>}
        {!compact && <Flyout motion={motion} active={active} nav={nav} setStep={setStep}/>}
      </nav>
      <a className="cta small" href="#contato">Conversar <Icon name="arrow"/></a>
      <button type="button" id="menu" aria-label={open?'Fechar menu':'Menu'} aria-controls="nav" aria-expanded={open}
        ref={menu} onClick={()=>open?dismiss():setOpen(true)}><span/><span/></button>
    </div>
  </header>
}
