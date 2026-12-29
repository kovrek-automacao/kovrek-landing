// Run from the repo root with site/ served locally. All test inputs stay local.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4317/'
const folder=process.argv[3]||'review/vistoria/final'
fs.mkdirSync(folder,{recursive:true})

async function swipe(session,width,height,direction){
 const send=(type,y)=>session.send('Input.dispatchTouchEvent',{
  type,touchPoints:y?[{x:Math.round(width*.55),y:Math.round(y)}]:[]
 })
 const start=height*(direction===1 ? .73 : .27)
 await send('touchStart',start)
 for(let i=1;i<=10;i++){
  await send('touchMove',start-height*.46*i*direction/10)
  await new Promise(r=>setTimeout(r,22))
 }
 await new Promise(r=>setTimeout(r,120))
 await send('touchEnd')
}

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const errors=[],checks=[]
 const track=p=>p.on('pageerror',e=>errors.push(e.message))
 for(const [width,height] of [[375,812],[360,640],[1366,820],[820,680]]){
  const mobile=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  track(p)
  await p.goto(url)
  const gesture=await p.context().newCDPSession(p)
  const move=direction=>mobile?swipe(gesture,width,height,direction):p.mouse.wheel(0,direction*310)
  await p.evaluate(()=>scrollTo(0,stops[2]*H))
  await p.waitForFunction(()=>active===2&&stageStart!==null&&+thread.style.opacity===0)
  if(width===375){
   // Pause in the middle of a drag for longer than the settling animation.
   // The shape may settle only after the finger leaves the screen.
   const touch=(type,y)=>gesture.send('Input.dispatchTouchEvent',{
    type,touchPoints:y?[{x:180,y}]:[]
   })
   const origin=await p.evaluate(()=>scrollY)
   await touch('touchStart',600)
   for(let i=1;i<=9;i++)await touch('touchMove',600-i*42)
   // CDP can acknowledge the ninth move before the compositor commits it.
   // Wait for displacement beyond eight moves before measuring the hold.
   await p.waitForFunction(start=>touching&&scrollY-start>8.5*42&&scrollY===displayY&&
    settling?.pose>2.1&&settling.pose<2.9,origin)
   const hold=await p.evaluate(()=>[scrollY,settling.pose])
   await p.waitForTimeout(700)
   assert.deepEqual(await p.evaluate(()=>[scrollY,settling.pose]),hold)
   await touch('touchEnd')
   await p.waitForFunction(()=>!touching&&settling?.pose===active)
   assert.equal(await p.evaluate(()=>scrollY),hold[0])
   await p.evaluate(()=>scrollTo(0,stops[2]*H))
   await p.waitForFunction(()=>active===2&&scrollY===displayY&&settling===null)
  }
  await move(1)
  await p.waitForFunction(()=>scrollY>(stops[2]+.15)*H)
  const peak=await p.evaluate(()=>scrollY)
  await move(-1)
  await p.waitForFunction(peak=>scrollY<peak-100,peak)
  await p.waitForTimeout(350)
  await p.evaluate(()=>scrollTo(0,stops[2]*H))
  await p.waitForFunction(()=>active===2&&Math.abs(displayY-stops[2]*H)<2)
  const sizes=[]
  for(const size of [{width,height:height-81},{width,height},...(width===375?[{width:812,height:375},{width,height}]:[])]){
   await p.setViewportSize(size)
   await p.waitForFunction(size=>viewportHeight===size.height&&W===size.width,size)
   await p.waitForTimeout(380)
   const state=await p.evaluate(()=>{
    const box=(run?toggles[2]:answers[2]).getBoundingClientRect()
    const slotError=Math.abs(slotsAt[2][1]-center(slots[2])[1]-scrollY)
    return {W,H,y:scrollY,active:active+1,run,slotError,readable:box.top>=0&&box.bottom<=innerHeight&&answers[2].offsetHeight>0}
   })
   assert(state.readable,JSON.stringify(state))
   assert(state.slotError<1,JSON.stringify(state))
   if(state.run)assert.equal(state.active,3)
   if(!sizes.length)await p.screenshot({path:folder+'/'+width+'-resize.jpg',quality:90})
   sizes.push(state)
  }
  // Stop on each half turn, with automatic animation still enabled.
  for(const d of [4.56,5.72,6.88]){
   await p.evaluate(d=>scrollTo(0,(d+filmSpan)*H),d)
   await p.waitForFunction(()=>Math.abs(displayY-scrollY)<1)
   // Wait for the browser to finish the accordion, including on slow software drivers.
   await p.waitForFunction(()=>displayY===scrollY&&!stage.getAnimations({subtree:true}).length,null,{timeout:4000})
   const text=await p.evaluate(()=>{
    const a=answers[active],inner=a.firstElementChild
    return {height:a.offsetHeight,expected:inner.scrollHeight,opacity:getComputedStyle(inner).opacity,
     sync:labels[active].classList.contains('active'),active,y:scrollY}
   })
   assert(text.height>0&&text.height>=text.expected-1&&text.opacity==='1'&&text.sync,
    width+' blank half-turn '+d+' '+JSON.stringify(text))
   if(d===4.56)await p.screenshot({path:folder+'/'+width+'-meia-volta.jpg',quality:90})
  }
  // The synchronous frame sweep cannot wait for a future scene's network response.
  await p.evaluate(()=>[4,5,6,7,8].forEach(i=>prepareSheet(i)))
  await p.waitForFunction(()=>[4,5,6,7,8].every(i=>sheets[i]?.ready))
  const sequence=await p.evaluate(()=>{
   // Exercise the atlas even on machines with a hardware GPU.
   compact=true
   manual=true
   elapsed=5400
   const failures=[],seen=new Set()
   let count=0
   // Sweep from the stepper through the panels and into the contact area.
   const start=(stops[3]+.04)*H
   for(let i=0;i<=160;i++){
    const y=start+(scrollMax-start)*i/160
    scrollTo(0,y)
    render()
    if(+thread.style.opacity===0){
     if(!relay.offsetWidth||!answers[active].offsetHeight)failures.push([i,'missing relay'])
     count++
     continue
    }
    const [x,cy,size]=center(thread)
    // On short screens the entire invitation scrolls out before the footer.
    // The bubble must leave together with its slot rather than stick on screen.
    const outside=(cy<0||cy>H)&&Math.abs(cy-center(slots[2])[1])>3.1
    if(![x,cy,size].every(Number.isFinite)||x-size*.42<0||x+size*.42>W||size<=0||outside||
      preview.hidden||root.scrollWidth>W)failures.push([i,x,cy,size])
    seen.add(previousPose)
    count++
   }
   return {count,poses:seen.size,failures}
  })
  assert.deepEqual(sequence.failures,[],width+' '+JSON.stringify(sequence.failures.slice(0,5)))
  await p.evaluate(()=>{manual=false;scrollTo(0,0)})
  await p.waitForFunction(()=>displayY===0&&+sculpture.style.opacity===1)
  await p.locator('header a[href="#contato"]').click()
  await p.waitForFunction(()=>scrollY>=bottom-1&&displayY===scrollY&&previousPose===388)
  const price=await p.evaluate(()=>{
   const r=$('.pricing').getBoundingClientRect()
   return {top:r.top,bottom:r.bottom,offset:Math.abs(center(thread)[1]-center(slots[2])[1])}
  })
  assert(price.top>=0&&price.bottom<height&&price.offset<=3.1,JSON.stringify(price))
  await p.screenshot({path:folder+'/'+width+'-valor.jpg',quality:92})
  const row={width,gesture:mobile?'touch':'wheel',sizes,halfTurns:3,sequence,pricing:true}
  checks.push(row)
  console.log(JSON.stringify(row))
  await p.close()
 }
 // Use the standalone markup with no host to exercise live WebGL even on a software driver.
 const p=await browser.newPage({viewport:{width:375,height:812}})
 track(p)
 const markup=fs.readFileSync('site/index.html','utf8')
  .replace(/<link rel="stylesheet" href="([\w-]+\.css)[^>]*>/g,(_,file)=>'<style>'+fs.readFileSync('site/'+file,'utf8')+'</style>')
  .replace(/<script src="assets\/visuals.js[^>]*><\/script>/,'')
  .replace(/<script src="(\w+\.js)[^"]*"><\/script>/g,(_,file)=>'<script>'+fs.readFileSync('site/'+file,'utf8')+'</script>')
 await p.setContent(markup)
 const gpu=await p.evaluate(()=>{
  manual=true
  elapsed=3900
  const gl=surface.getContext('webgl2')
  const pixels=new Uint8Array(surface.width*surface.height*4)
  const samples=[]
  for(const d of [0,.32,2.25,3.4,3.98,4.56,5.14,5.72,6.30,6.88,7.46,8.34,8.95,9.7,10.28,11.03,11.6,12.4,12.87,13.37,16]){
   scrollTo(0,(d>=3.4?d+filmSpan:d)*H)
   render()
   if(+thread.style.opacity===0){
    if(!relay.offsetWidth||!answers[active].offsetHeight)throw Error('Missing step')
    continue
   }
   gl.readPixels(0,0,surface.width,surface.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   let filled=0,border=0
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
    filled++
    const j=(i-3)/4
    if(j<surface.width||j>=surface.width*(surface.height-1)||!((j+1)%surface.width)||!(j%surface.width))border++
   }
   samples.push({d,error:gl.getError(),filled,border})
  }
  gl.getExtension('WEBGL_lose_context').loseContext()
  return samples
 })
 assert(gpu.every(s=>!s.error&&s.filled>1000&&!s.border),JSON.stringify(gpu))
 await p.waitForFunction(()=>software&&surface.getContext('2d')!==null)
 assert(await p.evaluate(()=>surface.getContext('2d').getImageData(0,0,surface.width,surface.height).data.some(v=>v)))
 assert.deepEqual(errors,[])
 console.log('WebGL:',gpu.length,'Canvas fallback OK')
 fs.writeFileSync(folder+'/rolagem.json',JSON.stringify({checks,gpu,fallback:true,errors},null,2))
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
