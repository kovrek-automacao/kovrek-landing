import {Icon} from './PanelIcon'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {navigateGroup} from './hooks'
import {VisitRibbon} from './VisitRibbon'

const stages = [
  {
    title:'Pedido de visita',
    glyph:'chat',
    icons:['chat','house','repeat','paper'],
    before:['Contato no chat','Imóvel em um link','Cópia manual','Dados incompletos'],
    after:['Pedido registrado','Imóvel identificado','Contato vinculado','Dados a conferir']
  },
  {
    title:'Responsável',
    glyph:'person',
    icons:['search','team','branch','clock'],
    before:['Busca na planilha','Pergunta no grupo','Repasses em série','Espera no chat'],
    after:['Busca no cadastro','Corretor localizado','Envio ao corretor','Histórico reunido']
  },
  {
    title:'Sem corretor',
    glyph:'branch',
    icons:['person','team','chat','clock'],
    before:['Nome em branco','Ninguém assume','Cobrança no grupo','Visita em aberto'],
    after:['Exceção detectada','Alerta à equipe','Equipe escolhe','Pedido repassado']
  },
  {
    title:'Confirmação',
    glyph:'calendar',
    icons:['chat','calendar','bell','clock'],
    before:['Horário no chat','Agenda à parte','Lembrete manual','Retorno esquecido'],
    after:['Visita a confirmar','Aviso automático','Horário conferido','Corretor confirma']
  }
]

export function Overview({motion}) {
  const [rule,setRule] = useState(false)
  const root = useRef(null)

  // The gallery above gains scroll travel when motion initializes. Realign
  // a direct visit once, after that layout pass but before the first cascade.
  useLayoutEffect(()=>{
    if(location.hash!=='#visao' || performance.getEntriesByType('navigation')[0]?.type!=='navigate') return
    const frame = requestAnimationFrame(()=>{
      if(location.hash==='#visao') root.current.scrollIntoView({behavior:'instant'})
    })
    return ()=>cancelAnimationFrame(frame)
  },[])

  useEffect(()=>{
    if(!motion) return
    const section = root.current
    const intro = section.querySelector('.visit-intro')
    const map = section.querySelector('.visit-map')
    const panels = Array.from(map.children)
    const desktop = matchMedia('(min-width:901px)')
    // One shared start on desktop, individual entrances for stacked results.
    const observer = new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries) {
        if(target===section) {
          if(!isIntersecting) {
            intro.classList.remove('unfolded')
            panels.forEach(el=>el.classList.remove('unfolded'))
          }
        } else if(isIntersecting) {
          if(target===map) panels.forEach(el=>el.classList.add('unfolded'))
          else target.classList.add('unfolded')
        }
      }
    })
    function watch(){
      observer.disconnect()
      observer.observe(section)
      observer.observe(intro)
      if(desktop.matches) observer.observe(map)
      else panels.forEach(el=>observer.observe(el))
    }
    watch()
    section.classList.add('visit-ready')
    desktop.addEventListener('change',watch)
    return ()=>{
      desktop.removeEventListener('change',watch)
      observer.disconnect()
      section.classList.remove('visit-ready')
      intro.classList.remove('unfolded')
      panels.forEach(el=>el.classList.remove('unfolded'))
    }
  },[motion])

  return <section id="visao" className="comparison" data-rule={rule} ref={root} aria-labelledby="visit-title">
    <div className="visit-intro">
      <p className="visit-badge">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">
          <defs><linearGradient id="visit-copper" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#aa3206"/><stop offset=".45" stopColor="#f27729"/><stop offset=".75" stopColor="#ffb356"/><stop offset="1" stopColor="#c0470a"/>
          </linearGradient></defs>
          <path d="M3 21h18M6 21V7l8-4v18M14 10h5v11M10 9v1m0 4v1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Exemplo de uma imobiliária
      </p>
      <h2 id="visit-title"><span>Um pedido,</span> <span>dois caminhos.</span></h2>
      <div className="visit-caption" role="status">
        <p aria-hidden={rule}>“Posso visitar o imóvel?” O cliente espera enquanto a equipe procura quem vai atender.</p>
        <p aria-hidden={!rule}>O pedido vai direto ao corretor do imóvel. Se não houver um responsável, a equipe decide quem atende.</p>
      </div>
    </div>
    <div className="compare-text">
      <div role="group" aria-label="Comparar o encaminhamento" onKeyDown={e=>navigateGroup(e,'button',true)}>
        {[false,true].map(value=><button key={String(value)} aria-pressed={rule===value}
          aria-controls="visit-map" onClick={()=>setRule(value)}>{value?'Com a MaatUp':'Sem regra'}</button>)}
      </div>
    </div>
    <VisitRibbon motion={motion} rule={rule}/>
    <div className="visit-map" id="visit-map">
      {stages.map(({title,glyph,icons,before,after},i)=>
        <div key={title} className="visit-stage" style={{'--order':i}}>
          <h3><Icon name={glyph}/>{title}</h3>
          <div className="visit-lists">
            {[before,after].map((items,index)=>
              <ul key={index} aria-hidden={Boolean(index)!==rule}>
                {items.map((item,j)=><li key={item} style={{'--row':j}}><Icon name={index ? (j===3?'arrow':'check') : icons[j]}/>{item}</li>)}
              </ul>)}
          </div>
        </div>)}
    </div>
  </section>
}
