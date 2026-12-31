import {cornerRadius,projectFace,ribbonFrame,stage} from './ribbon.mjs'

// Cache a soft contact shadow in local face space. It is projected onto the
// previous face only, avoiding a stack of expensive canvas blur operations.
function penumbra() {
  const map=document.createElement('canvas')
  map.width=map.height=384
  const brush=map.getContext('2d')
  brush.fillStyle='#29152e'
  brush.shadowColor='#280e36d0'
  brush.shadowBlur=55
  brush.beginPath()
  brush.roundRect(64,64,256,256,256*cornerRadius)
  brush.fill()
  brush.shadowBlur=10
  brush.shadowColor='#170721bf'
  brush.fill()
  return map
}

function transform(ctx,p,x=0,y=0){
  ctx.transform(p.ax,p.ay,p.bx,p.by,p.x+x,p.y+y)
}

function face(ctx,p,offsetX=0,offsetY=0) {
  const r=p.side/2
  ctx.save()
  transform(ctx,p,offsetX,offsetY)
  ctx.beginPath()
  ctx.roundRect(-r,-r,p.side,p.side,p.side*cornerRadius)
  ctx.restore()
}

function plate(ctx,p,next,shadow) {
  const colours=p.colour
  const {x,y,side,dx,dy,gloss}=p
  const rim=ctx.createLinearGradient(x,y-side*.63,x,y+side*.65)
  rim.addColorStop(0,'#fffef7')
  rim.addColorStop(.25,colours[1])
  rim.addColorStop(.6,colours[3])
  rim.addColorStop(1,colours[2])
  ctx.fillStyle=rim
  for(let j=1;j>0;j-=.5) {
    face(ctx,p,dx*j,dy*j)
    ctx.fill()
  }
  const body=ctx.createLinearGradient(x-side*.17,y-side*.67,x+side*.16,y+side*.65)
  body.addColorStop(0,colours[0])
  body.addColorStop(.37+.08*gloss,colours[1])
  body.addColorStop(.82,colours[2])
  body.addColorStop(1,colours[1])
  face(ctx,p)
  ctx.fillStyle=body
  ctx.fill()
  ctx.save()
  ctx.clip()
  if(next) {
    ctx.save()
    transform(ctx,next,2,5)
    const size=next.side*1.5
    ctx.globalAlpha=.63
    ctx.drawImage(shadow,-size/2,-size/2,size,size)
    ctx.restore()
  }
  const reflect=ctx.createLinearGradient(x-side*.30,y-side*.12,x+side*.30,y+side*.12)
  reflect.addColorStop(0,'#ffffff02')
  reflect.addColorStop(.5+.34*gloss,'#fffafe45')
  reflect.addColorStop(1,'#ffffff00')
  ctx.fillStyle=reflect
  ctx.fill()
  ctx.restore()
  const edge=ctx.createLinearGradient(x+side*.1,y-side*.56,x-side*.08,y+side*.56)
  edge.addColorStop(0,'#fffef7')
  edge.addColorStop(.42,'#fff8ea85')
  edge.addColorStop(.8,'#ffc9ff29')
  edge.addColorStop(1,'#ffeedea0')
  ctx.strokeStyle=edge
  ctx.lineWidth=1.3
  ctx.stroke()
}

export function createFlow(canvas,createSolidFlow) {
  const solid=createSolidFlow?.(canvas)
  const ctx=solid ? null : canvas.getContext('2d')
  if(!solid && !ctx) return null
  const shadow=ctx && penumbra()
  let width=0,height=0,quality=1,last=0,slow=0
  function resize(){
    const area=Math.max(1,canvas.clientWidth*canvas.clientHeight)
    // Supersample edges on standard displays as well as high-DPI screens.
    const target=Math.min(2,Math.max(devicePixelRatio||1,1.6))
    const ratio=Math.min(Math.max(1,target*quality),3200/canvas.clientWidth,Math.sqrt(4250000/area))
    width=Math.round(canvas.clientWidth*ratio)
    height=Math.round(canvas.clientHeight*ratio)
    if(canvas.width!==width) canvas.width=width
    if(canvas.height!==height) canvas.height=height
  }
  function draw(time,tilt,pointer,entrance){
    const {plates,chips}=ribbonFrame(time,tilt,pointer,entrance)
    if(solid) {
      // Keep MSAA. Only reduce supersampling after sustained frame misses,
      // ignoring startup, tab switches and frames where motion is off.
      const now=performance.now(),dt=now-last
      last=now
      if(time>1.5 && quality>.5 && dt>0 && dt<500) {
        slow=dt>30 ? slow+1 : Math.max(0,slow-2)
        if(slow>=24) {
          quality=Math.max(.5,quality*.75)
          slow=0
          resize()
        }
      }
      return solid.draw(plates,chips,tilt,pointer)
    }
    const sy=height/stage.height
    ctx.setTransform(width/stage.width,0,0,sy,0,-stage.top*sy)
    ctx.clearRect(0,stage.top,stage.width,stage.height)
    plates.forEach(projectFace)
    chips.forEach(projectFace)
    for(const p of chips){
      face(ctx,p)
      ctx.fillStyle='#777475'
      ctx.fill()
      ctx.strokeStyle='#ffffffaa'
      ctx.stroke()
    }
    for(let i=plates.length-1;i>=0;i--) plate(ctx,plates[i],plates[i-1],shadow)
  }
  return {resize,draw,dispose:()=>solid?.dispose()}
}
