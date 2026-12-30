import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// A posição vem da rolagem nativa. Reverter o contexto devolve as poses
// legíveis, inclusive se a pausa acontecer no meio de uma transição.
export function sequence(){
  const ctx=gsap.context(()=>{
    const scrub=(trigger,start='top 94%',end='top 55%')=>({trigger,start,end,scrub:true})
    gsap.to('.slats i',{scaleX:.34,stagger:.035,ease:'none',
      scrollTrigger:scrub('.hero','top top','bottom 15%')})
    gsap.to('.hero figure',{yPercent:3,scrollTrigger:scrub('.hero','top top','bottom 8%')})
    gsap.from('.handoff',{rotation:5,yPercent:12,scale:.9,transformOrigin:'80% 0%',
      scrollTrigger:scrub('.comparison')})
    if(document.querySelector('.screen img')) gsap.from('.screen img',{scale:1.1,scrollTrigger:scrub('.film','top bottom','top 22%')})
    gsap.from('.film .screen',{ '--crop':'8%', ease:'power1.out',
      scrollTrigger:scrub('.film','top bottom','top 32%')})
    gsap.from('.method h2 em',{backgroundSize:'0% 100%',ease:'none',scrollTrigger:scrub('.method h2')})
    gsap.from('.demos .switcher',{scaleX:.94,scrollTrigger:scrub('.switcher')})
    gsap.from('.fan',{rotation:-18,transformOrigin:'left bottom',scrollTrigger:scrub('#faq')})
    gsap.from('footer .brand',{yPercent:12,scale:.94,transformOrigin:'left bottom',
      scrollTrigger:scrub('footer','top bottom','bottom bottom')})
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
