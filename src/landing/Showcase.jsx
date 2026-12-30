import {useRef, useState} from 'react'
import {Icon} from './Artwork'
import {navigateGroup} from './hooks'
import {useScrollExpand} from './useScrollExpand'

const services = [
  {id:'imobiliarias', name:'Imobiliárias', icon:'house',
    text:'Cada pedido de visita chega ao corretor responsável.', alt:'Casa com fachada de vidro e piscina ao entardecer'},
  {id:'clinicas', name:'Clínicas', icon:'clinic',
    text:'A recepção vê os horários livres e confirma a remarcação.', alt:'Consultório odontológico com cadeira de atendimento'},
  {id:'energia', name:'Energia solar', icon:'solar',
    text:'A equipe vê o que falta para montar a proposta.', alt:'Painéis solares instalados no telhado de uma casa'},
  {id:'empresas', name:'Outros setores', icon:'build',
    text:'Cada solicitação vai direto a quem pode aprová-la.', alt:'Escritório com estações de trabalho ao lado da janela'}
]

// React Bits Glass Icons, adapted to the small circular badges in the
// reference. The plate, lens and glyph respond at different depths.
const symbols = {
  house:<><circle cx="12" cy="7.3" r="3.6"/><circle cx="4.6" cy="9" r="2.55"/><circle cx="19.4" cy="9" r="2.55"/>
    <path d="M5.8 19a6.2 6.2 0 1 1 12.4 0zM.5 18c0-3.1 1.6-5.35 4.18-5.35.56 0 1.1.12 1.6.36A8 8 0 0 0 4.2 18zm23 0h-3.7a8 8 0 0 0-2.1-5 4 4 0 0 1 1.6-.35c2.6 0 4.2 2.25 4.2 5.35Z"/></>,
  clinic:<><path fillRule="evenodd" d="M5 4.2h14a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3M4 8v1.65h16V8zm2.85 6.9 4.15 4 7.15-6.64-1.55-1.55-5.6 5.22-2.67-2.6z"/>
    <path d="M7 2.4v4M17 2.4v4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></>,
  solar:<path fillRule="evenodd" d="M13.4 1.25a.82.82 0 0 1 1.45.75l-1.41 7.35h6.39a.8.8 0 0 1 .57 1.39L10 22.6a.83.83 0 0 1-1.44-.78l1.6-7.35h-6A.82.82 0 0 1 3.5 13z"/>,
  build:<><path d="M2 3h20v6H2zM2 13h9v8H2zM14 13h8v8h-8z" fillRule="evenodd" transform="scale(.92) translate(1,1)"/><path d="M6.8 16V6h11v10" fill="none" stroke="currentColor" strokeWidth="2.25"/></>
}

function GlassBadge({icon}){
  return <span className="service-badge" aria-hidden="true">
    <span className="badge-plate"/><span className="badge-lens"/>
    <svg viewBox="0 0 24 24">{symbols[icon]}</svg>
  </span>
}

function Visit(){
  return <>
    <span className="inquiry"><b><Icon name="chat"/>Pedido de visita</b>Posso visitar amanhã?</span>
    <span className="owner">Encaminhado ao corretor <Icon name="check" /></span>
    <span className="agent"><svg viewBox="0 0 20 23"><path d="M2 2v17l5-4 3.5 7 3.6-1.7-3.4-7H18Z" fill="white" stroke="#452218" strokeWidth="1.25" strokeLinejoin="round"/></svg>Equipe</span>
  </>
}

function Calendar(){
  return <span className="slots">
    <b><Icon name="calendar"/>Horários livres</b>
    <span><span>09:00</span><span>14:30</span><span>16:00</span></span>
  </span>
}

function Proposal(){
  return <>
    <svg className="array" viewBox="0 0 400 500" fill="none">
      <path pathLength="1" d="M40 228 253 248 308 308 83 290Z"/>
      <circle cx="40" cy="228" r="5"/><circle cx="253" cy="248" r="5"/>
      <circle cx="308" cy="308" r="5"/><circle cx="83" cy="290" r="5"/>
      <path d="M253 248V122H212"/>
    </svg>
    <span className="quote"><Icon name="paper"/>Conta recebida <Icon name="check"/></span>
  </>
}

function Workflow(){
  return <span className="tasks">
    <b>Fluxo de aprovação</b>
    <span><Icon name="check"/>Pedido recebido</span>
    <span><Icon name="check"/>Dados conferidos</span>
    <span><Icon name="clock"/>Aguardando decisão</span>
  </span>
}

const actions = [Visit, Calendar, Proposal, Workflow]

export function Showcase({motion}){
  const [night,setNight] = useState(false)
  const root = useRef(null)
  const rail = useRef(null)
  const move = useScrollExpand(root,rail,motion)

  return <section id="automacoes" tabIndex={-1} className="showcase" data-night={night}
      ref={root} aria-labelledby="show-title">
    <div className="show-stage">
      <div className="show-grid" aria-hidden="true"/>
      <button className="lights" type="button" role="switch" aria-checked={night}
        aria-label="Modo noturno da galeria" onClick={()=>setNight(!night)}>
        Noite <span/>
      </button>
      <div className="show-heading">
        <h2 id="show-title" key={String(night)}>Quantas vendas você perde<br/> por <span>demorar a responder?</span></h2>
        <p>Da primeira mensagem à proposta, a Kovrek automatiza o que atrasa seu atendimento. Escolha seu setor.</p>
      </div>
      <div className="show-frame" role="group" aria-label="Automações por setor" aria-roledescription="carrossel">
        <div className="show-rail" ref={rail}
          onKeyDown={e=>navigateGroup(e,'a',false)}>
          {services.map(({id,name,icon,text,alt},i)=>{
            const Action = actions[i]
            return <a key={id} className={'service service-'+id}
              style={{'--slot':i}}
              href={i===3?'#contato':'#'+id}
              aria-label={name+'. '+text+(i===3?' Contar meu caso.':' Testar exemplo.')}
              onPointerEnter={e=>{
                if(e.pointerType==='mouse')e.currentTarget.dataset.zoom=''
              }}
              onPointerMove={e=>{
                if(!motion || e.pointerType!=='mouse')return
                if(e.movementX || e.movementY)move.current?.preview()
                const r=e.currentTarget.getBoundingClientRect()
                e.currentTarget.style.setProperty('--gx',((e.clientX-r.left)/r.width-.5)*2)
                e.currentTarget.style.setProperty('--gy',((e.clientY-r.top)/r.height-.5)*2)
              }}
              onPointerLeave={e=>{
                delete e.currentTarget.dataset.zoom
                e.currentTarget.style.removeProperty('--gx')
                e.currentTarget.style.removeProperty('--gy')
              }}
              onFocus={e=>{if(e.target.matches(':focus-visible'))move.current?.focus(i)}}>
              <div className="service-photo">
                <img src={'assets/setores/'+id+'.webp'} loading="lazy" decoding="async"
                  width="900" height="1125" alt={alt} />
                <div className="lamps" aria-hidden="true"/>
                <div className="miniature" aria-hidden="true"><Action/></div>
              </div>
              <div className="service-copy">
                <h3><GlassBadge icon={icon}/>{name}<Icon name="up"/></h3>
                <p>{text}</p>
              </div>
            </a>
          })}
        </div>
      </div>
      <div className="show-foot">
        <span className="expand-hint" aria-hidden="true"><Icon name="down"/>Role para expandir</span>
        <p>Fotos e situações ilustrativas</p>
        <div className="show-controls">
          <button type="button" aria-label="Foto anterior" onClick={()=>move.current?.by(-1)}><Icon name="arrow"/></button>
          <span aria-hidden="true"><i/></span>
          <button type="button" aria-label="Próxima foto" onClick={()=>move.current?.by(1)}><Icon name="arrow"/></button>
        </div>
      </div>
    </div>
  </section>
}
