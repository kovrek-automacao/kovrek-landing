import {useEffect, useRef, useState} from 'react'
import {Icon} from './Artwork'
import {navigateGroup} from './hooks'

const steps = [
  {
    name: 'Ouvir', icon: 'listen', message: 'Posso visitar o imóvel?',
    description: 'O pedido de visita chega por mensagem. A equipe copia os dados e espera uma resposta. Ouvimos quem atende para descobrir onde a conversa para.'
  },
  {
    name: 'Mapear', icon: 'map', message: 'Quem vai me atender?',
    description: 'Com a equipe, definimos quem recebe cada pedido. Experimente os dois caminhos da regra.'
  },
  {
    name: 'Criar', icon: 'build', message: 'Receberam meu pedido?',
    description: 'Criamos uma ferramenta que encaminha a visita e lembra a equipe de confirmar o horário. A confirmação continua com o corretor.'
  },
  {
    name: 'Ajustar', icon: 'adjust', message: 'Posso mudar o horário?',
    description: 'E se a pessoa precisar de outro horário? Revemos os lembretes com a equipe. Ela decide quando oferecer uma nova visita.'
  }
]
const routes = [
  {icon:'person', name:'Sim, corretor', detail:'O corretor recebe o pedido e confirma o horário.'},
  {icon:'team', name:'Não, equipe', detail:'A equipe escolhe quem atende antes de confirmar a visita.'}
]

export function Method({motion}) {
  const [step, setStep] = useState(0)
  const [route, setRoute] = useState(0)
  const [period,setPeriod] = useState('Manhã')
  const first = useRef(null)
  const fork = useRef(null)
  const last = step === steps.length - 1

  useEffect(() => {
    if (!motion) return
    const signal = fork.current.children[route].animate(
      [{strokeDashoffset:1}, {strokeDashoffset:0}],
      {duration:520, easing:'cubic-bezier(.24,.62,.19,1)'}
    )
    return () => signal.cancel()
  }, [step, route, motion])

  function advance() {
    if (!last) return setStep(step+1)
    location.hash = 'setores'
    document.querySelector('.switcher button[aria-pressed=true]').focus({preventScroll:true})
  }

  return <section className="method" id="processo">
    <div className="wrap block">
      <p className="eyeline"><span>02</span> Como funciona</p>
      <h2>Feito com <em>quem faz.</em></h2>
      <div className="workshop">
        <div className="method-index">
          <div className="chapter-tabs" style={{'--index':step}} role="group" aria-label="Etapas do método" onKeyDown={event => navigateGroup(event, '[aria-controls]', true)}>
            {steps.map(({name, icon}, i) =>
              <button key={name} ref={i === 0 ? first : null} aria-expanded={step === i}
                aria-controls={'step'+i} onClick={() => setStep(i)}>
                <Icon name={icon} />{name}
              </button>)}
          </div>
          <div aria-live="polite">
            {steps.map(({description},i)=><div id={'step'+i} hidden={step!==i} key={i}>
              <h3>{['Onde a conversa para?','Quem recebe o pedido?','Como avisar a equipe?','E se o horário mudar?'][i]}</h3>
              <p>{description}</p>
            </div>)}
          </div>
          <div className="paging">
            <button aria-label="Etapa anterior" disabled={!step} onClick={() => {
              setStep(step-1)
              if (step === 1) first.current.focus({preventScroll:true})
            }}><Icon name="arrow" /></button>
            <span>0{step+1} / 04</span>
            <button onClick={advance}>{last ? 'Testar exemplos' : 'Próxima etapa'} <Icon name="arrow" /></button>
          </div>
        </div>
        <div data-stage={step} className={route ? 'relay exception' : 'relay'}>
          <small>Exemplo ilustrativo · Imobiliária</small>
          <div className="letter" key={step}><Icon name="chat" /><div>
            <b>Pedido de visita</b><p>“{steps[step].message}”</p>
          </div></div>
          <div className="decision"><svg viewBox="0 0 50 50" aria-hidden="true"><use href="#kv-haste" stroke="url(#kv-vertical)"/><use href="#kv-volta" stroke="url(#kv-dobra)"/><use href="#kv-laco" stroke="url(#kv-frente)"/></svg>Há corretor responsável?</div>
          <svg ref={fork} className="fork" aria-hidden="true" viewBox="0 0 400 60" preserveAspectRatio="none"><path pathLength="1" d="M200 0v8q0 20-20 20h-60q-20 0-20 20v12"/><path pathLength="1" d="M200 0v8q0 20 20 20h60q20 0 20 20v12"/></svg>
          <div className="branches" role="group" aria-label="Há corretor responsável?">
            {routes.map(({name, icon}, i) => <button key={name} aria-pressed={route === i}
              onClick={() => setRoute(i)}><Icon name={icon} />{name}</button>)}
          </div>
          <div className="resolution">
            {last && <div className="period" role="group" aria-label="Novo período de visita">
              {['Manhã','Tarde'].map(item=><button key={item} aria-pressed={period===item}
                 onClick={()=>setPeriod(item)}>{item}</button>)}
            </div>}
            <p role="status">{step===2 ? <><Icon name="calendar" /> {route?'Tarefa da equipe — definir um corretor para a visita.':'Tarefa do corretor — confirmar a visita com o cliente.'}</>
              : last ? (route?'A equipe escolhe quem pode atender':'O corretor verifica se pode atender')+(period==='Manhã'?' pela manhã':' à tarde')+'. O horário ainda precisa ser confirmado.'
              : routes[route].detail}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
}
