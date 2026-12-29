// Exercise the live camera and pre-rendered fallback at fixed timestamps,
// independent of the host's FPS. Pass the local root URL as the first argument.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 for(const [width,height] of [[390,844],[1366,820]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<800})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await page.evaluate(()=>{
   manual=true
   prepareSheet(0)
   prepareSheet(1)
  })
  await page.waitForFunction(()=>sheets[0]?.ready&&sheets[1]?.ready)
  const result=await page.evaluate(()=>{
   const poses=new Set()
   let last
   for(let t=0;t<=turnMs*3;t+=25){
    elapsed=t
    render()
    const {phase,bank}=opening(t,0)
    const {yaw,tilt,rotation}=bundleCamera(phase)
    // Unwrap the threefold symmetry before testing the angular velocity.
    const angle=rotation+bank-Math.floor(t/turnMs)*Math.PI*2/3
    if(last&&Math.hypot(angle-last.angle,yaw-last.yaw,tilt-last.tilt)>.08)throw Error('camera jump at '+t)
    if(t%turnMs>2400&&angle!==last.angle)throw Error('drift during reading')
    last={angle,yaw,tilt}
    if(preview.hidden||surface.style.display!=='none')throw Error('unexpected fallback')
    poses.add(previousPose)
    if(t%turnMs===1150){
     const selected=cards.findIndex(c=>Number(c.style.getPropertyValue('--signal'))>.95)
     if(selected!==Math.floor(t/turnMs))throw Error('wrong request')
    }
    if(t%turnMs===2650||t%turnMs===3900){
     if(parts.canvas.hidden!==(t%turnMs===3900))throw Error('missing or late bead')
    }
   }
   const areas=[]
   for(const sheet of bundleSheets.slice(0,2)){
    for(let i=0;i<sheet.count;i++){
     const phase=phaseAt(sheet,i)
     if(frameAt(sheet,phase)!==i||!baked(phase,0,0))throw Error('unreachable frame '+i)
     const n=preview.width
     const data=previewPen.getImageData(0,0,n,n).data
     let pixels=0
     for(let k=3;k<data.length;k+=4)if(data[k]>100)pixels++
     areas.push(pixels/(n*n))
    }
   }
   const before=opening(elapsed+900,0)
   opening(elapsed+900,.25)
   const held=opening(elapsed+3900,1)
   const after=opening(elapsed+4800,0)
   if(held.phase!==-2||before.phase!==after.phase||before.clock!==after.clock)throw Error('scroll jump')
   return {count:poses.size,minArea:Math.min(...areas),maxArea:Math.max(...areas),angle:last.angle}
  })
  assert(result.minArea>.32&&result.maxArea<.68)
  assert(Math.abs(result.angle+2*Math.PI)<.001)
  assert(result.count>=69)
  assert.deepEqual(errors,[])
  console.log(width,result,'three seats and scroll OK')
  await page.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
