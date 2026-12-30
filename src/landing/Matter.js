// Uma superfície contínua, com três trajetórias fechadas. Todas compartilham
// a parametrização, assim o vidro se reorganiza sem trocar de malha.
const vertexShader = `#version 300 es
in vec2 uv;
uniform float time;
uniform vec2 blend;
uniform vec2 gaze;
uniform float travel;
out vec3 world, n;
out vec2 st;
mat2 spin(float a){
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
vec3 curve(float t){
  float a=time*.33;
  float r=1.22+.35*cos(3.*t+a);
  vec3 knot=vec3(r*cos(2.*t), r*sin(2.*t), .62*sin(3.*t+a));
  vec3 rule=vec3(1.35*cos(t), .64*sin(t)+.34*sin(3.*t+a), .8*cos(2.*t+a));
  vec3 paths=vec3(1.32*cos(t), .78*sin(2.*t), .69*sin(t));
  return knot*(1.-blend.x-blend.y) + rule*blend.x + paths*blend.y;
}
vec3 surface(float t, float v){
  vec3 center=curve(t);
  vec3 axis=normalize(curve(t+.003)-curve(t-.003));
  vec3 side=normalize(cross(axis,vec3(.001,.002,1.)));
  vec3 up=cross(axis,side);
  float twist=t*1.5+time*.27+.42*sin(t*3.+time*.45);
  vec2 section=spin(twist)*vec2(.46*cos(v),.245*sin(v));
  section*=1.+.095*sin(t*5.-time*.5)+.0006*cos(v*24.);
  vec3 p=center + section.x*side + section.y*up;
  p.xz*=spin(gaze.x*.34+sin(time*.35)*.27+travel*.7);
  p.yz*=spin(gaze.y*.24-.28+.17*sin(time*.36));
  p.xy*=spin(-.36+time*.093+travel*.74);
  return p;
}
void main(){
  st=uv;
  vec2 a=uv*6.2831853;
  world=surface(a.x,a.y);
  vec3 du=surface(a.x+.001,a.y)-surface(a.x-.001,a.y);
  vec3 dv=surface(a.x,a.y+.001)-surface(a.x,a.y-.001);
  n=normalize(cross(dv,du));
  gl_Position=vec4(world.xy/2.24,-world.z*.3,1.);
}
`
const fragmentShader = `#version 300 es
precision highp float;
in vec3 n,world;
in vec2 st;
out vec4 color;
float band(float x,float center,float width){
  float d=(x-center)/width;
  return exp(-d*d);
}
vec3 glass(float x){
  vec3 dark=vec3(.275,.045,.008);
  vec3 copper=vec3(.97,.265,.036);
  vec3 honey=vec3(1.,.62,.24);
  vec3 cream=vec3(1.,.953,.864);
  return mix(mix(dark,copper,smoothstep(.02,.41,x)),mix(honey,cream,smoothstep(.68,.98,x)),smoothstep(.31,.78,x));
}
void main(){
  vec3 normal=normalize(n);
  vec3 view=normalize(vec3(-world.xy*.12,1.));
  if(dot(normal,view)<0.)normal=-normal;
  vec3 r=reflect(-view,normal);
  float edge=1.-max(0.,dot(view,normal));
  float x=world.x, y=world.y, z=world.z;
  float arc=.58*r.x+.68*r.y-.36*r.z+.2*y;
  float a=st.y*6.2831853;
  float pool=.435+.155*sin(4.*a+2.*z)+.13*sin(3.*x+y+arc*4.)+.115*y+.115*z;
  pool+=.38*band(arc,.44,.32)-.28*band(arc,-.29,.13);
  pool+=.23*band(edge,.53,.18)-.28*band(edge,.8,.12);
  vec3 base=glass(pool);
  float strip=band(arc,.59,.074)+.85*band(arc,.23,.022)+.55*band(arc,-.65,.075);
  strip+=.83*band(r.x-.25*r.z,.86,.095)+.48*band(r.y+.18*r.x,-.83,.029);
  strip+=.85*band(edge,.87,.045)+.76*smoothstep(.91,1.,edge);
  float striation=pow(.5+.5*cos(a*24.),12.);
  base+=vec3(.115,.088,.055)*striation;
  base*=.84+.16*smoothstep(-.8,.45,z);
  base=mix(base,vec3(1.,.988,.949),clamp(strip,0.,1.));
  color=vec4(base,1.);
}
`

export function sculpture(canvas,hero) {
  const compact=matchMedia("(max-width:800px), (pointer:coarse)")
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl)return
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexShader],[gl.FRAGMENT_SHADER,fragmentShader]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const u=Object.fromEntries(['time','blend','gaze','travel'].map(k=>[k,gl.getUniformLocation(program,k)]))
  const width=260,height=96
  const coords=new Float32Array((width+1)*(height+1)*2)
  const triangles=new Uint16Array(width*height*6)
  for(let j=0;j<=height;j++)for(let i=0;i<=width;i++){
    const k=i+j*(width+1)
    coords.set([i/width,j/height],k*2)
    if(i<width&&j<height)triangles.set([k,k+1,k+width+1,k+1,k+width+2,k+width+1],(i+j*width)*6)
  }
  function upload(type,data){
    const buffer=gl.createBuffer()
    gl.bindBuffer(type,buffer)
    gl.bufferData(type,data,gl.STATIC_DRAW)
    return buffer
  }
  const points=upload(gl.ARRAY_BUFFER,coords)
  const indices=upload(gl.ELEMENT_ARRAY_BUFFER,triangles)
  const uv=gl.getAttribLocation(program,'uv')
  gl.enableVertexAttribArray(uv)
  gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0)
  const pose=[0,0],blend=[0,0],gaze=[0,0],cursor=[0,0]
  let time=0,travel=0,quality=1,slowFrames=0
  let raf=0,enabled=false,visible=true,last=0,disposed=false
  function paint(){
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform1f(u.time,time)
    gl.uniform2fv(u.blend,blend)
    gl.uniform2fv(u.gaze,cursor)
    gl.uniform1f(u.travel,travel)
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0)
  }
  function wake(){
    if(!disposed&&visible&&enabled&&!document.hidden&&!raf)raf=requestAnimationFrame(tick)
  }
  function tick(now){
    raf=0
    if(!enabled||!visible||document.hidden)return
    if(now-last>(compact.matches?48:31)){
      // Slow devices get fewer pixels before sacrificing the interaction.
      if(last && quality===1){
        slowFrames=now-last>75 ? slowFrames+1 : 0
        if(slowFrames===12){quality=.68;size()}
      }
      const dt=Math.min(64,now-last)/1000
      last=now
      time+=dt
      for(let i=0;i<2;i++){
        cursor[i]+=(gaze[i]-cursor[i])*(1-Math.exp(-dt*4))
        blend[i]+=(pose[i]-blend[i])*(1-Math.exp(-dt*5.2))
      }
      travel+=(Math.min(1,scrollY/hero.offsetHeight)-travel)*(1-Math.exp(-dt*6))
      paint()
    }
    wake()
  }
  function size(){
    const side=Math.round(quality*Math.min(compact.matches?600:1200,canvas.clientWidth*Math.max(devicePixelRatio,1.3)))
    canvas.width=canvas.height=side
    gl.viewport(0,0,side,side)
    paint()
  }
  function move(e){
    if(enabled&&!compact.matches&&e.pointerType==='mouse'){gaze[0]=e.clientX/innerWidth*2-1;gaze[1]=e.clientY/innerHeight*2-1}
  }
  function leave(){gaze.fill(0)}
  const resize=new ResizeObserver(size)
  const inView=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()})
  resize.observe(canvas)
  inView.observe(hero)
  hero.addEventListener('pointermove',move)
  hero.addEventListener('pointerleave',leave)
  document.addEventListener('visibilitychange',wake)
  size()
  return {
    update(index,motion){
      const wasRunning=enabled
      enabled=motion
      pose[0]=Number(index===1)
      pose[1]=Number(index===2)
      if(!enabled){
        cancelAnimationFrame(raf)
        raf=0
        if(wasRunning)return
        blend[0]=pose[0]
        blend[1]=pose[1]
        paint()
      }
      wake()
    },
    dispose(){
      disposed=true
      cancelAnimationFrame(raf)
      resize.disconnect()
      inView.disconnect()
      hero.removeEventListener('pointermove',move)
      hero.removeEventListener('pointerleave',leave)
      document.removeEventListener('visibilitychange',wake)
      gl.deleteBuffer(points)
      gl.deleteBuffer(indices)
      gl.deleteProgram(program)
    }
  }
}
