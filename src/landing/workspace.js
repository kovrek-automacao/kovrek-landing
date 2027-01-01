// As animações compartilham o relógio do documento. Não há leitura de scroll por quadro.
const duration=18000
const easing='cubic-bezier(.22,1,.36,1)'
const drops=[.5,5,9]

export function runScene(root,advance){
  const get=q=>root.querySelector(q)
  const tab=get('[aria-selected=true]')
  const desk=get('.au-desk')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const mouse=matchMedia('(hover: hover) and (pointer: fine) and (min-width:768px)')
  const small=matchMedia('(max-width:767px)')
  const list=get('.au-tabs')
  const effects=[]
  let observer,visible=false,hover=false

  // Apenas o seletor pode rolar horizontalmente.
  list.scrollTo({left:tab.offsetLeft-(list.clientWidth-tab.offsetWidth)/2,
    behavior:reduced.matches?'instant':'smooth'})

  function track(el,keys){
    const effect=el.animate(keys.map(([t,props])=>({offset:t/18,easing,...props})),
      {duration,fill:'both'})
    effect.pause()
    effect.currentTime=0
    effects.push(effect)
    return effect
  }
  function appear(el,t,slide=false){
    const shown={opacity:1,scale:1,translate:'0 0'}
    const hidden={opacity:0,scale:.96,translate:slide?'0 -22px':'0 4px'}
    track(el,[[0,hidden],[t,hidden],[t+.4,shown],[17,shown],[18,{...hidden,translate:'0 0'}]])
  }
  function sync(){
    const play=visible&&!document.hidden&&!hover&&!reduced.matches
    root.toggleAttribute('data-playing',play)
    for(const effect of effects)play?effect.play():effect.pause()
  }
  function stop(){
    for(const a of effects){a.onfinish=null;a.cancel()}
    effects.length=0
    desk.style.removeProperty('--move')
    desk.style.removeProperty('--turn')
  }
  function prepare(){
    stop()
    hover=mouse.matches&&desk.matches(':hover')
    if(!reduced.matches){
      const progress=track(tab.querySelector('i'),Array.from({length:19},(_,s)=>[s,{transform:'scaleX('+s/18+')'}]))
      progress.onfinish=advance
      const zoom=small.matches?1.018:1.04
      const wide={transform:'scale(1)'},close={transform:'scale('+zoom+')'}
      track(get('.au-lens'),[[0,wide],[2,close],[17,close],[18,wide]])
      const clear={filter:'blur(0px)'},soft={filter:'blur(2.2px)'}
      const main=get('.au-main')
      appear(main,.12)
      track(main,[[0,clear],[5,clear],[6,soft],[13,soft],[14,clear],[18,clear]])
      if(!small.matches){
        const other=get('.au-other'),log=get('.au-log')
        appear(other,drops[1])
        appear(log,drops[2])
        track(other,[[0,clear],[9,clear],[10,soft],[13,soft],[14,clear],[18,clear]])
      }
      const alerts=root.querySelectorAll('.au-alert')
      alerts.forEach((el,i)=>{
        appear(el,drops[i],true)
        if(small.matches&&i===0)track(el,[[0,clear],[9,clear],[10,soft],[13,soft],[14,clear],[18,clear]])
      })
      track(get('.au-cursor'),[[0,{scale:1}],[.12,{scale:.79}],[.34,{scale:1}],[18,{scale:1}]])
      const path=small.matches?
        [[0,81,22],[2,43,58],[5,43,58],[6,91,75],[9,91,75],[10,90,89],[13,90,89],[14,81,31],[17,81,31],[18,81,22]]:
        [[0,39,20],[2,51,46],[5,51,46],[6,44,87],[9,44,87],[10,89,87],[13,89,87],[14,90,59],[17,90,59],[18,39,20]]
      track(get('.au-cursor'),path.map(([t,x,y])=>[t,{translate:x+'cqw '+y+'cqh'}]))
      root.querySelectorAll('.au-strip').forEach((el,i)=>{
        const n=Number(el.dataset.value)
        if(!n)return
        const roll=d=>({transform:'translateY(-'+d+'em)'})
        const keys=[[0,roll(0)],[.12,roll(0)]]
        for(let d=1;d<=n;d++) keys.push([.12+(1.2+i*.1)*d/n,roll(d)])
        track(el,[...keys,[17,roll(n)],[18,roll(0)]])
      })
    }
    sync()
  }
  function enter(e){
    if(mouse.matches&&e.pointerType==='mouse'){hover=true;sync()}
  }
  function leave(){
    hover=false
    desk.style.removeProperty('--move')
    desk.style.removeProperty('--turn')
    sync()
  }
  function tilt(e){
    if(!hover||reduced.matches)return
    const rect=desk.getBoundingClientRect()
    const x=2*(e.clientX-rect.left)/rect.width-1
    const y=2*(e.clientY-rect.top)/rect.height-1
    desk.style.setProperty('--move','translate('+x*4+'px,'+y*4+'px)')
    desk.style.setProperty('--turn','rotateX('+(-y*1.6)+'deg) rotateY('+x*1.6+'deg)')
  }
  observer=new IntersectionObserver(entries=>{
    visible=entries.at(-1).intersectionRatio>=.4
    sync()
  },{threshold:[0,.4]})
  observer.observe(root)
  const listeners=[[reduced,'change',prepare],[small,'change',prepare],[mouse,'change',leave],
    [document,'visibilitychange',sync],[desk,'pointerenter',enter],[desk,'pointerleave',leave],[desk,'pointermove',tilt]]
  for(const [target,event,fn] of listeners)target.addEventListener(event,fn)
  prepare()
  return ()=>{
    observer.disconnect()
    for(const [target,event,fn] of listeners)target.removeEventListener(event,fn)
    stop()
  }
}
