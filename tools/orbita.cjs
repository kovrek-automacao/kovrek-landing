// One full rotation of the examples. Drive the actual card transforms
// without rasterizing the background mesh on every sample.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/orbita/testes'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const p=await b.newPage()
 const errors=[],results=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 await p.evaluate(()=>{manual=true;document.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().iterations)).forEach(a=>a.finish())})
 const sizes=[[320,480],[320,568],[350,620],[360,640],[375,812],[390,844],[768,1024],[800,600],[801,600],[820,680],
  [844,390],[1024,768],[1051,700],[1366,820],[1440,900],[1920,650]]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  const result=await p.evaluate(()=>{
   scrollTo(0,0)
   measure()
   const buttons=all('.actions a').map(a=>a.getBoundingClientRect())
   const header=$('header').getBoundingClientRect()
   const copy=all('.offer h1,.offer p').flatMap(el=>{
    const range=document.createRange()
    range.selectNodeContents(el)
    return [...range.getClientRects()]
   })
   const boundary=run?H:pin.offsetHeight
   const gap=(a,b)=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)
   const seen=new Set()
   let frames=0,space=Infinity,edge=Infinity,changes=0
   let previous,rest
   for(let time=0;time<=cardMs*bottlenecks.length+900;time+=50){
    circulate(time)
    const current=note.dataset.example
    if(previous!==undefined&&current!==previous){
     if(+note.style.opacity>.05)throw Error('Visible text changed at '+time)
     changes++
    }
    previous=current
    const t=time%cardMs
    if(!document.querySelector(glyph.getAttribute('href')))throw Error('Missing icon')
    if(t===100){
     const r=badge.getBoundingClientRect(),k=slots[0].getBoundingClientRect()
     const distance=Math.hypot(r.x+r.width/2-k.x-k.width/2,r.y+r.height/2-k.y-k.height/2)
     if(distance>k.width*.06||r.width>badge.offsetWidth*.5||+caption.style.opacity)throw Error('Icon should emerge from the centre')
    }
    if(t===1000)rest=note.style.transform
    if(t>=1000&&t<=2700&&(rest!==note.style.transform||+caption.style.opacity!==1||+note.style.opacity!==1))throw Error('Unstable reading interval')
    if(+note.style.opacity<.08)continue
    const box=note.getBoundingClientRect()
    for(const target of [...buttons,header,...copy])space=Math.min(space,gap(box,target))
    edge=Math.min(edge,box.left,W-box.right,box.top,boundary-box.bottom)
    seen.add(note.querySelector('strong').textContent)
    frames++
   }
   return {W,H,frames,changes,examples:seen.size,space,edge}
  })
  console.log(JSON.stringify(result))
  assert(result.space>0&&result.edge>0&&result.examples===16&&result.changes===16)
  assert.deepEqual(errors,[])
  results.push(result)
  fs.writeFileSync(dir+'/orbita.json',JSON.stringify(results,null,2))
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
