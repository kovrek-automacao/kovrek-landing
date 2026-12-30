function e(e,t){let n=matchMedia(`(max-width:800px), (pointer:coarse)`),r=e.getContext(`webgl2`,{alpha:!0,antialias:!0,powerPreference:`low-power`});if(!r)return;let i=r.createProgram();for(let[e,t]of[[r.VERTEX_SHADER,`#version 300 es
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
`],[r.FRAGMENT_SHADER,`#version 300 es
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
`]]){let n=r.createShader(e);r.shaderSource(n,t),r.compileShader(n),r.attachShader(i,n),r.deleteShader(n)}if(r.linkProgram(i),!r.getProgramParameter(i,r.LINK_STATUS)){r.deleteProgram(i);return}r.useProgram(i),r.enable(r.DEPTH_TEST);let a=Object.fromEntries([`time`,`blend`,`gaze`,`travel`].map(e=>[e,r.getUniformLocation(i,e)])),o=new Float32Array(50634),s=new Uint16Array(149760);for(let e=0;e<=96;e++)for(let t=0;t<=260;t++){let n=t+e*261;o.set([t/260,e/96],n*2),t<260&&e<96&&s.set([n,n+1,n+260+1,n+1,n+260+2,n+260+1],(t+e*260)*6)}function c(e,t){let n=r.createBuffer();return r.bindBuffer(e,n),r.bufferData(e,t,r.STATIC_DRAW),n}let l=c(r.ARRAY_BUFFER,o),u=c(r.ELEMENT_ARRAY_BUFFER,s),d=r.getAttribLocation(i,`uv`);r.enableVertexAttribArray(d),r.vertexAttribPointer(d,2,r.FLOAT,!1,0,0);let f=[0,0],p=[0,0],m=[0,0],h=[0,0],g=0,_=0,v=1,y=0,b=0,x=!1,S=!0,C=0,w=!1;function T(){r.clear(r.COLOR_BUFFER_BIT|r.DEPTH_BUFFER_BIT),r.uniform1f(a.time,g),r.uniform2fv(a.blend,p),r.uniform2fv(a.gaze,h),r.uniform1f(a.travel,_),r.drawElements(r.TRIANGLES,s.length,r.UNSIGNED_SHORT,0)}function E(){!w&&S&&x&&!document.hidden&&!b&&(b=requestAnimationFrame(D))}function D(e){if(b=0,x&&S&&!document.hidden){if(e-C>(n.matches?48:31)){C&&v===1&&(y=e-C>75?y+1:0)===12&&(v=.68,O());let n=Math.min(64,e-C)/1e3;C=e,g+=n;for(let e=0;e<2;e++)h[e]+=(m[e]-h[e])*(1-Math.exp(-n*4)),p[e]+=(f[e]-p[e])*(1-Math.exp(-n*5.2));_+=(Math.min(1,scrollY/t.offsetHeight)-_)*(1-Math.exp(-n*6)),T()}E()}}function O(){let t=Math.round(v*Math.min(n.matches?600:1200,e.clientWidth*Math.max(devicePixelRatio,1.3)));e.width=e.height=t,r.viewport(0,0,t,t),T()}function k(e){x&&!n.matches&&e.pointerType===`mouse`&&(m[0]=e.clientX/innerWidth*2-1,m[1]=e.clientY/innerHeight*2-1)}function A(){m.fill(0)}let j=new ResizeObserver(O),M=new IntersectionObserver(([e])=>{S=e.isIntersecting,E()});return j.observe(e),M.observe(t),t.addEventListener(`pointermove`,k),t.addEventListener(`pointerleave`,A),document.addEventListener(`visibilitychange`,E),O(),{update(e,t){let n=x;if(x=t,f[0]=Number(e===1),f[1]=Number(e===2),!x){if(cancelAnimationFrame(b),b=0,n)return;p[0]=f[0],p[1]=f[1],T()}E()},dispose(){w=!0,cancelAnimationFrame(b),j.disconnect(),M.disconnect(),t.removeEventListener(`pointermove`,k),t.removeEventListener(`pointerleave`,A),document.removeEventListener(`visibilitychange`,E),r.deleteBuffer(l),r.deleteBuffer(u),r.deleteProgram(i)}}}export{e as sculpture};