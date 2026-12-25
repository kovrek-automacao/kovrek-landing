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
 const nextDraw=makeBundle(next,true,software)
 surface.replaceWith(next)
 surface=next
 draw=nextDraw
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
examples.forEach(el=>el.dataset.message=el.querySelector('.chat').textContent)

// MOTION • Percurso e Saída. O tempo determina o pulso. A rolagem determina a pose.
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=t=>t*t*t*(10+t*(-15+6*t))
const ramp=(x,a,b)=>ease(clamp((x-a)/(b-a)))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t))
const stops=[3.98,5.14,6.30,7.46]
let W,H,run,moving,optIn=false,points=[],cache=[],slotsAt=[],sections=[],bottom,beam,frame=0,locked=false
let elapsed=0,previous=performance.now(),jump=null,manual=false,active=0
function center(el){
 const box=el.getBoundingClientRect()
 return [box.x+box.width/2,box.y+box.height/2,box.width]
}
function measure(){
 // Short screens keep the opening, but use normal document flow for the story.
 moving=!reduced.matches||optIn
 run=moving&&innerHeight>=600&&!(innerHeight<645&&innerWidth<350)
 root.classList.toggle('motion',moving)
 syncPause()
 root.classList.toggle('run',run)
 root.classList.toggle('static',!run)
 W=root.clientWidth;H=run?pin.clientHeight:innerHeight
 dots.width=W;dots.height=H
 points=[]
 const pitch=Math.max(12,Math.round(W/73))
 for(let x=-pitch;x<W+pitch;x+=pitch)for(let y=0;y<H+pitch;y+=pitch){
  const noise=Math.sin(x*73.1+y*93.6)*7301
  points.push([x,y,Math.hypot(x-W/2,y-H/2),noise-Math.floor(noise),pitch])
 }
 // Recompute after collapsing inactive answers; never use the all-open height.
 cache=[]
 dial(run?0:2,0)
 slotsAt=slots.map(center)
 slotsAt[0][1]-=pin.getBoundingClientRect().top
 slotsAt[1][1]-=stage.getBoundingClientRect().top
 slotsAt[2][1]+=scrollY
 const [x,y,size]=slotsAt[0]
 if(run){
  if(cards[0].parentElement!==notes)notes.append(...cards)
  Object.assign(notes.style,{width:size+'px',height:size+'px',left:(x-size/2)+'px',top:(y-size/2)+'px'})
 }else if(cards[0].parentElement===notes)$('.sculpture').append(...cards)
 bottom=bridge.offsetTop
 sections=examples.map(el=>[el.offsetTop,el.offsetHeight])
 cache=[]
 for(const el of all('.slot canvas'))el.remove()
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
 const radius=(Math.hypot(W,H)/2+band)*p
 const cut=radius-.51*band
 pin.style.maskImage='radial-gradient(circle,transparent '+cut+'px,black '+(cut+band*.25)+'px)'
 pen.clearRect(0,0,W,H)
 for(const [x,y,d,n,pitch] of points){
  const age=(radius-d)/band+(n-.5)*.35
  if(age<=0||age>=1)continue
  const r=pitch*(.37+n*.62)*smooth(age,0,.28)
  const core=r*smooth(age,.3,.92)
  pen.globalAlpha=1-smooth(age,.73,1)
  pen.fillStyle=n<.17?'#ff9251':'#fff9ed'
  pen.beginPath()
  pen.roundRect(x-r/2,y-r/2,r,r,r*.19)
  if(core)pen.roundRect(x-core/2,y-core/2,core,core,core*.12)
  pen.fill('evenodd')
 }
}
// MOTION • Percurso. O quarto de volta determina conjuntamente a resposta e a malha.
function dial(value,beat){
 active=Math.round(value)
 if(cache[1]!==value){
  cache[1]=value
  ring.style.transform='rotate('+value*90+'deg)'
  stage.style.setProperty('--drift',value*12+'px')
  toggles.forEach((el,i)=>{
   const open=!run||i===active
   const part=run?1-clamp(Math.abs(value-i)):1
   answers[i].firstElementChild.style.opacity=smooth(part,.75,1)
   el.setAttribute('aria-expanded',open)
   answers[i].setAttribute('aria-hidden',!open)
   answers[i].style.gridTemplateRows=part+'fr'
   const angle=(value-i)*Math.PI/2
   labels[i].style.left=50+49*Math.sin(angle)+'%'
   labels[i].style.top=50-49*Math.cos(angle)+'%'
   labels[i].classList.toggle('active',i===active)
  })
 }
 const text=changes[active][Number(beat>.48)]
 if(status.textContent!==text)status.textContent=text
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
function render(){
 const d=run?scrollY/H:0
 const start=moving?ramp(elapsed,0,1640):1
 const breathe=moving?Math.sin(elapsed*Math.PI/2700):0
 const beat=moving?ease((elapsed%7200)/7200):1
 const out=smooth(d,.02,.56),enter=ramp(d,.45,.91)
 const bloom=ramp(d,2.94,3.48),open=smooth(d,3.05,3.85)
 const value=run?stops.slice(0,3).reduce((v,s)=>v+ramp(d,s+.14,s+1.02),0):2
 const end=ramp(d,7.91,8.91)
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
  cards.forEach((el,i)=>{
   const depth=[-52,96,71][i]
   const drift=moving?Math.sin(elapsed*Math.PI/2400+i*2.1):0
   const float=drift*(i===1?10:7)
   el.style.transform='translate3d('+(out*depth+drift*4)+'px,'+(-out*Math.abs(depth)+float)+'px,0)'
   el.style.opacity=1-out
   el.style.filter='blur('+out*5+'px)'
  })
 }
 aperture(open)
 dial(value,run?beat:1)
 if(moving&&(run||scrollY<intro.offsetHeight)){
  const {loose,turn,sway}=opening(elapsed,d)
  if(compact&&d>.75&&!sheets[2])loadFrames()
  const approach=ramp(d,0,.84)
  const middle=[W*.5,H*.205,Math.min(W*.38,H*.27)]
  let pose=blend(slotsAt[0],middle,approach)
  pose[1]+=Math.min(55,H*.06)*(1-start)-Math.sin(Math.PI*approach)*H*.12
  pose[2]*=(.84+.16*start+.26*Math.sin(Math.PI*loose))*(1+Math.sin(approach*Math.PI)*.48)
  pose=blend(pose,[W*.5,H*.5,Math.min(W,H)*1.19],bloom)
  // Track the real, animated accordion layout. Follow the dial even when it moves.
  if(d>=3.38)pose=blend(pose,center(slots[1]),ramp(d,3.38,3.85))
  const passing=Math.sin(Math.PI*end)
  const settle=ramp(scrollY,bottom-H*.74,bottom-H*.17)
  const close=ramp(scrollY,bottom-H*.16,document.documentElement.scrollHeight-H)
  const target=slotsAt[2].slice()
  target[1]-=scrollY
  if(end>0){
   const model=examples[0].querySelector('.sample').getBoundingClientRect()
   const trail=[model.x+model.width*.5,model.y+model.height*.5,Math.min(model.width,model.height)*.88]
   if(W<=1040&&d>8.6){
    for(const example of examples.slice(1)){
     const next=example.querySelector('.sample').getBoundingClientRect()
     const pass=1-ramp(next.y,H*.28,H*.78)
     trail[0]=mix(trail[0],next.x+next.width/2,pass)+Math.sin(Math.PI*pass)*W*.45
     trail[1]=mix(trail[1],next.y+next.height/2,pass)
     trail[2]=mix(trail[2],Math.min(next.width,next.height)*.86,pass)*(1-.78*Math.sin(Math.PI*pass))
    }
   }
   pose=blend(pose,trail,end)
   pose[0]+=passing*(W<=800 ? .40 : .23)*W
   pose[2]*=1-.76*passing
   pose=blend(pose,[W/2,bottom+bridge.offsetHeight*.45-scrollY,Math.min(W*.62,H*.5)],settle)
   pose[0]+=Math.sin(Math.PI*settle)*(W<=800 ? .42 : -.20)*W
   pose[2]*=1-.8*Math.sin(Math.PI*settle)
   pose=blend(pose,target,close)
  }
  const phase=loose+(run?value:0)+end+close
  const size=pose[2]
  thread.style.zIndex='4'
  thread.style.opacity=1-.72*Math.sin(Math.PI*end)**2
  thread.style.transform='translate3d('+(pose[0]-size/2)+'px,'+(pose[1]-size/2+3*breathe)+'px,0)'
  thread.style.width=thread.style.height=size+'px'
  thread.style.setProperty('--shadow',1-enter)
  const rotation=(1-start)*-.48+sway+approach*1.6*(1-open)+.08*breathe
  const camera=Math.max(turn,Math.sin(Math.PI*approach))
  if(!baked(phase,camera,rotation)){
   const yaw=.13*breathe+.61*camera+.34*Math.sin(((run?value:0)+loose)*Math.PI)
   draw(phase,yaw,.18*(1-ramp(value,1,2))+.06*breathe,rotation,beat)
  }
 }
 // MOTION • Pulso. Sem envio e sem dados de clientes.
 examples.forEach((el,i)=>{
  const [top,height]=sections[i]
  const amount=scrollY+innerHeight-top
  if(run?(amount< -70||amount>innerHeight+height+70):cache[4])return
  const shown=run?ramp(amount,0,Math.min(innerHeight*.38,270)):1
  const shift=run ? .5-smooth(amount,0,height+innerHeight) : 0
  const cycle=run?(elapsed+7200-95*i)%7200:7100
  const message=el.dataset.message
  const chat=el.querySelector('.chat'),reply=el.querySelector('.reply')
  const part=message.slice(0,Math.max(1,Math.round(message.length*smooth(cycle,0,2200))))
  if(chat.textContent!==part)chat.textContent=part
  const state=flows[i][cycle<2600?0:cycle<4650?1:2]
  if(reply.textContent!==state)reply.textContent=state
  el.style.top=42*(1-shown)+'px'
  chat.style.transform='translateY('+(shift*36+(run?4*breathe:0))+'px)'
  reply.style.transform='translateY('+(-shift*36-(run?5*breathe:0))+'px)'
  el.style.setProperty('--run',ramp(cycle,1800,5400)*100+'%')
 })
 cache[4]=true
}
function go(position){
 if(!run)return
 jump={y:scrollY,delta:position-scrollY,at:performance.now()}
}
function stop(){jump=null}
function tick(now){
 if(!manual)budget(now-previous)
 if(moving&&!locked&&!document.hidden)elapsed+=clamp((now-previous)/100)*100
 previous=now
 if(jump){
  const t=ramp(now,jump.at,jump.at+820)
  scrollTo(0,jump.y+jump.delta*t)
  if(t===1){
   // The destination was inert during the wipe. Render the final pose before focus.
   const destination=jump.focus
   jump=null
   render()
   destination?.focus({preventScroll:true})
  }
 }
 if(!manual&&moving&&(!locked||jump||frame!==scrollY))render()
 frame=scrollY
 requestAnimationFrame(tick)
}
toggles.forEach((el,i)=>el.onclick=()=>{
 if(run){go(stops[i]*H);return}
 const next=el.getAttribute('aria-expanded')!=='true'
 el.setAttribute('aria-expanded',next)
 answers[i].setAttribute('aria-hidden',!next)
 answers[i].style.gridTemplateRows=next?'1fr':'0fr'
})
all('a[href="#processo"]').forEach(el=>el.onclick=e=>{
 if(run){e.preventDefault();go(stops[0]*H);jump.focus=toggles[0]}
})
for(const event of ['wheel','touchstart','keydown'])addEventListener(event,stop,{passive:true})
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
  measure()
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
if(software){
 const replacement=document.createElement('canvas')
 replacement.width=replacement.height=innerWidth<=800?320:432
 surface.replaceWith(replacement)
 surface=replacement
 draw=makeBundle(surface,true,true)
 compact=true
}
measure()
addEventListener('resize',measure)
reduced.addEventListener('change',()=>{
 optIn=false
 locked=false
 elapsed=0
 stop()
 measure()
})
document.addEventListener('visibilitychange',()=>{previous=performance.now()})
requestAnimationFrame(tick)
