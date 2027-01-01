import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// A posição vem da rolagem nativa. Reverter o contexto devolve as poses
// legíveis, inclusive se a pausa acontecer no meio de uma transição.
export function sequence(){
  const ctx=gsap.context(()=>{
    const scrub=(trigger,start='top 94%',end='top 55%')=>({trigger,start,end,scrub:true})
    gsap.from('.fan',{rotation:-18,transformOrigin:'left bottom',scrollTrigger:scrub('#faq')})
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
      gsap.from('.footer-signature .brand',{y:14,opacity:.6,duration:.85,ease:'power3.out',
        scrollTrigger:{trigger:'.footer-signature',start:'top 98%',once:true}})
    })
  })
  // The arrow follows the mouse slightly, while the link itself stays put.
  const follow = event => {
    const link = event.target.closest('.actions .cta,#whatsapp')
    if (!link || event.pointerType !== 'mouse') return
    const box = link.getBoundingClientRect()
    const x = (event.clientX-box.left)/box.width-.5
    const y = (event.clientY-box.top)/box.height-.5
    link.style.setProperty('--x',x*9+'px')
    link.style.setProperty('--y',y*6+'px')
  }
  document.addEventListener('pointermove',follow,{passive:true})
  const size=new ResizeObserver(()=>ScrollTrigger.refresh())
  size.observe(document.body)
  return ()=>{
    document.removeEventListener('pointermove',follow)
    size.disconnect()
    ctx.revert()
  }
}
