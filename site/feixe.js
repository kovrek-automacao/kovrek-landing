// The two opening sheets follow the same reversible curve. Sheet 1 holds
// the first half of the build, sheet 0 the second, including the closed knot.
// Sample the timed handoff twice as densely as the scroll-controlled dial.
// The hourglass sits at the seam. Both halves include the same seam pose.
const bundleSheets=[
 {from:-1.5,to:-1,columns:6,count:36,id:0},
 {from:-2,to:-1.5,columns:6,count:36,id:36},
 {from:-1,to:1,columns:11,count:106,id:389,seam:70},
 {from:1,to:3,columns:8,count:71,id:495},
 ...Array.from({length:5},(_,i)=>({from:3+i,to:4+i,columns:7,count:49,id:144+49*i}))
]
function phaseAt({from,to,count,seam},i){
 if(seam)return i<=seam?i/seam-1:(i-seam)/(count-1-seam)
 return from+(to-from)*i/(count-1)
}
function frameAt({from,to,count,seam},phase){
 if(seam)return seam+Math.round(phase*(phase<0?seam:count-1-seam))
 return Math.round((count-1)*(phase-from)/(to-from))
}
// Offline renderer and player must agree on the transparent border left
// out of each WebP cell. The optical size stays constant on both paths.
function frameFormat(small,index){
 // Detail is highest on the large, interlocking arcs.
 if(index===0)return small?{size:376,inset:8,suffix:'-m'}:{size:576,inset:8,suffix:''}
 if(index===1)return small?{size:304,inset:8,suffix:'-m'}:{size:432,inset:8,suffix:''}
 return small?{size:272,inset:12,suffix:'-m'}:{size:352,inset:16,suffix:''}
}
function bundleCamera(phase){
 return {
  yaw:phase<=0?0:(phase>3?.28:.34)*Math.sin(phase*Math.PI),
  tilt:.18*Math.min(1,Math.max(0,-phase))
 }
}

// The same curves locate the animated request and the metal controls.
function processPath(mode,t,j){
 const bez=(a,b,c,d,u)=>a*(1-u)**3+3*b*u*(1-u)**2+3*c*u*u*(1-u)+d*u**3
 if(mode===0){
  // Two turned rims and a single folded glass contour, pinched at the wait.
  if(j!==1)return [(t-.5)*1.09,j===0?.615:-.615,.04]
  const side=t<.5?1:-1
  const s=t<.5?t*2:(t-.5)*2
  const u=Math.min(s,1-s)*2
  const x=u<.34?bez(0,.35,.414,.414,u/.34):bez(.414,.414,.085,.085,(u-.34)/.66)
  const y=u<.34?bez(.476,.476,.49,.394,u/.34):bez(.394,.23,.135,0,(u-.34)/.66)
  return [side*x,side*(s<.5?y:-y),-.04+.064*Math.sin(u*Math.PI)]
 }
 if(mode===1){
  // One input, one decision, two possible destinations.
  if(j===0)return [-.68+t*.56,0,0]
  const u=j===1?1-t:t
  return [bez(-.12,.40,.055,.596,u),(j===1?1:-1)*.418*u*u*(3-2*u),0]
 }
 if(mode===2){
  // Cubic control points from kv-haste, kv-volta and kv-laco in index.html.
  if(j===0)return [(6-25)*.031,(36*t-18)*.031,-.20]
  const back=j===1,u=back?t:1-t
  const v=u<.66?u/.66:(u-.66)/.34
  const x=u<.66?bez(44,31,29,16.5,v):bez(16.5,10.8,7,7,v)
  const y=u<.66?bez(5.5,5.5,32.7,32.7,v):bez(32.7,32.7,28.8,24,v)
  return [(x-25)*.031,(24-y)*.031*(back?1:-1),(back?-.115:.165)*Math.sin(u*Math.PI)]
 }
 // Three independent rails. Keep the outer ends inside the circular scale.
 return [(j===1?.5-t:t-.5)*1.31,[0,.43,-.43][j],0]
}
// Kovrek • uma malha contínua por filamento. MOTION: Percurso, Pulso, Assentamento.
function makeBundle(canvas,compact=false,canvasOnly=false){
 const TAU=Math.PI*2, {cos,sin,PI}=Math
 const mix=(a,b,t)=>a+(b-a)*t
 const sub=(a,b)=>a.map((v,k)=>v-b[k])
 // Reuse the same three vectors for the whole mesh. Normalizing a fresh
 // array at each ring used to create thousands of objects per scroll frame.
 const tangent=[0,0,0],up=[0,0,0],side=[0,0,1]
 function unit(out,x,y,z){
  const m=Math.hypot(x,y,z)||1
  out[0]=x/m;out[1]=y/m;out[2]=z/m
 }
 function perpendicular(out,a,b){
  unit(out,a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
 }
 const norm=a=>{const m=Math.hypot(...a)||1;return a.map(x=>x/m)}
 const house=[[-.16,-.48],[-.36,-.48],[-.49,-.45],[-.52,-.32],[-.52,.04],[-.50,.16],[-.31,.34],[-.10,.52],[0,.56],[.10,.52],[.31,.34],[.50,.16],[.52,.04],[.52,-.32],[.49,-.45],[.36,-.48],[.16,-.48]]
 const pulse=[[-.75,0],[-.54,0],[-.39,0],[-.31,.11],[-.205,.42],[-.15,.49],[-.09,.36],[0,0],[.09,-.36],[.15,-.49],[.205,-.42],[.31,-.11],[.39,0],[.54,0],[.75,0]]
 const hook=[[0,-.245],[0,-.136],[.028,-.035],[.144,.065],[.276,.143],[.37,.255],[.398,.392],[.36,.533],[.259,.647],[.106,.703],[-.079,.707],[-.237,.658],[-.36,.55],[-.425,.405]]
 const speech=[[-.35,-.39],[-.49,-.63],[-.1,-.45],[.37,-.38],[.6,-.16],[.62,.2],[.44,.44],[0,.52],[-.46,.43],[-.62,.18],[-.59,-.18],[-.35,-.39]]
 function curve(points,t){
  const h=t*(points.length-1),i=Math.min(points.length-2,Math.floor(h)),s=h-i
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)]
  return b.map((q,k)=>q+.5*s*((c[k]-a[k])+s*((2*a[k]-5*q+4*c[k]-d[k])+s*(3*(q-c[k])+d[k]-a[k]))))
 }
 // A trefoil divided at the outside of each lobe. The three inlets
 // are the points closest to the centre, 120 degrees apart.
 function knotPoint(t){
  const v=t*TAU,r=.498+.212*cos(3*v)
  return [r*cos(2*v+.38),r*sin(2*v+.38),.29*sin(3*v)]
 }
 function path(mode,t,j){
  const v=t*TAU,k=j-1
  if(mode<=3){
   // Reserve five rings at either end for the rounded tip. Leave a small
   // distance between rings so the tangent also exists at the poles.
   const round=!(mode===0&&j===1)
   const left=round&&!(mode===2&&j===2)?5:0
   const right=round&&!(mode===2&&j===1)?5:0
   const u=Math.min(1,Math.max(0,(t*steps-left)/(steps-left-right)))
   return processPath(mode,mix(u,t,.006),j)
  }
  if(mode===4){
   const [x,y]=curve(house,1-t),r=1+k*.18
   return [x*r,y*r,.12*sin(v)+k*.073]
  }
  if(mode===5){
   const [x,y]=curve(pulse,1-t)
   return [x-k*.075,y+k*.104,.13*sin(v+k*.65)]
  }
  if(mode===6){
   // One strand straightens into the horizon while the others rise.
   if(j===2)return [.76-1.52*t,-.35+.014*cos(v),.125*sin(v)]
   const r=.398+j*.17
   return [r*cos(t*PI),-.205+r*1.08*sin(t*PI),.135*cos(v)+k*.082]
  }
  if(mode===7){
   // O horizonte se enrola em espiral para formar o ponto. Deslocar
   // os dois arcos ao longo da normal mantém o espaço entre as curvas.
   if(j===2){
    const r=.104*sin(PI*t),angle=3*v
    return [r*cos(angle),-.58+.104*cos(PI*t),r*sin(angle)]
   }
   const [x,y]=curve(hook,t)
   const [dx,dy]=norm(sub(curve(hook,Math.min(1,t+.002)),curve(hook,Math.max(0,t-.002))))
   const gap=(j-.5)*.155
   return [x+gap*dy,y-gap*dx,.092*sin(v-.45)+gap*.56]
  }
  const [x,y]=curve(speech,t)
  return [x*(1+k*.145),y*(1+k*.145),.06*k+.046*cos(v*2)]
 }
 const steps=compact?96:192,ring=compact?12:36,stride=9
 const base=new Array(9)
 function shape(m){
  return base[m]??=Array.from({length:3},(_,j)=>Array.from({length:steps+1},(_,i)=>path(m,i/steps,j)))
 }
 const tubes=Array.from({length:3},()=>Array.from({length:steps+1},()=>[0,0,0]))
 const gl=canvasOnly?null:canvas.getContext('webgl2',{alpha:true,antialias:!compact,preserveDrawingBuffer:true})
 const flat=gl?null:canvas.getContext('2d')
 let program,timeLoc,viewLoc,knotLoc,logoLoc,vertex,mesh
 const index=[]
 if(gl){
  const shader=(type,src)=>{
   const s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   return s
  }
  program=gl.createProgram()
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`
  layout(location=0) in vec3 p;
  layout(location=1) in vec3 n;
  layout(location=2) in vec2 uv;
  layout(location=3) in float occlusion;
  out float shade;
  out vec3 N; out vec3 P; out vec2 U;
  uniform mat3 view;
  void main(){
    shade=occlusion; N=view*n; P=view*p; U=uv;
    gl_Position=vec4(P.xy,-P.z,1.-P.z*.20);
  }
  `))
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
  precision highp float;
  in float shade; in vec3 N; in vec3 P; in vec2 U;
  uniform float beat, logo, knot;
  // The three strands meet in a fluted copper sleeve. Shade the longitudinal
  // grooves in the material, without tessellating each ridge individually.
  vec3 copper(vec3 n,vec3 v){
    float a=U.y*18.;
    float wave=cos(6.2831853*a);
    float ridge=sin(6.2831853*a);
    float detail=1.-smoothstep(.22,.55,fwidth(a));
    vec3 tangent=normalize(dFdx(P)*dFdy(U.y)-dFdy(P)*dFdx(U.y));
    vec3 m=normalize(n+.19*ridge*detail*cross(tangent,n));
    vec3 r=reflect(-v,m);
    float key=dot(m,normalize(vec3(-.4,.84,.5)));
    float rim=1.-clamp(dot(v,n),0.,1.);
    float depth=smoothstep(-.24,.4,P.z);
    vec3 c=mix(vec3(.35,.046,.003),vec3(1.,.295,.022),.5+.5*key);
    c+=vec3(.16,.075,.012)*depth;
    c+=vec3(.34,.21,.08)*pow(rim,3.);
    // Long softboxes, a warm bounce from below and a moving pin light.
    float top=exp(-pow(abs(r.y-.62)*4.,2.));
    float strip=exp(-pow(abs(r.x+.68)*7.,2.));
    float bounce=exp(-pow(abs(r.y+.66)*8.,2.));
    float flash=exp(-pow(abs(r.x-.46)*13.,2.))*smoothstep(-.25,.65,r.y);
    c+=vec3(1.,.72,.42)*(.77*top+.64*strip+.48*bounce+.84*flash)*(.4+.6*abs(r.z));
    c+=vec3(.56,.35,.17)*pow(max(0.,dot(r,normalize(vec3(.32,.58,.75)))),10.);
    c+=vec3(.4,.22,.06)*exp(-pow(abs(fract(U.x-beat+.5)-.5)*39.,2.));
    c*=.64+.36*smoothstep(-.35,.2,P.z);
    c*=mix(vec3(.47,.21,.11),vec3(1.),shade);
    c*=1.-.48*detail*smoothstep(.54,1.,wave);
    return c;
  }
  out vec4 outColor;
  void main(){
    vec3 n=normalize(N),v=normalize(vec3(-P.xy*.2,1.));
    vec3 r=reflect(-v,n);
    float edge=pow(1.-abs(dot(n,v)),2.4);
    float light=dot(n,normalize(vec3(-.45,.76,.64)))*.5+.5;
    float strand=floor(U.y);
    float groove=cos(6.2831853*fract(U.y)*12.);
    vec3 c=mix(vec3(.27,.035,.009),vec3(1.,.32,.035),light);
    if(strand==1.) c=mix(vec3(.42,.034,.005),vec3(1.,.50,.095),light);
    if(strand==2.) c=mix(vec3(.21,.030,.009),vec3(1.,.215,.026),light);
    if(strand==1.)c=mix(c,mix(vec3(.21,.030,.009),vec3(1.,.215,.026),light),logo*smoothstep(.53,.94,U.x));
    c*=.94+.06*groove;
    c+=vec3(1.,.42,.12)*edge*.86;
    float top=exp(-pow(abs(r.y-.65)*6.,2.));
    float strip=exp(-pow(abs(r.x+.65)*10.,2.));
    float side=exp(-pow(abs(r.y+.52)*16.,2.));
    c+=vec3(1.,.83,.63)*(top*.63+strip*.43+side*.45)*(.53+.47*abs(r.z));
    float f=abs(fract(U.x-beat+strand*.06+.5)-.5);
    float pulse=exp(-f*f*1300.);
    c+=vec3(1.,.73,.37)*pulse*(.55+.45*groove);
    c+=vec3(1.,.7,.24)*smoothstep(.94,1.,groove)*.25;
    if(knot>0.) c=mix(c,copper(n,v),knot);
    outColor=vec4(c,1.);
  }`))
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  timeLoc=gl.getUniformLocation(program,'beat')
  viewLoc=gl.getUniformLocation(program,'view')
  knotLoc=gl.getUniformLocation(program,'knot')
  logoLoc=gl.getUniformLocation(program,'logo')
  mesh=new Float32Array(3*(steps+1)*(ring+1)*stride)
  vertex=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertex)
  gl.bufferData(gl.ARRAY_BUFFER,mesh.byteLength,gl.DYNAMIC_DRAW)
  for(let i=0;i<4;i++){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,[3,3,2,1][i],gl.FLOAT,false,4*stride,[0,12,24,32][i])
  }
  for(let j=0;j<3;j++)for(let i=0;i<steps;i++)for(let a=0;a<ring;a++){
   const b=((steps+1)*j+i)*(ring+1)+a,c=b+ring+1
   index.push(b,b+1,c,c,c+1,b+1)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(index),gl.STATIC_DRAW)
  gl.enable(gl.DEPTH_TEST)
 }
 const thickness=[.058,.046,.144,.053,.049,.054,.059,.066,.061]
 const section=Array.from({length:ring+1},(_,l)=>[cos(l*TAU/ring),sin(l*TAU/ring)])
 // Ambient shadow where one bend passes over another. Only the closed
 // knot needs the lookup, and it is invariant under camera movement.
 const knots=Array.from({length:steps},(_,i)=>knotPoint(i/steps))
 function visibility(point,normal){
  let shadow=0
  for(let i=0;i<steps;i+=3){
   const q=knots[i],x=q[0]-point[0],y=q[1]-point[1],z=q[2]-point[2]
   const d=x*x+y*y+z*z
   if(d<.12||d>.71)continue
   const facing=(x*normal[0]+y*normal[1]+z*normal[2])/Math.sqrt(d)
   shadow=Math.max(shadow,(facing-.26)*(1.3-d*1.85))
  }
  return 1-shadow
 }
 // Cache the shadow in material space. A growing arc moves through
 // this table, so occlusion is never recomputed per vertex per frame.
 const shadows=[]
 function shadowAt(i){
  if(shadows[i])return shadows[i]
  const a=knots[(i+1)%steps],b=knots[(i+steps-1)%steps]
  const along=[],across=[],out=[]
  unit(along,a[0]-b[0],a[1]-b[1],a[2]-b[2])
  perpendicular(across,along,[0,0,1])
  perpendicular(out,across,along)
  return shadows[i]=section.map(([c,s])=>visibility(knots[i],out.map((n,k)=>n*c+across[k]*s)))
 }
 function smoothUnit(value,a,b){
  const t=Math.min(1,Math.max(0,(value-a)/(b-a)))
  return t*t*(3-2*t)
 }
 // Keep a material coordinate on the strand as it grows. Use a true
 // hemisphere at either end, then slide the ends together on the same
 // tangent. No interpolation between unrelated loops and straight lines.
 const caps=10
 const parameter=new Float32Array(steps+1)
 function layArc(rows,j,phase){
  const lobe=phase<-.5
  const length=lobe?(phase<=-1?phase+2:smoothUnit(-phase,.56,1)):smoothUnit(phase,-.44,0)
  const shift=smoothUnit(phase,-.62,-.40)
  const inlet=(j+.5)/3
  const seed=knotPoint(inlet)
  const socket=processPath(0,j===1?.25:.5,j)
  for(let i=0;i<=steps;i++){
   const u=Math.max(-.5,Math.min(.5,(i-caps)/(steps-2*caps)-.5))
   const t=lobe?inlet+u*length/3:j===1?(.25+u*length+1)%1:.5+u*length
   parameter[i]=t
   const q=lobe?knotPoint(t):processPath(0,t,j)
   const v=rows[i]
   for(let k=0;k<3;k++)v[k]=q[k]+(socket[k]-seed[k])*(lobe?shift:shift-1)
  }
  return length
 }
 const last=[]
 let geometryPhase=null
 // Model-space tubes are shared across every camera angle of the same pose.
 function project(yaw,tilt,rotation,beat){
  const a=cos(yaw),b=sin(yaw),c=cos(tilt),d=sin(tilt),e=cos(rotation),f=sin(rotation)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniformMatrix3fv(viewLoc,false,[
   a*e-b*d*f,a*f+b*d*e,-b*c,
   -c*f,c*e,d,
   b*e+a*d*f,b*f-a*d*e,a*c
  ])
  gl.uniform1f(timeLoc,beat)
  gl.uniform1f(knotLoc,1-smoothUnit(geometryPhase,-.64,-.35))
  gl.uniform1f(logoLoc,Math.max(0,1-Math.abs(geometryPhase-2)))
  gl.drawElements(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0)
 }
 return function draw(phase,yaw,tilt,rotation,beat){
  if(phase===last[0]&&yaw===last[1]&&tilt===last[2]&&rotation===last[3]&&beat===last[4])return
  last[0]=phase;last[1]=yaw;last[2]=tilt;last[3]=rotation;last[4]=beat
  if(gl&&phase===geometryPhase)return project(yaw,tilt,rotation,beat)
  const opening=phase<0
  const mode=Math.max(0,Math.min(base.length-2,Math.floor(phase))),u=phase-mode
  const process=Math.max(0,Math.min(1,phase+1,4-phase))
  const stem=Math.max(0,1-Math.abs(phase-2))
  const ca=cos(yaw),sa=sin(yaw),cb=cos(tilt),sb=sin(tilt),cc=cos(rotation),sc=sin(rotation)
  let head=0
  const from=shape(mode),to=shape(mode+1)
  const segments=flat?[]:null
  for(let j=0;j<3;j++){
   const rows=tubes[j]
   const length=opening?layArc(rows,j,phase):1
   const radius=opening?
    (.058+.105*smoothUnit(-phase,.48,1))*smoothUnit(phase,-2,-1.86):
    mix(thickness[mode],thickness[mode+1],u)+(j===0?.018*stem:0)
   for(let i=0;i<=steps;i++){
    const v=rows[i]
    if(!opening)for(let k=0;k<3;k++)v[k]=mix(from[j][i][k],to[j][i][k],u)
    if(flat){
     const [x,y,z]=v
     const a=x*ca+z*sa,b=y*cb-(z*ca-x*sa)*sb
     v[0]=a*cc-b*sc;v[1]=a*sc+b*cc;v[2]=y*sb+(z*ca-x*sa)*cb
    }
   }
   if(flat){
    // Project the same curves without WebGL. Paint the nearest segment last.
    if(!radius)continue
    const skip=opening?caps:0
    for(let i=1+skip;i<=steps-skip;i++){
     if(!length&&i>1+skip)break
     const a=rows[i-1],b=rows[i]
     segments.push({a,b,z:a[2]+b[2],j,i,radius})
    }
    continue
   }
   const gap=Math.min(Math.abs(phase+1),8-phase,j===1?Math.abs(phase):Infinity)
   const seal=Math.max(0,1-gap/.06)
   side[0]=side[1]=0;side[2]=1
   for(let i=0;i<=steps;i++){
    const p=rows[i],edge=Math.min(i,steps-i)
    const joint=j===1&&i>steps/2||j===2&&i<steps/2
    let angle
    if(opening){
     const t=parameter[i],lobe=phase<-.5
     const sample=delta=>lobe?knotPoint(t+delta):processPath(0,(t+delta+1)%1,j)
     if(!lobe&&j!==1)unit(tangent,1,0,0)
     else{
      const a=sample(.0001),b=sample(-.0001)
      unit(tangent,a[0]-b[0],a[1]-b[1],a[2]-b[2])
     }
     side[0]=side[1]=0;side[2]=1
     angle=Math.max(0,1-edge/caps)*PI*.5
    }else{
     const a=rows[Math.min(i+1,steps)],b=rows[Math.max(i-1,0)]
     unit(tangent,a[0]-b[0],a[1]-b[1],a[2]-b[2])
     angle=process*(1-seal)*(joint?1-stem:1)*Math.max(0,1-edge/5)*PI*.5
    }
    perpendicular(up,tangent,side)
    perpendicular(side,up,tangent)
    const tip=sin(angle)*(i<steps/2?-1:1)
    const cap=opening?cos(angle):mix(Math.min(1,.08+.92*seal+edge*.5),cos(angle),process)
    const shade=phase<-.65?smoothUnit(length,.5,.95)*cap:0
    const index=parameter[i]*steps,lo=Math.floor(index)
    const before=shade&&shadowAt(lo%steps),after=shade&&shadowAt((lo+1)%steps)
    for(let l=0;l<=ring;l++){
     const c=section[l][0],s=section[l][1]
     for(let k=0;k<3;k++){
      const n=side[k]*c+up[k]*s
      const normal=cap*n+tip*tangent[k]
      mesh[head+k]=p[k]+radius*normal
      mesh[head+3+k]=opening?normal:mix(n,normal,process)
     }
     mesh[head+6]=opening?parameter[i]:i/steps
     mesh[head+7]=j+l/ring*.9999
     mesh[head+8]=shade?mix(1,mix(before[l],after[l],index-lo),shade):1
     head+=stride
    }
   }
  }
  if(flat){
   const r=canvas.width/2
   flat.clearRect(0,0,canvas.width,canvas.height)
   flat.lineCap='round'
   const project=([x,y,z])=>[r*(1+x/(1-z*.2)),r*(1-y/(1-z*.2))]
   for(const {a,b,j,i,radius} of segments.sort((a,b)=>a.z-b.z)){
    const [x,y]=project(a),[X,Y]=project(b)
    const k=r*radius/(Math.hypot(x-X,y-Y)||1)
    const nx=X===x&&Y===y?r*radius:(Y-y)*k,ny=(x-X)*k
    const light=nx+ny>0?-1:1
    const g=flat.createLinearGradient(x-nx*light,y-ny*light,x+nx*light,y+ny*light)
    const lit=Math.abs(i/steps-beat+.06*j)<.026
    g.addColorStop(0,'#ff802a')
    g.addColorStop(.15,'#923006')
    g.addColorStop(.5,lit?'#fff4c8':['#e34806','#ff8615','#cb3707'][j])
    g.addColorStop(.74,'#ffd08f')
    g.addColorStop(.83,'#fe7620')
    g.addColorStop(1,'#a43105')
    flat.strokeStyle=g
    flat.lineWidth=2*r*radius
    flat.beginPath();flat.moveTo(x,y);flat.lineTo(X,Y);flat.stroke()
   }
  }
  if(gl){
   gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh)
   geometryPhase=phase
   project(yaw,tilt,rotation,beat)
  }
 }
}
