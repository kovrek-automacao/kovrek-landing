import {useLayoutEffect, useRef, useState} from 'react'
import {Icon} from './Artwork'

const scenes = [
  ['O pedido chega','chat','Posso visitar o imóvel?'],
  ['A regra organiza','map','Há um corretor responsável?'],
  ['A equipe decide','team','Vamos escolher quem atende.']
]

export function Hero({motion}) {
  const [position, setPosition] = useState(0)
  const index = (position % scenes.length + scenes.length) % scenes.length
  const hero = useRef(null)
  const glass = useRef(null)
  const piece = useRef(null)
  const current = useRef(null)
  const [started,setStarted] = useState(false)
  const [caption,icon,text] = scenes[index]

  useLayoutEffect(() => {
    if (!started) return
    const canvas = glass.current
    let cancelled = false
    const fallback = () => canvas.classList.remove('ready')
    if (navigator.connection?.saveData) return
    import('./Matter').then(({sculpture}) => {
      if (cancelled) return
      piece.current = sculpture(canvas,hero.current)
      if (!piece.current) return
      piece.current.update(...current.current)
      canvas.classList.add('ready')
    }).catch(fallback)
    canvas.addEventListener('webglcontextlost',fallback)
    return () => {
      cancelled = true
      canvas.removeEventListener('webglcontextlost',fallback)
      piece.current?.dispose()
    }
  }, [started])
  useLayoutEffect(() => {
    if (motion) setStarted(true)
    current.current = [index,motion]
    piece.current?.update(index,motion)
  }, [index,motion])

  return (
    <section className="hero" aria-labelledby="headline" ref={hero}>
      <div className="slats" aria-hidden="true">
        {Array.from({length: 26}, (_, i) => <i key={i} />)}
      </div>
      <div className="wrap front">
        <div className="offer">
         <p className="kicker"><Icon name="fold" /> Consultoria e automação sob medida</p>
         <h1 id="headline"><span>O trabalho flui.</span> <em>Você decide.</em></h1>
         <p>A Kovrek transforma o trabalho repetitivo em automações sob medida. Sua equipe cuida das exceções e decide o próximo passo.</p>
         <div className="actions"><a className="cta" href="#contato">Conte seu desafio <Icon name="up" /></a><a className="line" href="#setores">Testar exemplos <Icon name="arrow" /></a></div>
        </div>
        <figure aria-label="Um pedido de visita em três momentos">
          <canvas ref={glass} id="glass" aria-hidden="true" />
          <img className="still" src={`assets/materia-${index}.webp`} fetchPriority="high" width="1040" height="1040" alt="" />
          <figcaption key={index} className="dispatch"><Icon name={icon} /><span>{text}</span></figcaption>
        </figure>
        <div className="edge">
          <a href="#visao"><Icon name="down" /> Explorar</a>
          <div className="scenes">
            <span aria-live="polite"><b>0{index+1}</b> <i /> <span>{caption}<span className="sr">. {text}</span></span></span>
            <button aria-label="Forma anterior" onClick={() => setPosition(p => p-1)}><Icon name="arrow" /></button>
            <button aria-label="Próxima forma" onClick={() => setPosition(p => p+1)}><Icon name="arrow" /></button>
          </div>
        </div>
      </div>
    </section>
  )
}
