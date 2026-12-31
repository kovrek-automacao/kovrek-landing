import {useEffect, useRef} from 'react'

// Project a twisting strip of fine copper wires. Each wire follows the same
// spine; its depth determines both its highlight and its vertical displacement.
function draw(ctx,width,height,time,mix,focus,depth,spine) {
  ctx.clearRect(0,0,width,height)
  const small = width<720
  const lines = small ? 15 : 28
  const samples = spine.length/4-1
  const phase = time*1.36 + depth*.95 + mix*.68
  const progress = mix*mix*(3-2*mix)
  const pulse = 4*mix*(1-mix)
  const light = (.5+.34*Math.sin(phase*.7))*(1-pulse)+(.15+.7*progress)*pulse
  const copper = ctx.createLinearGradient(0,0,width,0)
  copper.addColorStop(0,'#dd7130')
  copper.addColorStop(light-.13,'#b23b0a')
  copper.addColorStop(light,'rgb(255,'+(179+30*pulse)+','+(68+60*pulse)+')')
  copper.addColorStop(light+.13,'#e56710')
  copper.addColorStop(1,'#ffac57')
  ctx.strokeStyle = copper
  ctx.lineWidth = small ? .86 : Math.max(.86,Math.min(1.25,width/1210))

  // Two currents move against each other. Keep the rear one translucent
  // so the crossover is visible even when both crests align.
  const travel = mix*1.9-.45
  for(const rear of [true,false]) {
    const count = rear ? Math.ceil(lines*.54) : lines
    const rotation = rear ? -phase*.68+1.6 : phase
    for(let i=0;i<=samples;i++) {
      const x = i/samples
      const lift = Math.exp(-65*(x-focus.x)**2)*focus.strength
      const crest = Math.exp(-45*(x-travel)**2)
      const turn = x*(small ? 7.8 : 10.4)-rotation
      const base = small ? .61-.22*x : .78-.53*x
      const wave = .113*Math.sin(turn*1.42)+.044*Math.cos(x*17-rotation*.65)
      const y = base+wave-.03*lift-.046*crest
      const angle = turn+.55+crest*.74+.25*Math.sin(x*6+phase)
      spine[i*4] = x*width
      spine[i*4+1] = y
      spine[i*4+2] = (rear ? .09 : .152)*Math.cos(angle)*(1+.14*lift)
      spine[i*4+3] = .056*Math.sin(angle)
    }
    for(let i=0;i<count;i++) {
      const u = i/(count-1)*2-1
      const glint = Math.cos(u*2.9+rotation)
      ctx.globalAlpha = rear ? .18+.055*glint : .51+.2*glint+.04*mix
      ctx.beginPath()
      for(let j=0;j<spine.length;j+=4) {
        const offset = spine[j+2]*u+spine[j+3]*(1-u*u)
        ctx.lineTo(spine[j],height*(spine[j+1]+offset))
      }
      ctx.stroke()
    }
  }
}

export function VisitRibbon({motion,rule}) {
  const canvas = useRef(null)
  const target = useRef(0)
  useEffect(()=>{target.current = Number(rule)},[rule])

  useEffect(()=>{
    const el = canvas.current
    const ctx = el.getContext('2d')
    if(!ctx) return
    const section = el.closest('section')
    let width, height, spine, visible=false, frame=0, last=0, time=0
    let mix=target.current, velocity=0, depth=0, scroll=0
    const focus = {x:.5,strength:0}
    let pointer=.5, strength=0
    function resize() {
      if(width===el.clientWidth && height===el.clientHeight) return
      width = el.clientWidth
      height = el.clientHeight
      spine = new Float32Array(4*(Math.ceil(width/7)+1))
      const ratio = Math.min(devicePixelRatio || 1,2,3200/width)
      el.width = Math.round(width*ratio)
      el.height = Math.round(height*ratio)
      ctx.setTransform(ratio,0,0,ratio,0,0)
      draw(ctx,width,height,time,mix,focus,depth,spine)
    }
    function tick(now) {
      const dt = Math.max(0,Math.min(.05,(now-last)/1000))
      last = now
      time += dt
      // Carry momentum across fast tab reversals without jumping in phase.
      const distance = mix-target.current
      const slope = velocity+4*distance
      const decay = Math.exp(-4*dt)
      mix = target.current+(distance+slope*dt)*decay
      velocity = (velocity-4*slope*dt)*decay
      focus.x += (pointer-focus.x)*(1-Math.exp(-dt*6))
      focus.strength += (strength-focus.strength)*(1-Math.exp(-dt*4))
      depth += (scroll-depth)*(1-Math.exp(-dt*4))
      draw(ctx,width,height,time,mix,focus,depth,spine)
      frame = requestAnimationFrame(tick)
    }
    function measure() {
      if(visible) scroll = 1-el.getBoundingClientRect().top/innerHeight
    }
    function sync() {
      cancelAnimationFrame(frame)
      if(visible && motion && !document.hidden) {
        measure()
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const observer = new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting
      sync()
    })
    const size = new ResizeObserver(resize)
    const move = event=>{
      if(event.pointerType!=='mouse') return
      pointer = event.clientX/width
      strength = 1
    }
    const leave = ()=>{strength=0}
    resize()
    size.observe(el)
    if(motion) {
      observer.observe(el)
      section.addEventListener('pointermove',move)
      section.addEventListener('pointerleave',leave)
      document.addEventListener('visibilitychange',sync)
      window.addEventListener('scroll',measure,{passive:true})
    }
    return ()=>{
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      section.removeEventListener('pointermove',move)
      section.removeEventListener('pointerleave',leave)
      document.removeEventListener('visibilitychange',sync)
      window.removeEventListener('scroll',measure)
    }
  },[motion])
  return <canvas className="visit-ribbon" ref={canvas} aria-hidden="true"/>
}
