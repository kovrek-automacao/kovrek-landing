// One glass bead carries the highlighted request into the central opening.
// Units follow the rendered width of the sculpture, independent of the viewport.
function makeRequest(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=matchMedia('(max-width: 800px)').matches?480:864
 canvas.className='request-bead'
 canvas.hidden=true
 const ctx=canvas.getContext('2d')
 const radius=canvas.width/2
 ctx.setTransform(radius/.75,0,0,radius/.75,radius,radius)
 function circle(x,y,r,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fill()
 }
 function paint([x,y],age,out){
  const alpha=smooth(age,1030,1340)*(1-smooth(age,3120,3630))*(1-out)
  canvas.hidden=alpha<=0
  if(canvas.hidden)return
  ctx.clearRect(-.75,-.75,1.5,1.5)
  const travel=smooth(age,1070,2380)
  const seat=smooth(age,2260,2470)-smooth(age,2470,2780)
  const fall=t=>y*(1-t)-Math.sin(t*Math.PI)*(y>0?.22:.1)
  const left=x*(1-travel),top=fall(travel)+.009*seat
  const r=(.018+.032*travel+.005*seat)*(1-smooth(age,3100,3660))
  // A short tapered trail follows the same arc as the bead.
  for(let i=15;i>0;i--){
   const t=smooth(age-i*13,1070,2380)
   ctx.globalAlpha=alpha*.40*(1-i/16)
   circle(x*(1-t),fall(t),r*(1-i/16),'#fff0c4')
  }
  ctx.globalAlpha=alpha
  const glass=ctx.createRadialGradient(left-r*.35,top-r*.47,0,left,top,r)
  ;['#fffbe8','#ffcb7f','#ff6b0a','#aa2700','#ff9446'].forEach((color,i)=>glass.addColorStop(i/4,color))
  ctx.shadowColor='#76360873'
  ctx.shadowBlur=radius*.037
  ctx.shadowOffsetY=radius*.015
  circle(left,top,r,glass)
  ctx.shadowColor='transparent'
  circle(left-r*.32,top-r*.42,r*.19,'#fffdf5')
 }
 return {canvas,paint}
}
