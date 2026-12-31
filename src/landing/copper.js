// Parametric copper veil. Columns run across the viewport, rows from back
// to front so folds composite in depth order without a per-frame sort.
const vertex = `#version 300 es
precision highp float;
uniform float time;
uniform float illumination;
uniform bool dust;
uniform float pixel;
in vec2 grid;
out float scatter;

vec3 seed(float index) {
  vec3 p = fract(vec3(index) * vec3(.1031,.1030,.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
}
out vec2 uv;
out vec3 normal;
out float light;

void main() {
  float x = grid.x, z = grid.y;
  float t = time * .39;
  // A fine halo carried along the same surface, stable from frame to frame.
  float spread = 0.;
  scatter = 0.;
  if (dust) {
    vec3 s = seed(float(gl_VertexID));
    vec3 r = seed(float(gl_VertexID)+917.);
    x = 2.*fract(s.x + time*.014)-1.;
    z = 2.*s.y-1.;
    spread = (s.z+r.z-1.)*(.12+abs(x)*.55);
    scatter = (.10+.21*r.y) * (1.-smoothstep(.63,1.,abs(x)));
    gl_PointSize = (1.2+1.65*pow(r.x,5.))*pixel;
  }
  float bend = 3.*x - .76*t;
  float twist = 4.*x + t;
  float a = 3.45*x + 3.25*z + t + .68*sin(bend);
  float b = 4.1*x - 2.4*z - .68*t + .63*cos(twist);
  float c = 7.8*x + 1.8*z - .8*t + .6;
  float d = 3.6*x + .72*t;
  float e = 6.5*x - 1.3*t;
  float f = 10.*x + 5.*z + .57*t;
  float g = 6.*x - 5.6*z + .83*t;
  float h = .165*sin(a) + .125*sin(b) + .058*cos(c) +
    .063*cos(d) + .046*sin(e) + .027*sin(f) + .052*sin(g);
  // Partial derivatives keep the normal continuous through the folds.
  float dx = .165*cos(a)*(3.45+2.04*cos(bend)) + .125*cos(b)*(4.1-2.52*sin(twist))
    - .058*7.8*sin(c) - .063*3.6*sin(d) + .046*6.5*cos(e) + .27*cos(f) + .312*cos(g);
  float dz = .165*3.25*cos(a) - .3*cos(b) - .058*1.8*sin(c) + .135*cos(f) - .052*5.6*cos(g);
  normal = normalize(vec3(-dx*.34, 1., -dz*1.5));
  uv = grid;
  light = .5 + .5*sin(5.3*x + 1.4*z - illumination*.7);
  gl_Position = vec4(x, (h+spread)*1.7, 0., 1.);
}`

const fragment = `#version 300 es
precision highp float;
uniform bool dust;
in float scatter;
in vec2 uv;
in vec3 normal;
in float light;
out vec4 color;

void main() {
  if (dust) {
    vec2 p = gl_PointCoord-.5;
    color = vec4(.78,.26,.035,scatter*(1.-smoothstep(0.,.25,dot(p,p))));
    return;
  }
  vec3 n = normalize(normal);
  float x = uv.x, z = uv.y;
  float facing = abs(n.z);
  float rim = exp(-13.*facing);
  float sheen = pow(max(0.,dot(n,normalize(vec3(-.6,.68,.43)))),12.);
  float reflection = abs(facing-.33+.42*n.x);
  float glint = exp(-11.*reflection);
  float density = 1. - smoothstep(.38,1.,abs(x)+.045*abs(z));
  density *= 1. - smoothstep(.58,1.,abs(z));
  float thread = z * 61. + 1.5*sin(z*11. + x*2.) + .45*sin(25.*z-4.*x);
  float silk = cos(6.283185*thread)*(1.-smoothstep(.10,.49,fwidth(thread)));
  float rough = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  vec3 copper = mix(vec3(.48,.078,.008),vec3(1.,.60,.32),smoothstep(.22,.86,facing));
  copper += vec3(.28,.22,.12) * (sheen + light*.22);
  copper = mix(copper,vec3(1.,.92,.56),glint*(.26+.78*light));
  copper += vec3(.30,.09,.025)*exp(-5.*reflection);
  copper += vec3(.093,.074,.05)*silk + .06*rough;
  float alpha = (.39 + .5*(1.-facing) + .22*rim + .05*silk) * density;
  color = vec4(copper,alpha);
}`

export function createCopper(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha:false, depth:false, antialias:true, powerPreference:'low-power',
    failIfMajorPerformanceCaveat:true
  })
  if (!gl) return null
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return null
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  const time = gl.getUniformLocation(program,'time')
  const illumination = gl.getUniformLocation(program,'illumination')
  const dust = gl.getUniformLocation(program,'dust')
  const pixel = gl.getUniformLocation(program,'pixel')
  const small = canvas.clientWidth < 700
  const columns = small ? 144 : 256, rows = small ? 96 : 128
  const points = new Float32Array((columns+1)*(rows+1)*2)
  const indices = new Uint16Array(columns*rows*6)
  let i = 0
  for(let y=0;y<=rows;y++) {
    for(let x=0;x<=columns;x++) {
      const p = y*(columns+1)+x
      points[p*2] = 2*x/columns-1
      points[p*2+1] = 2*y/rows-1
      if (y===rows || x===columns) continue
      const q = p+columns+1
      indices.set([p,p+1,q,q,p+1,q+1],i)
      i += 6
    }
  }
  const buffer = (target, data) => {
    const b = gl.createBuffer()
    gl.bindBuffer(target,b)
    gl.bufferData(target,data,gl.STATIC_DRAW)
    return b
  }
  const mesh = buffer(gl.ARRAY_BUFFER,points)
  const faces = buffer(gl.ELEMENT_ARRAY_BUFFER,indices)
  const grid = gl.getAttribLocation(program,'grid')
  gl.enableVertexAttribArray(grid)
  gl.vertexAttribPointer(grid,2,gl.FLOAT,false,0,0)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(1,1,1,1)
  return {
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight
      // Cap the backing store, especially on high-density phones.
      const pixels = w < 700 ? 850000 : 2400000
      const scale = Math.min(devicePixelRatio, 2.5, Math.sqrt(pixels / (w*h)))
      canvas.width = Math.max(1, Math.round(w*scale))
      canvas.height = Math.max(1, Math.round(h*scale))
    },
    draw(seconds, light) {
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(time,seconds)
      gl.uniform1f(illumination,light)
      gl.uniform1i(dust,1)
      gl.uniform1f(pixel,Math.min(1.8,Math.max(1,canvas.width/1300)))
      gl.drawArrays(gl.POINTS,0,Math.min(small ? 8000 : 26000,canvas.width*14))
      gl.uniform1i(dust,0)
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
    },
    dispose() {
      gl.deleteBuffer(mesh)
      gl.deleteBuffer(faces)
      gl.deleteProgram(program)
    }
  }
}
