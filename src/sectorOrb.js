// React Bits Orb, light-surface variant. The shader is driven by the same
// clock as the sector models, without an independent animation loop.
const fragment = `
uniform vec2 pointer;
uniform float orbit, rotation, hover, pulse;

vec3 hash33(vec3 p) {
  p = fract(p * vec3(.1031, .11369, .13787));
  p += dot(p, p.yxz + 19.19);
  return -1. + 2. * fract(vec3(p.x+p.y, p.x+p.z, p.y+p.z) * p.zyx);
}

float snoise3(vec3 p) {
  const float K1 = .333333333, K2 = .166666667;
  vec3 i = floor(p + (p.x+p.y+p.z)*K1);
  vec3 d0 = p - (i - (i.x+i.y+i.z)*K2);
  vec3 e = step(vec3(0.), d0 - d0.yzx);
  vec3 i1 = e * (1. - e.zxy);
  vec3 i2 = 1. - e.zxy * (1. - e);
  vec3 d1 = d0 - (i1 - K2);
  vec3 d2 = d0 - (i2 - K1);
  vec3 d3 = d0 - .5;
  vec4 h = max(.6 - vec4(dot(d0,d0),dot(d1,d1),dot(d2,d2),dot(d3,d3)),0.);
  vec4 n = h*h*h*h * vec4(dot(d0,hash33(i)),dot(d1,hash33(i+i1)),dot(d2,hash33(i+i2)),dot(d3,hash33(i+1.)));
  return dot(vec4(31.316),n);
}

void main(){
  float c = cos(rotation), s = sin(rotation);
  mat2 rot = mat2(c,s,-s,c);
  vec2 uv = rot * (vUv*2.-1.) / (1.+pulse*.036);
  float rawLen = length(uv);
  vec2 dir = uv/max(.0001,rawLen);
  vec2 aim = rot * pointer;
  float facing = exp((dot(dir,aim/max(.0001,length(aim)))-1.)*3.2);
  float near = facing*hover*smoothstep(.15,.60,length(aim));
  float len = rawLen - .07*near*smoothstep(.25,.65,rawLen);
  uv = dir*len;
  float n = snoise3(vec3(uv*.65,time*.5))*.5+.5;
  float r = mix(.76,.84,n);
  float d = abs(len-r);
  float ring = (1.-smoothstep(r,r*1.05,len))/(1.+10.*d);
  ring *= mix(smoothstep(r*.8,r*.95,len),1.,.7);
  float swirl = .5+.5*cos(atan(dir.y,dir.x)+2.*time+pulse*.4);
  vec3 base = mix(vec3(1.,.275,.022),vec3(1.,.64,.145),swirl);
  vec2 head = vec2(cos(orbit),sin(orbit));
  float lag = atan(head.x*dir.y-head.y*dir.x,dot(dir,head));
  float trail = smoothstep(0.,.35,lag)*exp(-max(lag,0.)*2.6);
  vec2 delta = uv-r*head;
  float shine = (1.5/(1.+5.*dot(delta,delta))+.6*trail)/(1.+50.*d);
  float body = (1.-smoothstep(.6+.2*n,1.,len))*smoothstep(.6,.8,len);
  vec3 paper = vec3(1.,.98,.95);
  vec3 light = (base+shine)*mix(1.,body,.1);
  light = mix(paper,light,ring);
  light = mix(light,base,ring*min(.6,near*.4+hover*.18));
  light = clamp(mix(light,vec3(1.),min(.6,shine*.35)),0.,1.);
  // Fade the paper away outside the ring and retain the light trailing edge.
  float haze = (1.-smoothstep(r,r+.16,len))/(1.+170.*d*d);
  float alpha = 1.-smoothstep(r+.005,r+.14,len);
  light = mix(light,vec3(1.,.46,.095),.25*haze*smoothstep(r,r+.055,len));
  gl_FragColor = vec4(light*alpha,alpha);
}`

export function sectorOrb(renderer, plane) {
  const canvas = renderer.domElement
  const target = {x:0,y:0}
  const uniforms = {orbit:{value:2.2},rotation:{value:0},hover:{value:0},pulse:{value:0}}
  const draw = plane(renderer,fragment,uniforms)
  let inside=false, last, kick=0, displacement=0, velocity=0
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse')return
    const r=canvas.getBoundingClientRect()
    target.x=2*(event.clientX-r.left)/r.width-1
    target.y=1-2*(event.clientY-r.top)/r.height
    inside=Math.hypot(target.x,target.y)<1
  })
  const leave=()=>{inside=false}
  canvas.addEventListener('pointerleave',leave)
  canvas.addEventListener('pointercancel',leave)
  canvas.addEventListener('pointerdown',()=>{
    if(!document.documentElement.classList.contains('paused'))kick=.9
  })
  return (ms,turn)=>{
    const dt=Math.min(.06,Math.max(0,(ms-(last??ms))/1000))
    last=ms
    const {hover,rotation,orbit,pulse}=uniforms
    hover.value+=((inside?1:0)-hover.value)*(1-Math.exp(-dt/.16))
    rotation.value+=dt*.3*hover.value
    if(inside&&Math.hypot(target.x,target.y)>.12){
      const delta=Math.atan2(target.y,target.x)+rotation.value-orbit.value
      orbit.value+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*6))
    }else orbit.value-=dt
    // On a sector handoff, briefly open up the ring around the morph.
    velocity+=kick
    kick=0
    velocity+=(-170*displacement-11*velocity)*dt
    displacement+=velocity*dt
    pulse.value=Math.sin(turn*Math.PI)**2+displacement*14
    draw(ms,target)
  }
}
