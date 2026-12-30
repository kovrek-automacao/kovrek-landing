import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {Icon} from './Artwork'
import {navigateGroup} from './hooks'
import {workflows as sectors, activity, channels, schedules, projects} from './labData'

const paths = {
  bell:'M4 17h16c-2-3-2-5-2-8a6 6 0 0 0-12 0c0 3 0 5-2 8Zm6 3q2 2 4 0',
  mail:'M3 5h18v14H3zM3 6l9 7 9-7',
  wallet:'M19 9V5H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h14v-5M4 9h17v6h-5a2 2 0 0 1 0-4h5',
  phone:'m7 3 3 5-2 3q1 3 5 5l3-2 5 3-1 3q-1 2-5 1A19 19 0 0 1 3 9Q1 4 4 3Z',
  chevron:'m6 9 6 6 6-6',
  swap:'M8 20V4L4 8m12-4v16l4-4',
  goal:'M3 12a8 7 0 1 1 16 0v4l-3 1-1 3h-3l-1-2H8l-1 2H4l1-5ZM8 8h5m6 4 2-2',
  next:'m9 6 6 6-6 6',
  flow:'M4 4h6v6H4zM14 14h6v6h-6zM7 10v7h7m0-10h6m-3-3v6',
  stack:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  grid:'M4 3h5v7H3V4a1 1 0 0 1 1-1Zm11 0h6v7h-6zM3 15h6v6H3zm12 0h6v5a1 1 0 0 1-1 1h-5z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 16v-5m0-3v-.1',
  bars:'M4 20V10m5 10V4m6 16v-7m5 7V7',
  pulse:'M2 12h5l3-8 4 16 3-8h5',
  joint:'M9 8a3 3 0 1 1-5 2A3 3 0 0 1 7 5a3 3 0 0 1 5 3l4 4a3 3 0 0 1 4 4 3 3 0 0 1-5 3 3 3 0 0 1-4-4L8 12',
  building:'M2 21h20M4 21V8l9-5v18m0-12 7 3v9M8 10v1m0 4v1m9-1v1',
  factory:'M3 21V9l6-4v6l6-4v5h2l1-9h2l1 18H3Zm4-5h1m4 0h1m4 0h1',
  reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  pin:'M19 10q0 4-7 12-7-8-7-12a7 7 0 0 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
}
function Glyph({name}){
  return paths[name] ? <svg aria-hidden="true" className="ico" viewBox="0 0 24 24"><path d={paths[name]}/></svg> : <Icon name={name}/>
}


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
        <Glyph name={icon}/>{name}<b key={total}>{Math.round(total*weights[i+1])-Math.round(total*weights[i])}</b>
      </div>)}
    </div>
    <div className="lab-totals">
      <div className="lab-balance">
        <div><Glyph name="wallet"/>{sectors[sector].volume}</div>
        <div><Readout value={total}/> em {series.length} dias</div>
        <div className="lab-shortcuts">
          <a href="#contato" onClick={contact}>Quero isso</a>
          <button type="button" aria-expanded={queueOpen} onClick={openQueue}>{queueOpen?'Voltar':'Gargalos'}</button>
        </div>
      </div>
      <div className="lab-stat">
        <div>Ações executadas <i><Glyph name="flow"/></i></div>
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
function Chart({series,focus,filter,today}){
  const [cursor,setCursor]=useState(null)
  const size=series.length
  const index=cursor??Math.max(0,size-1-focus)
  const [input,handled]=series[index]
  const label=i=>dateLabel(size-1-i+2-today)
  const max=Math.max(...series.map(row=>row[0]))+1
  const left=(index+.5)/size*100
  const y=(1-(filter===2?handled:input)/max)*100
  return <div className="lab-plot" style={{'--x':left+'%','--y':y+'%','--shift':-left+'%'}}>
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
        <path d="M0 12 24 0 48 12 24 24Z" stroke="#60babf" strokeOpacity=".22" fill="none"/>
      </pattern>
      <linearGradient id="lab-wall" x2="0" y2="1"><stop stopColor="#607784"/><stop offset="1" stopColor="#263843"/></linearGradient>
      <linearGradient id="lab-glass" x2=".8" y2="1"><stop stopColor="#279eae"/><stop offset="1" stopColor="#10435e"/></linearGradient>
    </defs>
    <rect width="380" height="209" fill="url(#lab-grid)"/>
    <g transform={`translate(12 ${83-height})`} strokeLinejoin="round" strokeWidth="1">
      <path d="M34 103 152 47 332 117 213 181Z" fill="#080d12" opacity=".75"/>
      <g transform={`translate(0 ${height})`} stroke="#9de0d7">
        <path d={`M55 39 208 96v-${height}L55 ${39-height}Z`} fill="url(#lab-wall)"/>
        <path d={`M208 96 303 49v-${height}L208 ${96-height}Z`} fill="#253039"/>
        {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${69+i*26} ${12+i*9.7}) skewY(20.5)`}>
          <path d="M0 0h16v20H0Z" fill={i===2?'#ffa96c':'#112c39'}/>
          {project===1 && <path d="M0 -34h16v20H0Z" fill="#102832"/>}
        </g>)}
        <path transform="translate(233 83) skewY(-26)" d={factory?'M0 0v-34h56V0M0-9h56M0-18h56M0-27h56':'M0 0v-29h18V0M32-23h20v16H32Z'} fill="#17212c"/>
      </g>
      <path d="M208 96 303 49V37L208 89Z" stroke="#9de0d7" fill="#253039"/>
      <path d="M45 39 154 -23 313 37 208 101Z" fill="#203341" stroke="#ffc08e" strokeWidth="3"/>
      <g transform="matrix(1 .376 -1 .588 154 -17)" stroke="#a3f5ec">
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
    <h4><Glyph name="calendar"/>Agenda de hoje <span>{sectors[1].filters[filter][1]}</span></h4>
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
    <h4><Glyph name="pin"/>{sectors[2].filters[filter][1]} <span>{roof} · {format.format(usage.at(-1))} kWh/mês</span></h4>
    <Roof project={filter}/>
  </div>
}

function CaseList({cases,select,done,current,query}){
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const rows=cases.map(({id,issue,owner,icon,context},i)=>{
    if(!normalize([id,issue,owner,context].join(' ')).includes(normalize(query.trim())))return null
    return <button type="button" key={id} onClick={()=>select(i)} aria-pressed={current===i}>
      <Glyph name={icon}/><span>{issue}<span>{owner} · {id}</span></span>
      {done[i]?<Glyph name="check"/>:<Glyph name="next"/>}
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
        {current+1}/3 <Glyph name="next"/>
      </button>
    </h4>
    <div className="lab-ticket" key={item.id}>
      <div><span>Origem</span>{item.context}</div>
      <div><Glyph name={item.icon}/>{item.issue}</div>
      <div className="lab-wire"><Glyph name="swap"/></div>
      <div><span>Destino</span>{item.owner}</div>
    </div>
    <div className="lab-status" aria-live={playing?'off':'polite'} data-done={done}>
      <span key={status}><Glyph name={done?'check':'clock'}/>{status}</span>
    </div>
    <div className="lab-track" aria-hidden="true">
      {[0,1,2].map(i=><i key={i} data-full={phase>i}>
        {phase===i&&<b key={item.id} style={{animationDuration:durations[phase]+'ms'}}/>}
      </i>)}
    </div>
    <div className="lab-next">
      <button type="button" className="lab-action" onClick={act}>
        {done?'Reiniciar exemplo':item.action}<Glyph name={done?'reset':'arrow'}/>
      </button>
      <a href="#contato" aria-label={'Quero resolver '+item.issue.toLowerCase()} title="Conversar com a Kovrek" onClick={contact}><Glyph name="up"/></a>
    </div>
  </div>
}

const views=[['grid','Visão geral'],['wallet','Pedidos'],['calendar','Visitas']]
function Panel({sector,motion,onContact}){
  const {title,filters,group,cases,ramo,series:chartTitle}=sectors[sector]
  const [collapsed,setCollapsed]=useState(false)
  const [paused,setPaused]=useState(false)
  const [filter,setFilter]=useState(0)
  const [view,setView]=useState('auto')
  const [query,setQuery]=useState('')
  const [period,setPeriod]=useState(18)
  const [state,update]=useState(initial)
  const workspace=useRef(null)
  const {phase,current,done}=state
  const playing=usePlayback(workspace,motion&&!paused,state,update)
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
    setPaused(true)
    onContact({ramo,area:item.issue,dor:item.request})
  }
  const select=index=>{
    setPaused(true)
    if(queueOpen)changeView('chart')
    else if(view==='auto')changeView(chart?'chart':'detail')
    update(old=>({...old,current:index,today:Math.max(old.today,index),phase:old.done[index]?3:0}))
  }
  const act=()=>{
    setPaused(true)
    update(old=>({...old,phase:old.phase===3?0:3,done:old.done.map((v,i)=>i===old.current?!v:v)}))
  }
  function changeView(next){
    setView(next)
    setQuery('')
    if(next==='cases')setPaused(true)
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
      <div className="lab-logo"><img src="assets/mark.svg" alt="" width="24" height="24"/><b>Kovrek</b>
        <button type="button" onClick={()=>setCollapsed(!collapsed)} aria-expanded={!collapsed}
          aria-label={collapsed?'Expandir menu':'Recolher menu'}><Glyph name="menu"/></button>
      </div>
      <div role="group" aria-label={group} className="lab-filters">
        <span>{sector?group:'Menu principal'}</span>
        {menu.map(([icon,label],i)=><button type="button" key={label} aria-label={label} title={label}
          aria-pressed={!queueOpen && filter===i} onClick={()=>changeFilter(i)}>
          <Glyph name={icon}/><span>{label}</span>
        </button>)}
        <button type="button" aria-pressed={queueOpen} onClick={toggleQueue} title="Gargalos" aria-label="Gargalos">
          <Glyph name="bars"/><span>Gargalos</span>
        </button>
      </div>
    </div>
    <div className="lab-area">
      <div className="lab-toolbar">
        <h3><Glyph name="grid"/>{title}</h3>
        <label><Glyph name="search"/><input type="search" aria-label="Buscar gargalo" placeholder="Buscar gargalo…" value={query}
          onKeyDown={e=>{if(e.key==='Escape')changeView('chart')}}
          onChange={e=>{setQuery(e.target.value);setView(e.target.value?'cases':'chart');setPaused(true)}}/></label>
        <button type="button" aria-label="Ver fila de gargalos" aria-expanded={queueOpen} onClick={toggleQueue} data-alert={done.includes(false)}>
          <Glyph name="bell"/>
        </button>
        <span><Glyph name="wallet"/>Dados ilustrativos</span>
        {motion&&<button type="button" className="lab-play" aria-label={paused?'Retomar simulação':'Pausar simulação'}
          onClick={()=>{setPaused(!paused);if(paused&&queueOpen)changeView('auto')}}><Glyph name={paused?'play':'pause'}/></button>}
      </div>
      <div className="lab-workspace">
        <Totals sector={sector} series={list} contact={contact} queueOpen={queueOpen} openQueue={toggleQueue}/>
        <div className="lab-split" ref={workspace}>
          <div className="lab-chart">
            <div className="lab-chart-head">
              <button type="button" onClick={()=>changeView(chart?(sector?'detail':'cases'):'chart')}>
                <Glyph name={chart?'bars':'grid'}/>{chart?chartTitle:'Ver gráfico'}<Glyph name="chevron"/>
              </button>
              {chart?<div role="group" aria-label="Período">
                {[7,18,30].map(n=><button key={n} type="button" aria-pressed={period===n} onClick={()=>{setPeriod(n);changeView('chart')}}>{n} dias</button>)}
                <Glyph name="calendar"/>
              </div>:<span>{queueOpen?'Fila de ações':details}</span>}
            </div>
            {chart?<Chart key={filter+'-'+period} series={list} focus={focus} today={state.today} filter={sector?0:filter}/>:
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
    <p>Escolha seu setor e veja como a Kovrek identifica o que está parado e encaminha cada tarefa à pessoa certa.</p>
    <div className="lab-tabs" role="tablist" aria-label="Automações por setor" onKeyDown={e=>navigateGroup(e,'button',true)}>
      {sectors.map(({label,icon},i)=><button key={label} type="button" id={'lab-tab-'+i} role="tab"
        aria-selected={sector===i} aria-controls="lab-demo" tabIndex={sector===i?0:-1}
        onClick={()=>setSector(i)}><Glyph name={icon}/>{label}</button>)}
    </div>
    <div className="lab-stage" ref={stage} role="tabpanel" id="lab-demo" aria-labelledby={'lab-tab-'+sector}>
      <div className="lab-rim">
        <Panel key={sector} sector={sector} motion={motion} onContact={onContact}/>
      </div>
    </div>
  </section>
}
