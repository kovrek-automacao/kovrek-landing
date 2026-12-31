import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {Icon} from './PanelIcon'
import {navigateGroup} from './hooks'
import {workflows as sectors, activity, channels, schedules, projects} from './labData'

const format=new Intl.NumberFormat('pt-BR')
const sum=values=>values.reduce((n,x)=>n+x,0)


const days=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']
const dateLabel=(offset)=>{
  const date=new Date(2026,5,18-offset)
  return days[date.getDay()]+', '+date.getDate()+' '+(date.getMonth()===5?'jun':'mai')
}
const initial={current:0,today:0,phase:0,done:[false,false,false]}
const durations=[2600,2300,2300,3300]

function advance(state){
  const {current,phase,done}=state
  if(phase<2)return {...state,phase:phase+1}
  if(phase===2)return {...state,phase:3,done:done.map((v,i)=>v||i===current)}
  const next=done.indexOf(false)
  return next<0?initial:{current:next,today:Math.max(state.today,next),phase:0,done}
}

// O relógio só avança com o painel na tela, e nunca envia eventos à operação real.
function usePlayback(ref,enabled,state,update){
  const [visible,setVisible]=useState(false)
  useEffect(()=>{
    if(!window.IntersectionObserver)return
    let inView=false
    const sync=()=>setVisible(inView&&!document.hidden)
    const io=new IntersectionObserver(([entry])=>{
      inView=entry.intersectionRatio>=.22
      sync()
    },{threshold:.22})
    io.observe(ref.current)
    document.addEventListener('visibilitychange',sync)
    return ()=>{io.disconnect();document.removeEventListener('visibilitychange',sync)}
  },[ref])
  const playing=visible&&enabled
  useEffect(()=>{
    if(!playing)return
    const id=setTimeout(()=>update(advance),durations[state.phase])
    return ()=>clearTimeout(id)
  },[playing,state,update])
  return playing
}

function Readout({value}){
  const text=format.format(value)
  return <strong className="lab-number" aria-label={text}>
    {Array.from(text,(digit,i)=><span key={text.length-i} aria-hidden="true">
      <span key={digit}>{digit}</span>
    </span>)}
  </strong>
}

function Totals({sector,series,openQueue,queueOpen,contact}){
  const total=sum(series.map(pair=>pair[0]))
  const handled=sum(series.map(pair=>pair[1]))
  const percent=Math.round(100*handled/total)
  // Cada entrada conta em um só canal. O arredondamento preserva o total.
  const weights=[0,.28,.51,.69,.83,.93,1]
  return <>
    <div className="lab-channels">
      {channels[sector].map(([icon,name],i)=><div key={name}>
        <Icon name={icon}/>{name}<b key={total}>{Math.round(total*weights[i+1])-Math.round(total*weights[i])}</b>
      </div>)}
    </div>
    <div className="lab-totals">
      <div className="lab-balance">
        <div><Icon name="wallet"/>{sectors[sector].volume}</div>
        <div><Readout value={total}/> em {series.length} dias</div>
        <div className="lab-shortcuts">
          <a href="#contato" onClick={contact}>Quero isso</a>
          <button type="button" aria-expanded={queueOpen} onClick={openQueue}>{queueOpen?'Voltar':'Gargalos'}</button>
        </div>
      </div>
      <div className="lab-stat">
        <div>Ações executadas <i><Icon name="flow"/></i></div>
        <div><Readout value={handled}/> de {total}<span>{percent}% do total</span></div>
      </div>
      <div className="lab-stat">
        <div>Aguardando ação <i style={{'--ratio':100-percent+'%'}}/></div>
        <div><Readout value={total-handled}/> de {total}<span>{100-percent}% na fila</span></div>
      </div>
    </div>
  </>
}

// A régua, inspirada em Activity Ribbon, mantém a mesma leitura por foco, toque e mouse.
function Chart({series,focus,filter,today,motion}){
  const [cursor,setCursor]=useState(null)
  const plot=useRef(null)
  // On narrow screens the graph can enter well after the dashboard.
  useLayoutEffect(()=>{
    const node=plot.current
    if(!motion || !window.IntersectionObserver)return
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      node.dataset.grow=''
      observer.disconnect()
    },{threshold:.12})
    observer.observe(node)
    return ()=>{
      observer.disconnect()
      delete node.dataset.grow
    }
  },[motion])
  const size=series.length
  const index=cursor??Math.max(0,size-1-focus)
  const [input,handled]=series[index]
  const label=i=>dateLabel(size-1-i+2-today)
  const max=Math.max(...series.map(row=>row[0]))+1
  const left=(index+.5)/size*100
  const y=(1-(filter===2?handled:input)/max)*100
  return <div ref={plot} className="lab-plot" style={{'--x':left+'%','--y':y+'%','--shift':-left+'%'}}>
    {series.map(([n,v],i)=><div key={i} className="lab-day" data-active={index===i} style={{'--i':i}}>
      {filter!==2 && <i style={{height:n/max*100+'%'}}/>}
      {filter!==1 && <i className="lab-coral" style={{height:v/max*100+'%'}}/>}
    </div>)}
    <div className="lab-guide"><span>{filter===2?handled:input}</span></div>
    <div className="lab-tooltip" aria-hidden="true">
      <b>{label(index)}</b>
      <div>Entradas <span>{input}</span></div><div>Tratadas <span>{handled}</span></div><div>Na fila <span>{input-handled}</span></div>
    </div>
    <input type="range" value={index} min="0" max={size-1} aria-label="Movimento por dia"
      aria-valuetext={label(index)+', '+input+' entradas, '+handled+' tratadas, '+(input-handled)+' na fila'}
      onChange={e=>setCursor(Number(e.target.value))}
      onFocus={()=>setCursor(index)} onBlur={()=>setCursor(null)}
      onPointerMove={e=>{
        if(e.pointerType!=='mouse')return
        const r=e.currentTarget.getBoundingClientRect()
        setCursor(Math.max(0,Math.min(size-1,Math.floor(size*(e.clientX-r.left)/r.width))))
      }}
      onPointerLeave={e=>{if(e.pointerType==='mouse'&&!e.currentTarget.matches(':focus-visible'))setCursor(null)}}/>
  </div>
}

// Vista esquemática do local, sem dimensionamento ou estimativa de geração.
function Roof({project}){
  const height=[46,80,52][project]
  const factory=project===2
  return <svg viewBox="0 -6 380 218" className="lab-roof" aria-hidden="true">
    <defs>
      <pattern id="lab-grid" width="48" height="24" patternUnits="userSpaceOnUse">
        <path d="M0 12 24 0 48 12 24 24Z" stroke="#60788d" strokeOpacity=".22" fill="none"/>
      </pattern>
      <linearGradient id="lab-wall" x2="0" y2="1"><stop stopColor="#607784"/><stop offset="1" stopColor="#263843"/></linearGradient>
      <linearGradient id="lab-glass" x2=".8" y2="1"><stop stopColor="#6787a5"/><stop offset="1" stopColor="#344b69"/></linearGradient>
    </defs>
    <rect width="380" height="209" fill="url(#lab-grid)"/>
    <g transform={`translate(12 ${83-height})`} strokeLinejoin="round" strokeWidth="1">
      <path d="M34 103 152 47 332 117 213 181Z" fill="#080d12" opacity=".75"/>
      <g transform={`translate(0 ${height})`} stroke="#adc3db">
        <path d={`M55 39 208 96v-${height}L55 ${39-height}Z`} fill="url(#lab-wall)"/>
        <path d={`M208 96 303 49v-${height}L208 ${96-height}Z`} fill="#253039"/>
        {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${69+i*26} ${12+i*9.7}) skewY(20.5)`}>
          <path d="M0 0h16v20H0Z" fill={i===2?'#ffa96c':'#112c39'}/>
          {project===1 && <path d="M0 -34h16v20H0Z" fill="#102832"/>}
        </g>)}
        <path transform="translate(233 83) skewY(-26)" d={factory?'M0 0v-34h56V0M0-9h56M0-18h56M0-27h56':'M0 0v-29h18V0M32-23h20v16H32Z'} fill="#17212c"/>
      </g>
      <path d="M208 96 303 49V37L208 89Z" stroke="#adc3db" fill="#253039"/>
      <path d="M45 39 154 -23 313 37 208 101Z" fill="#203341" stroke="#c17c6a" strokeWidth="3"/>
      <g transform="matrix(1 .376 -1 .588 154 -17)" stroke="#cfddec">
        {Array.from({length:15},(_,i)=><g key={i} transform={`translate(${i%5*30} ${Math.floor(i/5)*33})`}>
          <g className="lab-panel" style={{'--i':i}}>
            <rect width="28" height="31" rx="1" fill="url(#lab-glass)"/>
            <path d="M7 0v31m7 0V0m7 0v31M0 8h28m0 8H0m0 8h28" opacity=".46" strokeWidth=".55"/>
          </g>
        </g>)}
      </g>
    </g>
  </svg>
}
function Clinic({filter,done,current,select}){
  return <div className="lab-agenda">
    <h4><Icon name="calendar"/>Agenda de hoje <span>{sectors[1].filters[filter][1]}</span></h4>
    {schedules[filter].map((time,i)=>{
      const index=i-1
      const status=!i?'Confirmada':done[index]?['Convite enviado','Guia solicitada','Lembrete enviado'][index]:
        ['Vaga liberada','Sem guia','Sem resposta'][index]
      const row=<><time>{time}</time><span>{['Consulta','Cancelamento','Retorno','Consulta'][i]}</span>
        <b key={status}>{status}</b></>
      return !i?<div key={time} className="lab-slot" data-complete="true">{row}</div>:
        <button key={time} className="lab-slot" type="button" aria-pressed={index===current} data-complete={done[index]}
          onClick={()=>select(index)} style={{'--i':index}}>{row}</button>
    })}
  </div>
}

function Solar({filter}){
  const {roof,usage}=projects[filter]
  return <div className="lab-site">
    <h4><Icon name="pin"/>{sectors[2].filters[filter][1]} <span>{roof} · {format.format(usage.at(-1))} kWh/mês</span></h4>
    <Roof project={filter}/>
  </div>
}

function CaseList({cases,select,done,current,query}){
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const rows=cases.map(({id,issue,owner,icon,context},i)=>{
    if(!normalize([id,issue,owner,context].join(' ')).includes(normalize(query.trim())))return null
    return <button type="button" key={id} onClick={()=>select(i)} aria-pressed={current===i}>
      <Icon name={icon}/><span>{issue}<span>{owner} · {id}</span></span>
      {done[i]?<Icon name="check"/>:<Icon name="next"/>}
    </button>
  })
  return <div className="lab-cases">
    <h4>Gargalos da operação<span>{done.filter(Boolean).length} de 3 tratados</span></h4>
    {rows.some(Boolean)?rows:<p>Nenhum caso encontrado. Tente outro termo.</p>}
  </div>
}

function Dispatch({item,state,select,act,contact,playing}){
  const {phase,current}=state
  const done=phase===3
  const status=done?item.result:item.steps[phase]
  return <div className="lab-dispatch">
    <h4><span>Encaminhamento</span>
      <button type="button" aria-label="Próximo gargalo" onClick={()=>select((current+1)%3)}>
        {current+1}/3 <Icon name="next"/>
      </button>
    </h4>
    <div className="lab-ticket" key={item.id}>
      <div><span>Origem</span>{item.context}</div>
      <div><Icon name={item.icon}/>{item.issue}</div>
      <div className="lab-wire"><Icon name="swap"/></div>
      <div><span>Destino</span>{item.owner}</div>
    </div>
    <div className="lab-status" aria-live={playing?'off':'polite'} data-done={done}>
      <span key={status}><Icon name={done?'check':'clock'}/>{status}</span>
    </div>
    <div className="lab-track" aria-hidden="true">
      {[0,1,2].map(i=><i key={i} data-full={phase>i}>
        {phase===i&&<b key={item.id} style={{animationDuration:durations[phase]+'ms'}}/>}
      </i>)}
    </div>
    <div className="lab-next">
      <button type="button" className="lab-action" onClick={act}>
        {done?'Reiniciar exemplo':item.action}<Icon name={done?'reset':'arrow'}/>
      </button>
      <a href="#contato" aria-label={'Quero resolver '+item.issue.toLowerCase()} title="Conversar com a MaatUp" onClick={contact}><Icon name="up"/></a>
    </div>
  </div>
}

const views=[['grid','Visão geral'],['wallet','Pedidos'],['calendar','Visitas']]
function Panel({sector,motion,onContact}){
  const {title,filters,group,cases,ramo,series:chartTitle}=sectors[sector]
  const [collapsed,setCollapsed]=useState(false)
  const [filter,setFilter]=useState(0)
  const [view,setView]=useState('auto')
  const [query,setQuery]=useState('')
  const [period,setPeriod]=useState(18)
  const [state,update]=useState(initial)
  const workspace=useRef(null)
  const {phase,current,done}=state
  const playing=usePlayback(workspace,motion,state,update)
  const item=cases[current]
  const task={...item}
  if(sector===1)task.context=schedules[filter][current+1]+' · '+item.context
  if(sector===2)task.context=[format.format(projects[filter].usage.at(-1))+' kWh/mês',projects[filter].roof,filters[filter][1]][current]
  const queueOpen=view==='cases'
  // Na segunda ocorrência, os detalhes do setor ocupam o lugar do gráfico.
  // Uma seleção explícita mantém a tela escolhida pelo visitante.
  const chart=view==='chart'||(view==='auto'&&(sector===0||current!==1))
  const menu=sector?filters:views
  // Cada passagem automática abre o dia seguinte no histórico ilustrativo.
  const end=activity[sector].length-2+state.today
  const list=activity[sector].slice(end-period,end).map(([n,v],i)=>{
    const taskIndex=state.today-(period-1-i)
    return [n,v+Number(!!done[taskIndex])]
  })
  const details=sector===1?'Agenda':'Cobertura'
  const contact=()=>{
    onContact({ramo,area:item.issue,dor:item.request})
  }
  const select=index=>{
    if(queueOpen)changeView('chart')
    else if(view==='auto')changeView(chart?'chart':'detail')
    update(old=>({...old,current:index,today:Math.max(old.today,index),phase:old.done[index]?3:0}))
  }
  const act=()=>{
    update(old=>({...old,phase:old.phase===3?0:3,done:old.done.map((v,i)=>i===old.current?!v:v)}))
  }
  function changeView(next){
    setView(next)
    setQuery('')
  }
  function changeFilter(index){
    if(sector && index!==filter)update(initial)
    setFilter(index)
    changeView(sector?'detail':'chart')
  }
  const toggleQueue=()=>changeView(queueOpen?'chart':'cases')
  const focus=state.today-current+[5,3,1,0][phase]
  return <div className="lab-window" data-collapsed={collapsed} data-running={playing}>
    <div className="lab-sidebar">
      <div className="lab-logo"><img src="assets/brand/maatup-logo-tricolor-dark.svg" alt="MaatUp" width="98" height="24"/>
        <button type="button" onClick={()=>setCollapsed(!collapsed)} aria-expanded={!collapsed}
          aria-label={collapsed?'Expandir menu':'Recolher menu'}><Icon name="menu"/></button>
      </div>
      <div role="group" aria-label={group} className="lab-filters">
        <span>{sector?group:'Menu principal'}</span>
        {menu.map(([icon,label],i)=><button type="button" key={label} aria-label={label} title={label}
          aria-pressed={!queueOpen && filter===i} onClick={()=>changeFilter(i)}>
          <Icon name={icon}/><span>{label}</span>
        </button>)}
        <button type="button" aria-pressed={queueOpen} onClick={toggleQueue} title="Gargalos" aria-label="Gargalos">
          <Icon name="bars"/><span>Gargalos</span>
        </button>
      </div>
    </div>
    <div className="lab-area">
      <div className="lab-toolbar">
        <h3><Icon name="grid"/>{title}</h3>
        <label><Icon name="search"/><input type="search" aria-label="Buscar gargalo" placeholder="Buscar gargalo…" value={query}
          onKeyDown={e=>{if(e.key==='Escape')changeView('chart')}}
          onChange={e=>{setQuery(e.target.value);setView(e.target.value?'cases':'chart')}}/></label>
        <button type="button" aria-label="Ver fila de gargalos" aria-expanded={queueOpen} onClick={toggleQueue} data-alert={done.includes(false)}>
          <Icon name="bell"/>
        </button>
        <span><Icon name="wallet"/>Dados ilustrativos</span>
      </div>
      <div className="lab-workspace">
        <Totals sector={sector} series={list} contact={contact} queueOpen={queueOpen} openQueue={toggleQueue}/>
        <div className="lab-split" ref={workspace}>
          <div className="lab-chart">
            <div className="lab-chart-head">
              <button type="button" onClick={()=>changeView(chart?(sector?'detail':'cases'):'chart')}>
                <Icon name={chart?'bars':'grid'}/>{chart?chartTitle:'Ver gráfico'}<Icon name="chevron"/>
              </button>
              {chart?<div role="group" aria-label="Período">
                {[7,18,30].map(n=><button key={n} type="button" aria-pressed={period===n} onClick={()=>{setPeriod(n);changeView('chart')}}>{n} dias</button>)}
                <Icon name="calendar"/>
              </div>:<span>{queueOpen?'Fila de ações':details}</span>}
            </div>
            {chart?<Chart motion={motion} key={filter+'-'+period} series={list} focus={focus} today={state.today} filter={sector?0:filter}/>:
              queueOpen?<CaseList {...{cases,select,done,current,query}}/>:
              sector===1?<Clinic key={filter} {...{filter,done,current,select}}/>:<Solar key={filter} filter={filter}/>}
          </div>
          <Dispatch item={task} {...{state,select,act,contact,playing}}/>
        </div>
      </div>
    </div>
  </div>
}

export function AutomationLab({motion,onContact}){
  const [sector,setSector]=useState(0)
  const section=useRef(null)
  const stage=useRef(null)
  useLayoutEffect(()=>{
    if(!motion || !window.IntersectionObserver)return
    const root=section.current
    root.dataset.observe=''
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue
        // Reservar espaço visível para a primeira série, mesmo com rolagem lenta.
        if(entry.target===stage.current && entry.intersectionRatio<.24 && entry.boundingClientRect.height<innerHeight*2)continue
        entry.target.dataset.show=''
        observer.unobserve(entry.target)
      }
    },{rootMargin:'0px 0px -6% 0px',threshold:[0,.24]})
    observer.observe(root)
    observer.observe(stage.current)
    return ()=>{
      observer.disconnect()
      delete root.dataset.observe
    }
  },[motion])
  return <section className="lab" id="solucoes" ref={section} aria-labelledby="lab-title">
    <h2 id="lab-title"><span><span>O que a sua equipe</span></span>{' '}<span><span>ainda faz à mão?</span></span></h2>
    <p>Escolha seu setor e veja como a MaatUp identifica o que está parado e encaminha cada tarefa à pessoa certa.</p>
    <div className="lab-tabs" role="tablist" aria-label="Automações por setor" onKeyDown={e=>navigateGroup(e,'button',true)}>
      {sectors.map(({label,icon},i)=><button key={label} type="button" id={'lab-tab-'+i} role="tab"
        aria-selected={sector===i} aria-controls="lab-demo" tabIndex={sector===i?0:-1}
        onClick={()=>setSector(i)}><Icon name={icon}/>{label}</button>)}
    </div>
    <div className="lab-stage" ref={stage} role="tabpanel" id="lab-demo" aria-labelledby={'lab-tab-'+sector}>
      <div className="lab-rim">
        <Panel key={sector} sector={sector} motion={motion} onContact={onContact}/>
      </div>
    </div>
  </section>
}
