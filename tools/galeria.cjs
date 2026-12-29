// Execute com site/ servido localmente. Nenhuma solicitação externa é necessária.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir='review/galeria'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--disable-webgl']})
 try{
  for(const [width,height] of [[1366,820],[390,844],[320,568]]){
   const mobile=width<800
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   page.setDefaultTimeout(10000)
   await page.goto(url+'#galeria')
   const wait=i=>page.waitForFunction(i=>{
    const panel=$('.gallery-card.current')
    return panel?.querySelector('canvas')&&+panel.dataset.index===i&&Math.abs(center(panel)[0]-W/2)<1
   },i)
   await wait(0)
   await page.evaluate(()=>document.fonts.ready)
   const start=await page.evaluate(()=>[gallery.offsetHeight,faqTop])
   const check=async i=>{
    await wait(i)
    assert(await page.evaluate(i=>{
     const active=$('.gallery-copy [aria-hidden="false"]')
     return root.scrollWidth===W&&+$('.gallery-count b').textContent===i+1&&active?.offsetHeight>0&&
      Math.abs(faq.getBoundingClientRect().top+scrollY-faqTop)<1&&
      Math.abs(industry.getBoundingClientRect().top+scrollY-sectorTop-(run?H:0))<1
    },i),'Layout da demonstração '+i)
    assert.deepEqual(await page.evaluate(()=>[gallery.offsetHeight,faqTop]),start)
   }
   const advance=page.locator('.gallery-next')
   if(!mobile){
    await page.waitForFunction(()=>+$('.gallery-count b').textContent===2,null,{timeout:18000})
    await page.locator('.gallery-play').click()
    await check(1)
    await advance.focus()
    await page.keyboard.press('Home')
    await check(0)
   }else{
    const rect=await page.locator('.gallery-track').boundingBox()
    const client=await page.context().newCDPSession(page)
    for(let n=0;n<7;n++){
     await client.send('Input.dispatchTouchEvent',{
      type:n===6?'touchEnd':n?'touchMove':'touchStart',
      touchPoints:n===6?[]:[{x:width*(.75-n*.1),y:rect.y+rect.height/2}]
     })
     await page.waitForTimeout(32)
    }
    await check(1)
    // Let Chromium end its touch-scroll suppression before a separate tap.
    await page.waitForTimeout(450)
    await page.locator('.gallery-prev').tap()
    await check(0)
   }
   await page.locator('#pause').click()
   await page.waitForFunction(()=>locked&&$('.gallery-play').disabled)
   for(let i=0;i<10;i++){
    if(i)await advance.click()
    await check(i)
    if(!mobile||!i){
     await page.locator('.gallery-open').click()
     assert(await page.locator('#galeria dialog').isVisible())
     await page.screenshot({path:dir+'/'+width+'-'+i+'.jpg',quality:90})
     await page.locator('.gallery-zoom').click()
     assert(await page.evaluate(()=>$('.gallery-photo').scrollWidth>$('.gallery-photo').clientWidth))
     await page.keyboard.press('Escape')
     await page.waitForFunction(()=>document.activeElement===$('.gallery-open'))
    }
   }
   await advance.click()
   await check(0)
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.waitForFunction(()=>!moving&&!run)
   await advance.focus()
   await page.keyboard.press('End')
   await wait(9)
   await page.waitForFunction(()=>all('.gallery-card>div>canvas').length===5)
   const before=await page.locator('.gallery-track').screenshot()
   await page.waitForTimeout(330)
   const after=await page.locator('.gallery-track').screenshot()
   if(!before.equals(after)){fs.writeFileSync(dir+'/before.png',before);fs.writeFileSync(dir+'/after.png',after)}
   assert(before.equals(after))
   assert.deepEqual(errors,[])
   console.log(width,'OK')
   await page.close()
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
