// Interpretação de Sliced Waves e Micro Slats (React Bits, licença em assets/).
// Cada folha tem centro e dois eixos locais. A projeção e a luz mudam juntas.
export function createPaper(canvas, hero, field) {
 const pen=canvas.getContext('2d')
 if(!pen)return
 let enabled=false, disposed=false
 const {sin,cos,PI}=Math, tau=2*PI
 const compact=matchMedia('(max-width:800px), (pointer:coarse)')
 let clock=0,last=0,frame=0,visible=true,degree=0,target=0
 let x=0,y=0,mx=0,my=0,scrolled=0
 const active=()=>enabled&&!disposed&&visible&&!document.hidden
 const sheet=new Path2D()
 sheet.roundRect(-1,-1,2,2,.13)
 const slats=Array.from(field.children)
 // A crista percorre as folhas sem alterar a área do título.
 function draw(){
  const t=clock*.00038,shift=degree*tau/3
  // Pesos periódicos fazem a transição 3 → 1 voltar à forma inicial.
  const weight=i=>Math.max(0,1-Math.abs((degree-i)-3*Math.round((degree-i)/3)))
  const rule=weight(1),fork=weight(2)
  const tilt=.72+.12*sin(t)+y*.18+scrolled*.22-rule*.32
  const spin=-.64+x*.18+sin(t*.73)*.14+rule*.98+fork*.57
  const ct=cos(tilt),st=sin(tilt),cs=cos(spin),ss=sin(spin)
  const dim=canvas.width
  pen.setTransform(1,0,0,1,0,0)
  pen.clearRect(0,0,dim,dim)
  const view=dim/690
  const planes=[]
  let extent=345
  const count=compact.matches?72:108
  // Pintar do fundo para a frente. As folhas se sobrepõem na borda.
  for(let n=0;n<count;n++){
   const side=n%2?1:-1
   const a=-PI/2+side*(Math.floor(n/2)+.5)*tau/count
   const u=a+.16*sin(t)+rule*.65+fork*1.4
   const twist=u*.5+.62*sin(u*2+.74+.42*sin(t))+.46*sin(t*.55)-rule*.7+fork*.7
   const wave=.62*sin(2*u+t*.52)+.38*sin(3*u-t*.61)
   const r=184+37*wave+14*cos(shift+u*3)
   const ax=cos(a),ay=sin(a)
   // O pedido se alinha em uma pauta e depois abre dois braços.
   const spread=(1-ay)*.5
   const px=ax*r*(1-rule-fork)+rule*(ay*192+50*sin(4*a+t))+fork*side*(24+168*spread)
   const py=(ay*r*ct-48*st*cos(2*u+.6))*(1-rule-fork)+rule*ax*82+fork*(ay*166+16*sin(t+3*a))
   const depth=ay*r*st+48*ct*cos(2*u+.6)
   const s=sin(twist),c=cos(twist)
   const w=117+14*sin(u*2-t*.5),h=87+15*cos(3*u+t*.2)
   const ux=ax*c*w,uy=(ay*c*ct-s*st)*w
   const vx=-ax*s*h,vy=(-ay*s*ct-c*st)*h
   const k=view*1100/(1180-depth)
   const matrix=[ux*cs-uy*ss,ux*ss+uy*cs,vx*cs-vy*ss,vx*ss+vy*cs,px*cs-py*ss,px*ss+py*cs]
   planes.push({matrix,a,s,c,k})
   for(let axis=0;axis<2;axis++){
    const radius=Math.abs(matrix[axis])+Math.abs(matrix[axis+2])+Math.abs(matrix[axis+4])
    extent=Math.max(extent,radius*k/view+8)
   }
  }
  for(const {matrix:[xx,xy,yx,yy,dx,dy],a,s,c,k} of planes){
   const f=k*345/extent
   pen.setTransform(f*xx,f*xy,f*yx,f*yy,dim*.5+f*dx,dim*.5+f*dy)
   const shine=.5+.5*sin(a*3+.5+t*.5)
   const lit=pen.createLinearGradient(-s,-c,s,c)
   lit.addColorStop(0,'#fff3d9')
   lit.addColorStop(.19,'#ffb36d')
   lit.addColorStop(.54,'#f76419')
   lit.addColorStop(.83,'#c33704')
   lit.addColorStop(1,'#752008')
   pen.fillStyle=lit
   pen.fill(sheet)
   const shade=pen.createLinearGradient(-c,s,c,-s)
   shade.addColorStop(0,'rgba(76,13,0,.74)')
   shade.addColorStop(.45,'rgba(161,33,0,'+(.32-.21*shine)+')')
   shade.addColorStop(.92,'rgba(255,187,108,'+(.14+.44*shine)+')')
   shade.addColorStop(1,'#ffeac1')
   pen.fillStyle=shade
   pen.fill(sheet)
   pen.strokeStyle='rgba(122,32,2,.64)'
   pen.lineWidth=.026
   pen.stroke(sheet)
   pen.strokeStyle='rgba(255,240,197,'+(.6+.4*shine)+')'
   pen.lineWidth=.013
   pen.stroke(sheet)
  }
  slats.forEach((el,i)=>{
   const angle=.5+.5*sin(i*.26-t*1.3+x+scrolled*4)
   el.style.transform='scaleX('+(.24+.76*angle)+')'
  })
 }
 function tick(now){
  frame=0
  if(!active())return
  const dt=now-last
  if(dt>=(compact.matches?48:32)){
   last=now
   clock+=Math.min(dt,64)
   const follow=1-Math.exp(-Math.min(dt,64)/200)
   x+=(mx-x)*follow;y+=(my-y)*follow
   degree+=(target-degree)*follow
   scrolled=Math.min(1,scrollY/innerHeight)
   draw()
  }
  wake()
 }
 function wake(){
  if(active()&&!frame)frame=requestAnimationFrame(tick)
 }
 function size(){
  canvas.width=canvas.height=Math.min(compact.matches?850:1480,Math.ceil(canvas.clientWidth*Math.max(1.35,devicePixelRatio)))
  draw()
 }
 const resize=new ResizeObserver(size)
 const viewport=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  wake()
 })
 function move(e){
  if(!active()||compact.matches||e.pointerType!=='mouse')return
  mx=e.clientX/innerWidth*2-1
  my=e.clientY/innerHeight*2-1
 }
 function leave(){mx=my=0}
 resize.observe(canvas)
 viewport.observe(hero)
 hero.addEventListener('pointermove',move)
 hero.addEventListener('pointerleave',leave)
 document.addEventListener('visibilitychange',wake)
 size()
 return {
  update(index,motion){
   target=index
   enabled=motion
   if(!active()){degree=target;draw()}
   wake()
  },
  dispose(){
   disposed=true
   cancelAnimationFrame(frame)
   viewport.disconnect()
   resize.disconnect()
   hero.removeEventListener('pointermove',move)
   hero.removeEventListener('pointerleave',leave)
   document.removeEventListener('visibilitychange',wake)
  }
 }
}
