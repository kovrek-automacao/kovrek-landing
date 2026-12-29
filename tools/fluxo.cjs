// Teste local da navegação entre os setores e dos efeitos opcionais.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--disable-webgl']})
 try{
  for(const [width,height] of [[1366,820],[390,844],[320,568]]){
   const mobile=width<800
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
   page.setDefaultTimeout(10000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   const activate=async button=>{
    if(mobile)await button.tap()
    else{await button.focus();await page.keyboard.press('Enter')}
   }
   await page.goto(url+'#clinicas')
   await page.evaluate(()=>document.fonts.ready)
   if(await page.evaluate(()=>run)){
    await page.waitForFunction(()=>sectorIndex===1&&!showcase.inert)
    await page.goto(url+'#filme')
    await page.waitForFunction(()=>!film.inert)
    assert(await page.evaluate(()=>player.paused&&player.controls&&watch.offsetWidth>0))
    if(!mobile){
     await page.locator('.film-player button').hover({position:{x:48,y:64}})
     await page.waitForFunction(()=>getComputedStyle(watch).transform!=='none')
    }
    await page.locator('#pause').click()
    await page.waitForTimeout(450)
    const frozen=await page.screenshot()
    await page.waitForTimeout(400)
    assert(frozen.equals(await page.screenshot()))
    await page.locator('#pause').click()
   }
   for(const mode of ['no-preference','reduce']){
    await page.emulateMedia({reducedMotion:mode})
    for(const i of [2,0,1]){
     if(mobile)await page.locator('#menu').tap()
     await activate(page.locator('header a[href="#explorar-setores"]'))
     const row=page.locator('.sector-links a').nth(i)
     await activate(row)
     if(await page.evaluate(()=>run)){
      await page.waitForFunction(i=>!jump&&sectorIndex===i&&document.activeElement===tabs[i],i)
     }else{
      await page.waitForFunction(i=>examples[i].getBoundingClientRect().top<innerHeight&&examples[i].getBoundingClientRect().bottom>0,i)
     }
     assert(await page.evaluate(()=>root.scrollWidth===innerWidth))
    }
    await page.goto(url+'#galeria')
    const open=page.locator('.gallery-open')
    await page.locator('.gallery-card.current canvas').first().waitFor()
    await page.evaluate(()=>{
     window.sawPixels=false
     new MutationObserver(list=>{
      for(const change of list)for(const node of change.addedNodes)
       if(node.classList?.contains('pixels'))window.sawPixels=true
     }).observe($('.gallery-photo'),{childList:true})
    })
    await activate(open)
    await page.locator('#galeria dialog').waitFor()
    await page.locator('.pixels').waitFor({state:'detached'})
    assert.equal(await page.evaluate(()=>window.sawPixels),mode==='no-preference')
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>document.activeElement===$('.gallery-open'))
   }
   assert.deepEqual(errors,[])
   console.log(width,'OK')
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})