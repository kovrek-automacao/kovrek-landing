// One full rotation of the nine examples. Drive the actual card transforms
// without rasterizing the background mesh on every sample.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/orbita/testes'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const p=await b.newPage()
 const errors=[],results=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 await p.evaluate(()=>{manual=true;document.getAnimations().forEach(a=>a.finish())})
 const sizes=[[320,568],[350,620],[360,640],[375,812],[390,844],[768,1024],[820,680],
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
   let previous
   for(let time=0;time<=turnMs*(bottlenecks.length+2)+1800;time+=100){
    circulate(time,0)
    const values=cards.map(el=>el.dataset.example)
    const visible=[]
    cards.forEach((el,i)=>{
     if(previous&&values[i]!==previous[i]){
      if(+el.style.opacity>.05)throw Error('Visible text changed at '+time)
      changes++
     }
     if(+el.style.opacity<.08)return
     const box=el.getBoundingClientRect()
     for(const target of [...buttons,header,...copy,...visible])space=Math.min(space,gap(box,target))
     edge=Math.min(edge,box.left,W-box.right,box.top,boundary-box.bottom)
     visible.push(box)
     seen.add(el.querySelector('span').textContent)
    })
    if((time>1500&&visible.length<2)||new Set(values).size!==3)throw Error('Missing or repeated card at '+time)
    previous=values
    frames++
   }
   return {W,H,frames,changes,examples:seen.size,space,edge}
  })
  console.log(JSON.stringify(result))
  assert(result.space>0&&result.edge>0&&result.examples===9&&result.changes===9)
  assert.deepEqual(errors,[])
  results.push(result)
  fs.writeFileSync(dir+'/orbita.json',JSON.stringify(results,null,2))
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
