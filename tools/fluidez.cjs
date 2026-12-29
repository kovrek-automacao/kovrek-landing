// Sample wall-clock rAF cadence during a scroll. No manual rendering or frame stepping.
const fs=require('node:fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const stats=[]
 for(const [width,height] of [[1366,820],[375,812]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===375})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto(process.argv[2]||'http://127.0.0.1:4317/',{waitUntil:'load'})
  await page.waitForTimeout(2100)
  const data=await page.evaluate(async()=>{
   const max=document.documentElement.scrollHeight-innerHeight
   const times=[],stages=new Set()
   let offset=0,overflow=0,wrong=0
   const start=performance.now()
   let previous
   while(true){
    const now=await new Promise(requestAnimationFrame)
    if(previous)times.push(now-previous)
    previous=now
    overflow=Math.max(overflow,document.body.scrollWidth-innerWidth)
    if(scrollY/H>=stops[0]-.10&&scrollY/H<=stops[3]+.44){
     stages.add(active+1)
     if(!labels[active].classList.contains('active')||toggles[active].getAttribute('aria-expanded')!=='true')wrong++
     const a=relay.getBoundingClientRect(),b=slots[1].getBoundingClientRect()
     offset=Math.max(offset,Math.abs(a.x+a.width/2-b.x-b.width/2))
    }
    if(now-start>13000)break
    scrollTo(0,Math.min(1,(now-start)/12500)*max)
   }
   const sorted=times.slice().sort((a,b)=>a-b)
   const percentile=p=>Math.round(sorted[Math.floor(sorted.length*p)]*10)/10
   return {compact,sheetsReady:sheets.filter(i=>i.ready).length,ms:Math.round(nowElapsed()),frames:times.length,medianMs:percentile(.5),p95Ms:percentile(.95),over50ms:times.filter(t=>t>50.5).length,stages:[...stages],offset:Math.round(offset*100)/100,overflow,wrong,end:scrollY>=max-2,intervals:times.map(v=>Math.round(v*10)/10)}
   function nowElapsed(){return previous-start}
  })
  const row={width,height,errors,...data}
  console.log({...row,intervals:undefined})
  stats.push(row)
  await page.close()
 }
 fs.writeFileSync(process.argv[3]||'review/provas/fluidez.json',JSON.stringify(stats,null,1))
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
