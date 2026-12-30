import {useLayoutEffect, useRef} from 'react'

// Scroll Expand, React Bits (MIT + Commons Clause). A rolagem revela a
// vitrine. A aproximação de cada cartão é independente da posição da página.
const clamp = t => Math.max(0,Math.min(1,t))
function smooth(a,b,x) {
  const t = clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}

export function useScrollExpand(root,rail,motion){
  const controls = useRef(null)
  useLayoutEffect(()=>{
    const section = root.current
    const stage = section.querySelector('.show-stage')
    const strip = rail.current
    const frame = section.querySelector('.show-frame')
    const cards = [...strip.children]
    const header = document.querySelector('header .bar')
    let raf=0,visible=true,positions=[],active=0,target=null
    let start=0,travel=0,progress=1,previous=0,snap=true
    // Compensar a mudança de altura ao pausar evita deslocar a leitura.
    const before=section.getBoundingClientRect()
    const offset=header.offsetHeight
    section.toggleAttribute('data-track',motion)
    const delta=section.offsetHeight-before.height
    if(Math.abs(delta)>1 && before.top<=offset+1){
      const shift=delta>0 ? delta : Math.max(delta,before.top-offset)
      window.scrollTo({top:window.scrollY+shift,behavior:'instant'})
    }
    let previewing=false
    const set=(key,value)=>stage.style.setProperty(key,value)
    const nearest=(arr,x)=>arr.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(arr[best]-x)?i:best,0)
    function paint(now){
      raf=0
      if(!visible)return
      const top = section.getBoundingClientRect().top-header.offsetHeight
      // O progresso é da seção inteira. O palco fica fixo enquanto a janela
      // abre, portanto medir a própria moldura criaria realimentação.
      const goal=motion && !previewing ? clamp((start-top)/(start+travel)) : 1
      const dt=previous ? Math.min(64,now-previous) : 16
      previous=now
      if(snap || Math.abs(goal-progress)<.001)progress=goal
      else {
        progress+=(goal-progress)*(1-Math.exp(-dt/65))
        queue()
      }
      snap=false
      const closed=1-smooth(0,.96,progress)
      const release=smooth(.57,.88,progress)
      set('--closed',closed)
      set('--crop-x',(closed*17-release*8)+'%')
      set('--crop-y',(-18*release)+'%')
      set('--lens',1+closed*.36)
      const readable=progress>=.72
      set('--details',readable ? 1 : 0)
      set('--controls',readable ? 'auto' : 'none')
      set('--hint',travel && !readable ? 1 : 0)
      stage.toggleAttribute('data-expanded',progress>=.83)
      set('--drift',motion ? (42-118*clamp((innerHeight-top)/(innerHeight+section.offsetHeight)))+'px' : '0px')
      if(positions.length){
        set('--progress',(clamp(strip.scrollLeft/positions.at(-1))*75)+'%')
        active=nearest(positions,strip.scrollLeft)
        if(active===target)target=null
      }
    }
    function queue(){
      if(visible&&!raf)raf=requestAnimationFrame(paint)
    }

    function measure(){
      const room=innerHeight-header.offsetHeight
      travel=section.offsetHeight-stage.offsetHeight
      start=Math.max(1,room-frame.offsetTop-frame.offsetHeight*.22)
      if(!travel)start=Math.max(1,room-frame.offsetTop)
      snap=true
      const max=strip.scrollWidth-strip.clientWidth
      positions=[]
      if(max>2 && getComputedStyle(strip).overflowX==='auto'){
        // The first and last snap points align to the outer gutters. On a
        // tablet the intermediate cards snap to centre, not to their left.
        for(const card of cards){
          const center=card.offsetLeft+(card.offsetWidth-strip.clientWidth)/2
          const x=Math.max(0,Math.min(max,center))
          if(!positions.length || x-positions.at(-1)>1)positions.push(x)
        }
      }
      target=null
      queue()
    }

    function seek(i,instant=false){
      const behavior=motion&&!instant?'smooth':'instant'
      strip.scrollTo({left:positions[i],behavior})
    }
    // Uma intenção de explorar a foto também abre a faixa. A roda do
    // mouse volta a controlar a expansão sem alterar a rolagem nativa.
    function releasePreview(){
      previewing=false
      queue()
    }
    function preview(){
      if(motion && !previewing && progress<.96){
        previewing=true
        queue()
      }
    }
    function browse(){
      preview()
      queue()
    }
    controls.current={
      preview,
      by(delta){
        const n=positions.length
        if(!n)return
        target=((target??active)+delta+n)%n
        seek(target)
      },
      focus(i){
        if(!positions.length)return
        const middle=cards[i].offsetLeft+(cards[i].offsetWidth-strip.clientWidth)/2
        seek(nearest(positions,middle),true)
      }
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      snap=true
      queue()
    },{rootMargin:'160px'})
    observer.observe(section)
    const entrances=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries)target.dataset.in=String(isIntersecting)
    },{threshold:.32})
    cards.forEach(el=>entrances.observe(el))
    const resize=new ResizeObserver(measure)
    for(const el of [stage,section,frame,strip,header])resize.observe(el)
    measure()
    window.addEventListener('resize',measure)
    frame.addEventListener('pointerleave',releasePreview)
    window.addEventListener('scroll',releasePreview,{passive:true})
    strip.addEventListener('scroll',browse,{passive:true})
    return ()=>{
      cancelAnimationFrame(raf)
      controls.current=null
      resize.disconnect()
      observer.disconnect()
      entrances.disconnect()
      window.removeEventListener('resize',measure)
      frame.removeEventListener('pointerleave',releasePreview)
      window.removeEventListener('scroll',releasePreview)
      strip.removeEventListener('scroll',browse)
      stage.removeAttribute('style')
      stage.removeAttribute('data-expanded')
    }
  },[motion,root,rail])
  return controls
}
