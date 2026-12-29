// Usage: node tools/desempenho.cjs http://127.0.0.1:4327/ review/desempenho/versao.json
// A cold navigation, then a continuous forward / backward pass. Keep rAF
// independent from the page clock. No manual rendering or screenshots here.
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const report=process.argv[3]||'desempenho.json'
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const stats=[]
 for(const [width,height] of [[375,812],[1366,820]]){
  const mobile=width<800
  const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(!r.ok())errors.push(r.url())})
  await p.goto(url)
  const row=await p.evaluate(async mobile=>{
   const bytes=()=>['navigation','resource'].flatMap(t=>performance.getEntriesByType(t)).reduce((a,r)=>a+r.encodedBodySize,0)
   const first=()=>performance.getEntriesByName('first-contentful-paint')[0]?.startTime
   const raf=()=>new Promise(requestAnimationFrame)
   const summary=arr=>{
    arr.sort((a,b)=>a-b)
    const percentile=q=>Math.round(arr[Math.floor(q*arr.length)]*10)/10
    return {frames:arr.length,p50:percentile(.5),p95:percentile(.95),over50:arr.filter(v=>v>50.5).length}
   }
   if(mobile)window.dispatchEvent(new Event('touchstart'))
   const max=document.documentElement.scrollHeight-innerHeight
   const waits=[],sections=[[],[],[],[],[]],stages=new Set()
   let prev=await raf(),wrong=0,drift=0,peak=0,missing=0
   const t0=prev
   while(prev-t0<2450){
    const t=await raf()
    waits.push(t-prev)
    prev=t
   }
   const start=prev,initialBytes=bytes()
   while(prev-start<21200){
    const t=await raf()
    const y=scrollY
    const loaded=sheets.filter(item=>item.ready)
    peak=Math.max(peak,loaded.reduce((n,item)=>{
     const image=item.image||item
     return n+(image.naturalWidth||image.width)*(image.naturalHeight||image.height)*4
    },0))
    if(!preview||preview.hidden)missing++
    const section=y<3*H?0:y<(stops[0]-.08)*H?1:y<sectorTop?2:y<faqTop?3:4
    sections[section].push(t-prev)
    if(mobile)drift=Math.max(drift,Math.abs(y-displayY))
    if(section===2){
     stages.add(active+1)
     if(!labels[active].classList.contains('active')||toggles[active].getAttribute('aria-expanded')!=='true')wrong++
    }
    prev=t
    const u=t-start
    scrollTo(0,max*Math.min(1,u/12500,Math.max(0,1-(u-13200)/8000)))
   }
   return {fcp:Math.round(first()),initialBytes,totalBytes:bytes(),peakDecodedMiB:Math.round(peak/1048576),missing,startup:summary(waits),scroll:summary(sections.flat()),
    sections:sections.map(summary),wrong,drift,stages:[...stages],overflow:document.body.scrollWidth-innerWidth}
  },mobile)
  stats.push({width,height,...row,errors})
  console.log(stats.at(-1))
  fs.writeFileSync(report,JSON.stringify(stats,null,2))
  assert.deepEqual(errors,[])
  assert.equal(row.wrong,0)
  assert.equal(row.drift,0)
  assert.equal(row.overflow,0)
  assert.deepEqual(row.stages,[1,2,3,4])
  await p.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
