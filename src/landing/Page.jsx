import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {destination} from './report'
import {Brand, Icon} from './Artwork'
import {navigateGroup, useViewport} from './hooks'

const links = [
  ['automacoes','Automações'], ['visao','A Kovrek'], ['processo','Método'], ['setores','Setores'], ['faq','Dúvidas']
]

export function Header({motion, toggle}) {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState(-1)
  const menu = useRef(null)
  const nav = useRef(null)
  const progress = useRef(null)
  const header = useRef(null)

  useViewport(useCallback(() => {
    const threshold = innerHeight * .32
    const reached = id => document.getElementById(id)?.getBoundingClientRect().top <= threshold
    setCurrent(reached('contato') ? -1 : links.findLastIndex(([id]) => reached(id)))
    header.current.classList.toggle('raised', scrollY > 16)
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
    progress.current.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY/max)) + ')'
  }, []))

  useEffect(() => {
    if (!open) return
    nav.current.querySelector('a').focus({preventScroll:true})
    function dismiss(e) {
      if (e.type === 'keydown') {
        if (e.key !== 'Escape') return
        menu.current.focus()
      } else if (nav.current.contains(e.target) || menu.current.contains(e.target)) return
      setOpen(false)
    }
    const events = ['keydown', 'focusin', 'pointerdown']
    events.forEach(name => document.addEventListener(name, dismiss))
    return () => events.forEach(name => document.removeEventListener(name, dismiss))
  }, [open])

  const scrollController = useRef(null)
  useLayoutEffect(()=>()=>scrollController.current?.abort(),[motion])

  function follow(event,id) {
    setOpen(false)
    if(id!=='automacoes' || !motion || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)return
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

  return <header className="wave-nav" ref={header}>
    <div className="wrap bar">
      <Brand />
      <nav id="nav" style={{"--active":Math.max(0,current)}} aria-label="Principal" ref={nav} className={open ? 'open' : ''}>
        {links.map(([id, text], i) => <a key={id} href={'#'+id}
          aria-current={i === current ? 'location' : undefined}
          onClick={event=>follow(event,id)}>{text}</a>)}
      </nav>
      <button type="button" id="pause" onClick={toggle} title={motion ? 'Pausar animações' : 'Ativar animações'} aria-label={motion ? 'Pausar animações' : 'Ativar animações'}>
        <Icon name={motion ? 'pause' : 'play'} /><span>{motion ? 'Pausar' : 'Ativar'}</span>
      </button>
      <a className="cta small" href="#contato">Conversar <Icon name="up" /></a>
      <button type="button" id="menu" aria-label="Menu" aria-controls="nav" aria-expanded={open}
        ref={menu} onClick={() => setOpen(!open)}><span/><span/></button>
    </div>
    <div className="progress" ref={progress} aria-hidden="true" />
  </header>
}

export function Overview() {
  const [rule,setRule] = useState(false)
  return <section id="visao" className="wrap block">
    <p className="eyeline"><span>01</span> A Kovrek</p>
    <div className="editorial">
      <h2>Um pedido, <em>dois caminhos.</em></h2>
      <p>Antes de automatizar, ouvimos quem faz o trabalho. Pense no último pedido que ficou parado. Quem o recebeu? Quem podia decidir?</p>
    </div>
    <div className="comparison" data-rule={rule}>
      <div className="compare-text">
        <small>Exemplo de uma imobiliária</small>
        <div role="group" aria-label="Comparar o encaminhamento">
          {[false,true].map(value=><button key={String(value)} aria-pressed={rule===value}
            onClick={()=>setRule(value)}>{value?'Com a Kovrek':'Sem regra'}</button>)}
        </div>
        <div aria-live="polite">
          <h3>{rule?'O pedido já tem destino.':'Quem vai responder?'}</h3>
          <p>{rule?'A ferramenta localiza o corretor do imóvel e encaminha o pedido. Se faltar um responsável, a equipe escolhe quem atende.':'O pedido passa de uma conversa a outra. Enquanto a equipe procura o responsável, quem pediu a visita fica esperando.'}</p>
        </div>
      </div>
      <div className="handoff">
        <div className="note"><Icon name="chat" />Posso visitar o imóvel?</div>
        <div className="note"><Icon name={rule?'map':'search'} />{rule?'Corretor identificado':'De quem é esse imóvel?'}</div>
        <div className="note"><Icon name={rule?'person':'clock'} />{rule?'Já está com o corretor.':'Aguardando resposta…'}</div>
      </div>
    </div>
  </section>
}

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
      <video ref={video} hidden={!started} aria-labelledby="film-title" controls playsInline preload="none" src="assets/kovrek.mp4">
          <track kind="captions" src="assets/kovrek.vtt" srcLang="pt-BR" label="Português do Brasil" />
          <a href="assets/kovrek.mp4">Assistir ao vídeo em MP4</a>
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
        <summary><b>01</b><span>Trabalho em outro setor. Posso contratar?</span><Icon name="plus" /></summary>
        <div><p>Sim. A Kovrek atende <strong>pessoas físicas e jurídicas de qualquer setor.</strong> Você pode trabalhar por conta própria ou em equipe. O que importa é entender onde a sua rotina trava.</p></div>
       </details>
       <details>
        <summary><b>02</b><span>Como saber o que vale a pena automatizar?</span><Icon name="plus" /></summary>
        <div><p>Procure uma tarefa que se repete e toma tempo. Por exemplo, se você confere os mesmos dados a cada pedido, uma automação pode apontar o que falta antes de você começar a análise.</p></div>
       </details>
       <details>
        <summary><b>03</b><span>Preciso ter o processo mapeado?</span><Icon name="plus" /></summary>
        <div><p>Basta contar um caso recente. O que chegou até você? O que fez em seguida? Onde precisou esperar ou refazer algo? A partir desse relato, mapeamos as etapas com você.</p></div>
       </details>
       <details>
        <summary><b>04</b><span>Quais decisões ficam comigo?</span><Icon name="plus" /></summary>
        <div><p>Você define o que exige sua aprovação. A ferramenta pode, por exemplo, reunir os dados de uma proposta e deixar a decisão de enviá-la com você.</p></div>
       </details>
       <details>
        <summary><b>05</b><span>Quanto custa uma automação?</span><Icon name="plus" /></summary>
        <div><p>O valor é sob consulta. Primeiro entendemos a sua demanda. Depois, preparamos o orçamento conforme as etapas, as regras e as exceções do seu processo.</p></div>
       </details>
       </div>
    </div></section>
  )
}

export function Footer() {
  const [channel,setChannel] = useState(null)
  useEffect(()=>setChannel(destination(window.contatoKovrek)),[])
  return <footer><div className="wrap">
    <a href="#faq">Dúvidas</a>
    {channel?.href && <a href={channel.href} target="_blank" rel="noopener noreferrer">{channel.label} <Icon name="up" /></a>}
    <a className="back-top" href="#inicio">Voltar ao início <Icon name="up" /></a>
    <Brand />
  </div></footer>
}
