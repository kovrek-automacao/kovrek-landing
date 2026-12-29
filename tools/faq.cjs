// Run with site/ served locally. No contact request or clipboard access.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/faq/testes'
fs.mkdirSync(dir,{recursive:true})

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [width,height] of [[320,568],[768,1024],[1366,820],[375,812],[360,640]]){
  const mobile=width<=800,errors=[]
  const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(!r.ok())errors.push(r.url())})
  const shot=label=>p.screenshot({path:dir+'/'+width+'-faq-'+label+'.jpg',quality:94})
  const settle=()=>p.waitForFunction(()=>!pageFAQ.getAnimations({subtree:true}).length&&
    (!run||Math.abs(displayY-scrollY)<1&&getComputedStyle($('.questions')).opacity==='1'))
  await p.goto(url+(mobile?'#faq':''))
  if(!mobile){
   await p.locator('nav a[href="#faq"]').focus()
   await p.keyboard.press('Enter')
   await p.waitForURL('**/#faq')
  }
  await p.waitForFunction(()=>!run||previousPose===339&&sheets[7]?.ready)
  await settle()
  const start=await p.evaluate(()=>{
   const r=questions[0].getBoundingClientRect()
   const label=art.getBoundingClientRect()
   return {first:questions[0].open&&questions[0].innerText.includes('pessoas físicas e jurídicas de qualquer setor'),
    visible:r.top>0&&r.bottom<=innerHeight&&label.top>=-1,
    count:questions.length,minimum:Math.min(...all('.questions summary,.tell').map(e=>e.offsetHeight)),
    overflow:root.scrollWidth-W,anchor:scrollY-faqTop,
    offset:run?Math.abs(center(thread)[1]-center(seat)[1]):0}
  })
  console.log(width,start)
  assert(start.first&&start.visible&&start.count===5&&start.minimum>=44&&!start.overflow&&start.offset<3.2&&Math.abs(start.anchor)<1)
  await shot('inicio')
  if(width===1366||width===375){
   // The synchronous frame sweep cannot wait for a future scene's network response.
   await p.evaluate(()=>[6,7,8].forEach(i=>prepareSheet(i)))
   await p.waitForFunction(()=>[6,7,8].every(i=>sheets[i]?.ready))
   const scan=await p.evaluate(()=>{
    manual=true
    elapsed=5510
    const seen=new Set(),path=[]
    for(let i=0;i<=200;i++){
     scrollTo(0,faqTop-H+(bottom-faqTop+H)*i/200)
     render()
     const pt=center(thread)
     if(!pt.every(Number.isFinite)||preview.hidden)throw Error('Missing bundle at '+i+' '+previousPose+' '+pt)
     path.push([scrollY,previousPose,pt])
     seen.add(previousPose)
    }
    for(const [y,pose,pt] of path.reverse()){
     scrollTo(0,y)
     render()
     if(previousPose!==pose||Math.abs(pt[1]-center(thread)[1])>.01)throw Error('Non-reversible pose at '+y)
    }
    scrollTo(0,faqTop);render()
    displayY=wheelY=scrollY
    manual=false
    return {poses:seen.size,frames:path.length*2}
   })
   assert(scan.poses>=90)
   Object.assign(start,scan)
  }
  const controls=p.locator('.questions summary')
  if(mobile){
   await controls.first().tap()
   await settle()
   await controls.first().tap()
  }else{
   await p.keyboard.press('Tab')
   assert(await controls.first().evaluate(e=>e===document.activeElement&&e.matches(':focus-visible')&&getComputedStyle(e).outlineStyle!=='none'))
   await shot('teclado')
   await p.keyboard.press('Enter')
   await settle()
   await p.keyboard.press('Space')
  }
  await settle()
  for(let i=1;i<5;i++){
   const q=controls.nth(i)
   if(mobile){
    await q.scrollIntoViewIfNeeded()
    await settle()
    await q.tap()
   }else{
    await p.keyboard.press('Tab')
    assert(await q.evaluate(e=>e===document.activeElement))
    await p.keyboard.press('Enter')
   }
   await p.waitForFunction(i=>questions[i].open,i)
   await settle()
   const state=await p.evaluate(i=>{
    const a=questions[i].querySelector('p'),r=a.getBoundingClientRect()
    return {count:questions.filter(d=>d.open).length,clipped:a.parentElement.offsetHeight<r.height-1,
     overflow:root.scrollWidth>W,slot:run?Math.abs(bottom-faqTop-pageFAQ.offsetHeight):0}
   },i)
   assert(state.count===i+1&&!state.clipped&&!state.overflow&&state.slot<1,JSON.stringify(state))
   if(i===1)await shot('duas')
  }
  if(mobile){
   await p.locator('.tell').scrollIntoViewIfNeeded()
   await settle()
   await p.locator('.tell').tap()
  }else{
   await p.keyboard.press('Tab')
   assert(await p.locator('.tell').evaluate(e=>document.activeElement===e))
   await p.keyboard.press('Enter')
  }
  await p.waitForURL('**/#contato')
  await p.waitForFunction(()=>!run||previousPose===388&&Math.abs(displayY-scrollY)<1)
  assert(await p.evaluate(()=>field.placeholder===defaultHint&&
   $('.choices button').getBoundingClientRect().bottom<=innerHeight&&
   field.getBoundingClientRect().bottom+scrollY<=root.scrollHeight&&
   (!run||Math.abs(center(slots[2])[1]-center(thread)[1])<3.2)))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!run&&!moving&&seat.querySelector('canvas')&&thread.hidden)
  await p.locator('footer [href="#faq"]').click()
  await p.waitForURL('**/#faq')
  await settle()
  await p.waitForFunction(()=>Math.abs(scrollY-faqTop)<1&&$('header').classList.contains('scrolled'))
  const still=await shot('reduzido')
  await p.waitForTimeout(300)
  assert(still.equals(await p.screenshot({type:'jpeg',quality:94})))
  await controls.first().click()
  assert(await p.evaluate(()=>!questions[0].open&&questions[1].open&&!pageFAQ.getAnimations({subtree:true}).length))
  assert.deepEqual(errors,[])
  results.push({width,height,...start,allOpen:true,contact:true,reduced:true,input:mobile?'touch':'keyboard',errors})
  fs.writeFileSync(dir+'/faq.json',JSON.stringify(results,null,2))
  await p.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
