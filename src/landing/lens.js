/*! Flex Carousel lens adapted for MaatUp. Copyright (c) 2026 David Haz.
 * MIT + Commons Clause. See assets/s03/React-Bits-LICENSE.txt.
 * React Bits 4c1952cc331503abf366deb89df63eaca81f74d3
 */
const preset = {width:.74, height:1.18, tilt:62, bend:.34, reach:.38, dispersion:.45}
const angle = preset.tilt * Math.PI / 180
const ca = Math.cos(angle), sa = Math.sin(angle)
const clamp = x => Math.min(1,Math.max(0,x))

// CSS pixels, positive Y upwards. Roundness 1 reduces the superellipse to e=2.
export function optics(width,height) {
  const hw = width*preset.width/2, hh = width*preset.height/2
  const inner = Math.max(4,preset.reach*(hw+hh)*.5)
  // In the square mobile viewport, leave room for labels at both ends
  // of the twist. Keep the liquid profile, scaling only its strength.
  const strength = Math.min(1,.45+.55*Math.max(0,width/height-1))
  const flow = preset.bend*(hw+hh)*.45*strength
  // Evaluate the same screen -> film mapping for pointer hit testing.
  function source(x,y) {
    const a = (ca*x+sa*y)/hw, b = (ca*y-sa*x)/hh
    const norm = Math.max(Math.hypot(a,b),1e-5)
    const dx = a/(hw*norm), dy = b/(hh*norm)
    const len = Math.max(1e-6,Math.hypot(dx,dy))
    const t = clamp(((norm-1)/len+inner)/(2.6*inner))
    const u = clamp((Math.abs(2*x/width)-.02)/.28)
    const force = Math.sign(x)*u*u*(3-2*u)*flow
    const nx = (ca*dx-sa*dy)/len, ny = (sa*dx+ca*dy)/len
    const spin = .35*force*16*t*t*(1-t)*(1-t)*nx
    return [x+ny*spin, y-nx*spin-force*t*t*t*(10+t*(6*t-15))]
  }
  return {width,height,hw,hh,inner,flow,source}
}

const vertex = `#version 300 es
uniform vec4 rect;
out vec2 uv;
void main(){
  uv=vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position=vec4(rect.xy+(2.0*uv-1.0)*rect.zw,0.,1.);
}`
const flat = `#version 300 es
precision highp float;
uniform sampler2D card;
uniform float caption,cutoff;
in vec2 uv;
out vec4 color;
void main(){
  color=texture(card,uv);
  if(uv.y<cutoff) color.rgb=mix(vec3(1.),color.rgb,caption);
}`

const liquid = `#version 300 es
// Flex Carousel optics, Copyright (c) 2026 David Haz. See assets/s03/React-Bits-LICENSE.txt
precision highp float;
uniform sampler2D film;
uniform vec2 size,halfLens,axis,filmSize;
uniform float reach,flow,dispersion;
in vec2 uv;
out vec4 color;
vec2 limited(vec2 delta,vec2 pixels){
  return delta * min(1.,3./max(.0001,length(delta*pixels)));
}
void main(){
  mat2 turn=mat2(axis,vec2(-axis.y,axis.x));
  vec2 point=(uv-.5)*size;
  vec2 p=point*turn;
  vec2 k=max(abs(p)/halfLens,vec2(.00001));
  float radius=length(k);
  vec2 gradient=k*sign(p)/(halfLens*radius);
  float g=max(.000001,length(gradient));
  float edge=(radius-1.)/g;
  vec2 n=turn*(gradient/g);
  vec2 tangent=vec2(-n.y,n.x);
  float t=clamp((edge+reach)/(reach*2.6),0.,1.);
  float ramp=t*t*t*(10.+t*(6.*t-15.));
  float slope=16.*t*t*(1.-t)*(1.-t);
  float side=sign(point.x)*smoothstep(.02,.3,abs(point.x)*2./size.x);
  float v=side*flow;
  vec2 offset=vec2(0.,-v*ramp)-.35*tangent*tangent.y*slope*v;
  vec2 sampleAt=.5+(point+offset)/filmSize;
  vec2 pixels=vec2(textureSize(film,0));
  vec2 dx=limited(dFdx(sampleAt),pixels),dy=limited(dFdy(sampleAt),pixels);
  color=textureGrad(film,sampleAt,dx,dy);
  float spread=v*slope*dispersion/size.y;
  float fringe=abs(spread)*pixels.y;
  if(fringe>.25){
    vec3 sum=vec3(0.),weights=vec3(0.);
    for(int i=0;i<12;i++){
      float s=float(i)/11.;
      vec3 w=max(vec3(0.),1.-2.6*abs(s-vec3(.15,.50,.85)));
      sum+=w*textureGrad(film,sampleAt+vec2(0.,(s-.5)*spread),dx,dy).rgb;
      weights+=w;
    }
    color.rgb=mix(color.rgb,sum/weights,smoothstep(.25,1.5,fringe));
  }
}`

// Cache the portraits and both labels at display resolution. Drawing the labels
// into the same texture keeps their baseline attached throughout the distortion.
function tile(image, labels, dim) {
  const {cardWidth:w,cardHeight:h,margin}=dim
  const buffer=document.createElement('canvas')
  // Supersample type before the two bilinear sampling passes.
  const density=2
  buffer.width=Math.ceil(w*density)
  buffer.height=Math.ceil((h+2*margin)*density)
  const ctx=buffer.getContext('2d',{alpha:false})
  ctx.scale(buffer.width/w,buffer.height/(h+2*margin))
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,w,h+margin*2)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(0,margin,w,h,11)
  ctx.clip()
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,0,margin,w,h)
  ctx.restore()
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  labels.forEach((text,i)=>{
    const style=getComputedStyle(text)
    ctx.fillStyle=style.color
    ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
    ctx.letterSpacing=style.letterSpacing
    ctx.fillText(text.textContent.toLocaleUpperCase('pt-BR'),w/2,
      i ? h+margin+dim.bottom : margin-dim.top)
  })
  return buffer
}

function program(gl,fragment,uniforms) {
  const handle=gl.createProgram()
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(handle,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(handle)
  if(!gl.getProgramParameter(handle,gl.LINK_STATUS)){
    const message=gl.getProgramInfoLog(handle)
    gl.deleteProgram(handle)
    throw new Error(message)
  }
  const locations=Object.fromEntries(uniforms.split(' ').map(k=>[k,gl.getUniformLocation(handle,k)]))
  return {handle,...locations}
}

export function createLens(canvas, originals) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false})
  if (!gl) return null
  const strip=program(gl,flat,'rect caption cutoff')
  const effect=program(gl,liquid,'rect size halfLens axis reach flow dispersion filmSize')
  const fbo=gl.createFramebuffer()
  const cards=new Map()
  function texture(){
    const tex=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    return tex
  }
  const film=texture()
  let filmWidth
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
  gl.clearColor(1,1,1,1)
  function discard(){
    cards.forEach(tex=>gl.deleteTexture(tex))
    cards.clear()
  }
  function resize(dim){
    const {width,height,dpr,hw,hh,inner,flow,margin,cardHeight}=dim
    canvas.width=Math.round(width*dpr)
    canvas.height=Math.round(height*dpr)
    // Overscan protects against CLAMP_TO_EDGE smearing the last screen column.
    filmWidth=canvas.width+2*Math.ceil(flow*.18*dpr)
    gl.bindTexture(gl.TEXTURE_2D,film)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,filmWidth,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,film,0)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.useProgram(effect.handle)
    gl.uniform4f(effect.rect,0,0,1,1)
    gl.uniform2f(effect.size,width,height)
    gl.uniform2f(effect.filmSize,width*filmWidth/canvas.width,height)
    gl.uniform2f(effect.axis,ca,sa)
    gl.uniform2f(effect.halfLens,hw,hh)
    gl.uniform1f(effect.reach,inner)
    gl.uniform1f(effect.flow,flow)
    gl.uniform1f(effect.dispersion,preset.dispersion*.12)
    gl.useProgram(strip.handle)
    gl.uniform1f(strip.cutoff,margin/(cardHeight+margin*2))
    discard()
    for(const [id,element] of originals){
      const photo=element.querySelector('img')
      const baked=tile(photo,[...element.querySelectorAll('.fc-label,.fc-title')],dim)
      cards.set(id,texture())
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,baked)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
  }
  function draw(slots,{width,height,cardWidth,cardHeight,margin},scale){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.viewport(0,0,filmWidth,canvas.height)
    const span=width*filmWidth/canvas.width
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(strip.handle)
    for(const {id,x,caption} of slots){
      gl.bindTexture(gl.TEXTURE_2D,cards.get(id))
      gl.uniform4f(strip.rect,x*2/span,0,cardWidth*scale/span,(cardHeight+2*margin)*scale/height)
      gl.uniform1f(strip.caption,caption)
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.bindTexture(gl.TEXTURE_2D,film)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.useProgram(effect.handle)
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  }
  function destroy(){
    discard()
    gl.deleteTexture(film)
    gl.deleteFramebuffer(fbo)
    gl.deleteProgram(strip.handle)
    gl.deleteProgram(effect.handle)
  }
  return {resize,draw,destroy}
}
