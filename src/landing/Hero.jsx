import {useEffect, useRef, useState} from 'react'
import {Icon} from './Artwork'

const moments = [
  ['chat','O pedido chega','Posso visitar o imóvel?'],
  ['map','A regra organiza','Há um corretor responsável?'],
  ['team','A equipe confirma','Vamos escolher quem atende.']
]

// The sample embeds its media. The landing requests only one resolution, on demand.
function Wave({motion, clip, poster, first}) {
  const ref = useRef(null)
  useEffect(() => {
    const video = ref.current
    if (!motion) return
    let visible = false
    const sync = () => {
      if (document.hidden || !visible) return video.pause()
      if (!video.hasAttribute('src')) {
        video.src = clip || (innerWidth <= 600 ? 'assets/onda-mobile.mp4' : innerWidth > 1440 ? 'assets/onda-kovrek.mp4' : 'assets/onda-compacta.mp4')
      }
      video.muted = true
      video.play().catch(() => {}) // Some devices permit only the poster in low-power mode.
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(video)
    document.addEventListener('visibilitychange',sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange',sync)
      video.pause()
    }
  },[motion,clip])
  return <div className="wave-art" aria-hidden="true">
    <picture>
      <source media="(prefers-reduced-motion: no-preference)" srcSet={first || 'assets/onda-inicio.webp'} />
      <img src={poster || 'assets/onda-kovrek.webp'} alt="" fetchPriority="high" />
    </picture>
    <video ref={ref} muted loop playsInline disablePictureInPicture preload="none"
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
