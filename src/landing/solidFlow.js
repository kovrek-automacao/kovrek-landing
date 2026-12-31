import {
  AgXToneMapping, BufferGeometry, Color, DirectionalLight, InstancedMesh,
  InstancedBufferAttribute, InterleavedBuffer, InterleavedBufferAttribute,
  Matrix4, Mesh, MeshPhysicalMaterial, PlaneGeometry, ShaderMaterial, PerspectiveCamera, PMREMGenerator, Scene,
  Vector2, WebGLRenderer
} from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {cornerRadius,slab,stage} from './ribbon.mjs'

// The slabs only cast on one another. Inverse projection onto the preceding
// rounded face keeps the penumbra attached at every resolution, without a
// depth prepass or a screen-space shadow on the paper.
function satin(cursor) {
  const material=new MeshPhysicalMaterial({
    roughness:.35,clearcoat:.42,clearcoatRoughness:.23,specularIntensity:1.1,dithering:true
  })
  material.onBeforeCompile=shader=>{
    shader.uniforms.uCursor={value:cursor}
    const varyings=`
      varying vec3 vNeighbor;
      varying vec3 vShadow;
      varying vec3 vPlate;
      varying float vBevel;
      varying vec2 vFace;
      varying float vPitch;
    `
    shader.vertexShader=`
      attribute vec3 prevX,prevY,prevN;
      ${varyings}
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vNeighbor=vec3(dot(prevX,mvPosition.xyz),dot(prevY,mvPosition.xyz),dot(prevN,mvPosition.xyz));
      // Project a second, broader penumbra away from the key light.
      vFace=position.xy;
      vPitch=smoothstep(370.,665.,instanceMatrix[3].x);
      vec3 ray=mvPosition.xyz-vec3(.044+.125*vPitch,-.085+.016*vPitch,0.)*length(instanceMatrix[0].xyz);
      vShadow=vec3(dot(prevX,ray),dot(prevY,ray),dot(prevN,ray));
      vPlate=mat3(instanceMatrix)*position/length(instanceMatrix[0].xyz);
      vBevel=1.-abs(normal.z);
    `)
    shader.fragmentShader='uniform vec2 uCursor;\n'+varyings+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=abs(vNeighbor.xy/vNeighbor.z)-${.5-cornerRadius};
      float d=max(length(max(q,0.))+min(max(q.x,q.y),0.)-${cornerRadius},0.);
      vec2 offset=abs(vShadow.xy/vShadow.z)-.39;
      float sdf=max(length(max(offset,0.))+min(max(offset.x,offset.y),0.)-.11,0.);
      float contact=exp(-d*35.);
      float soft=exp(-sdf*sdf*(15.+48.*vPitch));
      float light=smoothstep(-.14,.5,vPlate.y+.11*vPlate.x);
      float edge=smoothstep(.0,.65,vBevel);
      float border=smoothstep(.33,.50,max(abs(vFace.x),abs(vFace.y)));
      float shade=1.-(.075*contact+.89*soft)*(1.-light*(.34-.26*vPitch))*(1.-edge*.65);
      float bounce=border*(.24+.76*vPitch)*(1.-light);
      float lower=smoothstep(.12,.53,-vPlate.y);
      outgoingLight*=mix(1.14,2.75,light)*shade;
      outgoingLight+=diffuseColor.rgb*(.13*lower+.18*light*vPitch);
      outgoingLight+=diffuseColor.rgb*edge*.88+(.16+diffuseColor.rgb)*bounce*.46;
      // A broad, moving studio reflection, strongest on the upper bevel.
      vec3 box=normalize(vec3(-.55+uCursor.x*.2,.68+uCursor.y*.12,.18));
      float highlight=pow(max(0.,dot(reflect(-geometryViewDir,normal),box)),5.);
      float lip=smoothstep(.0,.58,vBevel)*smoothstep(-.09,.78,normal.y+.055*uCursor.y);
      float band=vPlate.y+.15*vPlate.x-.52-.06*uCursor.y;
      float wash=exp(-band*band*11.);
      outgoingLight+=vec3(1.,.98,.97)*(highlight*.34+lip*2.15+wash*.24)*shade;
      // Narrow softbox return where the upper faces turn almost edge-on.
      float rim=exp(-pow(max(0.,.5-max(abs(vFace.x),abs(vFace.y)))*16.,2.));
      outgoingLight+=vec3(.46,.46,.50)*rim*light*(1.-edge)*shade;
      #include <opaque_fragment>
    `).replace('#include <colorspace_fragment>',`
      #include <colorspace_fragment>
      // Match the medium-high contrast look used with AgX in Cycles.
      float grey=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
      gl_FragColor.rgb=(mix(vec3(grey),gl_FragColor.rgb,1.18+.08*vPitch)-.5)*1.12+.5;
    `)
  }
  return material
}

// Keep the grain fixed in screen space. Fade out to the existing page at
// the top and bottom of the canvas, leaving the type and controls untouched.
function stonePaper() {
  const material=new ShaderMaterial({
    depthWrite:false,
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }
    `,
    fragmentShader:`
      varying vec2 vUv;
      float hash(vec2 p) {
        vec3 a=fract(p.xyx*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=smoothstep(0.,1.,fract(p));
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=vUv*vec2(1.,.49);
        float mineral=(noise(p*28.)-.5)*.038+(noise(p*65.)-.5)*.022;
        float grain=(hash(gl_FragCoord.xy)-.5)*.042;
        float a=.74*smoothstep(0.,.2,min(vUv.y,1.-vUv.y));
        vec3 paper=vec3(.844,.85,.866)+mineral+grain-.036*length(vUv-.5);
        gl_FragColor=vec4(a*paper,a);
      }
    `
  })
  const paper=new Mesh(new PlaneGeometry(2,2),material)
  paper.frustumCulled=false
  // Test depth last so the fragments hidden by the plates are skipped.
  paper.renderOrder=1
  return paper
}

export function createSolidFlow(canvas) {
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true,depth:true,powerPreference:'low-power'})
  if(!context)return null
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.toneMapping=AgXToneMapping
  renderer.toneMappingExposure=2**(-.38)
  renderer.setClearColor(0,0)
  const scene=new Scene()
  const camera=new PerspectiveCamera()
  const near=1000, k=near/stage.focal
  const top=(stage.cy-stage.top)*k
  camera.projectionMatrix.makePerspective(-stage.cx*k,(stage.width-stage.cx)*k,
    top,top-stage.height*k,near,6000)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const generator=new PMREMGenerator(renderer)
  const room=new RoomEnvironment()
  const env=generator.fromScene(room,.04,.1,100,{size:128})
  scene.environment=env.texture
  scene.environmentIntensity=.36
  room.dispose()
  generator.dispose()

  const key=new DirectionalLight(0xfff6ef,4.3)
  const rim=new DirectionalLight(0xf6f8ff,3.1)
  rim.position.set(.16,1,-.95)
  const paper=stonePaper()
  scene.add(paper,key,rim)
  const {vertices,indices}=slab()
  const buffer=new InterleavedBuffer(new Float32Array(vertices),6)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new InterleavedBufferAttribute(buffer,3,0))
  geometry.setAttribute('normal',new InterleavedBufferAttribute(buffer,3,3))
  geometry.setIndex(indices)
  const cursor=new Vector2()
  const material=satin(cursor)
  const metal=new MeshPhysicalMaterial({metalness:.86,roughness:.32})
  // The metal chips have a narrow specular edge independent of the face.
  metal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=vec3(.86+1.75*smoothstep(.70,.96,normal.y))*max(0.,normal.y);
      #include <opaque_fragment>
    `)
  }
  const plates=new InstancedMesh(geometry,material,64)
  const chips=new InstancedMesh(geometry,metal,32)
  const prevX=new InstancedBufferAttribute(new Float32Array(plates.count*3),3)
  const prevY=new InstancedBufferAttribute(new Float32Array(plates.count*3),3)
  const prevN=new InstancedBufferAttribute(new Float32Array(plates.count*3),3)
  geometry.setAttribute('prevN',prevN)
  geometry.setAttribute('prevX',prevX)
  geometry.setAttribute('prevY',prevY)
  plates.frustumCulled=chips.frustumCulled=false
  scene.add(plates,chips)
  const matrix=new Matrix4(),color=new Color()
  function place(mesh,p,i,thickness=1) {
    const {u,v,n,center,size:s}=p
    matrix.set(
      u[0]*s,v[0]*s,n[0]*s*thickness,center[0],
      u[1]*s,v[1]*s,n[1]*s*thickness,center[1],
      u[2]*s,v[2]*s,n[2]*s*thickness,center[2],
      0,0,0,1)
    mesh.setMatrixAt(i,matrix)
  }
  // Intersect the camera ray P with the preceding plane (N,C). Its local
  // U coordinate is dot(P,U*dot(N,C)-N*dot(U,C)) / (side*dot(P,N)).
  // Precompute the two numerators per instance; divide after interpolation.
  function shadowAxis(attr,i,axis,p,distance) {
    const {center:c,n,size}=p
    const offset=c[0]*axis[0]+c[1]*axis[1]+c[2]*axis[2]
    attr.setXYZ(i,(axis[0]*distance-n[0]*offset)/size,
      (axis[1]*distance-n[1]*offset)/size,(axis[2]*distance-n[2]*offset)/size)
  }
  const graphite=[0x999a9d,0xb2b2b4,0xa4a5a7]
  function draw(frame,particles,tilt,pointer) {
    cursor.set(pointer*.002-1,tilt)
    key.position.set(-.72+cursor.x*.12,1,.52+cursor.y*.18)
    plates.count=frame.length
    chips.count=particles.length
    for(let i=0;i<frame.length;i++){
      const p=frame[i]
      place(plates,p,i)
      plates.setColorAt(i,color.set(p.color))
      if(!i){
        prevX.setXYZ(i,0,0,2)
        prevY.setXYZ(i,0,0,2)
        prevN.setXYZ(i,0,0,1)
        continue
      }
      const a=frame[i-1], {n,center:c}=a
      const distance=n[0]*c[0]+n[1]*c[1]+n[2]*c[2]+a.size*.0245
      shadowAxis(prevX,i,a.u,a,distance)
      shadowAxis(prevY,i,a.v,a,distance)
      prevN.setXYZ(i,...n)
    }
    particles.forEach((p,i)=>{
      place(chips,p,i,.13/.049)
      chips.setColorAt(i,color.set(graphite[i%3]))
    })
    plates.instanceMatrix.needsUpdate=chips.instanceMatrix.needsUpdate=true
    plates.instanceColor.needsUpdate=chips.instanceColor.needsUpdate=true
    prevX.needsUpdate=prevY.needsUpdate=prevN.needsUpdate=true
    renderer.setViewport(0,0,canvas.width,canvas.height)
    renderer.render(scene,camera)
  }
  return {draw,dispose(){
    plates.dispose()
    chips.dispose()
    paper.geometry.dispose()
    paper.material.dispose()
    geometry.dispose()
    material.dispose()
    metal.dispose()
    env.dispose()
    renderer.dispose()
  }}
}
