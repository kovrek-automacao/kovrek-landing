// Serve site/ over HTTP. Exercise the chapter controls, route selection,
// focus order, scroll timeline, reduced-motion and no-script alternatives.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/processo/testes'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 for(const [width,height] of [[375,812],[1366,820]]){
  const mobile=width<800
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url)
  assert(await p.evaluate(()=>new Set(all('[id]').map(el=>el.id)).size===all('[id]').length))
  await p.locator('.actions a[href="#processo"]').focus()
  await p.keyboard.press('Enter')
  const settled=i=>p.waitForFunction(i=>!jump&&active===i&&toggles[i].getAttribute('aria-current')==='step'&&
   labels[i].classList.contains('active')&&answers[i].offsetHeight>0&&answers.filter(a=>!a.hidden).length===1,i)
  await settled(0)
  assert(await p.evaluate(()=>document.activeElement===toggles[0]&&toggles[0].matches(':focus-visible')))
  const controlsY=await p.locator('.directions').evaluate(el=>el.getBoundingClientRect().top)
  for(let i=1;i<4;i++){
   await p.keyboard.press('Tab')
   await p.keyboard.press('Enter')
   await settled(i)
   assert(await p.evaluate(i=>document.activeElement===toggles[i]&&chapterCount.textContent==='0'+(i+1),i))
   const y=await p.locator('.directions').evaluate(el=>el.getBoundingClientRect().top)
   assert(Math.abs(y-controlsY)<1,'Controls shifted between chapters')
  }
  await p.keyboard.press('Home')
  await settled(0)
  const activate=async selector=>{
   const el=p.locator(selector)
   if(mobile)await el.tap()
   else{await el.focus();await p.keyboard.press('Enter')}
  }
  await activate('.forward')
  await settled(1)
  for(const [i,selector] of ['.assigned','.exception'].entries()){
   await activate(selector)
   await p.waitForFunction(i=>selectedPath===i&&branches[i].getAttribute('aria-pressed')==='true'&&
    branches[1-i].getAttribute('aria-pressed')==='false'&&pulses[i+1].style.opacity==='1'&&
    pulses[2-i].style.opacity==='0',i)
   assert(await p.evaluate(i=>status.textContent.includes(i?'equipe':'corretor'),i))
   assert(await p.evaluate(()=>{
    const [left,right]=branches.map(b=>b.getBoundingClientRect())
    return left.right<right.left&&Math.abs(left.top-right.top)<1&&branches.every(button=>{
     const r=button.getBoundingClientRect()
     return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===button
    })
   }),'Keyboard focus must leave both paths visible and clickable')
   await p.waitForFunction(()=>elapsed-stageStart>=1530)
   await p.screenshot({path:dir+'/'+width+'-rota'+i+'.jpg',quality:95})
  }
  await p.locator('#pause').click()
  await activate('.assigned')
  assert(await p.evaluate(()=>locked&&selectedPath===0&&pulses[1].style.strokeDashoffset==='0'&&pulses[2].style.opacity==='0'))
  await p.waitForTimeout(350)
  const paused=await p.screenshot()
  await p.waitForTimeout(400)
  assert(paused.equals(await p.screenshot()))
  await p.locator('#pause').click()
  await activate('.back')
  await settled(0)
  const report=await p.evaluate(()=>{
   manual=true
   const sweep=reverse=>{
    const positions=[]
    for(let n=0;n<=240;n++){
     elapsed+=16
     const d=stops[0]+(stops[3]-stops[0])*(reverse?240-n:n)/240
     scrollTo(0,d*H);render()
     const box=relay.getBoundingClientRect()
     if(+thread.style.opacity!==0||sculpture.style.opacity!=="0"||box.top<0||box.bottom>H+1||
      !answers[active].offsetHeight||!labels[active].classList.contains('active')||
      toggles[active].getAttribute('aria-expanded')!=='true')throw Error('step mismatch at '+d)
     positions.push(active)
    }
    return positions
   }
   const fwd=sweep(false),backward=sweep(true).reverse()
   if(fwd.some((v,i)=>v!==backward[i]))throw Error('reverse mismatch')
   manual=false
   return {steps:[...new Set(fwd)],samples:fwd.length+backward.length}
  })
  assert.deepEqual(report.steps,[0,1,2,3])
  await activate('.step:last-child button')
  await settled(3)
  await activate('.forward')
  await p.waitForFunction(()=>!jump&&document.activeElement===tabs[0])
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!run&&!moving&&thread.hidden)
  assert(await p.evaluate(()=>answers.every(a=>a.offsetHeight>0)&&!$('.waypoints').offsetHeight&&
    !stage.querySelector('canvas')&&!stage.getAnimations({subtree:true}).length))
  await activate('.exception')
  assert(await p.evaluate(()=>selectedPath===1&&status.textContent.includes('equipe')))
  assert.deepEqual(errors,[])
  console.log({width,keyboard:true,routes:true,reduced:true,...report})
  await p.close()
 }
 const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:640}})
 await plain.goto(url)
 assert.equal(await plain.locator('.answer:visible').count(),4)
 assert.equal(await plain.locator('.branch:visible').count(),2)
 await plain.locator('.actions .primary').click()
 await plain.waitForURL('**/#contato')
 assert(await plain.locator('noscript:visible').isVisible())
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
