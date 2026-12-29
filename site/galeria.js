// Flex Carousel adaptado à página estática. O navegador desenha apenas
// as telas próximas e usa o mesmo relógio do nó, do fluxo e dos setores.
function setupGallery(){
 const slides=[
  ['imoveis.png','Visitas a imóveis','Acompanhe o interesse em cada imóvel, das primeiras perguntas às visitas agendadas.'],
  ['clinica.png','Agenda da clínica','Compare a procura por dia e confira os próximos horários da equipe.'],
  ['solar.png','Geração de energia','Compare a produção com a previsão e localize os inversores que precisam de manutenção.'],
  ['fluxo.png','Triagem de pedidos','Veja como uma validação pode atualizar um cadastro ou avisar a equipe sobre uma pendência.'],
  ['agentes.png','Monitoramento de fluxos','Identifique qual agente recebeu a tarefa e em que etapa uma validação ficou pendente.'],
  ['operacao.png','Operação por turno','Compare a produção de cada turno e veja quando a operação ficou parada.'],
  ['atendimento.png','Central de atendimento','Consulte as conversas, o histórico e os arquivos de cada solicitação em um só lugar.'],
  ['trafego.png','Tráfego e campanhas','Reúna visitas, e-mails e ligações para comparar os canais de entrada dos pedidos.'],
  ['financas.png','Fluxo de caixa','Confira as previsões de caixa e os investimentos que ainda aguardam aprovação.'],
  ['projetos.png','Gestão de projetos','Veja quais tarefas estão em andamento e o que falta para concluir cada projeto.']
 ]
 const find=selector=>gallery.querySelector(selector)
 const track=find('.gallery-track'),copy=find('.gallery-copy'),count=find('.gallery-count')
 const play=find('.gallery-play'),dialog=find('dialog'),photo=find('.gallery-photo')
 const zoom=find('.gallery-zoom'),open=find('.gallery-open')
 const total=slides.length,wrap=n=>(n%total+total)%total
 // Todas as legendas ocupam a mesma célula para manter as âncoras
 // das seções seguintes estáveis, inclusive quando o texto quebra.
 const captions=slides.map(([,title,description],i)=>{
  const box=document.createElement('div')
  const heading=document.createElement('h3'),body=document.createElement('p')
  heading.textContent=title
  body.textContent=description
  box.append(heading,body)
  box.setAttribute('aria-hidden',true)
  box.setAttribute('role','group')
  box.setAttribute('aria-label',(i+1)+' de '+total)
  copy.append(box)
  return box
 })
 const cards=new Map()
 let position=0,current=-1,slideTo=null,drag=null
 let visible=false,nearby=false,hover=false,stopped=false,previous=null,phase=0
 const blocked=()=>!moving||locked
 function updateControl(){
  play.disabled=blocked()
  const off=stopped||blocked()
  play.classList.toggle('stopped',off)
  play.setAttribute('aria-label',blocked()?'Carrossel pausado pela página':stopped?'Reproduzir carrossel':'Pausar carrossel')
  copy.setAttribute('aria-live',off?'polite':'off')
 }
 function pauseGallery(stop=true){
  stopped=stop
  previous=null
  updateControl()
 }
 play.onclick=()=>{
  if(!slideTo){phase=0;place(Math.round(position))}
  pauseGallery(!stopped)
 }
 new MutationObserver(()=>{
  updateControl()
  if(blocked()){slideTo=null;phase=0;place(Math.round(position))}
 }).observe(root,{attributeFilter:['class']})

 function displayCanvas(image){
  const canvas=document.createElement('canvas')
  canvas.width=image.naturalWidth
  canvas.height=image.naturalHeight
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  return canvas
 }

 // Uma segunda superfície, em resolução menor, refrata as duas bordas.
 // As colunas só são calculadas no carregamento. Durante o movimento,
 // transform e opacity misturam os dois planos sem redesenhar a textura.
 function lens(source){
  const plane=document.createElement('canvas')
  plane.width=540
  plane.height=Math.round(540*source.height/source.width)
  const ctx=plane.getContext('2d')
  for(let x=0;x<plane.width;x++){
   const u=x/plane.width,side=2*u-1,edge=side**4
   const warp=side*edge*(1-Math.abs(side))*.85
   const bend=edge*plane.height*.17
   ctx.drawImage(source,(u+warp)*source.width,0,source.width/plane.width+1,source.height,x,-bend,1,plane.height+2*bend)
  }
  return plane
 }
 function cardFor(index){
  if(cards.has(index))return cards.get(index)
  const card=document.createElement('div'),frame=document.createElement('div'),glass=document.createElement('div')
  card.className='gallery-card'
  card.dataset.index=index
  glass.className='gallery-lens'
  card.append(frame)
  const [file]=slides[index]
  const item={card,glass}
  cards.set(index,item)
  track.append(card)
  const image=new Image()
  image.decoding='async'
  image.onload=()=>{
   if(!card.isConnected)return
   item.screen=displayCanvas(image)
   glass.append(lens(item.screen))
   frame.append(item.screen,glass)
   if(index===current)open.disabled=false
  }
  image.onerror=()=>{frame.textContent='Imagem indisponível'}
  image.src='assets/galeria/'+file
  return item
 }
 function place(value){
  position=value
  const center=Math.round(position),index=wrap(center)
  if(current!==index){
   current=index
   const [,title]=slides[index]
   captions.forEach((el,i)=>el.setAttribute('aria-hidden',i!==index))
   count.innerHTML='<b>'+String(index+1).padStart(2,'0')+'</b> / '+total
   open.setAttribute('aria-label','Ampliar demonstração de '+title.toLowerCase())
  }
  if(!nearby)return
  const keep=new Set()
  for(const delta of [0,-1,1,-2,2]){
   const key=wrap(center+delta)
   keep.add(key)
   const {card,glass}=cardFor(key)
   const d=center+delta-position,side=Math.min(1,Math.abs(d))
   const depth=side*side*(3-2*side)
   card.classList.toggle('current',delta===0)
   card.style.transform='translate3d('+d*102.5+'%,0,0) scale('+(1-depth*.075)+')'
   card.style.opacity=1-depth*.32
   card.style.setProperty('--flat',1-depth)
   glass.style.opacity=depth
  }
  for(const [key,{card}] of cards)if(!keep.has(key)){card.remove();cards.delete(key)}
  open.disabled=!cards.get(index).screen
 }
 function navigate(target){
  pauseGallery()
  phase=0
  if(blocked()||Math.abs(target-position)>2){
   slideTo=null
   place(target)
  }else{
   slideTo={start:position,end:target,at:elapsed}
  }
 }
 const step=dir=>navigate((slideTo?.end??Math.round(position))+dir)
 find('.gallery-prev').onclick=()=>step(-1)
 find('.gallery-next').onclick=()=>step(1)
 gallery.addEventListener('keydown',event=>{
  if(dialog.open||event.ctrlKey||event.altKey||event.metaKey)return
  if(event.key==='ArrowRight')step(1)
  else if(event.key==='ArrowLeft')step(-1)
  else if(event.key==='Home')navigate(0)
  else if(event.key==='End')navigate(total-1)
  else return
  event.preventDefault()
 })
 gallery.addEventListener('focusin',event=>{
  if(event.target.matches(':focus-visible')){
   if(!slideTo){phase=0;place(Math.round(position))}
   pauseGallery()
  }
 })
 track.onpointerenter=e=>{hover=e.pointerType==='mouse'}
 track.onpointerleave=()=>{hover=false}
 track.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  const card=e.target.closest('.gallery-card')
  if(!card)return
  drag={id:e.pointerId,x:e.clientX,start:position,width:card.offsetWidth,key:+card.dataset.index}
  track.setPointerCapture(e.pointerId)
 }
 track.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=drag.x-e.clientX
  if(Math.abs(dx)>6)drag.moved=true
  if(drag.moved&&!blocked())place(drag.start+dx/drag.width)
 }
 track.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const {moved,x,key,start,width}=drag
  drag=null
  if(moved){
   const dx=(x-e.clientX)/width
   navigate(Math.round(start)+(Math.abs(dx)>.13?Math.sign(dx):0))
  }else if(key===current)expand()
  else step(wrap(key-current)>total/2?-1:1)
 }
 track.onlostpointercapture=()=>{
  if(drag?.moved)navigate(Math.round(position))
  drag=null
 }

 // Pixel Transition for the three sector demos. The detail is available
 // immediately, including when the effect is skipped or interrupted.
 let pixels=null
 function clearPixels(){
  pixels?.remove()
  pixels=null
 }
 function revealDetail(source){
  if(blocked()||current>2)return
  pixels=document.createElement('canvas')
  pixels.className='pixels'
  pixels.setAttribute('aria-hidden','true')
  pixels.width=32
  pixels.height=24
  const ctx=pixels.getContext('2d')
  ctx.drawImage(source,0,0,32,24)
  photo.append(pixels)
  const layer=pixels,start=performance.now()
  function reveal(now){
   if(layer!==pixels)return
   const t=(now-start)/355
   if(blocked()||t>=1){clearPixels();return}
   for(let y=0;y<24;y++)for(let x=0;x<32;x++){
    const delay=(x+y)/110+((x*43+y*29+x*y*7)%53)/106
    if(t>=delay)ctx.clearRect(x,y,1,1)
   }
   requestAnimationFrame(reveal)
  }
  requestAnimationFrame(reveal)
 }
 function setZoom(active){
  clearPixels()
  photo.classList.toggle('zoomed',active)
  zoom.setAttribute('aria-pressed',active)
  zoom.setAttribute('aria-label',active?'Ajustar à tela':'Aumentar imagem')
  photo.scrollTo(0,0)
 }
 function expand(){
  const source=cards.get(current)?.screen
  if(!source)return
  pauseGallery()
  slideTo=null
  phase=0
  place(Math.round(position))
  const canvas=source.cloneNode()
  canvas.getContext('2d').drawImage(source,0,0)
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',slides[current][2])
  photo.replaceChildren(canvas)
  find('#gallery-detail').textContent=slides[current][1]
  setZoom(false)
  dialog.showModal()
  revealDetail(source)
 }
 open.onclick=expand
 zoom.onclick=()=>setZoom(!photo.classList.contains('zoomed'))
 find('.gallery-close').onclick=()=>dialog.close()
 dialog.onclose=()=>{clearPixels();photo.replaceChildren();open.focus({preventScroll:true})}

 new IntersectionObserver(([entry])=>{
  nearby=entry.isIntersecting
  if(nearby)place(position)
  else if(!dialog.open){cards.clear();track.replaceChildren()}
 },{rootMargin:'65% 0px'}).observe(gallery)
 new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>=.4
  previous=null
 },{threshold:.4}).observe(track)
 window.kovrekGallery=now=>{
  if(!nearby||blocked()||drag||dialog.open)return
  if(slideTo){
   const t=clamp((now-slideTo.at)/480)
   place(mix(slideTo.start,slideTo.end,1-(1-t)**4))
   if(t===1)slideTo=null
   return
  }
  if(stopped||!visible){previous=null;return}
  if(hover){
   if(phase>0){
    slideTo={start:position,end:Math.round(position),at:now}
    phase=0
   }
   previous=null
   return
  }
  const dt=previous===null?0:now-previous
  if(dt<32&&previous!==null)return
  previous=now
  // Avança devagar no centro e acelera na passagem de uma tela à outra.
  const prior=ramp(phase,.21,.79)
  phase+=Math.min(100,Math.max(dt,0))/8300
  const next=ramp(phase,.21,.79)
  if(next!==prior)place(position+next-prior)
  if(phase>=1){phase=0;position=Math.round(position)}
 }
 updateControl()
 place(0)
}
