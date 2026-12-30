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
    const set=(key,value)=>stage.style.setProperty(key,value)
    const nearest=(arr,x)=>arr.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(arr[best]-x)?i:best,0)
    function paint(){
      raf=0
      if(!visible)return
      const top = section.getBoundingClientRect().top-header.offsetHeight
      const entry = motion ? smooth(innerHeight*.77,innerHeight*.06,top) : 1
      // Time the opening to the photos, even when the headline wraps.
      const horizon=innerHeight-header.offsetHeight
      const y=frame.getBoundingClientRect().top-header.offsetHeight
      const reveal=motion ? smooth(horizon,Math.min(horizon*.76,Math.max(frame.offsetTop,horizon*.5)),y) : 1
      set('--inset',((1-reveal)*(positions.length?16:26))+'%')
      set('--crop-top',(-18*smooth(.6,1,reveal))+'%')
      set('--radius',((1-reveal)*52)+'px')
      set('--lens',1+(1-reveal)*.22)
      set('--lift',(-(1-entry)*18)+'px')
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
    controls.current={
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
    window.addEventListener('scroll',queue,{passive:true})
    strip.addEventListener('scroll',queue,{passive:true})
    return ()=>{
      cancelAnimationFrame(raf)
      controls.current=null
      resize.disconnect()
      observer.disconnect()
      entrances.disconnect()
      window.removeEventListener('scroll',queue)
      strip.removeEventListener('scroll',queue)
      stage.removeAttribute('style')
    }
  },[motion,root,rail])
  return controls
}
