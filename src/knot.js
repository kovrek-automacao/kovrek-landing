import { Curve, Vector3, Quaternion, OrthographicCamera, Mesh, Scene, TubeGeometry,
  ShaderMaterial, WebGLRenderTarget, Vector2 } from 'three'

// Five bends over two revolutions. The closed frame keeps the highlights
// continuous over the join. Shape inspired by Glass Knot Vortex (Spline).
class Vortex extends Curve {
  getPoint(t, out = new Vector3()) {
    const a = t * 2 * Math.PI
    const radius = 1.04 + .46 * Math.cos(5 * a)
    return out.set(radius * Math.cos(2*a), radius * Math.sin(2*a), .64 * Math.sin(5*a))
  }
}

const vertexShader = `
varying vec3 n;
varying vec3 pos;
void main() {
  n = normalMatrix * normal;
  pos = (modelViewMatrix * vec4(position,1.)).xyz;
  gl_Position = projectionMatrix * vec4(pos,1.);
}`

// A white studio with strip lights, flags and an amber bounce card.
// Pass one captures the other strands. Pass two refracts that image through
// the cylinder, tinting the longer paths more strongly at grazing angles.
const fragmentShader = `
varying vec3 n;
varying vec3 pos;
uniform vec2 resolution;
uniform sampler2D behind;
uniform bool secondPass;

float strip(float d, float w, float softness) {
  return 1. - smoothstep(w, w + softness, abs(d));
}

vec3 studio(vec3 r) {
  float h = r.y + .32*r.x - .17*pos.y;
  float x = r.x - .26*r.z + .12*pos.x;
  vec3 c = mix(vec3(.95,.47,.22),vec3(.93,.95,1.),smoothstep(-.98,.7,h));
  c = mix(c,vec3(.26,.15,.1),.83*strip(h+.54,.065,.24));
  c = mix(c,vec3(.19,.175,.17),.89*strip(x+.64,.09,.215));
  c = mix(c,vec3(1.,.35,.04),.85*strip(x-.7,.065,.24));
  c += vec3(.63,.68,.78)*strip(h-.65,.085,.07);
  c += vec3(.95)*strip(x+.43,.018,.045);
  c += vec3(.74)*strip(h+.76,.02,.05);
  return c;
}

void main() {
  vec3 N = normalize(n);
  vec3 I = normalize(vec3(.12*pos.xy, -1.));
  float edge = 1. - clamp(dot(N,-I),0.,1.);
  vec3 R = reflect(I,N);
  vec3 T = refract(I,N,1./1.49);
  vec3 bounce = reflect(T,normalize(vec3(-N.xy,N.z)));
  vec3 transmitted = mix(studio(bounce),vec3(1.,.965,.93),.34);
  if (secondPass) {
    vec2 uv = gl_FragCoord.xy/resolution;
    vec2 offset = T.xy * (.31 - .15*edge);
    vec4 back = texture2D(behind,uv + offset);
    transmitted = mix(transmitted,back.rgb * vec3(1.,.92,.85),.7*back.a);
  }
  vec3 tint = mix(vec3(1.,.97,.95),vec3(1.,.39,.075),smoothstep(.01,.88,edge));
  vec3 glass = transmitted * tint;
  float seam = strip(edge-.615,.008,.075);
  glass *= 1.-.32*seam;
  glass += vec3(.13,.12,.11)*strip(edge-.47,.018,.065);
  vec3 reflection = studio(R);
  vec3 col = mix(glass,reflection,.11+.85*pow(edge,2.4));
  col += 1.05*max(reflection-1.,0.);
  col += vec3(.32,.3,.29)*strip(edge-.79,.016,.07);
  col *= 1.-.25*smoothstep(.85,1.,edge);
  col *= 1.+.125*(pos.z+5.);
  gl_FragColor = vec4(col,1.);
}`

const axis = () => new Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize()
export function glassKnot(renderer) {
  const scene = new Scene()
  const camera = new OrthographicCamera(-1.82,1.82,1.82,-1.82,.1,12)
  camera.position.z = 5
  const target = new WebGLRenderTarget(1,1)
  const uniforms = {
    behind:{value:null}, secondPass:{value:false}, resolution:{value:new Vector2()}
  }
  const knot = new Mesh(new TubeGeometry(new Vortex(), 384, .185, 48, true),
    new ShaderMaterial({uniforms, vertexShader, fragmentShader}))
  scene.add(knot)
  knot.rotation.set(.19, .10, .06)
  const base = knot.quaternion.clone()
  const turn = new Quaternion()
  let pivot = axis(), lap = 0
  const drift = new Vector3(.2,.85,.36).normalize()
  return (time, period) => {
    const cycle = Math.floor(time/period)
    if (cycle !== lap) {
      lap = cycle
      pivot = axis()
    }
    const t = time%period/period
    // A whole turn ends on the same quaternion orientation. Change the axis
    // there, near zero velocity. The slower precession continues across turns.
    const progress = t - Math.sin(2*Math.PI*t)/(2*Math.PI)
    knot.quaternion.setFromAxisAngle(drift, .33*Math.sin(time*.00046)).multiply(base)
    knot.quaternion.multiply(turn.setFromAxisAngle(pivot, 2*Math.PI*progress))
    const res = renderer.getDrawingBufferSize(uniforms.resolution.value)
    target.setSize(Math.ceil(res.x*.75),Math.ceil(res.y*.75))
    uniforms.behind.value = null
    uniforms.secondPass.value = false
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    uniforms.secondPass.value = true
    uniforms.behind.value = target.texture
    renderer.render(scene,camera)
  }
}
