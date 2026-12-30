import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {Icon} from './Artwork'
import {navigateGroup} from './hooks'

const sectors = [
  {
    id:'imobiliarias', name:'Imobiliárias', icon:'house', illustration:'house',
    ramo:'Imobiliária', area:'Agendamento de visitas',
    task:'Visita ao imóvel', title:'Quem acompanha a visita?',
    prompt:'Selecione o responsável pelo imóvel.', group:'people',
    options:['Corretora Ana', 'Corretor João', 'Sem responsável'],
    receipt:'Pedido de visita', action:'Falar sobre visitas',
    result([i]) {
      const agent = ['Ana', 'João'][i]
      return agent
        ? ['Pedido com '+agent, 'A ferramenta encaminha a mensagem. '+agent+' confirma o horário com a pessoa interessada.']
        : ['Na fila da equipe', 'A equipe escolhe quem pode atender. A visita continua sem confirmação.', true]
    }
  },
  {
    id:'clinicas', name:'Clínicas', icon:'clinic', illustration:'date',
    ramo:'Clínica', area:'Reagendamento de consultas',
    task:'Agenda da clínica', title:'Um novo horário',
    prompt:'A pessoa pediu para remarcar. Escolha uma opção para a recepção.', group:'times',
    options:['09h00', '14h30', '16h00', 'Sem vaga'],
    receipt:'Pedido de reagendamento', action:'Falar sobre a agenda',
    result([i]) {
      return i === 3
        ? ['Combinar outra data', 'A recepção entra em contato para oferecer uma nova data.', true]
        : [this.options[i]+' disponível', 'A recepção pode oferecer esse horário ao paciente. A consulta só muda depois da confirmação.']
    }
  },
  {
    id:'energia', name:'Energia solar', icon:'solar', illustration:'sun',
    ramo:'Energia solar', area:'Preparação de propostas',
    task:'Proposta solar', title:'O que já chegou?',
    prompt:'Marque os dados disponíveis para preparar a proposta.', group:'docs',
    options:['Conta de energia', 'Endereço da instalação', 'Tipo de telhado'], multiple:true,
    receipt:'Pedido de proposta', action:'Falar sobre propostas',
    result(indices) {
      const missing = this.options.filter((_, i) => !indices.includes(i)).map(s => s.toLowerCase())
      return missing.length
        ? ['Faltam dados', 'Antes de preparar a proposta, a equipe solicita '+new Intl.ListFormat('pt-BR').format(missing)+'.', true]
        : ['Pronto para análise', 'A equipe confere os documentos e decide como preparar a proposta.']
    }
  }
]

function Demo({sector, active, motion, onContact}) {
  const initial = sector.multiple ? [0,2] : [0]
  const [selected, setSelected] = useState(initial)
  const [title, detail, pending] = sector.result(selected)
  const output = useRef(null)
  const reveal = useRef(null)
  useEffect(() => () => reveal.current?.cancel(), [motion, active])

  function choose(index) {
    if (index === -1) setSelected(initial)
    else if (!sector.multiple) setSelected([index])
    else setSelected(selected.includes(index) ? selected.filter(i => i !== index) : [...selected, index])
    requestAnimationFrame(()=>{
      const node=output.current
      if(!node || !node.offsetWidth)return
      const rect=node.getBoundingClientRect()
      if(rect.bottom>innerHeight-16 && matchMedia('(max-width:760px)').matches)
        node.scrollIntoView({block:'nearest',behavior:motion?'smooth':'instant'})
    })
    reveal.current?.cancel()
    if (motion) reveal.current = output.current.animate(
      [{clipPath:'inset(0 95% 0 0)'}, {clipPath:'inset(0 0 0 0)'}],
      {duration:310, easing:'ease-out'}
    )
  }

  return <article className={pending ? 'demo pending' : 'demo'} id={sector.id} hidden={!active}>
    <div className="inputs">
      <div className="demo-title">
        <small><Icon name={sector.icon} />{sector.task}</small>
        <button type="button" className="reset" onClick={()=>choose(-1)}><Icon name="repeat" />Reiniciar</button>
      </div>
      <h3>{sector.title}</h3>
      <p>{sector.prompt}</p>
      <div className={sector.group}>
        {sector.options.map((option, i) => <button key={option} aria-pressed={selected.includes(i)}
          onClick={() => choose(i)}>
          <Icon name={sector.multiple ? (selected.includes(i)?'check':'paper') : sector.id==='clinicas' ? (i===3?'close':'clock') : (i===2?'team':'person')} />
          {option}</button>)}
      </div>
    </div>
    <div className="receipt">
      <div>
        <small>{sector.receipt}</small>
        {sector.multiple && <span className="sheets" aria-hidden="true">{sector.options.map((name,i)=>
          <i key={name} data-filled={selected.includes(i)} />)}</span>}
        <svg aria-hidden="true" className="illustration" viewBox="0 0 148 104">
          <use href={'#paper-'+sector.illustration} />
        </svg>
      </div>
      <div role="status" ref={output}>
        <strong className="state">{pending?'Exceção':'Próximo passo'}</strong>
        <h3>{title}</h3><p>{detail}</p></div>
      <a href="#contato" className="line" onClick={() => onContact({ramo:sector.ramo, area:sector.area})}>
        {sector.action}<Icon name="up" />
      </a>
    </div>
  </article>
}

export function Sectors({motion, onContact}) {
  const [index, setIndex] = useState(0)
  const track = useRef(null)
  const section = useRef(null)
  const previous = useRef(0)

  useEffect(() => {
    function deepLink() {
      const hash = location.hash.slice(1)
      const found = sectors.findIndex(s => s.id === hash)
      if (found >= 0) setIndex(found)
      if (found >= 0 || ['galeria','explorar-setores'].includes(hash)) section.current.scrollIntoView()
    }
    deepLink()
    window.addEventListener('hashchange', deepLink)
    return () => window.removeEventListener('hashchange', deepLink)
  }, [])

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = index
    if (!motion || from === index) return
    const transition = track.current.animate([
      {transform:'translateX('+from*100+'%)'},
      {transform:'translateX('+(from+index)*50+'%) scaleX(1.32)', offset:.45},
      {transform:'translateX('+index*100+'%)'}
    ], {duration:360, easing:'cubic-bezier(.25,.8,.22,1)'})
    return () => transition.cancel()
  }, [motion, index])

  return <section ref={section} className="wrap block demos" id="setores">
    <p className="eyeline"><span>03</span> Demonstrações por setor</p>
    <div className="editorial">
      <h2>Agora, <em>é com você.</em></h2>
      <p>Experimente mudar uma condição e veja como a tarefa muda de mãos. Todos os dados são ilustrativos.</p>
    </div>
    <div className="switcher" role="group" aria-label="Setor"
      onKeyDown={event => navigateGroup(event, 'button', true)}>
      <i ref={track} style={{transform:'translateX('+index*100+'%)'}} />
      {sectors.map(({id, icon, name}, i) => <button key={id} aria-controls={id}
        aria-pressed={i === index} onClick={() => setIndex(i)}><Icon name={icon} />{name}</button>)}
    </div>
    {sectors.map((sector, i) => <Demo key={sector.id} sector={sector} active={index === i}
      motion={motion} onContact={onContact} />)}
  </section>
}
