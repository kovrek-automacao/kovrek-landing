// Animated queue inside the opening hourglass. The process uses HTML and SVG.
function makeProcessDetails(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=matchMedia('(max-width: 800px)').matches?384:560
 canvas.className='process-details'
 canvas.hidden=true
 const ctx=canvas.getContext('2d')
 const tau=2*Math.PI
 const mix=(a,b,t)=>a+(b-a)*t
 const ease=(v,a,b)=>{
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)))
  return t*t*(3-2*t)
 }
 function circle(x,y,r,color){
  ctx.beginPath()
  ctx.arc(x,y,r,0,tau)
  ctx.fillStyle=color
  ctx.fill()
 }
 function fill(gradient,colors){
  colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c))
  return gradient
 }
 function halo(x,y,r,power){
  if(power<=0)return
  const g=fill(ctx.createRadialGradient(x,y,0,x,y,r),['#fff3ad','#ffa5218a','#ff520128','#ff550000'])
  ctx.save()
  ctx.globalAlpha*=power
  circle(x,y,r,g)
  ctx.restore()
 }
 function bead(x,y,r,lit=0){
  if(!r)return
  halo(x,y,r*3.8,lit)
  const g=ctx.createRadialGradient(x-.34*r,y-.45*r,0,x,y,r)
  fill(g,lit>.35?['#fff','#fff9ce','#ffdb6a','#ff8422','#ffed9b']:
   ['#fffcdd','#ffc368','#fa6909','#a12701','#ff8e3f'])
  circle(x,y,r,g)
  circle(x-.28*r,y-.45*r,.17*r,'#fffbd9cf')
 }
 function ripple(x,y,t,r){
  if(t<=0||t>=1)return
  ctx.strokeStyle='rgba(255,186,84,'+(.92*(1-t))+')'
  ctx.lineWidth=.011
  ctx.beginPath();ctx.arc(x,y,r*(1+t*.95),0,tau);ctx.stroke()
 }
 function queue(age){
  // The first request stops in the narrow throat. The following ones stack.
  const rows=[[0,-.105],[-.074,-.224],[.074,-.224],[-.148,-.343],[0,-.343],[.148,-.343]]
  rows.forEach(([x,y],i)=>{
   const t=ease(age,75+i*176,600+i*176)
   bead(x,mix(-.386,y,t),.066*(.35+.65*t),i===0?1:.14)
  })
  ripple(0,-.105,ease(age,1200,2280),.085)
  for(let i=0;i<5;i++)bead((i-2)*.082,.374-.024*Math.cos(i*1.5),.036)
 }
 let previous=''
 function paint(phase,age,rotation){
  const intensity=1-ease(Math.abs(phase),.01,.19)
  const hidden=intensity===0
  if(canvas.hidden!==hidden)canvas.hidden=hidden
  if(hidden)return
  canvas.style.transform='rotate('+(-rotation)+'rad)'
  canvas.style.opacity=intensity
  // Resting details no longer need rasterization. The parent still breathes.
  const time=Math.min(2300,Math.max(0,age))
  if(time===previous)return
  previous=time
  const r=canvas.width/2
  ctx.setTransform(r,0,0,r,r,r)
  ctx.clearRect(-1,-1,2,2)
  queue(time)
 }
 return {canvas,paint}
}
