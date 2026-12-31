import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {flushSync} from 'react-dom'
import anchors from '../data/header-m-anchors.json'
import {cycleLabels} from '../data/bottlenecks'
import {Icon} from './Artwork'

const moments = [
  ['chat','O pedido chega','Posso visitar o imóvel?'],
  ['map','A regra organiza','Há um corretor responsável?'],
  ['team','A equipe confirma','Vamos escolher quem atende.']
]

const poster='assets/header-m-poster.webp'
const frameCount=anchors.seconds*anchors.fps
const clamp=value=>Math.max(0,Math.min(1,value))

// Use the presented frame as the only clock for the HTML layer. The last
// few frames bring in the next set so the loop boundary has no text cut.
function Labels({frame,cycle}) {
  const t=frame/anchors.fps
  const sample=anchors.frames[frame]
  const returning=t>=7.72
  const groups=cycleLabels(returning?cycle+1:cycle)
  if(t>=5.95&&!returning) {
    const opacity=clamp(Math.min((t-5.95)/.26,(6.94-t)/.22))
    if(!opacity) return null
    const [x,y]=sample[2]
    return <span className="m-label m-resolved" style={{
      left:x*100+'%',top:y*100+'%',opacity,filter:'blur('+6*(1-opacity)+'px)'
    }}>
      <svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      {groups[0][(cycle+1)%3].resolved}
    </span>
  }

  const batch=t<2.18||returning?0:1
  const enter=returning?clamp((t-7.72)/.28):batch?clamp((t-2.18)/.23):1
  return groups[batch].map(({text,short},lane)=>{
    const [x,,progress]=sample[batch][lane]
    const [origin,y]=anchors.frames[0][batch][lane]
    // Hold the baseline and cap the travel before the blocks converge.
    const fade=clamp(progress/.58)
    if(fade===1) return null
    return <span key={text} className="m-label m-issue" data-lane={lane} style={{
      '--origin':100*origin+'%',
      left:100*Math.min(x,origin+.085)+'%',top:y*100+'%',
      opacity:enter*(1-fade),filter:'blur('+8*fade+'px)',
      '--scale':1-.65*fade
    }}>{short}</span>
  })
}

function MotionMark({onFailure}) {
  const ref=useRef(null)
  const [tick,setTick]=useState(-1)
  useLayoutEffect(()=>{
    const video=ref.current
    let last=-1,cycle=0,handle,visible=true,alive=true
    const nativeFrames=typeof video.requestVideoFrameCallback==='function'
    function update(_,metadata) {
      if(!alive)return
      const seconds=metadata?.mediaTime??video.currentTime
      // WebM timestamps can round to the nearest millisecond.
      const index=metadata?Math.round(seconds*anchors.fps):Math.floor(seconds*anchors.fps)
      const frame=Math.min(frameCount-1,index)
      if(frame!==last) {
        if(last-frame>frameCount/2)cycle=(cycle+1)%7
        last=frame
        // The browser is about to paint this frame. Commit its three labels
        // now, rather than scheduling an independent update after the paint.
        flushSync(()=>setTick(cycle*frameCount+frame))
      }
      schedule()
    }
    function schedule(){
      handle=nativeFrames?video.requestVideoFrameCallback(update):requestAnimationFrame(update)
    }
    function cancel(){
      if(handle===undefined)return
      if(nativeFrames)video.cancelVideoFrameCallback(handle)
      else cancelAnimationFrame(handle)
      handle=undefined
    }
    function sync(){
      cancel()
      if(!visible||document.hidden){
        video.pause()
        return
      }
      schedule()
      video.play().catch(error=>{
        if(alive&&error.name!=='AbortError')onFailure(true)
      })
    }
    video.muted=true
    const observer=new IntersectionObserver(entries=>{
      visible=entries.at(-1).isIntersecting
      sync()
    })
    observer.observe(video)
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('pageshow',sync)
    sync()
    return ()=>{
      alive=false
      cancel()
      observer.disconnect()
      document.removeEventListener('visibilitychange',sync)
      window.removeEventListener('pageshow',sync)
      video.pause()
    }
  },[onFailure])

  const frame=tick<0?anchors.stills.assembled:tick%frameCount
  // On narrow screens, follow the camera push to keep the result in view.
  const tip=anchors.frames[frame][2][0]
  const end=anchors.frames[anchors.stills.assembled][2][0]
  const offset=clamp((tip-end)/(anchors.frames[0][2][0]-end))
  return <div className="wave-art m-motion" aria-hidden="true"
    style={{'--pan':offset}} data-frame={frame}>
    <video ref={ref} width="1280" height="824" autoPlay muted loop playsInline
      preload="auto" poster={poster} onError={event=>{if(event.target===event.currentTarget)onFailure(true)}}>
      <source src="assets/header-m-motion.mp4" type="video/mp4"/>
      <source src="assets/header-m-motion.webm" type="video/webm" onError={()=>onFailure(true)}/>
    </video>
    <Labels frame={frame} cycle={tick<0?0:Math.floor(tick/frameCount)}/>
  </div>
}

function ModularMark({motion}) {
  const [failed,setFailed]=useState(false)
  if(motion&&!failed)return <MotionMark onFailure={setFailed}/>
  return <div className="wave-art m-assembled" aria-hidden="true">
    <img src={poster} width="1920" height="1236" alt=""/>
    <Labels frame={anchors.stills.assembled} cycle={0}/>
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
      <ModularMark motion={motion}/>
    </div>
    <Example />
  </section>
}
