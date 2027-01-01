import {useLayoutEffect, useRef, useState} from 'react'
import {runScene} from './workspace'

const business='whatsapp-business.png', mail='gmail.svg', outlook='outlook.svg'
const iphone='telefone-iphone.svg', android='telefone-android.png', chat='whatsapp.svg'
const sectors=[
  {
    name:'Clínica', note:'a consulta fica sem confirmação.',
    metrics:[['12','mensagens sem resposta'],['3','horários sem confirmação'],['47 min','esperando']],
    title:'Agenda de hoje', icon:'iclinic.png', window:Appointments,
    other:'Chamada perdida — Paciente', app:android, dark:true,
    detail:<div className="au-phone"><time>00:00</time></div>,
    log:'Anotações da recepção', body:<>Paciente pediu 15h, agendado <mark>16h</mark></>,
    notices:[[business,'Consigo confirmar minha consulta de amanhã?'],[mail,'Guia do convênio pendente'],[outlook,'Remarcação solicitada']]
  },{
    name:'Energia solar', note:'o orçamento se perde entre planilha e e-mail.',
    metrics:[['9','orçamentos parados'],['4','visitas sem registro'],['3 dias','esperando']],
    title:'orcamentos_solar.xlsx', icon:'excel.svg', window:Sheet,
    other:'Funil de vendas', app:'solarmarket.png',
    detail:<><div className="au-columns"><span>Novo</span><span>Visita técnica</span><span>Proposta</span></div>
      <p className="au-warning">Visita técnica não registrada</p></>,
    log:'Anotações', body:<>Cliente mandou a conta de luz dia 02, <b>proposta ainda não feita</b></>,
    notices:[[mail,'Enviei a conta de luz, e o orçamento?'],[business,'Vocês vão mandar a proposta?'],[business,'Fechei com outra empresa.']]
  },{
    name:'Imobiliária', note:'o mesmo cliente vira vários cadastros.',
    metrics:[['15','leads sem resposta'],['3','cadastros duplicados'],['2h','esperando']],
    title:'Funil de atendimento', icon:'jetimob.svg', window:Leads,
    other:'Agenda de visitas',
    detail:<><p>Apto 2 quartos, 10:00</p><p className="au-warning">Remarcado por telefone, não atualizado</p></>,
    log:'Anotações do corretor', body:<>Cliente pediu sábado, agendado <mark>sexta</mark></>,
    notices:[[business,'Posso visitar amanhã às 10h?'],[outlook,'Novo lead do portal: apartamento 2 quartos'],[iphone,'2 chamadas perdidas']]
  },{
    name:'Comércio local', note:'o pedido se perde entre conversa, caixa e caderno.',
    metrics:[['8','pedidos com erro'],['2','itens vendidos sem estoque'],['1h30','esperando']],
    title:'Pedido de venda #318', icon:'bling.png', window:Order,
    other:'estoque.xlsx', app:'excel.svg',
    detail:<><p>Item 01</p><p className="au-warning">Estoque 0 — vendido 2 vezes</p></>,
    log:'Caderno de pedidos', body:<>Entregar na <b>Rua das Flores, 120</b></>,
    notices:[[business,'Troca o endereço de entrega, por favor'],[business,'Cadê meu pedido?'],[mail,'Cancelamento do pedido #312']]
  },{
    name:'Pessoa física', note:'o cliente cobra retorno e a agenda fica bagunçada.',
    metrics:[['6','clientes sem retorno'],['2','compromissos em conflito'],['2 dias','esperando']],
    title:'Agenda', icon:'google-agenda.svg', window:Schedule,
    other:'Recados',
    detail:<div className="au-reminders"><span>Ligar para a Ana</span><span>Mandar orçamento</span><span>Pagar boleto</span></div>,
    log:'Chamadas', body:<>3 chamadas perdidas</>, calls:true,
    notices:[[chat,'E aí, conseguiu ver meu orçamento?'],[mail,'3º lembrete: boleto vence hoje'],[chat,'Você esqueceu da nossa reunião?']]
  }
]

function AppIcon({file}){
  return file && <img loading="lazy" src={'assets/automacoes/icones/'+file} alt="" width="22" height="22"/>
}

function Appointments(){
  return <>
    <div className="au-filters"><span>Todos</span><span>Confirmados</span><span>Pendentes</span></div>
    <div className="au-slots">
      {['09:00','14:00','16:00','17:30'].map((t,i)=>
        <div key={t} className={i?'':'au-critical'}><time>{t}</time>
          {i?<><span className="au-long">Aguardando confirmação</span><span className="au-short">Pendente</span></>:<strong>Faltou</strong>}
        </div>)}
    </div>
  </>
}

function Sheet(){
  return <div className="au-sheet">
    <div className="au-head"><span>Cliente</span><span>kWh</span><span>Valor</span><span>Status</span></div>
    {['Ana L.','Ana L.','Rui P.'].map((name,i)=>
      <div key={i} className={i===2?'au-critical':''}><b>{name}</b>
        <span>{i===2?'680':'530'}<small> kWh</small></span>
        <span>{i===2?'R$ 19.400':'R$ 15.800'}</span>
        <span>{i===2?'Proposta não enviada':'Em análise'}</span>
      </div>)}
  </div>
}

function Leads(){
  return <div className="au-leads">
    {['Novo lead','Visita agendada','Proposta'].map(stage=>
      <div key={stage}><span>{stage}</span><b className="au-critical">Carlos M.</b></div>)}
  </div>
}

function Order(){
  return <div className="au-order">
    <p>Status <strong>Separado</strong></p>
    <div className="au-critical">Endereço antigo<b>Rua das Flores, 120</b></div>
  </div>
}

function Schedule(){
  return <div className="au-slots">
    {['Reunião com Ana','Retorno ao cliente'].map(title=>
      <div className="au-critical" key={title}><time>14:00</time><strong>{title}</strong></div>)}
  </div>
}

// React Bits • Counter e Animated List (David Haz, assets/react-bits-LICENSE.txt).
// Roletes de dígitos e itens slide adaptados ao relógio pausável da cena.
function Counter({value}){
  return <dd aria-label={value}><span aria-hidden="true" className="au-counter">
    {Array.from(value,(text,i)=>{
      if(!/\d/.test(text))return <small key={i}>{text}</small>
      const digit=Number(text)
      return <span key={i} className="au-digit">{text}
        <span className="au-strip" style={{'--n':digit}} data-value={digit}>
          {Array.from({length:digit+1},(_,n)=><span key={n}>{n}</span>)}
        </span>
      </span>
    })}
  </span></dd>
}

function AnimatedList({items}){
  return <div className="au-alerts">
    {items.map(([icon,message],i)=>
      <div className="au-alert au-glass" key={i} data-index={i}>
        <AppIcon file={icon}/><span>{message}</span><i/>
      </div>)}
  </div>
}

function Desk({data}){
  const Main=data.window
  return <div className="au-lens" aria-hidden="true">
    <aside className="au-note au-glass"><p>Sem a <b>MaatUp</b>, {data.note}</p></aside>
    <div className="au-main au-glass">
      <strong className="au-bar"><AppIcon file={data.icon}/>{data.title}</strong>
      <Main/>
    </div>
    <div className={'au-other au-glass'+(data.dark?' au-dark':'')}>
      <strong className="au-bar"><AppIcon file={data.app}/>{data.other}</strong>
      {data.detail}
    </div>
    <div className="au-log au-glass au-dark">
      <strong className="au-bar">{data.calls && <><AppIcon file={iphone}/><AppIcon file={android}/></>}{data.log}</strong>
      <p>{data.body}</p>
    </div>
    <AnimatedList items={data.notices}/>
    <span className="au-cursor">{'\u27A4'}</span>
  </div>
}

export function Showcase(){
  const root=useRef(null)
  const [turn,change]=useState(0)
  const index=turn%sectors.length
  const data=sectors[index]
  function choose(i){change(t=>t-t%sectors.length+sectors.length+i)}
  useLayoutEffect(()=>runScene(root.current,()=>change(t=>t+1)),[turn])
  function navigate(event,i){
    const next={ArrowLeft:(i+4)%5,ArrowRight:(i+1)%5,Home:0,End:4}[event.key]
    if(next===undefined)return
    event.preventDefault()
    root.current.querySelectorAll('[role=tab]')[next].focus({preventScroll:true})
    choose(next)
  }
  return <section id="automacoes" ref={root} tabIndex={-1} aria-labelledby="au-title" data-sector={index}>
    {/* O menu publicado mede .show-stage para localizar a âncora. */}
    <div className="show-stage au-stage">
      <div className="au-wrap">
        <div className="au-copy">
          <p className="au-tag">Antes da <b>MaatUp</b></p>
          <h2 id="au-title">Enquanto ninguém<br/> responde, o cliente<br/> vai <em>embora.</em></h2>
          <dl key={turn} className="au-stats">
            {data.metrics.map(([value,label])=><div key={label}><dt>{label}</dt><Counter value={value}/></div>)}
          </dl>
          <p className="au-caption">Cenário ilustrativo</p>
        </div>
        <div className="au-product">
          <div className="au-tabs" role="tablist" aria-label="Setores">
            {sectors.map(({name},i)=><button type="button" key={name} id={'au-tab-'+i} role="tab"
              aria-controls="au-panel" aria-selected={i===index} tabIndex={i===index?0:-1}
              onClick={()=>choose(i)} onKeyDown={e=>navigate(e,i)}>{name}<i/></button>)}
          </div>
          <div role="tabpanel" id="au-panel" aria-labelledby={'au-tab-'+index} tabIndex={0} className="au-desk">
            <div className="au-mist" aria-hidden="true"><i/><i/><i/></div>
            <span className="au-sr">Sem a MaatUp, {data.note} {data.body}</span>
            <Desk key={turn} data={data}/>
          </div>
        </div>
      </div>
    </div>
  </section>
}
