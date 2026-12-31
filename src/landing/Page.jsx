import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {destination} from './report'
import {Brand} from './Artwork'
import {Icon} from './PanelIcon'
import {navigateGroup, useViewport} from './hooks'

export function Film() {
  const screen = useRef(null)
  const video = useRef(null)
  const [started, setStarted] = useState(false)
  useViewport(useCallback(() => {
    const frame = screen.current
    const player = video.current
    const {top, bottom} = frame.getBoundingClientRect()
    const visible = bottom > 0 && top < innerHeight
    if (!visible && !document.pictureInPictureElement && !document.fullscreenElement &&
        !player.webkitDisplayingFullscreen && !player.paused) player.pause()
  }, []))
  useLayoutEffect(() => {
    if (!started) return
    video.current.focus({preventScroll:true})
    video.current.play().catch(() => {}) // Controls remain usable if playback is blocked.
  }, [started])
  return (
    <section className="film wrap" id="filme" aria-labelledby="film-title">
     <div className="screen" ref={screen} data-playing={started}>
      {!started && <img loading="lazy" alt="" src="assets/filme-1600.webp" srcSet="assets/filme-720.webp 720w, assets/filme-1600.webp 1600w" sizes="90vw" />}
      <button aria-label="Reproduzir vídeo Do pedido à ação, 46 segundos" hidden={started} onClick={() => setStarted(true)}><Icon name="play" /> Reproduzir</button>
      <video ref={video} hidden={!started} aria-labelledby="film-title" controls playsInline preload="none" src="assets/do-pedido-a-acao.mp4">
          <track kind="captions" src="assets/do-pedido-a-acao.vtt" srcLang="pt-BR" label="Português do Brasil" />
          <a href="assets/do-pedido-a-acao.mp4">Assistir ao vídeo em MP4</a>
         </video>
     </div>
     <div className="credit"><h3 id="film-title">Do pedido à ação</h3><p>Veja como a equipe decide um reagendamento.</p><span>00:46</span></div>
    </section>
  )
}

export function FAQ() {
  const [index,setIndex] = useState(0)
  return (
    <section id="faq"><div className="wrap block answers">
     <div><p className="eyeline"><span>04</span> Dúvidas</p><h2>E no <em>meu caso?</em></h2><a className="line" href="#contato">Contar meu caso <Icon name="up" /></a><div className="fan" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{"--n":i,"--bend":index}} />)}</div></div>
     <div className="questions" onToggle={e=>{if(e.target.open)setIndex(Array.from(e.currentTarget.children).indexOf(e.target))}} onKeyDown={event => navigateGroup(event, 'summary', false)}><details open>
        <summary><b>01</b><span>Trabalho em outro setor. Posso contratar?</span><Icon name="chevron" /></summary>
        <div><p>Sim. A MaatUp atende <strong>pessoas físicas e jurídicas de qualquer setor.</strong> Você pode trabalhar por conta própria ou em equipe. O que importa é entender onde a sua rotina trava.</p></div>
       </details>
       <details>
        <summary><b>02</b><span>Como saber o que vale a pena automatizar?</span><Icon name="chevron" /></summary>
        <div><p>Procure uma tarefa que se repete e toma tempo. Por exemplo, se você confere os mesmos dados a cada pedido, uma automação pode apontar o que falta antes de você começar a análise.</p></div>
       </details>
       <details>
        <summary><b>03</b><span>Preciso ter o processo mapeado?</span><Icon name="chevron" /></summary>
        <div><p>Basta contar um caso recente. O que chegou até você? O que fez em seguida? Onde precisou esperar ou refazer algo? A partir desse relato, mapeamos as etapas com você.</p></div>
       </details>
       <details>
        <summary><b>04</b><span>Quais decisões ficam comigo?</span><Icon name="chevron" /></summary>
        <div><p>Você define o que exige sua aprovação. A ferramenta pode, por exemplo, reunir os dados de uma proposta e deixar a decisão de enviá-la com você.</p></div>
       </details>
       <details>
        <summary><b>05</b><span>Quanto custa uma automação?</span><Icon name="chevron" /></summary>
        <div><p>O valor é sob consulta. Primeiro entendemos a sua demanda. Depois, preparamos o orçamento conforme as etapas, as regras e as exceções do seu processo.</p></div>
       </details>
       </div>
    </div></section>
  )
}

export function Footer() {
  const [channel,setChannel] = useState(null)
  useEffect(()=>setChannel(destination(window.contatoMaatUp)),[])
  return <footer><div className="wrap">
    <a href="#faq">Dúvidas</a>
    {channel?.href && <a href={channel.href} target="_blank" rel="noopener noreferrer">{channel.label} <Icon name="up" /></a>}
    <a className="back-top" href="#inicio">Voltar ao início <Icon name="up" /></a>
    <Brand inverse />
  </div></footer>
}
