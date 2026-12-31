import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {navigateGroup} from './hooks'
import {FlowDiagram} from './FlowDiagram'
import {SilkWave} from './SilkWave'

export const steps = [
  {name:'Ouvir', icon:'listen', detail:'Ouvimos quem atende para descobrir onde o pedido para.'},
  {name:'Mapear', icon:'map', detail:'Definimos com a equipe quem recebe cada pedido.'},
  {name:'Criar', icon:'build', detail:'Criamos o fluxo que prepara o resumo, o aviso e o lembrete.'},
  {name:'Ajustar', icon:'adjust', detail:'A equipe testa as exceções e ajusta a regra com a gente.'}
]

const interval = 1650 // Four routes in a 6.6-second cycle.
function useFlow(root, motion, step, setStep) {
  const [active, setActive] = useState(0)
  const [detail, setDetail] = useState(null)
  const [inspect, changeInspect] = useState(null)
  const [running, setRunning] = useState(false)
  const clock = useRef(0)

  // useMotion already follows the OS and the explicit local preview override.
  useEffect(()=>{
    const el = root.current
    let visible = false
    const sync = ()=>setRunning(motion && visible && !document.hidden)
    const observer = new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(el)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('visibilitychange',sync)
    }
  },[root,motion])

  function setInspect(index) {
    if(typeof index==='number'){
      clock.current=index*interval
      setActive(index)
      setDetail(null)
    }
    changeInspect(index)
  }

  function explain(index) {
    clock.current = index * interval
    setActive(index)
    setDetail(index)
    setInspect(null)
  }
  // The site menu can select a chapter again after the local cycle advances.
  useEffect(()=>{
    if(step===null)return
    explain(step)
    setStep(null)
  },[step,setStep])

  useEffect(()=>{
    if(detail===null)return
    const timer = setTimeout(()=>setDetail(null),3800)
    return ()=>clearTimeout(timer)
  },[detail])

  useLayoutEffect(()=>{
    if(!running)return
    const el = root.current
    const rays = el.querySelectorAll('.flow-ray')
    const heads = el.querySelectorAll('.flow-head')
    const hub = el.querySelector('.flow-hub')
    const board = el.querySelector('.flow-board')
    let last, frame, previous = -1, phase = -1
    function hide(index){
      if(index<0)return
      rays[index].style.opacity=0
      heads[index].style.opacity=0
    }
    function draw(now) {
      const elapsed = last===undefined ? 0 : now-last
      last=now
      const time=clock.current+elapsed
      // A preview restarts just its own route, including while the pointer rests.
      clock.current=inspect===null ? time%(4*interval) : inspect*interval+time%interval
      const next=Math.floor(clock.current/interval)
      const t=clock.current/interval-next
      if(next!==phase){
        if(phase!==-1)setDetail(prev=>prev===next?prev:null)
        phase=next
        setActive(next)
      }

      const down=phase===3
      const incoming=t<.44
      const index=down ? 6 : 2*phase+(incoming?0:1)
      const progress=down ? t/.74 : incoming ? t/.44 : (t-.44)/.42
      if(previous!==index){
        hide(previous)
        previous=index
      }
      const ray=rays[index]
      const length=Number(ray.dataset.length)
      const trail=Number(ray.dataset.trail)
      const head=progress*length
      ray.style.strokeDashoffset=trail-head
      heads[index].style.strokeDashoffset=4-head
      ray.style.opacity=head<length+trail?1:0
      heads[index].style.opacity=head<length+4?1:0

      const glow=down ? Math.max(0,1-t*4) : Math.max(0,1-Math.abs(t-.44)*5)
      hub.style.setProperty('--receive',(glow*glow*(3-2*glow)).toFixed(3))
      const arrived = t>=(down ? .69 : .82)
      if(board.hasAttribute('data-arrived')!==arrived)board.toggleAttribute('data-arrived',arrived)
      frame=requestAnimationFrame(draw)
    }
    frame=requestAnimationFrame(draw)
    return ()=>{
      cancelAnimationFrame(frame)
      hide(previous)
      hub.style.removeProperty('--receive')
      board.removeAttribute('data-arrived')
    }
  },[root,running,inspect])

  return {running,active,detail,explain,inspect,setInspect}
}

export function Method({motion,step,setStep}) {
  const root = useRef(null)
  const {running,active,detail,explain,inspect,setInspect} = useFlow(root,motion,step,setStep)
  const selected = inspect ?? active
  return <section id="processo" ref={root} className="method-flow" aria-labelledby="flow-title"
    data-route={selected} data-running={running} data-inspect={inspect!==null}
    onKeyDown={e=>{if(e.key==='Escape')setInspect(null)}}>
    <SilkWave motion={motion} running={running}/>
    <div className="flow-wrap">
      <div className="flow-intro">
        <p className="flow-index">02 · Como funciona</p>
        <h2 id="flow-title">Feito com <em>quem faz.</em></h2>
        <p className="flow-text">Conectamos WhatsApp, portal e e-mail às regras da sua equipe. A automação tria, organiza e lembra — mas confirmar horário e decidir exceções continua com as pessoas.</p>
        <div className="flow-actions">
          <a href="#setores">Ver exemplos <span><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 16 16 4M5 4h11v11"/></svg></span></a>
          <a href="#contato">Conversar</a>
        </div>
        <div className="flow-method" role="group" aria-label="Etapas de criação com a equipe"
          onKeyDown={e=>navigateGroup(e,'button',true)}>
          {steps.map(({name},i)=><button id={'step'+i} key={name} onClick={()=>explain(i)}
            aria-pressed={i===selected} aria-controls="flow-detail">{name}</button>)}
        </div>
        <p id="flow-detail" role="status">{inspect===null&&detail!==null?steps[detail].detail:''}</p>
      </div>
      <FlowDiagram {...{active,inspect,setInspect}}/>
    </div>
  </section>
}
