// Exercise a complete loop at fixed timestamps, independent of the host's FPS.
// Serve site/ locally and pass its root URL as the first argument.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 for(const [width,height] of [[390,844],[1366,820]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<800})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  const result=await page.evaluate(async()=>{
   manual=true
   compact=true
   await Promise.all([0,1,2].map(i=>prepareSheet(i)))
   if(!sheets.every(item=>item.ready))throw Error('missing sheet')
   for(const sheet of bundleSheets){
    for(let i=0;i<sheet.count;i++){
     if(frameAt(sheet,phaseAt(sheet,i))!==i)throw Error('unreachable frame '+i)
    }
   }
   const poses=new Set()
   for(let t=0;t<=cycleMs;t+=25){
    const {phase}=opening(t,0)
    if(phase!==opening(t+cycleMs,0).phase||opening(t,1).phase!==-1||
      bundleCamera(phase).yaw!==0)throw Error('discontinuity at '+t)
    elapsed=t
    render()
    if(preview.hidden||preview.style.transform!=='rotate(0rad)')throw Error('unexpected rotation or fallback')
    poses.add(previousPose)
   }
   const sample=t=>{
    elapsed=t
    render()
    const n=preview.width
    const data=previewPen.getImageData(0,0,n,n).data
    let pixels=0
    for(let i=3;i<data.length;i+=4)if(data[i]>100)pixels++
    return {pose:previousPose,area:pixels/(n*n),queue:!parts.canvas.hidden}
   }
   const times=[0,660,1320,2550,7500,11200,cycleMs,cycleMs+1320]
   return {count:poses.size,frames:times.map(sample)}
  })
  const [blank,seed,arc,knot,wait,returning,end,next]=result.frames
  assert.equal(blank.area,0)
  assert(seed.area>0&&arc.area>seed.area&&knot.area>arc.area)
  assert(!knot.queue&&wait.queue&&wait.area>0)
  assert.deepEqual(knot,returning)
  assert.deepEqual(blank,end)
  assert.deepEqual(arc,next)
  assert(result.count>115)
  assert.deepEqual(errors,[])
  console.log(width,result.count,'poses, repeat OK')
  await page.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
