import {useEffect, useRef, useState} from 'react'
import {createCopper} from './copper'
import {Icon} from './Artwork'

const moments = [
  ['chat','O pedido chega','Posso visitar o imóvel?'],
  ['map','A regra organiza','Há um corretor responsável?'],
  ['team','A equipe confirma','Vamos escolher quem atende.']
]

function Wave({motion, clip, poster, first}) {
  const canvasRef = useRef(null)
  const videoRef = useRef(null)
  const fullMotion = useRef(motion)
  useEffect(() => {
    fullMotion.current = motion
    videoRef.current.playbackRate = motion ? 1 : .5
  },[motion])

  useEffect(() => {
    const canvas = canvasRef.current
    const video = videoRef.current
    let visible = false, fallback = Boolean(clip)
    let surface, frame, previous, seconds = 7.3, light = 7.3

    function tick(now) {
      // In reduced motion only the light shifts, with the silhouette at rest.
      const delta = previous === undefined ? 0 : now-previous
      if (!fullMotion.current && delta > 0 && delta < 40) {
        frame = requestAnimationFrame(tick)
        return
      }
      const dt = Math.min(delta, 64)/1000
      if (fullMotion.current) seconds += dt
      light += dt * (fullMotion.current ? 1 : .4)
      previous = now
      surface.draw(seconds, light)
      frame = requestAnimationFrame(tick)
    }

    function resize() {
      if (!surface) return
      surface.resize()
      surface.draw(seconds, light)
    }

    function sync() {
      cancelAnimationFrame(frame)
      previous = undefined
      if (!visible || document.hidden) {
        video.pause()
        return
      }
      if (!surface && !fallback) {
        surface = createCopper(canvas)
        if (surface) {
          resize()
          canvas.classList.add('playing')
        } else {
          fallback = true
        }
      }
      if (surface) {
        frame = requestAnimationFrame(tick)
        return
      }
      if (!video.hasAttribute('src')) {
        video.src = clip || (innerWidth <= 600 ? 'assets/onda-mobile.mp4' : innerWidth > 1440 ? 'assets/onda-kovrek.mp4' : 'assets/onda-compacta.mp4')
      }
      video.muted = true
      video.defaultPlaybackRate = video.playbackRate = fullMotion.current ? 1 : .5
      video.play().catch(() => {}) // Low-power mode may only allow the poster.
    }

    function lost() {
      canvas.classList.remove('playing')
      surface = null
      fallback = true
      sync()
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const size = new ResizeObserver(resize)
    size.observe(canvas)
    observer.observe(canvas.parentElement)
    canvas.addEventListener('webglcontextlost',lost)
    document.addEventListener('visibilitychange',sync)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      document.removeEventListener('visibilitychange',sync)
      canvas.removeEventListener('webglcontextlost',lost)
      surface?.dispose()
      video.pause()
      video.removeAttribute('src')
    }
  },[clip])

  return <div className="wave-art" aria-hidden="true">
    <img src={first || poster || 'assets/onda-cobre.webp'} alt="" fetchPriority="high" />
    <canvas ref={canvasRef} />
    <video ref={videoRef} muted loop playsInline disablePictureInPicture preload="none"
      tabIndex={-1} onPlaying={e=>e.currentTarget.classList.add('playing')}
      onError={e=>e.currentTarget.classList.remove('playing')} />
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

export function Hero({motion, clip, poster, first}) {
  return <section className="hero wave" aria-labelledby="headline">
    <Wave motion={motion} clip={clip} poster={poster} first={first} />
    <div className="wave-copy">
      <p className="wave-badge">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor"><path d="M10 0C11.7 8 12 8.3 20 10C12 11.7 11.7 12 10 20C8.3 12 8 11.7 0 10C8 8.3 8.3 8 10 0Z"/></svg>
        Consultoria e automação sob medida
      </p>
      <h1 id="headline"><span><b>O trabalho <em>flui.</em></b></span>{' '}<span><b>Você decide.</b></span></h1>
      <p className="wave-lede">A Kovrek transforma o trabalho repetitivo em automações sob medida. Sua equipe cuida das exceções e decide o próximo passo.</p>
      <div className="wave-actions">
        <a href="#setores">Testar exemplos <Icon name="arrow"/></a>
        <a href="#contato">Conte seu desafio <Icon name="up"/></a>
      </div>
    </div>
    <Example />
  </section>
}
