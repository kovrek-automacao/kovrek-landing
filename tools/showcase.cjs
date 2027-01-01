// npm run preview • node tools/showcase.cjs [pasta] [larguras...]
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const dir=process.argv[2]||'review/automacoes'
const url=process.env.PREVIEW_URL||'http://127.0.0.1:4327/'
const sizes=[[1366,768],[375,812],[768,1024],[1920,1080],[1280,720],[1024,768],[390,844],[820,820]]
const requested=process.argv.slice(3).map(Number)
fs.mkdirSync(dir,{recursive:true})

function measure(el){
   const rect=n=>n.getBoundingClientRect()
   const r=s=>rect(el.querySelector(s))
   const box=r('.au-desk'),bad=[]
   const windows=[...el.querySelectorAll('.au-glass')].filter(n=>n.offsetWidth)
   let clearance=1e3,which=''
   for(const n of windows){
    const b=rect(n)
    if(n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1)bad.push(n.className)
    if(b.left<box.left||b.right>box.right||b.top<box.top||b.bottom>box.bottom)bad.push('outside '+n.className)
    const walk=document.createTreeWalker(n,NodeFilter.SHOW_TEXT)
    while(walk.nextNode()){
     if(!walk.currentNode.data.trim())continue
     const range=document.createRange()
     range.selectNodeContents(walk.currentNode)
     for(const t of range.getClientRects()){
      if(!t.width)continue
      for(const m of windows.slice(windows.indexOf(n)+1)){
       const o=rect(m)
       if(o.left>b.right||o.right<b.left||o.top>b.bottom||o.bottom<b.top)continue
       const gap=Math.max(t.left-o.right,o.left-t.right,o.top-t.bottom,t.top-o.bottom)
       if(gap<clearance){clearance=gap;which=walk.currentNode.data+' / '+m.className}
      }
     }
    }
   }
   const pill=el.querySelector('[aria-selected=true]')
   return {sector:el.dataset.sector,height:rect(el).height,overflow:document.documentElement.scrollWidth-innerWidth,desk:[box.width,box.height],
    layers:windows.length,bad,clearance,which,active:getComputedStyle(pill).backgroundColor,glass:getComputedStyle(el.querySelector('.au-main')).backgroundColor}
  }
async function review(browser,w,h){
 const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1024,isMobile:w<768,reducedMotion:'no-preference'})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto(url)
 await p.evaluate(()=>document.fonts.ready)
 const s=p.locator('#automacoes')
 const tabs=s.getByRole('tab')
 await s.evaluate(el=>scrollBy({top:el.getBoundingClientRect().top-(innerWidth<768?95:Math.min(98,(innerHeight-el.offsetHeight)/2)),behavior:'instant'}))
 await p.waitForSelector('#automacoes[data-playing]')
 await p.waitForTimeout(1450)
 const result={w,h,errors,scenes:[]}
 for(let i=0;i<5;i++){
  if(i)await tabs.nth(i).click()
  await p.waitForFunction(i=>document.querySelector('#automacoes').dataset.sector===String(i),i)
  await s.evaluate(el=>{for(const a of el.getAnimations({subtree:true})){a.pause();a.currentTime=15500}})
  await p.waitForTimeout(w<768?400:135)
  const data=await s.evaluate(measure)
  result.scenes.push(data)
  if([1366,375,768,1920].includes(w))await p.screenshot({path:path.join(dir,w+'-0'+(i+1)+'.png')})
 }
 if([375,1366].includes(w)){
   const choose=i=>p.waitForFunction(i=>document.querySelector('#automacoes').dataset.sector===String(i),i)
   await tabs.nth(4).focus()
   await p.keyboard.press('Home')
   await choose(0)
   await p.keyboard.press('ArrowRight')
   await choose(1)
   await p.keyboard.press('End')
   await choose(4)
   await p.keyboard.press('ArrowRight')
   await choose(0)
   await p.keyboard.press('Enter')
   const getTime=()=>s.evaluate(s=>s.querySelector('.au-lens').getAnimations()[0].currentTime)
   assert.ok(await getTime()<400)
   await p.waitForTimeout(650)
   assert.ok(await getTime()>500)
   if(w===1366){
     const desk=s.locator('.au-desk')
     await desk.hover({position:{x:90,y:80}})
     await p.waitForTimeout(120)
     const t=await getTime()
     await p.waitForTimeout(430)
     assert.equal(await getTime(),t)
     assert.ok(await desk.evaluate(d=>!!d.style.getPropertyValue('--turn')))
     await p.mouse.move(5,5)
     await p.waitForTimeout(250)
     assert.ok(await getTime()>t+120)
   }
   await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
   await p.waitForSelector('#automacoes:not([data-playing])')
   await p.waitForTimeout(100)
   const paused=await getTime()
   await p.waitForTimeout(280)
   assert.equal(paused,await getTime())
   if(await p.locator('#menu').isVisible())await p.locator('#menu').click()
   await p.locator('#nav .nav-link').first().click()
   await p.locator('#nav [href="#automacoes"]').click()
   await p.waitForFunction(()=>location.hash==='#automacoes'&&document.querySelector('#automacoes[data-playing]'))
   await p.waitForTimeout(1100)
   assert.ok(await getTime()>paused)
   await p.emulateMedia({reducedMotion:'reduce'})
   await p.waitForFunction(()=>!document.querySelector('#automacoes').getAnimations({subtree:true}).length)
   for(let i=0;i<5;i++){
     await tabs.nth(i).click()
     await choose(i)
     assert.equal(await s.locator('.au-alert:visible').count(),3)
     assert.equal(await s.evaluate(el=>el.getAnimations({subtree:true}).length),0)
   }
   assert.equal(await p.locator('#automacoes').count(),1)
   assert.equal(await p.locator('a[href="#automacoes"]').count(),1)
   result.interactions='OK'
 }
 console.log(w,result.scenes.map(d=>[d.height.toFixed(1),d.clearance.toFixed(1),d.bad]),errors)
 await p.close()
 return result
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const stats=[]
  for(const [w,h] of sizes)if(!requested.length||requested.includes(w))stats.push(await review(browser,w,h))
  fs.writeFileSync(path.join(dir,'medidas.json'),JSON.stringify(stats,null,2))
  for(const report of stats){
    assert.deepEqual(report.errors,[])
    for(const x of report.scenes){
      assert.ok(x.height<=(report.w>=768?.8:1.2)*report.h+.02)
      assert.equal(x.overflow,0)
      assert.deepEqual(x.bad,[])
      assert.ok(x.clearance>=12)
      assert.equal(x.active,'rgb(17, 17, 19)')
      assert.equal(x.glass,'rgba(255, 255, 255, 0.42)')
      assert.ok(x.layers<=8)
    }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
