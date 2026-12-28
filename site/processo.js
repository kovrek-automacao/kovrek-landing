// Small moving parts share the camera and the clock of the copper sculpture.
// The layer is also painted onto the four stills for reduced motion.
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
 // A lathed edge surrounding an enamel socket or a brushed adjustment knob.
 function fitting(x,y,r,kind,light){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(r,r)
  if(kind==='decision')ctx.rotate(Math.PI/4)
  function plate(size,paint,dy=0){
   if(kind!=='decision')return circle(0,dy,size,paint)
   const w=size*.83
   ctx.beginPath()
   ctx.roundRect(-w,dy-w,2*w,2*w,w*.32)
   ctx.fillStyle=paint
   ctx.fill()
  }
  plate(.99,'#240b04aa',.22)
  plate(1,fill(ctx.createLinearGradient(-1,0,1,0),['#e24603','#ffa448','#823008','#471007','#ff7b1e']),.11)
  plate(1,fill(ctx.createLinearGradient(-.65,-.83,.55,.87),
   ['#ffecba','#fe973a','#d33502','#832601','#ffac4e','#ffe4a9']))
  plate(.85,fill(ctx.createLinearGradient(0,-1,0,1),['#4b1405','#b23502','#ffb561']))
  if(kind==='knob'){
   plate(.78,fill(ctx.createLinearGradient(-.8,-.48,.57,.78),
    ['#ffdf90','#ff9c37','#ff660f','#9b2300','#fe7720']))
   ctx.strokeStyle='#fff0b6a1'
   ctx.lineWidth=.032
   ctx.beginPath()
   ctx.arc(0,0,.7,0,tau)
   ctx.stroke()
   ctx.lineWidth=.083
   ctx.lineCap='round'
   for(const dx of [-.21,0,.21]){
    ctx.strokeStyle='#791c03'
    ctx.beginPath();ctx.moveTo(dx,-.31);ctx.lineTo(dx,.31);ctx.stroke()
    ctx.strokeStyle='#ffb84e'
    ctx.beginPath();ctx.moveTo(dx+.065,-.3);ctx.lineTo(dx+.065,.3);ctx.stroke()
   }
   halo(-.23,-.4,1.54,.51*light)
  }else{
   plate(.68,fill(ctx.createLinearGradient(0,-.65,0,.72),['#210d08','#66270c']))
   bead(0,0,.26+.19*light,light)
  }
  ctx.restore()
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
 function route(age){
  const source=1-ease(age,90,420)
  const decision=ease(age,350,680)*(1-ease(age,870,1150))
  const delivered=ease(age,1420,1720)
  // The pearl follows the exact input and upper branch of the 3D mesh.
  const [x,y]=age<750?processPath(1,ease(age,70,650),0):processPath(1,1-ease(age,840,1670),1)
  bead(x,-y,.06,1)
  fitting(-.68,0,.132,'input',source)
  fitting(-.12,0,.158,'decision',decision)
  fitting(.596,.418,.132,'exit',0)
  fitting(.596,-.418,.132,'exit',delivered)
  ripple(.596,-.418,ease(age,1520,2290),.14)
 }
 function monogram(age){
  const travel=2*ease(age,60,1690)
  const light=ease(age,30,240)*(1-ease(age,1520,1760))
  if(!travel)return
  // Both curves meet on the stem. The request travels into the loop on
  // the back strand, comes forward, then leaves by the lower terminal.
  for(let i=15;light&&i>=0;i--){
   const u=travel-i*.014
   if(u<0)continue
   const [x,y,z]=processPath(2,u<1?u:u-1,u<1?1:2)
   const k=1/(1-.2*z)
   const visibility=u<.66?ease(Math.abs(y),.11,.20):1
   if(!visibility)continue
   ctx.globalAlpha=light*visibility
   halo(x*k,-y*k,.15,(1-i/16)*.75)
   if(i===0)bead(x*k,-y*k,.052,1)
  }
  ctx.globalAlpha=1
  const [x,y]=processPath(2,1,2)
  ripple(x,-y,ease(age,1560,2070),.105)
 }
 function tune(age){
  const controls=[[1,-.31,.23],[0,.31,-.26],[2,-.10,.39]]
  controls.forEach(([j,start,end],i)=>{
   const t=ease(age,160+310*i,1020+310*i)
   const x=mix(start,end,t)
   const y=-processPath(3,0,j)[1]
   fitting(x,y,.15,'knob',Math.sin(Math.PI*t))
   ripple(x,y,ease(age,1020+i*310,1590+i*310),.16)
  })
 }
 const scenes=[queue,route,monogram,tune]
 let previous=''
 function paint(phase,age,rotation){
  const i=Math.round(phase)
  const intensity=1-ease(Math.abs(phase-i),.01,.19)
  const hidden=i<0||i>3||intensity===0||(i===2&&age>=2070)
  if(canvas.hidden!==hidden)canvas.hidden=hidden
  if(hidden)return
  canvas.style.transform='rotate('+(-rotation)+'rad)'
  canvas.style.opacity=intensity
  // Resting details no longer need rasterization. The parent still breathes.
  const time=Math.min(2300,Math.max(0,age))
  const key=i+':'+time
  if(key===previous)return
  previous=key
  const r=canvas.width/2
  ctx.setTransform(r,0,0,r,r,r)
  ctx.clearRect(-1,-1,2,2)
  scenes[i](time)
 }
 return {canvas,paint}
}
