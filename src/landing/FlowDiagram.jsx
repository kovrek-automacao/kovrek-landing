import {useLayoutEffect, useRef, useState} from 'react'

const channels=[
  {from:'WhatsApp',to:'Resumo pronto',color:'#19B882',status:'#19B882',
    tip:'“Posso visitar às 10h?” → Pedido resumido',
    source:'M12 3C6.5 3 2 6.7 2 11.6c0 2.4 1.1 4.4 2.9 6L4 22l5-2.1c1 .2 2 .3 3 .3 5.5 0 10-3.8 10-8.6S17.5 3 12 3Z',
    result:'M2.3 12.9 5 10.2l4.4 4.4L19.2 4.8l2.6 2.7L9.4 20Z'},
  {from:'Portal',to:'Corretor avisado',color:'#587CA1',status:'#587CA1',
    tip:'“Tenho interesse no imóvel” → Corretor avisado',
    source:'M1.5 11.5 11 3q1-1 2 0l9.5 8.5Q23 13 21 13h-1v7q0 1-1 1h-5v-7h-4v7H5q-1 0-1-1v-7H3q-2 0-1.5-1.5Z',
    result:'M12 2a4.6 4.6 0 1 0 0 9.2A4.6 4.6 0 1 0 12 2M3 20c0-4.1 4.1-7 9-7s9 2.9 9 7q0 1-1 1H4q-1 0-1-1Z'},
  {from:'E-mail',to:'Lembrete criado',color:'#E2552B',status:'#8B6CA0',
    tip:'“Pode me lembrar?” → Lembrete criado',
    source:'M3 5h18q1 0 1 1l-10 7L2 6q0-1 1-1ZM2 8.5l10 7 10-7V18q0 1-1 1H3q-1 0-1-1Z',
    result:'M10 4a2 2 0 0 1 4 0c4 1 5 4 5 8 0 2 1.5 3.2 2.3 4.3q.7 1.7-1.3 1.7H4q-2 0-1.3-1.7C3.5 15.2 5 14 5 12c0-4 1-7 5-8ZM9 19.5h6c-.6 3.7-5.4 3.7-6 0Z'}
]

// All coordinates are in CSS pixels, including the 2px port radius.
// Each corner is capped by the space available on narrow phone screens.
function elbow(x,y,u,v,fromHub) {
  if(Math.abs(y-v)<1)return 'M'+x+' '+y+' H'+u
  const offset=Math.min(43,(u-x)*.42)
  const bend=fromHub ? u-offset : x+offset
  const r=Math.min(11,Math.abs(v-y)/2,offset)
  const dy=r*Math.sign(v-y)
  return `M${x} ${y} H${bend-r} Q${bend} ${y} ${bend} ${y+dy} V${v-dy} Q${bend} ${v} ${bend+r} ${v} H${u}`
}

function Wires() {
  const svg=useRef(null)
  const [lines,setLines]=useState([])
  useLayoutEffect(()=>{
    const frame=svg.current.parentElement
    const hub=frame.querySelector('.flow-hub')
    const pills=Array.from(frame.querySelectorAll('.flow-pill'))
    function measure() {
      const origin=frame.getBoundingClientRect()
      function box(el){
        const b=el.getBoundingClientRect()
        return {l:b.left-origin.left-frame.clientLeft,r:b.right-origin.left-frame.clientLeft,
          y:b.top-origin.top-frame.clientTop+b.height/2,h:b.height}
      }
      const core=box(hub)
      const connections=pills.map((pill,i)=>{
        const b=box(pill)
        const outgoing=i>=3
        const row=i%3
        const port=core.y+(row-1)*core.h*.25
        const start=outgoing?[core.r,port]:[b.r,b.y]
        const end=outgoing?[b.l,b.y]:[core.l,port]
        return {start,end,d:elbow(...start,...end,outgoing),row,outgoing}
      })
      const x=frame.clientWidth/2,y=core.y+core.h/2
      const checkpoint=frame.querySelector('.flow-human')
      const base=box(checkpoint).y
      // Keep input and output adjacent in the animation timeline.
      setLines([0,3,1,4,2,5].map(i=>connections[i]).concat({
        start:[x,y],end:[x,base],d:`M${x} ${y} V${base}`,row:3
      }))
    }
    const ro=new ResizeObserver(measure)
    for(const node of [frame,hub,...pills])ro.observe(node)
    measure()
    return ()=>ro.disconnect()
  },[])

  useLayoutEffect(()=>{
    // Read lengths only when the measured geometry changes, never per frame.
    for(const link of svg.current.querySelectorAll('[data-link]')){
      const length=link.querySelector('.flow-wire').getTotalLength()
      const trail=Math.min(58,length*.43)
      const ray=link.querySelector('.flow-ray')
      ray.dataset.length=length
      ray.dataset.trail=trail
      ray.setAttribute('stroke-dasharray',trail+' '+(length+trail))
      link.querySelector('.flow-head').setAttribute('stroke-dasharray','4 '+(length+4))
    }
  },[lines])

  return <svg ref={svg} className="flow-wires" aria-hidden="true">
    {lines.map(({start,end,d,row,outgoing},i)=>{
      const tone=row===3?'#D63B13':outgoing?channels[row].status:channels[row].color
      return <g key={i} data-link={row} style={{'--tone':tone}}>
        <linearGradient id={'signal-'+i} gradientUnits="userSpaceOnUse"
          x1={start[0]} x2={end[0]} y1={start[1]} y2={end[1]}>
          <stop stopColor={tone}/><stop offset=".54" stopColor={row===3?'#FF6E40':'#405974'}/><stop offset="1" stopColor={tone}/>
        </linearGradient>
        <path d={d} className="flow-wire"/>
        <path d={d} stroke={'url(#signal-'+i+')'} className="flow-ray"/>
        <path d={d} className="flow-head"/>
        <circle cx={start[0]} cy={start[1]} r="2"/>
        {row!==3&&<circle cx={end[0]} cy={end[1]} r="2"/>}
      </g>
    })}
  </svg>
}

export function FlowDiagram({active,inspect,setInspect}){
  const timer=useRef(null)
  const hover=useRef(null)
  useLayoutEffect(()=>()=>clearTimeout(timer.current),[])
  function interaction(i){
    const hide=()=>setInspect(last=>last===i?null:last)
    return {
      onPointerEnter:e=>{if(e.pointerType==='mouse'){clearTimeout(timer.current);hover.current=i;setInspect(i)}},
      onPointerLeave:e=>{if(e.pointerType==='mouse'){hover.current=null;hide()}},
      onFocus:e=>{if(e.currentTarget.matches(':focus-visible'))setInspect(i)},
      onBlur:hide,
      onClick:()=>{
        clearTimeout(timer.current)
        setInspect(i)
        if(hover.current===null)timer.current=setTimeout(hide,3400)
      },
      'aria-describedby':inspect===i?'flow-tip':undefined
    }
  }
  return <div className="flow-board" role="group" aria-label="Exemplo ilustrativo de atendimento imobiliário">
    <Wires/>
    {['from','to'].map(side=><div className={'flow-column '+side} key={side}>
      {channels.map((item,i)=><button key={item[side]} className="flow-pill" {...interaction(i)}
        data-lit={(inspect??active)===i} style={{'--tone':side==='from'?item.color:item.status}}>
        <span><svg aria-hidden="true" viewBox="0 0 24 24"><path d={side==='from'?item.source:item.result}/></svg></span>
        {item[side]}
      </button>)}
    </div>)}
    <div className="flow-hub"><img src="assets/brand/maatup-mark-tricolor.svg" width="48" height="48" alt="MaatUp"/></div>
    {inspect===null?<span className="flow-human">A equipe decide</span>:
      <span className="flow-human" role="tooltip" id="flow-tip">{channels[inspect].tip}</span>}
  </div>
}
