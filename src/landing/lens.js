// Texture coordinates travel with the tessellated plane. The same numerical
// lens projects vector separators, caption baselines and SVG fallback clips.
const start = .59
const span = .33
const widthGain = .085
const bow = .015
const stretch = .32

export function geometry(w, h) {
  const mobile=w<768
  const pitch = w*(mobile ? .61 : .19)
  const width = pitch - (mobile ? 10 : Math.min(14,w*.009))
  const height = Math.min(width*(mobile ? 1.37 : 1.47), (h-63)/1.34)
  function project(x, y) {
    const u=x*2/w, v=y*2/height
    const q=Math.max(0,(Math.abs(u)-start)/span)**2
    return [w/2+x+Math.sign(u)*q*(widthGain+bow*v*v)*w/2,h/2+y*(1+stretch*q)]
  }
  return {w,h,pitch,width,height,project,mobile}
}

const vertex = `#version 300 es
in vec2 point;
uniform vec2 viewport, size;
uniform float offset;
out vec2 local;
out vec2 uv;
void main() {
  local=point*size;
  vec2 p=2.*(local+vec2(offset,0.))/viewport;
  float q=max(0.,(abs(p.x)-${start})/${span});
  q*=q;
  float v=point.y*2.;
  p.x+=sign(p.x)*q*(${widthGain}+${bow}*v*v);
  p.y*=1.+${stretch}*q;
  gl_Position=vec4(p.x,-p.y,0.,1.);
  // Keep original proportions in the centre. Pull highlights apart near the edges.
  vec2 crop=min(vec2(1.),vec2(size.x/size.y*4./3.,size.y/size.x*.75));
  uv=.5+point*crop;
  uv.y-=.038*q*v*(1.-v*v);
}`
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec2 local;
uniform vec2 size;
uniform sampler2D photo;
out vec4 outColor;
void main(){
  vec2 edge=abs(local)-size*.5+11.;
  float d=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-11.;
  float a=1.-smoothstep(-fwidth(d),0.,d);
  outColor=vec4(texture(photo,uv).rgb*a,a);
}`

export function lens(canvas,images) {
  const gl=canvas.getContext('webgl2',{antialias:false,depth:false,alpha:true})
  if (!gl) return null
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  const names=['viewport','size','offset']
  const [viewport,size,offset]=names.map(n=>gl.getUniformLocation(program,n))
  const mesh=[]
  const cols=64,rows=24
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const x=i/cols-.5,y=j/rows-.5,X=x+1/cols,Y=y+1/rows
    mesh.push(x,y,X,y,X,Y,x,y,X,Y,x,Y)
  }
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW)
  const a=gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
  const textures=images.map(img=>{
    const tex=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
    return tex
  })
  return {
    begin({w,h,width,height}){
      const scale=Math.min(2,devicePixelRatio,3200/w)
      const W=Math.round(w*scale),H=Math.round(h*scale)
      if(canvas.width!==W||canvas.height!==H){
        canvas.width=W
        canvas.height=H
        gl.viewport(0,0,W,H)
      }
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(viewport,w,h)
      gl.uniform2f(size,width,height)
    },
    draw(index,x){
      gl.uniform1f(offset,x)
      gl.bindTexture(gl.TEXTURE_2D,textures[index])
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/2)
    },
    destroy(){
      textures.forEach(t=>gl.deleteTexture(t))
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
    }
  }
}

// Sample a rounded contour for the clip path when WebGL is unavailable.
export function contour({width,height,project},x){
  const points=[]
  for(let i=0;i<4;i++){
    const a=Math.PI*(i-1)/2, b=a+Math.PI/2
    const dx=width/2-11, dy=height/2-11
    const sx=Math.round(Math.cos(a)),sy=Math.round(Math.sin(a))
    const tx=Math.round(Math.cos(b)),ty=Math.round(Math.sin(b))
    for(let j=0;j<32;j++){
      const t=j/16-1
      points.push(project(x+(sx+tx*t)*dx+sx*11,(sy+ty*t)*dy+sy*11))
    }
    for(let j=0;j<=6;j++){
      const angle=a+(b-a)*j/6
      points.push(project(x+(sx+tx)*dx+Math.cos(angle)*11,(sy+ty)*dy+Math.sin(angle)*11))
    }
  }
  return 'M'+points.join('L')+'Z'
}
