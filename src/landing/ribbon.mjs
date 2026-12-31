// Studio coordinates from tools/render_ribbon.py. The canvas is a crop of
// the full 1440 x 900 frame. Dimensions and camera distances are in mm.
export const stage={width:1440,top:90,height:705.6,cx:720,cy:450,focal:2850}
const {cx,cy,focal}=stage
const rad=Math.PI/180
const pigments=['#af6051','#a55a6d','#8b6ca0','#587ca1']
const colours=[
  ['#ffedea','#e7aaa0','#955348','#653330'],
  ['#ffebf4','#e1a3b1','#944457','#542433'],
  ['#f8eafa','#c7b0d0','#795789','#462b51'],
  ['#edf7ff','#a7bfd8','#436384','#203851']
]

// Screen X, Y, depth, and the two derivatives with respect to X.
const spine=[
  [0,    310, 3040, -.69,  .06],
  [810,  423, 3300,  .00,  .10],
  [919,  374, 3310,  .00, -.06],
  [1180, 575, 3150,  .67, -.48],
  [1580, 677, 3040,  .11, -.12]
]
// Continuous plate index -> projected X.
const spacing=[
  [-5, -366], [-2, -204], [3, 54], [7, 245], [9, 373], [12, 538],
  [16, 664], [20, 793], [23, 919], [25, 988], [29, 1081],
  [31, 1151], [33, 1286], [34, 1389], [35, 1568], [37, 1760], [39, 1992]
]
// Screen X, side, twist, opening, bank.
const frames=[
  [-400, 214,  90, 33, -5],
  [-205, 218,  80, 32, -6],
  [  65, 221,  45, 30, -4],
  [ 285, 218,   7, 32, 18],
  [ 420, 226,   6, 33, 20],
  [ 540, 230,  29, 29, 11],
  [ 665, 224,  58, 23,  8],
  [ 755, 273,  76, 21, 14],
  [ 820, 265,  88, 20, 12],
  [ 876, 250,  82, 21,  4],
  [ 919, 288,  79, 24, -2],
  [ 988, 210,  52, 23,  8],
  [1081, 205,  18, 30, 27],
  [1160, 183,   2, 39, 33],
  [1240, 201,   1, 47, 29],
  [1295, 248,  -4, 54, 20],
  [1390, 274,  -9, 62, 14],
  [1548, 232, -20, 66,  6],
  [1770, 248, -50, 72,  0],
  [2000, 240, -79, 74, -7]
]

function cubic(a,b,m,n,t) {
  return a+t*(m+t*(3*(b-a)-2*m-n+t*(2*(a-b)+m+n)))
}

function spineAt(x) {
  let i=0
  while(i<spine.length-2 && x>spine[i+1][0]) i++
  const a=spine[i], b=spine[i+1], span=b[0]-a[0], t=(x-a[0])/span
  return [cubic(a[1],b[1],a[3]*span,b[3]*span,t),cubic(a[2],b[2],a[4]*span,b[4]*span,t)]
}

// Catmull-Rom with nonuniform knots. Compress the stack without shifting
// the height or orientation of the pivot as each successive tile passes.
function interpolate(knots,value) {
  let i=1
  while(i<knots.length-3 && value>knots[i+1][0]) i++
  const a=knots[i-1], b=knots[i], c=knots[i+1], d=knots[i+2]
  const span=c[0]-b[0], t=(value-b[0])/span
  const out=[]
  for(let k=1;k<b.length;k++) {
    const m=span*(c[k]-a[k])/(c[0]-a[0])
    const n=span*(d[k]-b[k])/(d[0]-b[0])
    out.push(cubic(b[k],c[k],m,n,t))
  }
  return out
}

// A rounded rectangular solid built as rings around a filleted profile.
// Local dimensions are fractions of the plate width.
export const cornerRadius=.065
const thickness=.049, bevel=.0156
export function slab() {
  const inset=.5-cornerRadius
  const vertices = [], indices = []
  const segments=12, ringSize=4*(segments+1)
  const rings=[]
  for (const sign of [-1,1]) {
    for(let i=0;i<=8;i++){
      const a=(sign<0?8-i:i)*Math.PI/16
      rings.push([cornerRadius-bevel+bevel*Math.cos(a),sign*(thickness/2-bevel+bevel*Math.sin(a)),Math.cos(a),sign*Math.sin(a)])
    }
  }
  for (const [r,z,n,nz] of rings) {
    for (let k=0;k<4;k++) {
      for(let i=0;i<=segments;i++){
        const a=(k+i/segments)*Math.PI/2, x=Math.cos(a), y=Math.sin(a)
        vertices.push((k===0||k===3 ? inset : -inset)+r*x,(k<2 ? inset : -inset)+r*y,z,x*n,y*n,nz)
      }
    }
  }
  const end=(rings.length-1)*ringSize
  for(let i=0;i<end;i++) {
    const j=(i+1)%ringSize===0?i+1-ringSize:i+1
    indices.push(i,j,j+ringSize,i,j+ringSize,i+ringSize)
  }
  for(let i=1;i<ringSize-1;i++) indices.push(0,i+1,i,end,end+i,end+i+1)
  return {vertices,indices}
}

function place(x,y,depth,size,u,v) {
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const sx=(x-cx)/focal, sy=(y-cy)/focal
  return {x,y,size,u,v,n,center:[sx*depth,-sy*depth,-depth]}
}

function pose(index,time,tilt,pointer,entrance) {
  const [x]=interpolate(spacing,index)
  const [height,depth]=spineAt(x)
  // Leave room for the moving lower corner inside the existing canvas crop.
  const tail=Math.min(1,Math.max(0,(x-1280)/150))
  const y=height-7*tail*tail*(3-2*tail)
  const [size,twist,opening,bank]=interpolate(frames,x)
  const phase=x*.009
  const drift=Math.sin(phase-time*.57)-Math.sin(phase)
  const influence=tilt*Math.exp(-((x-pointer)**2)/75000)
  const gather=(1-entrance)**3
  const t=rad*(twist+drift*1.15+influence*2+gather*3)
  const a=rad*(opening+.55*drift+influence)
  const b=rad*(bank+.4*drift)
  const px=(cx-x)/focal, py=(y-cy)/focal
  const len=Math.hypot(px,py,1), h=Math.hypot(px,1)
  const ct=Math.cos(t),st=Math.sin(t),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
  // Local basis: view-facing frame at this position, then bank, yaw, twist.
  function orient(right,up,front) {
    const r=(right*cb+up*sb)/h, q=(-right*sb+up*cb)/len, f=front/len
    return [r-px*py*q/h+px*f,h*q+py*f,-px*r-py*q/h+f]
  }
  const p=place(x,y,depth,size,orient(sa*ct,-st,ca*ct),orient(sa*st,ct,ca*st))
  p.gloss=Math.sin(2*t+b+time*.45)
  return p
}

const fragments=[
  [210,123],[354,142],[451,140],[499,156],[626,155],[742,145],
  [165,407],[258,413],[381,436],[443,448],[555,514],[497,492],
  [894,613],[935,643],[995,694],[1176,328],[1196,352],[1336,363]
]

export function ribbonFrame(time=0,tilt=0,pointer=500,entrance=1) {
  const plates=[],travel=time*1.32,step=Math.floor(travel),phase=travel-step
  for(let i=-2;i<36;i++) {
    const p=pose(i+phase,time,tilt,pointer*stage.width/1000,entrance)
    // Carry the pigment with the plate, including the rose/lilac/blue
    // cadence of the final turn in the studio frame.
    const id=((i-step)%35+35)%35
    const tone=(id+(id>=32?1:0))%4
    p.color=pigments[tone]
    p.colour=colours[tone]
    plates.push(p)
  }
  const chips=fragments.map(([x,y],i)=>{
    const wave=Math.sin(time*.54+i)-Math.sin(i)
    const depth=3820+440*Math.sin(i*5.7)
    const a=.31+.26*Math.sin(i*3.7)+.16*wave,b=.81+.22*Math.cos(i)+.11*wave
    return place(x+3*wave,y+4*wave,depth,(12+3*Math.sin(i*4))*depth/focal,
      [Math.cos(a),-Math.sin(a),0],[Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b)])
  })
  return {plates,chips}
}

// Local projection at the centre of each face for the Canvas 2D fallback.
export function projectFace(p) {
  const sx=(p.x-cx)/focal,sy=(p.y-cy)/focal
  p.side=p.size*focal/-p.center[2]
  p.ax=p.u[0]+sx*p.u[2]
  p.ay=-p.u[1]+sy*p.u[2]
  p.bx=p.v[0]+sx*p.v[2]
  p.by=-p.v[1]+sy*p.v[2]
  p.dx=-(p.n[0]+sx*p.n[2])*thickness*p.side
  p.dy=(p.n[1]-sy*p.n[2])*thickness*p.side
}
