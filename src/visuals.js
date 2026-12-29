import { WebGLRenderer, Scene, Mesh, PlaneGeometry, OrthographicCamera, ShaderMaterial, Vector2 } from 'three'
import { sectorOrb } from './sectorOrb.js'
import { glassKnot } from './knot.js'

// React Bits Color Bends and Orb, adapted to the landing's shared clock.
// Both use transparent, premultiplied output. Keep the palette warm even at
// low coverage so the edges of the bends never cast grey on the paper.
const colorBends = `
uniform vec2 pointer;
void main(){
  float t = time * .115;
  vec2 p = vUv * 2. - 1. + pointer * .025;
  vec2 rp = mat2(.80,.60,-.60,.80)*p;
  vec2 q = vec2(rp.x * resolution.x/resolution.y, rp.y) / 1.22;
  q /= .5 + .2 * dot(q,q);
  vec2 shift = vec2(.2*cos(t)-7.56);
  q += shift + (pointer-rp)*.045;
  vec3 colors[3];
  colors[0]=vec3(1.,.43,.11);
  colors[1]=vec3(1.,.71,.44);
  colors[2]=vec3(.97,.31,.055);
  vec3 sum = vec3(0.);
  float cover = 0.;
  float weight = 0.;
  for(int i=0; i<3; i++){
    q -= .01;
    vec2 r = sin(1.5*q.yx + 2.*cos(q));
    vec2 warped = mix(q-shift,r,.78);
    float m = length(warped + sin(5.*warped.y - 3.*t + float(i))*.25);
    float w = 1.-exp(-5.5/exp(5.5*m));
    sum += colors[i]*w;
    weight += w;
    cover = max(cover,w);
  }
  float a = cover * .32;
  gl_FragColor = vec4(sum/max(weight,.001)*a, a);
}`

const orb = `
void main(){
  vec2 p = (vUv-.5)*2.;
  float a = atan(p.y,p.x);
  float t = time*.47;
  float r = .76+.013*sin(3.*a+t)+.012*cos(2.*a-1.3*t);
  float d = abs(length(p)-r);
  vec2 head = vec2(cos(t),-sin(t));
  float lag = atan(head.x*p.y-head.y*p.x, dot(p,head));
  float trail = smoothstep(0.,.35,lag)*exp(-max(lag,0.)*2.6);
  float shine = 1.25/(1.+5.*pow(distance(p,r*head),2.))+.6*trail;
  float ring = 1./(1.+32.*d);
  float bloom = .3/(1.+170.*d*d);
  vec3 col = mix(vec3(1.,.30,.045),vec3(1.,.68,.36),cos(a+2.*t)*.5+.5);
  col = mix(col,vec3(1.,.97,.86),shine*.54*ring);
  float alpha = (ring*(.35+.55*shine)+bloom)*(1.-smoothstep(.06,.23,d));
  gl_FragColor = vec4(col*alpha,alpha);
}`

function plane(renderer, fragment, extra = {}) {
  const scene = new Scene()
  const camera = new OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms = {...extra, time:{value:0}, pointer:{value:new Vector2()}, resolution:{value:new Vector2()}}
  scene.add(new Mesh(new PlaneGeometry(2,2), new ShaderMaterial({
    uniforms,
    vertexShader:`varying vec2 vUv;
    void main(){vUv=uv; gl_Position=vec4(position,1.);}`,
    fragmentShader:'uniform float time; uniform vec2 resolution; varying vec2 vUv;\n'+fragment
  })))
  return (ms, pointer) => {
    renderer.getDrawingBufferSize(uniforms.resolution.value)
    uniforms.time.value = ms/1000
    uniforms.pointer.value.lerp(pointer, .09)
    renderer.render(scene,camera)
  }
}

// Static CSS and the local knot poster remain in place if WebGL is unavailable.
function layer(selector, init, cap, fps) {
  const canvas = document.querySelector(selector)
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:init===glassKnot,powerPreference:'low-power'})
  if (!gl) return () => {}
  const renderer = new WebGLRenderer({canvas,context:gl,alpha:true})
  renderer.setClearColor(0,0)
  const draw = init(renderer)
  let last = -Infinity, dirty = true
  new ResizeObserver(()=>{dirty=true}).observe(canvas)
  canvas.addEventListener('webglcontextlost',()=>canvas.classList.remove('ready'))
  canvas.addEventListener('webglcontextrestored',()=>{dirty=true})
  return (ms, param) => {
    if (gl.isContextLost() || (!dirty && ms>=last && ms-last < 1000/fps-.5)) return
    if (dirty) {
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      const ratio = Math.min(devicePixelRatio,cap/Math.max(w,h))
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
      dirty = false
    }
    last = ms
    draw(ms,param)
    canvas.classList.add('ready')
  }
}

const pointer = new Vector2()
window.addEventListener('pointermove',e=>{
  if (e.pointerType==='mouse') pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
},{passive:true})
const bends = layer('.color-bends', r=>plane(r,colorBends), 800, 24)
const knot = layer('.knot',glassKnot, 900, 60)
let ring
window.kovrekVisuals = (ms, clock, period, hero, contact) => {
  bends(ms,pointer)
  if (hero) knot(clock,period)
  if (contact) {
    ring ??= layer('.orb',r=>plane(r,orb),360,30)
    ring(ms,pointer)
  }
}

let sector
window.kovrekSectorOrb = (ms, turn) => {
  sector ??= layer('.sector-orb', r=>sectorOrb(r,plane), 760, 40)
  sector(ms,turn)
}
