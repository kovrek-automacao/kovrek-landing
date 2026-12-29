// Exercise the real wheel filter, keyboard selection and reversible mesh path.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4317/'
const dir=process.argv[3]||'review/setores/testes'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [width,height] of [[1366,820],[375,812],[360,640],[768,1024],[1024,640]]){
  const mobile=width<=768
  const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.goto(url+'#setores')
  await p.waitForFunction(()=>sheets[4]?.ready&&Math.abs(displayY-scrollY)<1)
  const row={width,height,errors}
  const check=async i=>{
   await p.waitForFunction(i=>!jump&&sectorIndex===i&&tabs[i].getAttribute('aria-pressed')==='true',i)
   await p.waitForFunction(()=>elapsed-sectorSince>300&&displayY===scrollY&&sheets[4+sectorIndex]?.ready&&!preview.hidden)
   const icons=p.locator('.example').nth(i).locator('.glass-icon use')
   assert.equal(await icons.count(),6)
   assert(await icons.evaluateAll(nodes=>nodes.every(n=>document.querySelector(n.getAttribute('href')))))
   const state=await p.evaluate(i=>{
    const {el,caption,request,reply}=panels[i]
    const a=caption.getBoundingClientRect(),r=request.getBoundingClientRect(),s=reply.getBoundingClientRect()
    const [x,y,size]=center(thread)
    return {opacity:getComputedStyle(caption).opacity,visible:!el.inert&&getComputedStyle(caption).opacity==='1'&&
     getComputedStyle(showcase).visibility==='visible'&&a.bottom<=H+1&&a.top>0&&r.left>=0&&s.right<=W&&
     $('.lead').getBoundingClientRect().top>=0,
     touch:tabs.every(t=>t.offsetHeight>=44),x,y,size,overlap:r.bottom>y-.24*size||s.top<y+.24*size,
     link:document.elementFromPoint(...center(caption.querySelector('a')).slice(0,2))?.closest('a')===caption.querySelector('a'),
     pose:previousPose,overflow:root.scrollWidth>W}
   },i)
   console.log(width,i,state)
   assert(state.visible&&!state.overflow&&state.touch&&state.link&&!state.overlap)
   assert.equal(state.pose,192+i*49)
  }
  await check(0)
  if(!mobile){
   // A 120 px wheel notch must produce intermediate samples instead of a teleport.
   await p.evaluate(()=>scrollTo(0,sectorTop+1.65*H))
   await p.waitForFunction(()=>displayY===scrollY)
   await p.evaluate(()=>{
    window.sampleY=[]
    window.begin=scrollY
    requestAnimationFrame(function log(){
     sampleY.push([Math.round(performance.now()),displayY,previousPose])
     if(sampleY.length<200&&displayY<begin+119.9)requestAnimationFrame(log)
    })
   })
   await p.mouse.wheel(0,120)
   await p.waitForFunction(()=>displayY>begin+119.9&&displayY===scrollY)
   row.wheel=await p.evaluate(()=>sampleY.filter(s=>s[1]>begin&&s[1]<begin+120))
   assert(row.wheel.length>1)
   assert(row.wheel.every((s,i,a)=>!i||s[1]>=a[i-1][1]))
   await p.mouse.wheel(0,-120)
   await p.waitForFunction(()=>scrollY===begin&&displayY===scrollY)
   await p.locator('.selections button').first().focus()
   await p.keyboard.press('ArrowRight')
  }else await p.locator('.selections button').nth(1).tap()
  await check(1)
  if(mobile)await p.locator('.selections button').nth(2).tap()
  else await p.keyboard.press('End')
  await check(2)
  await p.screenshot({path:dir+'/'+width+'-solar.jpg',quality:92})
  // The synchronous frame sweep cannot wait for a future scene's network response.
  await p.evaluate(()=>[4,5,6,7,8].forEach(i=>prepareSheet(i)))
  await p.waitForFunction(()=>[4,5,6,7,8].every(i=>sheets[i]?.ready))
  const scan=await p.evaluate(()=>{
   manual=true
   elapsed=5400
   const points=[],seen=new Set()
   let maxDelta=0,drift=0
   const start=sectorTop-.2*H
   for(let y=start;y<bottom+1;y+=12){
    scrollTo(0,y);render()
    // Before the reveal the layer is transparent and may retain a cached pose.
    if(+thread.style.opacity===0){
     if(!stage.contains(relay)||!relay.offsetWidth)throw Error('Missing process diagram')
     continue
    }
    const pt=center(thread)
    const prev=points.at(-1)
    if(prev)maxDelta=Math.max(maxDelta,Math.hypot(pt[0]-prev.pt[0],pt[1]-prev.pt[1]))
    seen.add(previousPose)
    points.push({y:scrollY,pt,pose:previousPose,index:sectorIndex})
   }
   for(const {y,pt,pose,index} of points.reverse()){
    scrollTo(0,y);render()
    if(pose!==previousPose||index!==sectorIndex)throw Error('Desync on reverse at '+y)
    const back=center(thread)
    drift=Math.max(drift,...pt.map((v,k)=>Math.abs(v-back[k])))
   }
   return {maxDelta,drift,poses:seen.size,frames:points.length*2}
  })
  console.log(width,scan)
  assert(scan.drift<.1&&scan.maxDelta<width*.05&&scan.poses>90)
  row.scan=scan
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!run&&thread.hidden)
  assert(await p.evaluate(()=>panels.every(({el,sample})=>!el.inert&&sample.querySelector('canvas')&&el.clientHeight>0)))
  assert.deepEqual(errors,[])
  results.push(row)
  fs.writeFileSync(dir+'/setores.json',JSON.stringify(results,null,2))
  await p.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
