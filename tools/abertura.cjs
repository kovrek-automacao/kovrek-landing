// node tools/abertura.cjs http://127.0.0.1:4370/depois/maatup-landing/
const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const folder='review/abertura'
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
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
   assert(await page.evaluate(()=>+caption.style.opacity===1&&+note.style.opacity===1))
   await page.locator('#pause').click()
   await page.waitForFunction(()=>moving&&elapsed>1000)
   await page.locator('#pause').click()
   assert(await page.evaluate(()=>!moving&&thread.hidden&&!run))
   results.push({name,same,optIn:true,errors})
  }else{
   await page.waitForFunction(()=>elapsed>=1000)
   const opening=await page.evaluate(()=>({
    first:note.dataset.example,glasses:all('.sculpture .glass-icon,.listen .glass-icon,.network .glass-icon').length,scroll:scrollY
   }))
   assert.equal(opening.first,'0')
   assert.equal(opening.glasses,7)
   assert.equal(opening.scroll,0)
   // Freeze during expansion, before the caption is fully revealed.
   const frozen=await page.evaluate(()=>{
    elapsed=cardMs+510
    render()
    pause.click()
    return elapsed
   })
   assert(await page.evaluate(()=>locked&&+caption.style.opacity>0&&+caption.style.opacity<1))
   await page.waitForTimeout(150)
   const image=await shot('pausa')
   await page.waitForTimeout(400)
   assert.equal(await page.evaluate(()=>elapsed),frozen)
   assert(image.equals(await shot('pausa-fim')))
   await page.locator('#pause').click()
   await page.waitForFunction(t=>!locked&&elapsed>t&&+caption.style.opacity===1,frozen)
   assert.equal(await page.locator('.note').getAttribute('data-example'),'1')
   await page.evaluate(()=>{manual=true;document.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().iterations)).forEach(a=>a.finish())})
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
