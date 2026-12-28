const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const root=document.documentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const thread=$('#thread')
let surface=$('#thread canvas')
const parts=makeProcessDetails()
thread.append(parts.canvas)
// Keep a single atlas scale through rotation. Limit the mobile GPU buffer
// independently of devicePixelRatio, especially on high density displays.
const smallScreen=matchMedia('(max-width: 800px)').matches
const formats=bundleSheets.map((_,i)=>frameFormat(smallScreen,i))
if(smallScreen)surface.width=surface.height=504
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
const sheets=[],downloads=[]
let preview,previewPen,previousPose=-1
// Decode compressed frames before they reach the canvas. Some browsers
// defer decoding an <img> until the first draw even after img.decode().
async function decodeSheet(blob){
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(blob)}catch{}
 }
 const image=new Image()
 const url=URL.createObjectURL(blob)
 try{
  image.src=url
  await image.decode()
  return image
 }finally{URL.revokeObjectURL(url)}
}
async function prepareSheet(i,priority='auto'){
 if(sheets[i])return
 const item=sheets[i]={ready:false}
 try{
  // Keep the small compressed data for the return gesture.
  downloads[i]??=fetch('assets/feixe-'+i+formats[i].suffix+'.webp?v=laco2',{priority})
   .then(response=>response.ok?response.blob():null)
  const blob=await downloads[i]
  if(!blob||sheets[i]!==item)return
  const image=await decodeSheet(blob)
  if(sheets[i]!==item){image.close?.();return}
  item.image=image
  item.ready=true
 }catch{} // The procedural version stays available if a download fails.
}
// Three decoded sheets cover the current transition and both neighbours.
// The first arcs (1) precede the knot (0) in scroll order.
const order=[1,0,2,3,4,5,6,7,8]
function warm(i,priority){
 if(sheets[i])return
 const loaded=order.filter(j=>sheets[j])
 if(loaded.length>=3){
  const distance=j=>Math.abs(order.indexOf(j)-order.indexOf(i))
  const far=loaded.reduce((a,b)=>distance(a)>distance(b)?a:b)
  sheets[far].image?.close?.()
  delete sheets[far]
 }
 prepareSheet(i,priority)
}
function baked(phase,rotation,d){
 if(!compact)return false
 const sheet=phase< -1.5?1:phase<=-1?0:phase<=1?2:phase<=3?3:Math.min(8,Math.ceil(phase))
 const {columns:grid,count,id:start,seam}=bundleSheets[sheet]
 const frame=frameAt(bundleSheets[sheet],phase)
 const id=start+frame
 if(hosted){
  warm(sheet,'high')
  if(sheet===1){
   if(elapsed>450||d>.15)warm(0,'auto')
  }else if(sheet===0){
   // After the sectors the hero frames may have been evicted. Decode
   // them on the way back, before the scroll hands off to the clock.
   const returning=d<2.2&&downloads[4]
   if(returning||d<.64&&elapsed%cycleMs>2950)warm(2,'low')
   if(returning||d<.64&&elapsed%cycleMs>10000)warm(1,'low')
  }else if(sheet===2&&downloads[0]&&!sheets[0]){
   // On the way back, start decoding the larger knot as soon as we
   // leave the process. The first half-turn alone is too short on mobile.
   warm(0,'low')
  }else if(frame>=(seam?seam+6:(count-1)*.59)&&sheet<8){
   warm(sheet+1,'low')
  }else if(frame<(seam?seam-6:(count-1)*.43)){
   const prior=sheet===2||sheet===4?0:sheet-1
   if(downloads[prior])warm(prior,'low')
  }
 }
 if(!sheets[sheet]?.ready){
  if(preview&&!preview.hidden){preview.hidden=true;surface.style.display=''}
  return false
 }
 if(!preview){
  preview=document.createElement('canvas')
  previewPen=preview.getContext('2d',{willReadFrequently:true})
  thread.append(preview)
 }
 if(previousPose!==id){
  const {size,inset}=formats[sheet],tile=size-2*inset
  if(preview.width!==size)preview.width=preview.height=size
  previewPen.clearRect(0,0,size,size)
  previewPen.drawImage(sheets[sheet].image,tile*(frame%grid),tile*Math.floor(frame/grid),tile,tile,inset,inset,tile,tile)
  previousPose=id
 }
 preview.style.transform='rotate('+(-rotation)+'rad)'
 if(preview.hidden||surface.style.display!=='none'){
  preview.hidden=false
  surface.style.display='none'
 }
 return true
}
// Reduce the cost of sustained slow frames without allocating another
// context or compiling shaders during a gesture.
function budget(delta){
 if(compact||!moving||locked||document.hidden)return
 slowFrames=delta>41&&delta<500?slowFrames+1:Math.max(0,slowFrames-1)
 if(slowFrames<8)return
 compact=true
 surface.width=surface.height=smallScreen?352:480
}
const pin=$('.pin'),intro=$('.intro'),manifest=$('.manifest'),headline=$('.manifest h2')
const explore=$('.explore'),sculpture=$('.sculpture')
const promptText=$('.manifest p')
const offer=$('.offer'),cards=all('.note'),haze=$('.haze')
const notes=document.createElement('div')
notes.className='notes'
notes.setAttribute('aria-hidden','true')
document.body.append(notes)
const slots=all('.slot'),stage=$('.stage'),labels=all('.step b')
const relay=$('.relay'),back=$('.back'),forward=$('.forward')
const toggles=all('.step button'),answers=all('.answer'),status=$('.status strong')
const examples=all('.example'),pause=$('#pause')
const dots=$('#dots'),pen=dots.getContext('2d')
const messages=[
 'Escolha Sim ou Não para acompanhar o pedido.',
 'A equipe define quem recebe cada visita.',
 'O corretor recebe o pedido e confirma o horário.',
 'A equipe resolve as exceções.'
]
const flows=[
 ['Pedido recebido','Buscando responsável','Pedido para o corretor'],
 ['Reagendamento solicitado','Verificando horários','Horário livre para a recepção'],
 ['Proposta solicitada','Conferindo dados','Dados a completar']
]
// Keep the accessible name intact while the first line assembles.
const title=$('h1 span')
title.parentElement.setAttribute('aria-label',title.textContent+' '+$('h1 em').textContent)
title.replaceChildren(...Array.from(title.textContent,(letter,i)=>{
 const glyph=document.createElement('span')
 glyph.style.setProperty('--index',i)
 glyph.textContent=letter===' '?'\u00a0':letter
 return glyph
}))
const summary=$('.listen')
const words=headline.textContent.split(' ').map(s=>{
 const el=document.createElement('span')
 el.textContent=s
 return el
})
headline.replaceChildren(...words.flatMap(el=>[el,' ']))
// MOTION • Percurso e Saída. O tempo determina o pulso. A rolagem determina a pose.
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=t=>t*t*t*(10+t*(-15+6*t))
const ramp=(x,a,b)=>clamp(ease(clamp((x-a)/(b-a))))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t))
const stops=[3.98,5.14,6.30,7.46]
let W,H,run,moving,optIn=false,points=[],cache=[],slotsAt=[],bottom,scrollMax,displayY=scrollY,frame=0,locked=false
let elapsed=0,previous=performance.now(),jump=null,manual=false,active=0
// Troque um exemplo por vez sem cruzar o centro da escultura.
const labelsAtStart=cards.map(el=>[
 el.querySelector('use').getAttribute('href'),
 el.querySelector('small').textContent,el.querySelector('span').textContent
])
const bottlenecks=labelsAtStart.concat([
 ['#duplicidade','Cadastro','Dados duplicados'],
 ['#cobranca','Financeiro','Fatura em atraso'],
 ['#retorno','Atendimento','Retorno em atraso'],
 ['#assinatura','Contratos','Falta assinatura'],
 ['#aprovacao','Compras','Pedido sem aval'],
 ['#estoque','Estoque','Saldo divergente']
])
// The animated layer stays decorative. Screen readers get a stable summary
// of the examples without live announcements on every turn.
const cardSummary=document.createElement('p')
cardSummary.className='examples-text'
cardSummary.textContent='Exemplos de tarefas e gargalos. '+bottlenecks.map(([,area,task])=>area+', '+task.toLowerCase()+'.').join(' ')
offer.after(cardSummary)
const turnMs=4500,travelMs=2070,firstHold=900
const cardSizes=[]
let openingSeat,extraSpace
function setCard(el,index){
 if(el.dataset.example===String(index))return
 const [icon,area,task]=bottlenecks[index]
 el.querySelector('use').setAttribute('href',icon)
 el.querySelector('small').textContent=area
 el.querySelector('span').textContent=task
 el.dataset.example=index
}
function circulate(time,out){
 const age=Math.max(0,time-firstHold)
 const lap=Math.floor(age/turnMs),local=age%turnMs
 const [cx,,size]=slotsAt[0]
 const phone=W<=800
 const margin=phone?Math.max(10,W*.026):Math.max(14,W*.021)
 const swap=local-turnMs*.5
 const points=cards.map((el,i)=>{
  const changing=lap%3===i
  const swaps=Math.floor((lap+2-i)/3)+(changing&&swap>=0?1:0)
  const index=(i+3*swaps)%bottlenecks.length
  setCard(el,index)
  // Measure only on a new label or viewport, never on each orbit frame.
  const [w,h]=cardSizes[index]??=[el.offsetWidth,el.offsetHeight]
  const half=w/2+3
  const left=Math.max(-size*(phone ? .35 : .18),size/2-cx+(phone?margin:W*.495))+half
  const right=Math.min(size*(phone?1.35:1.18),size/2+W-cx-margin)-half
  const top=phone?h/2+2:Math.max(h/2+10,size*.079)
  const base=size-h/2+extraSpace
  const near=phone?base:Math.min(base,size*.909)
  const x=i===1?left:right,y=[top,near,base][i],angle=[4,-3,3][i]
  const entry=ramp(time,280+i*320,1130+i*320)
  const fade=smooth(out,.12+.08*i,.82+.08*i)
  const visible=changing?smooth(Math.abs(swap),100,465):1
  const scale=.92+.08*entry*visible
  const alpha=entry*visible*(1-fade)
  const blur=(1-entry)*4+out*5
  const dy=y+(i===0?-1:1)*(out*22+6*(1-entry)+5*(1-visible))
  el.style.transform='translate3d('+x+'px,'+dy+'px,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+scale+')'
  el.style.opacity=alpha
  el.style.filter=blur>.05?'blur('+blur+'px)':'none'
  return {x:512*x/size,y:512*dy/size}
 })
 requests(out,points,local,lap)
}

// O pulso acompanha o cartão até o nó, depois traz o próximo exemplo.
const signals=$('.signals'),spark=signals.getContext('2d')
function cubic(path,t){
 const u=1-t
 const sample=i=>u*u*u*path[i]+3*u*t*(u*path[i+2]+t*path[i+4])+t*t*t*path[i+6]
 return [sample(0),sample(1)]
}
function requests(out,points,local,lap){
 signals.hidden=out>=.93
 if(signals.hidden)return
 spark.clearRect(0,0,512,512)
 signals.style.opacity=1-smooth(out,0,.93)
 for(let i=0;i<3;i++){
  const {x,y}=points[i]
  const handoff=(local-turnMs*.5)/(travelMs*.5)
  const outward=handoff>0
  const age=i===lap%3?(outward?handoff:1+handoff):0
  const power=smooth(age,0,.21)*(1-smooth(age,.66,1))
  cards[i].style.setProperty('--signal',power)
  if(!power)continue
  const endX=256+(x-256)*.25,endY=256+(y-256)*.24
  const arcX=(y-256)*.58,arcY=(256-x)*.58
  const line=[x,y,mix(x,endX,.28)+arcX,mix(y,endY,.28)+arcY,
    mix(x,endX,.72)+arcX,mix(y,endY,.72)+arcY,endX,endY]
  const path=outward?[...line.slice(6),...line.slice(4,6),...line.slice(2,4),x,y]:line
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

// Setores. A posição da roda controla a troca inteira. Só o pulso que
// percorre a conversa pode terminar quando o visitante para de rolar.
const industry=$('.industries'),showcase=$('.showcase'),contact=$('#contato')
const faq=$('#faq'),pageFAQ=$('.faq-page'),art=$('.faq-art'),seat=$('.question-seat')
const trail=$('.trail'),comet=$('.comet'),gleams=all('.gleam')
const questions=all('.questions details')
let faqTop,questionCenter,orbitWidth,questionAt=-3000,questionTurn=0,fromTurn=0
const tabs=all('.selections button'),rail=$('.selections')
const orbit=$('.orbit'),trace=$('.orbit .trace'),runner=$('.orbit i'),rays=$('.orbit .rays')
const sectorStops=[1.04,2.37,3.70]
const panels=examples.map(el=>{
 const chat=el.querySelector('.chat')
 return {el,chat,message:chat.textContent,reply:el.querySelector('.reply'),
  caption:el.querySelector('.caption'),request:el.querySelector('.request'),sample:el.querySelector('.sample')}
})
let sectorTop,sectorCenter,sectorIndex=-1,sectorSince=0,sectorFrame,priorSector=-1
function sectorTime(y){
 const t=(y-sectorTop)/H
 const arrival=ramp(t,0,1)
 const turn=W<=800?smooth(t,1.12,2.31)+smooth(t,2.45,3.64)
  :ramp(t,1.28,2.31)+ramp(t,2.61,3.64)
 // From the last example on, content moves 1:1 with the viewport.
 // Only the sculpture samples this timeline. No scroll compensation.
 const ask=smooth(y,Math.round(faqTop-H),Math.round(faqTop))
 const close=smooth(y,Math.round(bottom-H),Math.round(bottom))
 return {t,arrival,turn,ask,close}
}
function sectorMotion({t,arrival,turn,ask}){
 if(!run){
  showcase.removeAttribute('style')
  showcase.inert=false
  panels.forEach(({el,caption,chat,request,reply,sample},i)=>{
   el.inert=false
   for(const item of [caption,request,reply,sample])item.removeAttribute('style')
   chat.textContent=panels[i].message
   reply.textContent=flows[i][2]
  })
  sectorIndex=-1
  return
 }
 const index=Math.round(turn)
 const change=sectorIndex!==index
 if(change){
  priorSector=sectorIndex
  sectorIndex=index
  sectorSince=elapsed
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===index))
  panels.forEach(({el},i)=>el.inert=i!==index)
 }
 if(t<.52||ask>.7)sectorSince=elapsed
 const reveal=smooth(arrival,.52,1)*(1-smooth(ask,.04,.4))
 const at=Math.min(4.96,Math.max(0,t))
 if(at===sectorFrame&&(arrival<=0||ask>=1||elapsed-sectorSince>=2600&&cache[9]))return
 cache[9]=elapsed-sectorSince>=2600
 if(at!==sectorFrame){
  sectorFrame=at
  const inert=arrival<.72||ask>.18
  if(showcase.inert!==inert)showcase.inert=inert
  showcase.style.visibility=arrival<=0||ask>=1?'hidden':'visible'
  if(arrival>0&&arrival<1){
   const [cx,cy]=slotsAt[1]
   const radius=Math.hypot(Math.max(cx,W-cx),Math.max(cy,H-cy))
   showcase.style.clipPath='circle('+(radius*arrival)+'px at '+cx+'px '+cy+'px)'
  }else showcase.style.clipPath='none'
  showcase.style.setProperty('--reveal',reveal)
  orbit.style.opacity=1-smooth(ask,.1,.53)
  rail.style.setProperty('--rail',turn*100+'%')
  const spin=Math.sin(turn*Math.PI)
  rail.style.setProperty('--stretch',1+.32*spin*spin)
  orbit.style.transform='scale('+(1+.075*spin*spin)+')'
  const sun=smooth(turn,1.5,2)
  rays.style.opacity=sun
  rays.style.transform='scale('+(.74+.26*sun)+')'
  panels.forEach(({caption,request,reply},i)=>{
   const slide=clamp(Math.abs(turn-i)*2)*Math.sign(turn-i)
   caption.style.transform='translateY('+((1-reveal)*18-slide*8)+'px)'
   request.style.transform='translate3d('+(-14*slide)+'px,'+(-8*slide+12*(1-reveal))+'px,0)'
   reply.style.transform='translate3d('+(14*slide)+'px,'+(8*slide-12*(1-reveal))+'px,0)'
  })
 }
 if(arrival<=0||ask>=1)return
 const panel=panels[index]
 const age=locked?2800:elapsed-sectorSince
 // Finish the label handoff after a partial gesture as well. Leaving a
 // scroll-controlled cross-fade at 50% would superimpose unreadable copy.
 panels.forEach(({caption,sample},i)=>{
  const weight=i===index?smooth(age,55,250):i===priorSector?1-smooth(age,0,100):0
  caption.style.opacity=sample.style.opacity=weight*reveal
 })
 const travel=ramp(age,350,2040)
 const progress=travel
 const ink=1-smooth(Math.abs(turn-index),.29,.50)
 trace.style.opacity=runner.style.opacity=ink
 const angle=(234+180*progress)*Math.PI/180
 trace.style.strokeDashoffset=1-progress
 runner.style.transform='translate(-50%,-50%) rotate('+angle+'rad) translateX(var(--radius))'
 const step=age<530?0:age<1970?1:2
 if(panel.reply.textContent!==flows[index][step])panel.reply.textContent=flows[index][step]
 const hit=smooth(age,1780,2000)*(1-smooth(age,2000,2590))
 panel.reply.style.setProperty('--ping',hit*7+'px')
}

// The arc is the same tilted ellipse as the engraved line in the artwork.
// Reading is untimed. Only the small orbit reacts when a question opens.
function currentTurn(){
 return mix(fromTurn,questionTurn,ramp(elapsed-questionAt,0,1080))
}
questions.forEach(item=>item.addEventListener('toggle',()=>{
 if(!item.open||!moving||locked||!run)return
 fromTurn=currentTurn()
 questionTurn=Math.ceil(fromTurn+.01)
 questionAt=elapsed
}))
const faqTitle=$('.faq-title')
function questionMotion({ask,close}){
 // Wait for the strands to clear the title. Never hide or translate the list.
 const ready=run&&W>800?smooth(ask,.935,1):1
 if(cache[5]!==ready){
  cache[5]=ready
  faqTitle.style.opacity=ready
  faqTitle.style.transform='translateX('+(-24*(1-ready))+'px)'
 }
 if(!run){
  for(const el of [trail,comet,...gleams])el.removeAttribute('style')
  return
 }
 if(ask<=0||close>=1)return
 const pulse=Math.sin(Math.PI*ramp(elapsed-questionAt,0,1080))
 const path=1-smooth(ask,.58,1)+close
 trail.style.strokeDashoffset=path
 const angle=2*Math.PI*(currentTurn()-path)-.25+.1*Math.sin(elapsed/1600)
 const dx=215*Math.cos(angle),dy=86*Math.sin(angle),tilt=-19*Math.PI/180
 const x=(dx*Math.cos(tilt)-dy*Math.sin(tilt))*orbitWidth/500
 const y=(dx*Math.sin(tilt)+dy*Math.cos(tilt))*orbitWidth/500
 comet.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+(1+.38*pulse)+')'
 gleams.forEach((el,i)=>el.style.transform='scale('+(.92+.16*Math.sin(elapsed/700+i*Math.PI)+pulse*.3)+')')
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
 const steps=run?stops.map(d=>d*H):answers.map(el=>top(el)-H*.28)
 const middle=run?H*1.7:top(manifest)
 const scenes=run?sectorStops.map(d=>sectorTop+d*H):examples.map(el=>top(el))
 const positions=[0,middle,...steps,...scenes,faqTop,bottom,scrollMax]
 return positions.map(y=>Math.min(scrollMax,Math.max(0,y)))
}
function reflowPosition(y,before,after){
 if(y>=before.at(-1)-1)return after.at(-1)
 const i=before.findIndex(t=>y<t)
 if(i<=0)return 0
 return mix(after[i-1],after[i],(y-before[i-1])/(before[i]-before[i-1]))
}
function still(slot,phase){
 draw(phase,.1,.09,0,.5)
 const copy=document.createElement('canvas')
 copy.width=copy.height=surface.width
 copy.setAttribute('aria-hidden','true')
 copy.getContext('2d').drawImage(surface,0,0)
 slot.append(copy)
}
function measure(preserve=false){
 const priorY=readY
 const old=anchors
 const wasRunning=run
 // The static canvases have intrinsic pixel dimensions. They would stretch
 // the contact grid if measured after switching to the animated layout.
 for(const el of all('.slot canvas,.sample canvas,.question-seat canvas'))el.remove()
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
 updateSteps(run?(wasRunning?active:0):2,run&&stageStart!==null)
 if(!run){
  // In normal flow every description keeps its own illustration.
  parts.canvas.hidden=true
  still(slots[2],8)
  panels.forEach((p,i)=>still(p.sample,4+i))
  still(seat,7)
 }
 slotsAt=slots.map(center)
 slotsAt[0][1]-=pin.getBoundingClientRect().top
 slotsAt[1][1]-=stage.getBoundingClientRect().top
 slotsAt[2][1]+=scrollY
 const [x,y,size]=slotsAt[0]
 cardSizes.length=0
 if(moving){
  if(cards[0].parentElement!==notes)notes.append(...cards)
  // Frame the sculpture between the labels, including on short phones.
  const h=cards[0].offsetHeight
  extraSpace=Math.min(h*.82,(run?H:pin.offsetHeight)-y-size/2-15)
  const span=size+extraSpace-2*h
  openingSeat=W<=800?[x,y+extraSpace/2,Math.min(size,span*1.12)]:
   [x,y,Math.min(size*.98,(size-2*h)*1.14)]
  Object.assign(notes.style,{width:size+'px',height:size+'px',left:(x-size/2)+'px',top:(y-size/2)+'px'})
 }else{
  if(cards[0].parentElement===notes)signals.before(...cards)
  cards.forEach((el,i)=>{setCard(el,i);el.removeAttribute('style')})
 }
 // The model stays on one optical axis. Measure its seat relative to the
 // pinned scene, even when loading from a hash or going backwards.
 sectorTop=industry.getBoundingClientRect().top+scrollY
 faqTop=faq.getBoundingClientRect().top+scrollY
 questionCenter=center(seat)
 questionCenter[1]-=W>800?art.getBoundingClientRect().top:faqTop-scrollY
 orbitWidth=seat.parentElement.getBoundingClientRect().width
 bottom=contact.getBoundingClientRect().top+scrollY
 sectorCenter=center($('.pivot'))
 sectorCenter[1]-=showcase.getBoundingClientRect().top
 sectorFrame=undefined
 scrollMax=root.scrollHeight-viewportHeight
 anchors=readingAnchors()
 if(preserve&&old&&old.some((n,i)=>Math.abs(n-anchors[i])>1)){
  const target=reflowPosition(priorY,old,anchors)
  if(Math.abs(target-scrollY)>1)scrollTo(0,target)
 }
 displayY=wheelY=scrollY
 cache=[]
 thread.hidden=!moving;dots.hidden=!run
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
// O pulso percorre apenas o caminho escolhido no exemplo.
const pulses=all('.routes .flow'),branches=all('.branch')
let selectedPath=-1
function choosePath(index){
 selectedPath=index
 branches.forEach((el,i)=>el.setAttribute('aria-pressed',i===index))
}
branches.forEach((el,i)=>{
 el.disabled=false
 el.onclick=()=>{
  choosePath(i)
  status.textContent=i?'A equipe escolhe quem vai atender.':'O corretor recebe o pedido para confirmar o horário.'
  stageStart=elapsed-740
  cache[7]=null
  wake()
 }
})
let stageStart=null,settling=null
// Finish the step indicator after a partial scroll. A new gesture
// picks up the progress that was on screen,
// absorbing the offset over the next half turn without reversing direction.
function stepProgress(value){
 if(Number.isInteger(value)||locked){
  settling=null
  return Math.round(value)
 }
 if(!settling)settling={input:value,pose:value,from:value,at:elapsed}
 const state=settling
 const delta=value-state.input
 if(delta){
  const decay=Math.max(0,1-2*Math.abs(delta))**2
  const offset=(state.pose-state.input)*decay
  const next=delta>0?Math.max(state.pose,value+offset):Math.min(state.pose,value+offset)
  const distance=Math.min(value%1,1-value%1)
  state.from=state.pose=Math.min(value+distance,Math.max(value-distance,next))
  state.input=value
  state.at=elapsed
 }else if(touching){
  // Keep the in-between drawing under the finger until touchend.
  state.at=elapsed
  state.from=state.pose
 }else{
  state.pose=mix(state.from,Math.round(state.from),ramp(elapsed-state.at,120,530))
 }
 return state.pose
}
// Scroll, pointer and keyboard share a single step selection. Keep the
// branches and the decision visible even while the pulse travels.
function updateSteps(value,visible){
 const changed=active!==Math.round(value)
 active=Math.round(value)
 if(!visible)stageStart=null
 else if(changed||stageStart===null)stageStart=elapsed
 if(cache[1]!==value){
  cache[1]=value
  stage.style.setProperty('--progress',value/3)
 }
 if(cache[10]!==active){
  cache[10]=active
  choosePath(run&&active>=2?active-2:-1)
  status.textContent=run?messages[active]:'A equipe decide quem confirma o horário.'
  back.disabled=active===0
  forward.firstElementChild.textContent=active===3?'Ver exemplos':'Próxima etapa'
  toggles.forEach((el,i)=>{
   const current=active===i
   const open=!run||current
   el.setAttribute('aria-expanded',open)
   if(current)el.setAttribute('aria-current','step')
   else el.removeAttribute('aria-current')
   answers[i].hidden=!open
   labels[i].classList.toggle('active',current)
   labels[i].classList.toggle('past',i<active)
  })
 }
 if(!visible)return
 const age=locked?3000:Math.min(3000,elapsed-stageStart)
 if(cache[7]===age&&!changed)return
 cache[7]=age
 pulses.forEach((el,i)=>{
  const t=i===0?smooth(age,0,760):smooth(age,750,1530)
  el.style.strokeDashoffset=.18-1.18*t
  el.style.opacity=(i===0||i===selectedPath+1||selectedPath<0&&active===1)?1:0
 })
 relay.style.setProperty('--energy',smooth(age,300,760)-smooth(age,760,1620))
}
// The three arcs grow, meet and gather at the bottleneck. Retrace the
// same path all the way back to zero so there is no cut at the repeat.
const cycleMs=13600
function opening(time,d){
 const t=time%cycleMs
 const knot=smooth(t,0,2300)-smooth(t,11600,cycleMs)
 const wait=clamp((t-4550)/2250)-clamp((t-8950)/2150)
 // Scroll always settles on the same closed knot in the manifesto.
 return {phase:mix(-2+knot+wait,-1,smooth(d,0,.64)),queue:t-6620}
}
function render(y=scrollY){
 readY=scrollY
 const d=run?y/H:0
 const breathe=moving?Math.sin(elapsed*Math.PI/2700):0
 const beat=moving?ease((elapsed%7200)/7200):1
 const out=smooth(d,.02,.39),enter=ramp(d,.61,.92)
 const bloom=ramp(d,3.05,3.44),open=smooth(d,3.14,3.8)
 // A small swipe should move the step indicator immediately. Keep the reading
 // positions and the distance to the next chapter unchanged.
 let progress=0
 for(let i=0;i<3;i++){
  const s=stops[i]
  progress+=W<=800?smooth(d,s+.045,s+1.115):ramp(d,s+.14,s+1.02)
 }
 const value=stepProgress(run?progress:2)
 const story=sectorTime(y)
 if(run||!cache[4]){
  const dotsVisible=run?smooth(story.close,.965,1):1
  if(cache[6]!==dotsVisible){
   cache[6]=dotsVisible
   typing.style.opacity=dotsVisible
   typing.classList.toggle('live',dotsVisible>0)
  }
  sectorMotion(story)
  questionMotion(story)
 }
 cache[4]=true
 if(cache[2]!==Math.min(d,3.85)){
  cache[2]=Math.min(d,3.85)
  if(offer.inert!==(run&&d>.34))offer.inert=run&&d>.34
  explore.inert=offer.inert
  explore.style.opacity=1-out
  sculpture.style.opacity=1-out
  offer.style.opacity=1-out
  offer.style.filter=out>0&&out<1?'blur('+out*12+'px)':'none'
  offer.style.transform='translateY('+(-84*out)+'px)'
  haze.style.transform='translateY('+out*24+'px)'
  manifest.inert=run&&(d<.7||d>3.12)
  manifest.style.opacity=run?enter*(1-smooth(d,2.87,3.12)):1
  headline.style.transform='translateY('+(32*(1-enter)*(run?1:0))+'px) scale('+(1+.10*bloom)+')'
  const promptIn=run?smooth(d,1.1,1.55):1
  promptText.style.opacity=promptIn
  promptText.style.transform='translateY('+((1-promptIn)*16)+'px)'
  const cardsIn=run?smooth(d,1.25,2.24):1
  summary.style.setProperty('--appear',cardsIn)
  words.forEach((el,i)=>{
   const light=run?smooth(d,.76+i*1.32/(words.length-1),.96+i*1.32/(words.length-1)):1
   el.style.setProperty('--lit',100*light+'%')
   el.style.transform='translateY('+((1-light)*.16)+'em)'
  })
 }
 if(out<1||cache[3]!==out){
  cache[3]=out
  notes.style.visibility=out===1?'hidden':''
  notes.style.opacity=1-out
  if(moving)circulate(elapsed,out)
  else signals.hidden=true
 }
 aperture(open)
 const scene=opening(elapsed,d)
 const phase=story.arrival>0?4+story.turn+story.ask+story.close:scene.phase
 updateSteps(value,run&&d>=3.48&&story.arrival<.6)
 const disableStage=run&&(open<.48||story.arrival>.48)
 if(stage.inert!==disableStage)stage.inert=disableStage
 if(moving&&(run||scrollY<intro.offsetHeight)){
  // Fold the opening away before the process. Do not decode or render
  // the old copper drawings behind the HTML illustration.
  const opacity=story.arrival>0?smooth(story.arrival,.52,.98):1-bloom
  thread.style.opacity=opacity
  if(!opacity){
   if(!parts.canvas.hidden)parts.canvas.hidden=true
   if(compact&&hosted){
    if(d>6.8)warm(4,'low')
    else if(d<5.1)warm(0,'low')
   }
   return
  }
  const approach=smooth(d,.22,.84)
  const middle=[W*.5,H*.205,Math.min(W*.38,H*.27)]
  let pose=blend(openingSeat,middle,approach)
  pose[1]-=Math.sin(Math.PI*approach)*H*.045
  pose[2]*=1+.012*breathe*(1-approach)
  // Keep the knot inside the viewport on the arc to the manifesto.
  pose[1]=Math.max(pose[1],pose[2]*.43)
  pose[2]*=1-.6*bloom
  let morph=0,bank=0
  if(run&&story.arrival>0){
   const {arrival,turn,ask,close}=story
   morph=arrival+turn+ask+close
   pose=sectorCenter.slice()
   pose[2]*=.82+.18*arrival
   const question=questionCenter.slice()
   const landing=faqTop-y
   pose[1]-=Math.max(0,H-landing)
   question[1]+=Math.max(0,landing)
   pose=blend(pose,question,ask)
   if(ask>0&&ask<1){
    // Carry the sun above the first line of the FAQ on the diagonal.
    const arc=Math.sin(ask*Math.PI)
    pose[2]*=1-.38*arc
    pose[1]-=H*(W>800?.095:.035)*arc
    if(W>800)pose[0]-=arc*W*.07
   }
   const accent=Math.sin(Math.PI*morph)
   pose[2]*=1+.085*accent*accent
   bank=.11*accent
   const target=slotsAt[2].slice()
   target[1]-=y
   if(y>=faqTop&&W<=800){
    // Follow the copper dot down the outside margin, never across an answer.
    const away=smooth(y,faqTop,faqTop+H*.17)
    const back=smooth(y,bottom-H*.44,bottom-H*.12)
    const edge=[W*.024,H*(.046+.346*smooth(y,faqTop+H*.17,faqTop+H*.61)),W*.037]
    pose[1]-=Math.min(y-faqTop,H*.095)
    pose=blend(pose,edge,away)
    // Pick up the vertical motion a little earlier than the return in size.
    const height=mix(pose[1],target[1],smooth(y,bottom-H*.48,bottom-H*.17))
    pose=blend(pose,target,back)
    pose[1]=height
   }else{
    pose[1]-=Math.max(0,y-bottom+H)
    pose=blend(pose,target,close)
   }
  }
  const size=pose[2]
  const baseSize=run?420:Math.min(W,420)
  thread.style.transform='translate3d('+(pose[0]-size/2)+'px,'+(pose[1]-size/2+3*breathe)+'px,0) scale('+(size/baseSize)+')'
  const shadow=(1-enter)*smooth(phase,-2,-1)
  if(cache[8]!==shadow){thread.style.setProperty('--shadow',shadow);cache[8]=shadow}
  const rotation=smooth(phase,0,.45)*(.08-.047*Math.sin(Math.PI*morph/5))*breathe+bank
  if(!baked(phase,rotation,d)){
   const {yaw,tilt}=bundleCamera(phase)
   const float=.06*breathe*story.arrival
   draw(phase,yaw+2*float,tilt+float,rotation,beat)
  }
  parts.paint(phase,scene.queue,rotation)
 }
}
tabs.forEach((el,i)=>{
 el.onclick=()=>go(sectorTop+sectorStops[i]*H)
 el.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  const next=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowLeft'?2:1))%3
  tabs[next].focus({preventScroll:true})
  tabs[next].click()
 }
})
function selectStep(i){
 if(!run)return
 if(i===active){
  stageStart=elapsed
  choosePath(i>=2?i-2:-1)
  status.textContent=messages[i]
 }
 go(stops[i]*H)
}
back.onclick=()=>selectStep(active-1)
forward.onclick=()=>{
 if(active<3)selectStep(active+1)
 else{
  go(sectorTop+sectorStops[0]*H)
  jump.focus=tabs[0]
 }
}
function go(position){
 if(!run)return
 const delta=position-scrollY
 const duration=clamp(Math.abs(delta)/(H*4))*820+520
 jump={y:scrollY,delta,duration,at:performance.now()}
 wake()
}
let wheelY=scrollY
function stop(){jump=null}
let pendingFrame=0
function wake(){
 if(!pendingFrame&&moving&&!document.hidden)pendingFrame=requestAnimationFrame(tick)
}
function tick(now){
 pendingFrame=0
 if(!moving||document.hidden)return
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
  const delta=Math.abs(actual-displayY)
  const follow=run&&!jump&&!locked&&!touchScroll&&actual>0&&actual<faqTop-H&&delta>.35
  if(follow&&actual>=sectorTop-H*.25&&(delta<H*.55||wheelActive)){
   // Two damped steps soften both ends of a wheel notch. The DOM and mesh
   // sample the same position; native touch inertia needs no second filter.
   const k=1-Math.exp(-dt/48)
   wheelY=mix(wheelY,actual,k)
   displayY=mix(displayY,wheelY,k)
   // Release the wheel filter before the native boundary, in both directions.
   const release=smooth(actual,faqTop-H*1.32,faqTop-H)
   wheelY=mix(wheelY,actual,release)
   displayY=mix(displayY,actual,release)
  }else{
   displayY=follow&&delta<H*.55?mix(displayY,actual,1-Math.exp(-dt/46)):actual
   wheelY=displayY
   wheelActive=false
  }
  const outside=run&&actual>slotsAt[2][1]+slotsAt[2][2]
  if((!locked&&!outside)||jump||frame!==displayY)render(displayY)
  frame=displayY
 }
 if(!locked||jump)wake()
}
toggles.forEach((el,i)=>{
 el.onclick=()=>selectStep(i)
 el.onkeydown=e=>{
  const target={ArrowRight:(i+1)%4,ArrowLeft:(i+3)%4,Home:0,End:3}[e.key]
  if(target===undefined)return
  e.preventDefault()
  toggles[target].focus({preventScroll:true})
  selectStep(target)
 }
})
// Spotlight follows the pointer inside a card. Keyboard and touch always
// get the complete information without having to discover a hover state.
for(const panel of all('.caption dl,.listen')){
 panel.addEventListener('pointermove',event=>{
  if(!moving||locked||event.pointerType!=='mouse')return
  const piece=event.target.closest('article,dl>div')
  if(!piece)return
  const r=piece.getBoundingClientRect()
  piece.style.setProperty('--x',event.clientX-r.left+'px')
  piece.style.setProperty('--y',event.clientY-r.top+'px')
 })
}
all('a[href="#processo"]').forEach(el=>el.onclick=e=>{
 if(run){e.preventDefault();go(stops[0]*H);jump.focus=toggles[0]}
})
explore.onclick=e=>{
 if(!run)return
 e.preventDefault()
 go(2.42*H)
 jump.focus=manifest
}
let touchScroll=false,touching=false,wheelActive=false
function trackTouches(event){touching=event.touches?.length>0}
for(const event of ['touchstart','touchend','touchcancel'])addEventListener(event,trackTouches,{passive:true})
for(const event of ['wheel','pointerdown','touchstart','keydown'])addEventListener(event,e=>{
 if(e.defaultPrevented)return
 wheelActive=event==='wheel'
 touchScroll=event==='touchstart'||e.pointerType==='touch'
 stop()
},{passive:true})
function syncPause(){
 root.classList.toggle('paused',locked)
 // Leave a readable wordmark even if paused in the very first stroke.
 // A pause during the opening must not leave the headline or CTA invisible.
 if(locked)for(const animation of offer.getAnimations({subtree:true}))animation.finish()
 if(locked||!moving)for(const brand of all('.brand'))brand.classList.remove('assinar','acender')
 if(moving&&!locked){previous=performance.now();wake()}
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
const typing=$('.typing'),field=$('#dor')
const hints=['Ao agendar uma visita, precisamos…','Ao remarcar uma consulta, precisamos…','Ao preparar uma proposta solar, precisamos…']
const defaultHint=field.placeholder
$('.tell').onclick=()=>field.placeholder=defaultHint
examples.forEach((card,i)=>card.querySelector('a').onclick=()=>field.placeholder=hints[i])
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
if(document.fonts.status!=='loaded')document.fonts.ready.then(()=>measure(true))
// The header starts in CSS on the first paint. Sign the footer once, just
// before it enters view. Reaching either link again only sends a light pulse.
if('IntersectionObserver' in window){
 const entrance=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return
  entrance.disconnect()
  if(moving&&!locked)entry.target.classList.add('assinar')
 },{rootMargin:'0px 0px 16px'})
 entrance.observe($('footer .brand'))
}
for(const brand of all('.brand')){
 const illuminate=()=>{
  if(!moving||locked||brand.getAnimations({subtree:true}).length)return
  brand.classList.remove('assinar')
  brand.classList.add('acender')
 }
 brand.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')illuminate()})
 brand.addEventListener('focus',()=>{if(brand.matches(':focus-visible'))illuminate()})
 brand.addEventListener('animationend',e=>{
  if(e.animationName==='kv-onda'&&e.target.matches(':last-child'))brand.classList.remove('acender')
 })
}
// The keyboard can temporarily shrink the layout viewport. Wait until the
// field loses focus, but handle a real orientation change immediately.
function resize(){
 if(root.clientWidth===W){
  if(contact.contains(document.activeElement)||root.clientHeight===viewportHeight)return
  // Mobile browser bars change the visible height while the 100svh
  // timeline stays put. Preserve the native scroll and any in-flight jump.
  if(run&&stage.getBoundingClientRect().height===H){
   viewportHeight=root.clientHeight
   scrollMax=root.scrollHeight-viewportHeight
   anchors[anchors.length-1]=scrollMax
   return
  }
 }
 stop()
 measure(true)
}
// Process real orientation changes before tick reads the new scroll position.
addEventListener('resize',resize)
contact.addEventListener('focusout',()=>requestAnimationFrame(resize))
addEventListener('scroll',()=>{
 if(locked)wake()
 if(!run&&root.clientHeight===viewportHeight)readY=scrollY
},{passive:true})
if('ResizeObserver' in window){
 // Reposition the bubble without reinitialising the other scenes on each
 // form step, textarea resize or review edit.
 new ResizeObserver(()=>{
  slotsAt[2]=center(slots[2])
  slotsAt[2][1]+=scrollY
  scrollMax=root.scrollHeight-viewportHeight
  anchors=readingAnchors()
  render()
 }).observe(contact)
 // Only the contact anchors move while an answer unfolds. Rebuilding the
 // whole scene here would also reset the wheel filter on every frame.
 new ResizeObserver(()=>{
  const next=faqTop+pageFAQ.getBoundingClientRect().height
  if(Math.abs(next-bottom)<.1)return
  slotsAt[2][1]+=next-bottom
  bottom=next
  scrollMax=root.scrollHeight-viewportHeight
  anchors=readingAnchors()
  render(displayY)
 }).observe(pageFAQ)
}
reduced.addEventListener('change',()=>{
 optIn=false
 locked=false
 elapsed=0
 stop()
 measure(true)
})
document.addEventListener('visibilitychange',()=>{
 previous=performance.now()
 wake()
})
