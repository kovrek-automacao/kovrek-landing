// Run against a local server hosting site/. The test covers both directions,
// including early scrolling during the entrance animation and replay after pause.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4317/'
const dir=process.argv[3]||'review/motion'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [width,height] of [[375,812],[1366,820],[320,568],[360,640],[768,1024],[1920,650]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<=768})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('response',r=>{if(!r.ok())errors.push(r.url())})
  await p.goto(url,{waitUntil:'domcontentloaded'})
  const shot=name=>p.screenshot({path:dir+'/'+width+'-'+name+'.jpg',quality:90})
  const full=await p.evaluate(()=>{
   manual=true
   window.animations=document.getAnimations()
   animations.forEach(a=>a.pause())
   elapsed=260;scrollTo(0,1.3*H);render()
   return run
  })
  const result={width,height,full,errors}
  if(full){
   await p.waitForFunction(()=>$('.knot').offsetWidth>0)
   assert(await p.evaluate(()=>!sheets.some(Boolean)),'Unexpected download at the manifesto')
   // The synchronous frame sweep cannot wait for a future scene's network response.
   await p.evaluate(()=>[4,5,6,7,8].forEach(i=>prepareSheet(i)))
   await p.waitForFunction(()=>[4,5,6,7,8].every(i=>sheets[i]?.ready))
   const jump=async(y,time=5600)=>p.evaluate(([y,time])=>{
    elapsed=time
    animations.forEach(a=>a.currentTime=time)
    scrollTo(0,H*(y>=3.4?y+filmSpan:y));render()
    return {
     notes:Number(sculpture.style.opacity)>0&&Number(note.style.opacity)>0,
     clip:document.body.scrollWidth-innerWidth,
     focus:active+1,open:toggles.findIndex(e=>e.getAttribute('aria-expanded')==='true')+1,
     marker:labels.findIndex(e=>e.classList.contains('active'))+1,
     offset:Math.abs(center(slots[1])[0]-center(relay)[0]),
     hiddenWire:+thread.style.opacity===0&&sculpture.style.opacity==="0",
     branch:branches.map(b=>b.getAttribute('aria-pressed')),
     status:status.textContent,
     limit:Math.max(...toggles.map(e=>e.getBoundingClientRect().bottom))-innerHeight
    }
   },[y,time])
   assert.equal((await jump(1.2,300)).notes,false)
   const stops=[0,.67,1.3,2.67,3.4,3.98,4.56,5.14,5.72,6.30,6.88,7.46,8.5,9.1,9.7,10.3,11.03,11.61,12.4,12.87,13.37,20]
   let count=0,offset=0
   for(const d of [...stops,...stops.slice().reverse()]){
    const q=await jump(d,5600+count*230)
    assert.equal(q.notes,d===0,'Notes visible outside opening at '+d)
    assert(q.clip<=0,'Overflow at '+d)
    if(d>=3.98&&d<=7.46){
     assert.equal(q.open,q.marker)
     assert.equal(q.open,q.focus)
     assert(q.hiddenWire&&q.offset<3.6)
     offset=Math.max(offset,q.offset)
     assert(q.limit<=0,'Clipped steps at '+width+' × '+height)
    }
    count++
   }
   result.poses=count
   result.maxOffset=Number(offset.toFixed(2))
   if(width===375||width===1366){
    await jump(0,1380);await shot('inicio')
    await jump(1.4);await shot('manifesto')
    await jump(3.4);await shot('passagem')
    await jump(3.98,7000)
    const first=await jump(6.3,8200)
    const last=await jump(6.3,10800)
    assert.equal(first.status,last.status)
    assert.deepEqual(last.branch,['true','false'])
    await p.waitForFunction(()=>!stage.getAnimations({subtree:true}).length)
    await shot('etapa')
    await jump(8.2,13500)
    await p.waitForFunction(()=>sheets.filter(s=>s.ready).length===5)
    await jump(9.15,14400);await p.waitForTimeout(400);await shot('conversa')
    await jump(9.15,18700);await shot('resposta')
    await jump(20,20200);await shot('contato')
    await p.evaluate(()=>{manual=false;field.focus()})
    await p.setViewportSize({width,height:450})
    await p.waitForTimeout(200)
    assert(await p.evaluate(()=>run&&document.activeElement===field))
    result.keyboardResize=true
   }
  }else{
   await p.evaluate(()=>{scrollTo(0,0);elapsed=3400;animations.filter(a=>Number.isFinite(a.effect.getTiming().iterations)).forEach(a=>a.finish());render()})
   await shot('baixa')
   assert(await p.evaluate(()=>moving&&thread.hidden&&sculpture.offsetWidth>0&&answers.every(a=>a.offsetHeight>0)))
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!moving&&!run&&thread.hidden)
  assert(await p.evaluate(()=>answers.every(a=>a.offsetHeight>0)&&panels.every(p=>p.chat.textContent===p.message)))
  result.reduced=true
  assert.deepEqual(errors,[])
  results.push(result)
  console.log(result)
  fs.writeFileSync(dir+'/transicoes.json',JSON.stringify(results,null,2))
  await p.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
