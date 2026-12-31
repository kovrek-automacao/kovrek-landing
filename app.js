const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const root=document.documentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const thread=$('#thread')
let surface=$('#thread canvas')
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
  downloads[i]??=fetch('assets/feixe-'+i+formats[i].suffix+'.webp?v=vidro1',{priority})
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
const order=[4,5,6,7,8]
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
function baked(phase,rotation){
 if(!compact)return false
 const sheet=Math.min(8,Math.ceil(phase))
 const {columns:grid,count,id:start}=bundleSheets[sheet]
 const frame=frameAt(bundleSheets[sheet],phase)
 const id=start+frame
 if(hosted){
  warm(sheet,'high')
  if(frame>=(count-1)*.59&&sheet<8){
   warm(sheet+1,'low')
  }else if(frame<(count-1)*.43){
   const prior=sheet-1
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
const offer=$('.offer'),note=$('.note')
const slots=all('.slot'),stage=$('.stage'),labels=all('.step b')
const relay=$('.relay'),back=$('.back'),forward=$('.forward')
const toggles=all('.step button'),answers=all('.answer'),status=$('.status strong')
const examples=all('.example'),pause=$('#pause')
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
const summary=$('.listen'),grain=$('.grainient')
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
// Reserve one reading stop inside the intro. The remaining chapters keep
// their original spacing and the sector/FAQ positions come from the DOM.
const filmSpan=1.4,filmStop=3.95
const stops=[3.98,5.14,6.30,7.46].map(x=>x+filmSpan)
intro.style.setProperty('--film-span',Math.round(filmSpan*100)+'svh')
const film=$('#filme'),player=film.querySelector('video'),watch=film.querySelector('button')
const filmSkip=$('.film-skip')
player.hidden=true
watch.hidden=false
watch.onclick=()=>{
 watch.hidden=true
 player.hidden=false
 player.focus({preventScroll:true})
 player.play().catch(()=>{}) // Native controls remain available if playback is blocked.
}
filmSkip.onclick=event=>{
 if(!run)return
 event.preventDefault()
 go(filmStop*H)
 jump.focus=watch.hidden?player:watch
}
function pauseFilm(){
 if(!player.paused&&!document.fullscreenElement&&!player.webkitDisplayingFullscreen&&!document.pictureInPictureElement)player.pause()
}
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)pauseFilm()
 }).observe(film)
}
let W,H,run,moving,optIn=false,cache=[],slotsAt=[],bottom,scrollMax,displayY=scrollY,frame=0,locked=false
let elapsed=0,previous=performance.now(),jump=null,manual=false,active=0
const bottlenecks=[
 ['#visita','Imobiliária','Visita a confirmar'],
 ['#agenda','Clínica','Consulta a remarcar'],
 ['#sol','Energia solar','Proposta pendente'],
 ['#pessoa','Comercial','Lead sem retorno'],
 ['#duplicidade','Cadastro','Dados duplicados'],
 ['#cobranca','Financeiro','Fatura em atraso'],
 ['#retorno','Atendimento','Mensagem sem resposta'],
 ['#caminhao','Logística','Entrega sem rastreio'],
 ['#assinatura','Contratos','Falta assinatura'],
 ['#aprovacao','Compras','Pedido sem aval'],
 ['#estoque','Estoque','Saldo divergente'],
 ['#time','Recursos humanos','Admissão incompleta'],
 ['#suporte','Suporte','Chamado sem equipe'],
 ['#relogio','Projetos','Prazo vencido'],
 ['#fiscal','Fiscal','Nota fiscal rejeitada'],
 ['#regra','Operações','Tarefa sem responsável']
]
// The animated layer stays decorative. Screen readers get a stable summary
// of the examples without live announcements on every turn.
const cardSummary=document.createElement('p')
cardSummary.className='examples-text'
cardSummary.textContent='Exemplos de tarefas e gargalos. '+bottlenecks.map(([,area,task])=>area+', '+task.toLowerCase()+'.').join(' ')
offer.after(cardSummary)
const turnMs=6200,cardMs=turnMs/2
const glyph=note.querySelector('use'),area=note.querySelector('small'),problem=note.querySelector('strong')
const badge=note.querySelector('.glass-icon'),caption=note.querySelector('div')
let balloon
function circulate(time){
 const index=Math.floor(time/cardMs)%bottlenecks.length
 const local=moving?time%cardMs:1000
 if(note.dataset.example!==String(index)){
  const [icon,label,task]=bottlenecks[index]
  glyph.setAttribute('href',icon)
  area.textContent=label
  problem.textContent=task
  note.dataset.example=index
  balloon=null
 }
 const reading=local>=960&&local<=cardMs-360
 if(reading&&balloon?.reading)return
 // Measure only when the label or viewport changes. Leave room for the spring
 // and for the longer examples on the side facing the headline.
 const [cx,,size]=slotsAt[0],mobile=W<=800
 const side=index%2?-1:1,vertical=[-1,1,1,-1][index%4]
 if(!balloon){
  const half=note.offsetWidth/2
  const room=mobile?W/2:side>0?W-cx:size*.54
  const reach=room-half-(mobile?26:38)
  const topLimit=mobile ? Math.max(0,size/2-52) : size*.345
  balloon={
   iconShift:half-badge.offsetLeft-badge.offsetWidth/2,
   x:side*Math.max(0,Math.min(size*(mobile ? .16 : .31),reach)),
   y:vertical<0 ? -Math.min(topLimit,size*.345) : size*(mobile ? .385 : .345)
  }
 }
 balloon.reading=reading
 // The icon surfaces first. The glass expands around it as the card
 // banks outwards, overshoots its resting point and settles for reading.
 const rise=smooth(local,0,350)
 const unfold=smooth(local,190,565)
 const textIn=smooth(local,440,625)
 const travel=1.055*smooth(local,50,675)-.055*smooth(local,675,960)
 const arc=Math.sin(Math.PI*smooth(local,35,700))
 const exit=smooth(local,cardMs-360,cardMs)
 const bend=vertical<0 ? -size*.045 : mobile ? size*.055 : Math.abs(balloon.x)*.32
 const x=balloon.x*(travel+.08*exit)+side*bend*arc
 const y=balloon.y*travel+size*(.035*(1-rise)-.08*arc-.045*exit)
 const tilt=side*(-10*arc+2*(smooth(local,460,680)-smooth(local,680,945))+4*exit)
 const scale=.16+.74*rise+.16*unfold-.06*smooth(local,565,860)-.09*exit
 note.style.opacity=smooth(local,0,155)*(1-exit)
 note.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,0) rotate('+tilt+'deg) scale('+scale+')'
 note.style.setProperty('--fold',1-unfold)
 badge.style.transform='translateX('+balloon.iconShift*(1-unfold)+'px)'
 caption.style.opacity=textIn
 caption.style.transform='translateY('+6*(1-textIn)+'px)'
}

// Setores. A posição da roda controla a troca inteira. Só o pulso que
// percorre a conversa pode terminar quando o visitante para de rolar.
const gallery=$('#galeria'),industry=$('.industries'),showcase=$('.showcase'),contact=$('#contato')
const faq=$('#faq'),pageFAQ=$('.faq-page'),art=$('.faq-art'),seat=$('.question-seat')
const answerLines=all('.answer-lines path')
const questions=all('.questions details')
let faqTop,questionCenter
const sectorMenu=$('.sector-menu')
const tabs=all('.selections button'),rail=$('.selections')
const orbit=$('.orbit'),sectorOrb=$('.sector-orb'),sunbeams=$('.sunbeams')
const outcomeIcons=['pessoa','agenda','fiscal']
function showReply(panel,index,step){
 const label=flows[index][step]
 if(panel.response.textContent===label)return
 panel.response.textContent=label
 panel.icon.setAttribute('href','#'+['inbox','buscar',outcomeIcons[index]][step])
}
const sectorStops=[1.04,2.37,3.70]
const panels=examples.map(el=>{
 const chat=el.querySelector('.chat')
 const reply=el.querySelector('.reply')
 return {el,chat,message:chat.textContent,reply,response:reply.querySelector('span'),icon:reply.querySelector('use'),
  caption:el.querySelector('.caption'),request:el.querySelector('.request'),sample:el.querySelector('.sample')}
})
let galleryTop,menuTop,sectorTop,sectorCenter,sectorIndex=-1,sectorSince=0,sectorFrame,priorSector=-1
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
  sunbeams.removeAttribute('style')
  showcase.inert=false
  panels.forEach(({el,caption,chat,request,reply,sample},i)=>{
   el.inert=false
   for(const item of [caption,request,reply,sample])item.removeAttribute('style')
   chat.textContent=panels[i].message
   showReply(panels[i],i,2)
  })
  sectorIndex=-1
  return
 }
 const index=Math.round(turn)
 const change=sectorIndex!==index
 if(change){
  priorSector=sectorIndex
  sectorIndex=index
  sectorSince=locked?elapsed-2800:elapsed
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===index))
  panels.forEach(({el},i)=>el.inert=i!==index)
 }
 if(t<.52||ask>.7)sectorSince=elapsed
 const reveal=smooth(t,0,.23)*(1-smooth(ask,.04,.4))
 // The Orb shares the page clock, even after the messages have settled.
 if(arrival>.45&&ask<.53){
  window.maatupSectorOrb?.(elapsed,turn)
  if(!sectorOrb.classList.contains('ready'))orbit.style.setProperty('--spin',elapsed*.055+'deg')
 }
 const at=Math.min(4.96,Math.max(0,t))
 if(at===sectorFrame&&(arrival<=0||ask>=1||elapsed-sectorSince>=2600&&cache[9]))return
 cache[9]=elapsed-sectorSince>=2600
 if(at!==sectorFrame){
  sectorFrame=at
  const inert=arrival<.72||ask>.18
  if(showcase.inert!==inert)showcase.inert=inert
  showcase.style.visibility=arrival<=0||ask>=1?'hidden':'visible'
  showcase.style.setProperty('--reveal',reveal)
  showcase.style.setProperty('--cards-in',locked?1:smooth(arrival,.31,.86))
  orbit.style.opacity=smooth(arrival,.45,.96)*(1-smooth(ask,.1,.53))
  rail.style.setProperty('--rail',turn*100+'%')
  const spin=Math.sin(turn*Math.PI)
  rail.style.setProperty('--stretch',1+.32*spin*spin)
  const sun=smooth(turn,1.5,2)
  sunbeams.style.opacity=sun
  sunbeams.style.transform='scale('+(.74+.26*sun)+')'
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
 const step=age<530?0:age<1970?1:2
 showReply(panel,index,step)
 const sent=smooth(age,60,410),received=smooth(age,230,565)
 panel.request.style.scale=.94+.06*sent
 panel.reply.style.opacity=received
 panel.reply.style.scale=.9+.1*received
 const hit=smooth(age,1840,2020)*(1-smooth(age,2020,2440))
 panel.reply.style.setProperty('--confirm',1+.15*hit)
}

// Keep native details and independent answers. Arrows move focus, Enter
// and Space keep the browser's disclosure behaviour.
const summaries=questions.map(item=>item.querySelector('summary'))
summaries.forEach((summary,i)=>summary.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
 const target={ArrowDown:Math.min(summaries.length-1,i+1),ArrowUp:Math.max(0,i-1),Home:0,End:summaries.length-1}[e.key]
 if(target===undefined)return
 e.preventDefault()
 summaries[target].focus()
}))

const faqTitle=$('.faq-title')
function questionMotion({ask}){
 // The entrances follow the same scroll coordinate as the sculpture.
 // Never leave a row hidden if scrolling stops or animation is paused.
 const arrival=run&&!locked?ask:1
 if(cache[5]===arrival)return
 cache[5]=arrival
 const ready=W>800?.68+.32*smooth(arrival,.76,1):1
 faqTitle.style.opacity=ready
 faqTitle.style.transform='translateX('+(-18*(1-ready))+'px)'
 $('.questions').style.setProperty('--arrival',smooth(arrival,.32,.95))
 answerLines.forEach((line,i)=>line.style.strokeDashoffset=1-smooth(arrival,.32+i*.1,.99))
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
 const positions=[0,middle,run?filmStop*H:top(film),...steps,top(gallery),top(sectorMenu),...scenes,faqTop,bottom,scrollMax]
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
 for(const el of all('.slot canvas:not(.knot,.orb),.sample canvas,.question-seat canvas'))el.remove()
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
 // Recompute after collapsing inactive answers; never use the all-open height.
 cache=[]
 updateSteps(run?(wasRunning?active:0):2,run&&stageStart!==null)
 if(!run){
  // In normal flow every description keeps its own illustration.
  still(slots[2],8)
  panels.forEach((p,i)=>still(p.sample,4+i))
  still(seat,7)
 }
 balloon=null
 slotsAt=slots.map(center)
 slotsAt[0][1]-=pin.getBoundingClientRect().top
 slotsAt[1][1]-=stage.getBoundingClientRect().top
 slotsAt[2][1]+=scrollY
 // The model stays on one optical axis. Measure its seat relative to the
 // pinned scene, even when loading from a hash or going backwards.
 // A galeria rola normalmente. A entrada dos exemplos começa uma tela
 // antes da seção para que o desenho acompanhe a subida do painel.
 galleryTop=gallery.getBoundingClientRect().top+scrollY
 menuTop=sectorMenu.getBoundingClientRect().top+scrollY
 sectorTop=industry.getBoundingClientRect().top+scrollY-(run?H:0)
 faqTop=faq.getBoundingClientRect().top+scrollY
 questionCenter=center(seat)
 questionCenter[1]-=W>800?art.getBoundingClientRect().top:faqTop-scrollY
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
 thread.hidden=!run
 render()
}
// The background is one continuous layer. Fade the film into the process
// without covering either scene with the old dotted wipe.
function aperture(p,arrival){
 const opacity=run?p*(1-arrival):1
 if(cache[8]!==opacity){stage.style.opacity=opacity;cache[8]=opacity}
 if(cache[0]===p)return
 cache[0]=p
 intro.style.visibility=p===1?'hidden':''
 pin.style.opacity=1-p
}
// Adapt the liquid transfer in Gooey Nav to a low, continuous ink stroke.
// Both ends travel on the scroll timeline. The centre thins as they separate.
const stepInk=$('.step-ink'),inkLine=stepInk.querySelector('path'),chapterCount=$('.chapter-count b')
function drawStepInk(value){
 const spread=Math.sin(value*Math.PI)**2
 const center=50+100*value
 const reach=45+Math.min(26*spread,100*value,100*(3-value))
 const left=center-reach,right=center+reach
 const waist=1.8*spread
 stepInk.style.setProperty('--at',value*100+'%')
 inkLine.setAttribute('d',`M${left} 4 Q${center} ${4+waist*2} ${right} 4
  a2 2 0 0 1 0 4 Q${center} ${8-waist*2} ${left} 8 a2 2 0 0 1 0-4Z`)
}

// Draw the chosen connection from the K to the recipient and leave it visible.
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
  stageStart=elapsed-(locked?1400:560)
  cache[7]=null
  if(locked&&run)drawRoutes(1400)
  else wake()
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
 else if(changed||stageStart===null)stageStart=elapsed-(locked?1400:0)
 if(cache[1]!==value){
  cache[1]=value
  drawStepInk(value)
 }
 if(cache[10]!==active){
  cache[10]=active
  chapterCount.textContent=String(active+1).padStart(2,'0')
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
  })
 }
 if(!visible)return
 const age=locked?1400:Math.min(1400,elapsed-stageStart)
 if(cache[7]===age&&!changed)return
 drawRoutes(age)
}
function drawRoutes(age){
 cache[7]=age
 pulses.forEach((el,i)=>{
  const t=i===0?smooth(age,0,540):smooth(age,560,1180)
  const routed=i===0||i===selectedPath+1||selectedPath<0&&active===1
  el.style.strokeDashoffset=1-t
  el.style.opacity=routed?1:0
  if(i>0)branches[i-1].style.setProperty('--received',routed?smooth(age,970,1180)-smooth(age,1180,1400):0)
 })
 relay.style.setProperty('--energy',smooth(age,230,540)-smooth(age,550,1100))
 relay.style.setProperty('--sent',1-smooth(age,0,520))
}
// Resume the same turn when scrolling back to the opening.
let heldAt=null,skipped=0
function opening(time,d){
 if(time<skipped||time<heldAt){heldAt=null;skipped=0}
 if(d>.55)heldAt??=time
 else if(heldAt!==null){
  skipped+=time-heldAt
  heldAt=null
 }
 const clock=Math.max(0,(heldAt??time)-skipped)
 return clock
}
function render(y=scrollY){
 readY=scrollY
 const d=run?y/H:0
 const breathe=moving?Math.sin(elapsed*Math.PI/2700):0
 const beat=moving?ease((elapsed%7200)/7200):1
 const out=smooth(d,.06,.58),enter=smooth(d,.34,.83)
 const chapter=d-filmSpan
 const open=smooth(chapter,3.14,3.8)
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
 if(cache[2]!==Math.min(d,3.85+filmSpan)){
  cache[2]=Math.min(d,3.85+filmSpan)
  if(offer.inert!==(run&&d>.34))offer.inert=run&&d>.34
  explore.inert=offer.inert
  explore.style.opacity=1-out
  sculpture.style.opacity=grain.style.opacity=1-out
  offer.style.opacity=1-out
  offer.style.transform='translateY('+(-out*H*.57)+'px)'
  const reveal=run?smooth(d,2.99,3.46):1
  film.style.opacity=reveal
  film.style.transform=run&&!locked?'translateY('+((1-reveal)*26)+'px)':''
  film.style.setProperty('--poster-in',run&&!locked?smooth(d,3.12,3.5):1)
  film.inert=run&&(reveal<.85||open>.04)
  filmSkip.inert=run&&d>3.32
  if(film.inert)pauseFilm()
  manifest.inert=run&&(d<.7||d>3.12)
  manifest.style.opacity=run?enter*(1-smooth(d,2.80,3.17)):1
  manifest.style.transform=run?'translateY('+(H*(.52*(1-enter)-.45*smooth(d,2.80,3.17)))+'px)':''
  const promptIn=run?smooth(d,.63,.92):1
  promptText.style.opacity=promptIn
  promptText.style.transform='translateY('+((1-promptIn)*16)+'px)'
  const cardsIn=run?smooth(d,.7,1.18):1
  summary.style.setProperty('--flow',run?smooth(d,.87,1.87):1)
  summary.style.setProperty('--appear',cardsIn)
  words.forEach((el,i)=>{
   const light=run&&!locked?smooth(d,.41+i*.39/(words.length-1),.8+i*.39/(words.length-1)):1
   el.style.setProperty('--lit',100*light+'%')
   el.style.transform='translateY('+((1-light)*.38)+'em) scaleY('+(1+.1*(1-light))+')'
  })
 }
 const clock=opening(elapsed,run?d:y/H)
 if(out<1&&y<H&&(cache[3]!==clock||!moving)){
  cache[3]=clock
  circulate(clock)
  if(moving)grain.style.transform='translate3d('+4*Math.sin(clock/5800)+'%,'+3*Math.sin(clock/7700)+'%,0)'
  else grain.style.removeProperty('transform')
 }
 if(!locked){
  const crossing=moving?smooth(y,galleryTop-H,menuTop):.5
  if(cache[11]!==crossing){
   cache[11]=crossing
   gallery.style.setProperty('--crossing',8-16*crossing+'%')
  }
 }
 window.maatupGallery?.(elapsed)
 window.maatupVisuals?.(elapsed,clock,turnMs,out<1&&y<H,bottom<y+H)
 aperture(open,story.arrival)
 const phase=4+story.turn+story.ask+story.close
 updateSteps(value,run&&chapter>=3.48&&story.arrival<.6)
 const disableStage=run&&(open<.48||story.arrival>.48)
 if(stage.inert!==disableStage)stage.inert=disableStage
 if(run){
  const opacity=smooth(story.arrival,.52,.98)
  thread.style.opacity=opacity
  if(!opacity){
   if(compact&&hosted&&chapter>6.8)warm(4,'low')
   return
  }
  let pose=sectorCenter.slice()
  const morph=story.arrival+story.turn+story.ask+story.close
  const {arrival,ask,close}=story
  pose[1]+=Math.max(0,sectorTop+H-scrollY)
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
  const bank=.11*accent
  const target=slotsAt[2].slice()
  target[1]-=y
  if(y>=faqTop&&W<=800){
   // Keep the model clear of the answers on compact screens.
   const away=smooth(y,faqTop,faqTop+H*.24)
   const back=smooth(y,bottom-H*.44,bottom-H*.12)
   const edge=[W*.024,H*(.086+.31*smooth(y,faqTop+H*.24,faqTop+H*.61)),W*.037]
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
  const size=pose[2]
  thread.style.transform='translate3d('+(pose[0]-size/2)+'px,'+(pose[1]-size/2+3*breathe)+'px,0) scale('+(size/420)+')'
  const rotation=(.08-.047*Math.sin(Math.PI*morph/5))*breathe+bank
  if(story.turn>1.5&&story.ask<.4){
   sunbeams.style.rotate=-rotation+'rad'
   sunbeams.style.translate='0 '+3*breathe+'px'
  }
  if(!baked(phase,rotation)){
   const camera=bundleCamera(phase)
   const float=.06*breathe*story.arrival
   draw(phase,camera.yaw+2*float,camera.tilt+float,camera.rotation+rotation,beat)
  }
 }
}
// Normal flow uses the link's native fragment. In pinned mode select the matching pose.
all('.sector-links a').forEach((link,i)=>{
 link.onclick=event=>{
  if(!run||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  go(sectorTop+sectorStops[i]*H)
  jump.focus=tabs[i]
 }
})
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
  stageStart=elapsed-(locked?1400:0)
  cache[7]=null
  choosePath(i>=2?i-2:-1)
  status.textContent=messages[i]
  if(locked)drawRoutes(1400)
 }
 go(stops[i]*H)
}
back.onclick=()=>{
 selectStep(active-1)
 if(active===1&&back.matches(':focus-visible'))jump.focus=toggles[0]
}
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
 const duration=locked?1:clamp(Math.abs(delta)/(H*4))*450+350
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
  if(!locked||jump||frame!==displayY)render(displayY)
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
 if(locked)for(const animation of offer.getAnimations({subtree:true}))if(animation.animationName)animation.finish()
 if(locked||!moving)for(const brand of all('.brand'))brand.classList.remove('assinar','acender')
 if(moving&&!locked){previous=performance.now();wake()}
 pause.setAttribute('aria-pressed',locked||!moving)
 pause.setAttribute('aria-label',!moving?'Ativar animações':locked?'Retomar animações':'Pausar animações')
}
pause.onclick=()=>{
 if(reduced.matches){
  optIn=!optIn
  heldAt=null;skipped=0
  elapsed=0
  stop()
  measure(true)
  return
 }
 locked=!locked
 syncPause()
 cache[2]=sectorFrame=undefined
 render()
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
if(typeof setupGallery==='function'){
 gallery.hidden=false
 setupGallery()
}
measure()
addEventListener('load',()=>render(),{once:true})
// The first font swap can move a deep link by several lines in normal flow.
// Re-anchor only on initial load, before the visitor starts interacting.
const initialHash=location.hash
function alignScene(target){
 if(!run)return
 const index=examples.indexOf(target)
 if(index<0&&target!==film)return
 scrollTo(0,(target===film?filmStop*H:sectorTop+sectorStops[index]*H))
 displayY=wheelY=scrollY
 render()
}
addEventListener('hashchange',()=>alignScene(document.getElementById(location.hash.slice(1))))
document.fonts.ready.then(()=>{
 const target=initialHash&&initialHash===location.hash&&!touchScroll&&!wheelActive&&!jump
  ?document.getElementById(initialHash.slice(1)):null
 measure(!target)
 alignScene(target)
 if(target&&['galeria','explorar-setores','faq','setores','contato','processo'].includes(target.id)){
  target.scrollIntoView({block:'start'})
  render()
 }
})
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
 if(!moving&&bottom<scrollY+H)window.maatupVisuals?.(0,0,turnMs,false,true)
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
 heldAt=null;skipped=0
 elapsed=0
 stop()
 measure(true)
})
document.addEventListener('visibilitychange',()=>{
 previous=performance.now()
 wake()
})
