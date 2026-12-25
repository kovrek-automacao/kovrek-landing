// node tools/abertura.cjs http://127.0.0.1:4370/depois/kovrek-landing/
const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const folder='review/abertura'
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [width,height,reducedMotion='no-preference'] of [[1366,820],[375,812],[1024,550],[375,812,'reduce']]){
  const page=await b.newPage({viewport:{width,height},reducedMotion})
  const errors=[],name=width+(reducedMotion==='reduce'?'-reduzido':'')
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('response',r=>{if(!r.ok())errors.push(r.url())})
  const shot=key=>page.screenshot({path:folder+'/'+name+'-'+key+'.jpg',quality:90})
  await page.goto(process.argv[2],{waitUntil:'domcontentloaded'})
  if(reducedMotion==='reduce'){
   const a=await shot('inicio')
   await page.waitForTimeout(1100)
   const same=a.equals(await shot('fim'))
   assert(same)
   await page.locator('#pause').click()
   await page.waitForFunction(()=>moving&&elapsed>1000)
   await page.locator('#pause').click()
   assert(await page.evaluate(()=>!moving&&thread.hidden&&!run))
   results.push({name,same,optIn:true,errors})
  }else{
   const opening=await page.evaluate(async()=>{
    const sample=[],start=performance.now()
    do{
     await new Promise(requestAnimationFrame)
     sample.push({time:Math.round(elapsed),pose:previousPose,y:scrollY,angle:preview?.style.transform})
    }while(elapsed<6300&&performance.now()-start<16000)
    const poses=after=>new Set(sample.filter(a=>a.time>after&&a.pose>=0).map(a=>a.pose)).size
    return {total:sample.length,poses:poses(0),idle:poses(2600),scroll:sample.some(s=>s.y!==0),frames:sample.filter((_,i)=>i%10===0)}
   })
   console.log(name,opening.poses,opening.idle,opening.scroll)
   assert(!opening.scroll&&opening.idle>4)
   await page.locator('#pause').click()
   await page.waitForTimeout(150)
   const image=await shot('pausa')
   await page.waitForTimeout(400)
   assert(image.equals(await shot('pausa-fim')))
   await page.locator('#pause').click()
   await page.waitForFunction(()=>!locked)
   await page.evaluate(()=>{manual=true;document.getAnimations().forEach(a=>a.finish())})
   for(const t of [0,1000,1550,2220,5600]){
    await page.evaluate(t=>{elapsed=t;render()},t)
    await shot(t)
   }
   await page.evaluate(()=>{manual=false})
   if(height>=600){
    await page.locator('.actions .outline').focus()
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>document.activeElement===toggles[0]&&active===0)
    for(let i=1;i<4;i++){
     await page.keyboard.press('Tab');await page.keyboard.press('Enter')
     await page.waitForFunction(i=>!jump&&active===i&&document.activeElement===toggles[i],i)
    }
    await shot('etapa')
   }
   results.push({name,opening,paused:true,errors})
  }
  assert.deepEqual(errors,[])
  await page.close()
  fs.writeFileSync(folder+'/teste.json',JSON.stringify(results,null,2))
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
