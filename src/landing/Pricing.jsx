import {useLayoutEffect, useRef} from 'react'
import {Icon} from './PanelIcon'

// Preencher com o link do WhatsApp da MaatUp e executar o build.
const PC_CONTATO_URL = ""

const steps = [
  {
    icon:'chat', title:'A gente escuta',
    text:'Você conta onde sua rotina trava, do seu jeito.',
    points:['Conversa sem compromisso','Pode ser por WhatsApp ou chamada','Sem formulário longo'],
    action:'Contar meu caso'
  },
  {
    icon:'search', title:'A gente mapeia',
    text:'Desenhamos as etapas, as regras e as exceções do seu processo.',
    points:['Achamos o gargalo','Vemos o que dá pra automatizar','Nada genérico'],
    action:'Contar meu caso'
  },
  {
    icon:'check', title:'Valor na consultoria',
    text:'Com o processo mapeado, definimos o valor junto com você na consultoria.',
    points:['Escopo claro','Valor de acordo com o seu processo','Você decide com calma'],
    action:'Agendar consultoria'
  }
]

function setupPricing(section) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const force = new URLSearchParams(location.search).get('motion') === 'on'
  const title = section.querySelector('.pc-display')
  const cards = [...section.querySelectorAll('.pc-card')]
  const animations = new Set()
  let observer, cardObserver

  function reveal(element, delay = 0) {
    element.classList.remove('pc-pending')
    const heading = element === title
    const animation = element.animate([
      {opacity:0, transform:heading ? 'scale(1.15)' : 'translateY(40px) scale(.85)',
        filter:heading ? 'blur(12px)' : 'blur(8px)'},
      {opacity:1, transform:'none', filter:'blur(0px)'}
    ],{duration:heading ? 900 : 800, delay, fill:'backwards', easing:'cubic-bezier(.16,1,.3,1)'})
    animations.add(animation)
    animation.onfinish = () => {
      animations.delete(animation)
      if (!animations.size) section.classList.add('pc-ready')
    }
  }

  function finish() {
    observer?.disconnect()
    cardObserver?.disconnect()
    for (const animation of animations) animation.cancel()
    animations.clear()
    for (const element of [title,...cards]) element.classList.remove('pc-pending')
    section.classList.add('pc-ready')
  }

  function preference() {
    const enabled = force || !reduced.matches
    section.classList.toggle('pc-motion', enabled)
    if (!enabled) finish()
  }
  preference()
  if (section.classList.contains('pc-motion') && window.IntersectionObserver && title.animate) {
    for (const element of [title,...cards]) element.classList.add('pc-pending')
    // Em telas baixas, o limiar também precisa caber na janela.
    const threshold = Math.min(.3, innerHeight * .65 / section.offsetHeight)
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < threshold) return
      observer.disconnect()
      reveal(title)
      if (matchMedia('(max-width: 900px)').matches) {
        const start = performance.now() + 350
        cardObserver = new IntersectionObserver(entries => {
          let stagger = 0
          for (const item of entries) {
            if (!item.isIntersecting) continue
            cardObserver.unobserve(item.target)
            reveal(item.target, Math.max(0,start-performance.now()) + stagger)
            stagger += 120
          }
        },{threshold:.12})
        cards.forEach(card=>cardObserver.observe(card))
      } else {
        cards.forEach((card,i)=>reveal(card, 400 + i * 120))
      }
    },{threshold})
    observer.observe(section)
  } else finish()

  section.addEventListener('focusin',finish,{once:true})
  reduced.addEventListener('change',preference)
  return () => {
    finish()
    section.removeEventListener('focusin',finish)
    reduced.removeEventListener('change',preference)
  }
}

function reflect(event) {
  const card = event.currentTarget
  if (event.pointerType !== 'mouse' || !card.closest('.pc-motion')) return
  const rect = card.getBoundingClientRect()
  card.style.setProperty('--pc-x', (event.clientX - rect.left) / rect.width * 100 + '%')
  card.style.setProperty('--pc-y', (event.clientY - rect.top) / rect.height * 100 + '%')
}

export function Pricing() {
  const section = useRef(null)
  useLayoutEffect(()=>setupPricing(section.current),[])
  return <section className="pc-section" id="preco" aria-labelledby="pc-heading" ref={section}>
    <div className="pc-wrap wrap">
      <p className="pc-label">Preço · Sob consulta</p>
      <h2 id="pc-heading">Como chegamos ao seu preço</h2>
      <div className="pc-display" aria-hidden="true">Sob medida</div>
      <div className="pc-grid">
        {steps.map(({icon,title,text,points,action},i) =>
          <article className="pc-card" key={icon} onPointerMove={reflect}
            tabIndex={PC_CONTATO_URL ? undefined : 0} aria-labelledby={'pc-title-'+i}>
            <div className="pc-top">
              <span className="pc-number">0{i+1}</span>
              <span className="pc-icon"><Icon name={icon}/></span>
            </div>
            <h3 id={'pc-title-'+i}>{title}</h3>
            <p className="pc-description">{text}</p>
            <ul className="pc-points">
              {points.map(point=><li key={point}><Icon name="check"/>{point}</li>)}
            </ul>
            {PC_CONTATO_URL
              ? <a className="pc-action" href={PC_CONTATO_URL} target="_blank" rel="noopener noreferrer">{action}</a>
              : <button className="pc-action" type="button" disabled>{action}</button>}
          </article>)}
      </div>
    </div>
  </section>
}
