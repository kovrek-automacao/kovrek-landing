const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const root=document.documentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const thread=$('#thread')
let surface=$('#thread canvas')
const hosted=['https:','http:'].includes(location.protocol)
function softwareRenderer(){
 const gl=surface.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
 if(!gl)return true
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 return !!info&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
}
let software=false,draw
// A driver can expose WebGL and still reject shader compilation. Use a fresh
// canvas for 2D in that case, since a canvas cannot change its context type.
try{
 software=hosted&&softwareRenderer()
 if(!software)draw=makeBundle(surface)
}catch{software=true}
let slowFrames=0,compact=false
// Keep live geometry until a matching sheet has decoded. Offline and reduced
// motion versions keep their original canvas. A failed download never hides it.
const sheets=[]
let preview,previewPen,previousPose=-1
function prepareSheet(i){
 if(sheets[i])return
 const img=sheets[i]=new Image()
 img.decoding='async'
 img.src='assets/feixe-'+i+'.webp'
 img.decode().then(()=>{img.ready=true}).catch(()=>{})
}
function baked(phase,turn,rotation){
 const sheet=phase===0?0:Math.min(5,Math.ceil(phase))
 const frame=Math.round(35*(sheet?phase-sheet+1:turn))
 if(!compact||!sheets[sheet]?.ready){
  if(preview&&!preview.hidden){preview.hidden=true;surface.style.display=''}
  return false
 }
 if(!preview){
  preview=document.createElement('canvas')
  preview.width=preview.height=360
  previewPen=preview.getContext('2d',{willReadFrequently:true})
  thread.append(preview)
 }
 if(previousPose!==sheet*36+frame){
  previewPen.clearRect(0,0,360,360)
  previewPen.drawImage(sheets[sheet],360*(frame%6),360*Math.floor(frame/6),360,360,0,0,360,360)
  previousPose=sheet*36+frame
 }
 preview.style.transform='rotate('+(-rotation)+'rad)'
 preview.hidden=false
 surface.style.display='none'
 return true
}
// Keep the same paths, timing and CSS size on devices with sustained slow frames.
// Replace the buffer only once, before painting the next frame.
function budget(delta){
 if(compact||!moving||locked||document.hidden)return
 slowFrames=delta>48&&delta<500?slowFrames+1:Math.max(0,slowFrames-2)
 if(slowFrames<8)return
 const next=document.createElement('canvas')
 next.width=next.height=W<=800?320:432
 // A second WebGL context can fail on resource-constrained devices.
 try{
  draw=makeBundle(next,true,software)
  surface.replaceWith(next)
  surface=next
 }catch{
  useCanvas()
 }
 compact=true
 loadFrames()
}
function loadFrames(){
 if(!hosted||!moving||!compact)return
 // The opening only needs the strands and the knot.
 prepareSheet(1)
 prepareSheet(0)
 if(run&&scrollY>H*.75)for(let i=2;i<=5;i++)prepareSheet(i)
}
const pin=$('.pin'),intro=$('.intro'),manifest=$('.manifest'),headline=$('.manifest h2')
const offer=$('.offer'),cards=all('.note'),haze=$('.haze')
const notes=document.createElement('div')
notes.className='notes'
notes.setAttribute('aria-hidden','true')
document.body.append(notes)
const slots=all('.slot'),stage=$('.stage'),ring=$('.ring'),labels=all('.dial span')
const toggles=all('.step button'),answers=all('.answer'),status=$('.status strong')
const examples=all('.example'),bridge=$('.bridge'),pause=$('#pause')
const dots=$('#dots'),pen=dots.getContext('2d')
const changes=[
 ['Visita a confirmar','Aguardando responsável'],
 ['Identificando o pedido','Corretor identificado'],
 ['Organizando a visita','Pedido encaminhado'],
 ['Revisando exceções','Regra ajustada']
]
const flows=[
 ['Pedido recebido','Buscando responsável','Enviado ao corretor'],
 ['Pedido recebido','Conferindo agenda','Recepção avisada'],
 ['Pedido recebido','Conferindo dados','Dados a completar']
]
const words=headline.textContent.split(' ').map(s=>{
 const el=document.createElement('span')
 el.textContent=s
 return el
})
headline.replaceChildren(...words.flatMap(el=>[el,' ']))
cards.forEach((el,i)=>el.style.setProperty('--i',i))


// MOTION • Percurso e Saída. O tempo determina o pulso. A rolagem determina a pose.
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=t=>t*t*t*(10+t*(-15+6*t))
const ramp=(x,a,b)=>clamp(ease(clamp((x-a)/(b-a))))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t))
const stops=[3.98,5.14,6.30,7.46]
let W,H,run,moving,optIn=false,points=[],cache=[],slotsAt=[],sections=[],bottom,stageEnd,bridgeHeight,scrollMax,displayY=scrollY,frame=0,locked=false
let elapsed=0,previous=performance.now(),jump=null,manual=false,active=0
// Pulso. Um ponto de luz sai de cada pedido e se perde entre os fios.
// Coordenadas no quadrado da escultura. A trajetória acompanha a origem do cartão.
const signals=$('.signals'),spark=signals.getContext('2d')
const routes=[
 [408,43,274,-16,99,54,193,209],
 [86,405,3,328,66,171,190,240],
 [397,459,498,404,495,212,329,237]
]
function cubic(path,t){
 const u=1-t
 const sample=i=>u*u*u*path[i]+3*u*t*(u*path[i+2]+t*path[i+4])+t*t*t*path[i+6]
 return [sample(0),sample(1)]
}
function requests(time,out){
 const cycle=time%7800
 const entrance=time<7800
 if(!moving||out>=.93||cycle>4740){
  if(!signals.hidden){
   signals.hidden=true
   cards.forEach(el=>el.style.removeProperty('--signal'))
  }
  return
 }
 signals.hidden=false
 spark.clearRect(0,0,512,512)
 signals.style.opacity=1-smooth(out,0,.93)
 for(let i=0;i<3;i++){
  const age=(cycle-380-i*(entrance?460:1240))/1450
  const power=smooth(age,0,.21)*(1-smooth(age,.66,1))
  cards[i].style.setProperty('--signal',power)
  if(!power)continue
  const path=routes[i]
  const head=smooth(age,0,.95)
  const tail=ramp(age,.19,1)
  // Curva de ataque, partículas em três planos e reflexo do ponto de chegada.
  spark.globalAlpha=power*.34
  spark.strokeStyle='#e46718'
  spark.lineWidth=1.3
  spark.beginPath()
  spark.moveTo(...path.slice(0,2))
  spark.bezierCurveTo(...path.slice(2))
  spark.stroke()
  for(let j=38;j>=0;j--){
   const u=j/38
   const [x,y]=cubic(path,mix(head,tail,u))
   const drift=Math.sin(j*19.1)*Math.sin(Math.PI*u)*12
   const r=j===0?4.5:(1-u)*2.4+.65
   spark.globalAlpha=power*(1-u*.86)
   spark.fillStyle=j%3?'#ff8929':'#ae3707'
   spark.beginPath()
   spark.arc(x+drift,y+drift*Math.cos(j*7),r,0,Math.PI*2)
   spark.fill()
   if(!j){
    const glow=spark.createRadialGradient(x,y,0,x,y,19)
    glow.addColorStop(0,'#fffef5')
    glow.addColorStop(.2,'#ffedba')
    glow.addColorStop(.38,'#ff8b32ad')
    glow.addColorStop(1,'#ff802300')
    spark.fillStyle=glow
    spark.fillRect(x-19,y-19,38,38)
   }
  }
 }
}

// Percurso. Cada exemplo começa quando chega à área de leitura. A resposta
// aguarda a digitação e a passagem do pulso, mesmo se a visita começar por uma âncora.
const sampleRoutes=[
 [22,23,8,76,90,25,78,76],
 [20,28,87,24,12,74,79,72],
 [21,27,22,73,78,20,78,74]
]
function exampleView(el,i){
 const path=sampleRoutes[i]
 const line=el.querySelector('.linework')
 line.innerHTML='<svg><path/><path class="trace" pathLength="1"/></svg><i></i>'
 const chat=el.querySelector('.chat')
 return {el,path,chat,message:chat.textContent,trace:line.querySelector('.trace'),
         dot:line.querySelector('i'),reply:el.querySelector('.reply'),since:null}
}
const panels=examples.map(exampleView)
function sizePath(panel,width,height){
 const {path,trace}=panel
 const coords=path.map((v,i)=>v*(i%2?height:width)/100)
 const d='M'+coords.slice(0,2).join(' ')+' C'+coords.slice(2).join(' ')
 trace.setAttribute('d',d)
 trace.previousElementSibling.setAttribute('d',d)
 // Map the Bézier parameter of the traveling light to actual stroke length.
 const distance=[0]
 let point=cubic(coords,0)
 for(let i=1;i<=80;i++){
  const [x,y]=cubic(coords,i/80)
  distance.push(distance[i-1]+Math.hypot(x-point[0],y-point[1]))
  point=[x,y]
 }
 panel.fraction=distance.map(v=>v/distance[80])
}
function panelMotion(panel,i,top,height){
 const {chat,reply,path,message,dot,trace}=panel
 const visible=innerHeight-top
 if(run&&(visible<0||top+height<0)){
  panel.since=null
  return
 }
 if(panel.since===null&&visible>Math.min(160,height*.32))panel.since=elapsed
 const clock=panel.since===null?0:Math.max(0,elapsed-panel.since-125*i)
 const cycle=run&&!locked?clock%8400:6700
 const appear=run?smooth(visible,0,Math.min(height*.38,210)):1
 const shift=run?(.5-smooth(visible,0,height+innerHeight))*22:0
 const reset=1-smooth(cycle,7890,8400)
 const typing=smooth(cycle,100,1800)
 const travel=ramp(cycle,1480,4200)
 const bounce=run?Math.sin(clock*Math.PI/2400)*3:0
 const text=message.slice(0,Math.round(mix(message.indexOf(' '),message.length,typing)))
 const state=flows[i][cycle<2440?0:cycle<3930?1:2]
 if(text!==chat.textContent)chat.textContent=text
 chat.toggleAttribute('data-typing',typing<1)
 if(reply.textContent!==state)reply.textContent=state
 const [x,y]=cubic(path,travel)
 dot.style.left=x+'%'
 dot.style.top=y+'%'
 dot.style.opacity=appear*reset*smooth(travel,0,.09)*(1-smooth(travel,.92,1))
 trace.style.strokeDashoffset=1-panel.fraction[Math.round(80*travel)]
 trace.style.opacity=.72*appear*reset
 const shown=smooth(cycle,1420,1880)
 const hit=smooth(cycle,3780,4070)*(1-smooth(cycle,4070,4590))
 chat.style.opacity=appear*reset
 chat.style.transform='translateY('+(shift+bounce+14*(1-appear))+'px)'
 reply.style.opacity=reset*shown
 reply.style.transform='translateY('+(18*(1-shown)-shift-bounce)+'px) scale('+(1+.047*hit)+')'
 reply.style.setProperty('--ping',hit*6+'px')
}

function center(el){
 const box=el.getBoundingClientRect()
 return [box.x+box.width/2,box.y+box.height/2,box.width]
}
// A change in viewport height must preserve the scene, even when rotating the
// phone switches the sticky timeline to the short, unpinned layout.
let anchors,viewportHeight,readY=scrollY
function readingAnchors(){
 const top=el=>el.getBoundingClientRect().top+scrollY
 const steps=run?stops.map(d=>d*H):toggles.map(el=>top(el)-H*.28)
 const middle=run?H*1.7:top(manifest)
 const positions=[0,middle,...steps,top($('#setores')),sections[0].top,
  bottom-H*.38,scrollMax]
 return positions.map(y=>Math.min(scrollMax,Math.max(0,y)))
}
function reflowPosition(y,before,after){
 if(y>=before.at(-1)-1)return after.at(-1)
 const i=before.findIndex(t=>y<t)
 if(i<=0)return 0
 return mix(after[i-1],after[i],(y-before[i-1])/(before[i]-before[i-1]))
}
function measure(preserve=false){
 const priorY=readY
 const old=anchors
 const wasRunning=run
 // The static canvases have intrinsic pixel dimensions. They would stretch
 // the contact grid if measured after switching to the animated layout.
 for(const el of all('.slot canvas'))el.remove()
 const width=root.clientWidth
 viewportHeight=root.clientHeight
 // Short screens keep the opening, but use normal document flow for the story.
 moving=!reduced.matches||optIn
 run=moving&&viewportHeight>=600&&!(viewportHeight<645&&width<350)
 root.classList.toggle('motion',moving)
 syncPause()
 root.classList.toggle('run',run)
 root.classList.toggle('static',!run)
 W=root.clientWidth;H=run?stage.getBoundingClientRect().height:viewportHeight
 dots.width=W;dots.height=run?pin.clientHeight:H
 points=[]
 const pitch=Math.max(12,Math.round(W/73))
 for(let x=-pitch;x<W+pitch;x+=pitch)for(let y=0;y<dots.height+pitch;y+=pitch){
  const noise=Math.sin(x*73.1+y*93.6)*7301
  points.push([x,y,Math.hypot(x-W/2,y-H/2),noise-Math.floor(noise),pitch])
 }
 // Recompute after collapsing inactive answers; never use the all-open height.
 cache=[]
 dial(run?(wasRunning?active:0):2,run&&stageStart!==null)
 slotsAt=slots.map(center)
 slotsAt[0][1]-=pin.getBoundingClientRect().top
 slotsAt[1][1]-=stage.getBoundingClientRect().top
 slotsAt[2][1]+=scrollY
 const [x,y,size]=slotsAt[0]
 if(moving){
  if(cards[0].parentElement!==notes)notes.append(...cards)
  Object.assign(notes.style,{width:size+'px',height:size+'px',left:(x-size/2)+'px',top:(y-size/2)+'px'})
 }else if(cards[0].parentElement===notes)signals.before(...cards)
 // Cache geometry before animation writes. The dial is fixed until its section exits.
 stageEnd=stage.parentElement.getBoundingClientRect().bottom+scrollY-H
 bottom=bridge.getBoundingClientRect().top+scrollY
 bridgeHeight=bridge.offsetHeight
 scrollMax=root.scrollHeight-viewportHeight
 sections=examples.map((el,i)=>{
  const box=el.getBoundingClientRect()
  const sample=el.querySelector('.sample').getBoundingClientRect()
  sizePath(panels[i],sample.width,sample.height)
  return {top:box.top+scrollY,height:box.height,
          x:sample.x+sample.width/2,y:sample.y+scrollY+sample.height/2,
          size:Math.min(sample.width,sample.height)}
 })
 anchors=readingAnchors()
 if(preserve&&old&&old.some((n,i)=>Math.abs(n-anchors[i])>1)){
  const target=reflowPosition(priorY,old,anchors)
  if(Math.abs(target-scrollY)>1)scrollTo(0,target)
 }
 displayY=scrollY
 cache=[]
 thread.hidden=!moving;dots.hidden=!run
 loadFrames()
 if(!run){
  slots.forEach((slot,i)=>{
   if(moving&&i===0)return
   draw([0,2,5][i],.1,.09,0,.5)
   const copy=document.createElement('canvas')
   copy.width=copy.height=surface.width
   copy.getContext('2d').drawImage(surface,0,0)
   slot.append(copy)
  })
 }
 render()
}
// MOTION • Leitura. O padrão tem ruído determinístico e volta pelo mesmo caminho.
function aperture(p){
 if(cache[0]===p)return
 cache[0]=p
 intro.style.visibility=p===1?'hidden':''
 stage.inert=run&&p<.48
 dots.hidden=p===0||p===1
 pin.style.maskImage=''
 if(dots.hidden)return
 const band=Math.min(W,H)*.19
 const radius=(Math.hypot(W/2,dots.height-H/2)+band)*p
 const cut=radius-.51*band
 pin.style.maskImage='radial-gradient(circle at 50% '+H/2+'px,transparent '+cut+'px,black '+(cut+band*.25)+'px)'
 pen.clearRect(0,0,W,dots.height)
 for(const [x,y,d,n,pitch] of points){
  const age=(radius-d)/band+(n-.5)*.35
  if(age<=0||age>=1)continue
  const r=pitch*(.37+n*.62)*smooth(age,0,.28)
  const core=r*smooth(age,.3,.92)
  pen.globalAlpha=1-smooth(age,.73,1)
  pen.fillStyle=n<.17?'#ff9251':'#fff9ed'
  pen.beginPath()
  if(pen.roundRect){
   pen.roundRect(x-r/2,y-r/2,r,r,r*.19)
   if(core)pen.roundRect(x-core/2,y-core/2,core,core,core*.12)
  }else{
   pen.rect(x-r/2,y-r/2,r,r)
   if(core)pen.rect(x-core/2,y-core/2,core,core)
  }
  pen.fill('evenodd')
 }
}
// MOTION • Percurso. O quarto de volta determina conjuntamente a resposta e a malha.
const arc=$('.progress circle'),lamp=$('.status i')
let stageStart=null
function dial(value,visible){
 const was=active
 active=Math.round(value)
 // The ring follows the gesture continuously. Once a marker takes the lead,
 // finish opening its answer even if the user stops halfway through the turn.
 stage.classList.toggle('turning',visible&&stageStart!==null&&!locked)
 if(!visible)stageStart=null
 else if(was!==active||stageStart===null)stageStart=elapsed
 if(cache[1]!==value){
  cache[1]=value
  ring.style.transform='rotate('+value*90+'deg)'
  stage.style.setProperty('--drift',value*12+'px')
  arc.style.strokeDashoffset=3-value
  toggles.forEach((el,i)=>{
   const open=!run||i===active
   const focus=run?1-clamp(Math.abs(value-i)):1
   if(el.getAttribute('aria-expanded')!==String(open))setAnswer(i,open)
   const angle=(value-i)*Math.PI/2
   labels[i].style.left=50+49*Math.sin(angle)+'%'
   labels[i].style.top=50-49*Math.cos(angle)+'%'
   labels[i].style.transform='translate(-50%,-50%) scale('+(1+.48*smooth(focus,.38,1))+')'
   labels[i].classList.toggle('active',i===active)
  })
 }
 if(!visible&&run)return
 const age=run&&!locked?elapsed-stageStart:3000
 const done=age>=1750
 const text=changes[active][Number(done)]
 if(status.textContent!==text)status.textContent=text
 const entry=smooth(age,0,290)
 const change=smooth(age,1560,1750)-smooth(age,1750,1960)
 status.style.opacity=(.75+.25*entry)*(1-.75*change)
 status.style.transform='translateY('+((1-entry)*8+change*(done?6:-6))+'px)'
 const pulse=smooth(age%1750,0,1200)
 lamp.style.setProperty('--glow',age<2950?(1-pulse)*.85:0)
 lamp.style.setProperty('--spread',.4+1.25*pulse)
}
// At rest the view travels around the knot, even on the pre-rendered path.
// As scrolling begins, hand control back to the original camera continuously.
function opening(time,d){
 const strength=1-ramp(d,0,.64)
 const loose=(1-ramp(time,120,2220))*strength
 const orbit=(time-2220)*Math.PI/3500
 const turn=.47*(1-Math.cos(orbit))*strength*(1-loose)
 const sway=.28*Math.sin(orbit)*strength*(1-loose)
 return {loose,turn,sway}
}
// Shrink at the source, travel down the outer margin and open inside the
// next sample. Interpolate the three axes separately to keep text clear.
function transfer(from,to,t,right){
 if(t<=0)return from
 if(t>=1)return to
 const leave=smooth(t,0,.36),arrive=smooth(t,.64,1)
 const edge=right?W*.972:W*.028
 const bead=Math.min(36,W*.039)
 return [
  mix(mix(from[0],edge,leave),to[0],arrive),
  mix(from[1],to[1],smooth(t,.23,.77)),
  mix(mix(from[2],bead,leave),to[2],arrive)
 ]
}
function samplePose(section,y){
 return [section.x,section.y-y,section.size*.79]
}
function render(y=scrollY){
 readY=scrollY
 const d=run?y/H:0
 const start=moving?ramp(elapsed,0,1640):1
 const breathe=moving?Math.sin(elapsed*Math.PI/2700):0
 const beat=moving?ease((elapsed%7200)/7200):1
 const out=smooth(d,.02,.56),enter=ramp(d,.45,.91)
 const bloom=ramp(d,2.94,3.48),open=smooth(d,3.05,3.85)
 const value=run?stops.slice(0,3).reduce((v,s)=>v+ramp(d,s+.14,s+1.02),0):2
 const depart=stageEnd-.19*H
 const end=run?clamp((y-depart)/(sections[0].y-H*.50-depart)):0
 if(cache[2]!==Math.min(d,3.85)){
  cache[2]=Math.min(d,3.85)
  offer.inert=run&&d>.34
  offer.style.opacity=1-out
  offer.style.filter=out>0&&out<1?'blur('+out*12+'px)':'none'
  offer.style.transform='translateY('+(-84*out)+'px)'
  haze.style.transform='translateY('+out*24+'px)'
  manifest.style.opacity=run?enter*(1-smooth(d,3.12,3.78)):1
  headline.style.transform='translateY('+(32*(1-enter)*(run?1:0))+'px) scale('+(1+.10*bloom)+')'
  words.forEach((el,i)=>{
   const light=run?smooth(d,.76+i*1.32/(words.length-1),.96+i*1.32/(words.length-1)):1
   el.style.setProperty('--lit',100*light+'%')
  })
 }
 if(out<1||cache[3]!==out){
  cache[3]=out
  notes.style.visibility=out===1?'hidden':''
  notes.style.opacity=1-out
  cards.forEach((el,i)=>{
   const depth=[-52,96,71][i]
   const drift=moving?Math.sin(elapsed*Math.PI/2400+i*2.1):0
   const float=drift*(i===1?10:7)
   el.style.transform='translate3d('+(out*depth+drift*4)+'px,'+(-out*Math.abs(depth)+float)+'px,0)'
   el.style.opacity=1-smooth(out,.12+.08*i,.82+.08*i)
   el.style.filter='blur('+out*5+'px)'
  })
 }
 requests(elapsed,out)
 aperture(open)
 dial(value,run&&d>=3.48&&d<8.54)
 if(moving&&(run||scrollY<intro.offsetHeight)){
  const {loose,turn,sway}=opening(elapsed,d)
  if(compact&&d>.75&&!sheets[2])loadFrames()
  const approach=ramp(d,0,.84)
  const middle=[W*.5,H*.205,Math.min(W*.38,H*.27)]
  let pose=blend(slotsAt[0],middle,approach)
  pose[1]+=Math.min(55,H*.06)*(1-start)-Math.sin(Math.PI*approach)*H*.07
  pose[2]*=(.84+.16*start+.26*Math.sin(Math.PI*loose))*(1+Math.sin(approach*Math.PI)*.48)
  // Keep the knot inside the viewport on the arc to the manifesto.
  pose[1]=Math.max(pose[1],pose[2]*.43)
  pose=blend(pose,[W*.5,H*.5,Math.min(W,H)*1.09],bloom)
  // Track the real, animated accordion layout. Follow the dial even when it moves.
  if(d>=3.27){
   const destination=slotsAt[1].slice()
   destination[1]-=Math.max(0,y-stageEnd)
   pose=blend(pose,destination,ramp(d,3.27,3.93))
  }
  let close=0
  if(end>0){
   if(end<1)pose[1]=Math.max(pose[1],H*.16)
   let current=sections[0]
   pose=transfer(pose,samplePose(current,y),end,true)
   // Panels sharing a row share a single stop. A second turn on the same
   // scroll interval would send the bundle outside the screen on tablets.
   for(const next of sections.slice(1)){
    if(next.top<=current.top+1)continue
    const t=(y+H*.5-current.y)/(next.y-current.y)
    pose=transfer(pose,samplePose(next,y),t,W<=800)
    current=next
   }
   const landing=bottom-H*.24
   const settle=(y+H*.5-current.y)/(landing+H*.5-current.y)
   pose=transfer(pose,[W/2,bottom+bridgeHeight*.45-y,Math.min(W*.62,H*.5)],settle,W<=800)
   const target=slotsAt[2].slice()
   close=ramp(y,landing,Math.min(scrollMax,target[1]-H*.20))
   target[1]-=y
   pose=blend(pose,target,close)
  }
  const phase=loose+(run?value:0)+ease(end)+close
  const size=pose[2]
  thread.style.setProperty('--ember',1-smooth(size,Math.min(36,W*.039),Math.min(87,W*.2)))
  thread.style.transform='translate3d('+(pose[0]-size/2)+'px,'+(pose[1]-size/2+3*breathe)+'px,0) scale('+(size/420)+')'
  thread.style.setProperty('--shadow',1-enter)
  const rotation=(1-start)*-.48+sway+approach*1.6*(1-open)+.08*breathe
  const camera=mix(turn,1,Math.sin(Math.PI*approach))
  if(!baked(phase,camera,rotation)){
   const yaw=.13*breathe+.61*camera+.34*Math.sin(((run?value:0)+loose)*Math.PI)
   draw(phase,yaw,.18*(1-ramp(value,1,2))+.06*breathe,rotation,beat)
  }
 }
 // MOTION • Pulso. Sem envio e sem dados de clientes.
 if(!run&&cache[4])return
 panels.forEach((panel,i)=>{
  const {top,height}=sections[i]
  panelMotion(panel,i,top-y,height)
 })
 cache[4]=true
}
function setAnswer(i,open){
 toggles[i].setAttribute('aria-expanded',open)
 answers[i].setAttribute('aria-hidden',!open)
 answers[i].style.gridTemplateRows=open?'1fr':'0fr'
}
function go(position){
 if(!run)return
 const delta=position-scrollY
 const duration=clamp(Math.abs(delta)/(H*4))*820+520
 jump={y:scrollY,delta,duration,at:performance.now()}
}
function stop(){jump=null}
function tick(now){
 if(!manual)budget(now-previous)
 const dt=Math.max(0,Math.min(100,now-previous))
 if(moving&&!locked&&!document.hidden)elapsed+=dt
 previous=now
 if(jump){
  const t=ramp(now,jump.at,jump.at+jump.duration)
  scrollTo(0,jump.y+jump.delta*t)
  displayY=scrollY
  if(t===1){
   // The destination was inert during the wipe. Render the final pose before focus.
   const destination=jump.focus
   jump=null
   render()
   destination?.focus({preventScroll:true})
  }
 }
 if(!manual&&moving){
  const actual=scrollY
  // Smooth wheel notches inside sticky scenes. Native scrolling, anchor jumps,
  // touches and the normal-flow layout retain their own positions.
  const follow=run&&!jump&&!locked&&actual>0&&actual<7.7*H&&Math.abs(actual-displayY)<H*.55&&
    !touchScroll&&Math.abs(actual-displayY)>.35
  displayY=follow?mix(displayY,actual,1-Math.exp(-dt/46)):actual
  if(!locked||jump||frame!==displayY)render(displayY)
  frame=displayY
 }
 requestAnimationFrame(tick)
}
toggles.forEach((el,i)=>el.onclick=()=>{
 if(run){go(stops[i]*H);return}
 setAnswer(i,el.getAttribute('aria-expanded')!=='true')
 scrollMax=root.scrollHeight-viewportHeight
 anchors=readingAnchors()
})
all('a[href="#processo"]').forEach(el=>el.onclick=e=>{
 if(run){e.preventDefault();go(stops[0]*H);jump.focus=toggles[0]}
})
let touchScroll=false
for(const event of ['wheel','touchstart','keydown'])addEventListener(event,()=>{
 touchScroll=event==='touchstart'
 stop()
},{passive:true})
function syncPause(){
 root.classList.toggle('paused',locked)
 pause.setAttribute('aria-pressed',locked||!moving)
 pause.setAttribute('aria-label',!moving?'Ativar animações':locked?'Retomar animações':'Pausar animações')
}
pause.onclick=()=>{
 if(reduced.matches){
  optIn=!optIn
  elapsed=0
  stop()
  measure(true)
  return
 }
 locked=!locked
 syncPause()
}
const field=$('textarea'),response=$('[role=status]')
const hints=['Ao agendar uma visita, precisamos…','Ao remarcar uma consulta, precisamos…','Ao preparar uma proposta solar, precisamos…']
examples.forEach((card,i)=>card.querySelector('a').onclick=()=>field.placeholder=hints[i])
$('#copiar').onclick=async()=>{
 if(!field.value.trim()){field.focus();response.textContent='Descreva a tarefa antes de copiar.';return}
 try{await navigator.clipboard.writeText(field.value);response.textContent='Relato copiado. Nenhum dado foi enviado.'}
 catch{field.select();response.textContent='Texto selecionado. Use a opção Copiar do seu dispositivo.'}
}
function useCanvas(){
 const replacement=document.createElement('canvas')
 replacement.width=replacement.height=innerWidth<=800?320:432
 surface.replaceWith(replacement)
 surface=replacement
 draw=makeBundle(surface,true,true)
 compact=true
 software=true
}
if(software)useCanvas()
thread.addEventListener('webglcontextlost',event=>{
 if(event.target!==surface)return
 useCanvas()
 measure()
},true)
measure()
// The keyboard can temporarily shrink the layout viewport. Wait until the
// field loses focus, but handle a real orientation change immediately.
function resize(){
 if(root.clientWidth===W&&document.activeElement===field)return
 if(root.clientWidth===W&&root.clientHeight===viewportHeight)return
 stop()
 measure(true)
}
addEventListener('resize',resize)
field.addEventListener('blur',()=>requestAnimationFrame(resize))
addEventListener('scroll',()=>{
 if(!run&&root.clientHeight===viewportHeight)readY=scrollY
},{passive:true})
if('ResizeObserver' in window){
 const observer=new ResizeObserver(()=>{
  if(document.activeElement!==field&&root.scrollHeight-viewportHeight!==scrollMax)measure()
 })
 observer.observe($('#contato'))
}
reduced.addEventListener('change',()=>{
 optIn=false
 locked=false
 elapsed=0
 stop()
 measure(true)
})
document.addEventListener('visibilitychange',()=>{previous=performance.now()})
requestAnimationFrame(tick)
