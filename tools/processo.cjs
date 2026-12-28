// Serve site/ over HTTP. Cover keyboard access, stopped gestures, replay,
// the animated overlay, pre-rendered frames and static illustrations.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4317/'
const dir=process.argv[3]||'review/processo/testes'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 for(const [width,height] of [[375,812],[1366,820]]){
  const mobile=width===375
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url)
  await p.locator('.actions a[href="#processo"]').focus()
  await p.keyboard.press('Enter')
  await p.waitForFunction(()=>!jump&&document.activeElement===toggles[0])
  await p.waitForFunction(()=>sheets[2]?.ready)
  assert(await p.evaluate(()=>toggles[0].matches(':focus-visible')&&getComputedStyle(toggles[0]).outlineStyle!=='none'))
  await p.screenshot({path:dir+'/'+width+'-foco.jpg'})
  for(let i=1;i<4;i++){
   await p.keyboard.press('Tab')
   await p.keyboard.press('Enter')
   await p.waitForFunction(i=>!jump&&active===i&&document.activeElement===toggles[i]&&
    toggles[i].getAttribute('aria-expanded')==='true'&&labels[i].classList.contains('active'),i)
  }
  await p.waitForFunction(()=>elapsed-stageStart>2350)
  if(mobile)await p.locator('.step button').last().tap()
  else await p.keyboard.press('Enter')
  await p.waitForFunction(()=>status.textContent===changes[3][0]&&!parts.canvas.hidden)
  await p.waitForFunction(()=>!jump&&status.textContent===changes[3][1])
  await p.waitForFunction(()=>sheets[3]?.ready)
  const report=await p.evaluate(()=>{
   manual=true
   const check=(ok,why)=>{if(!ok)throw Error(why)}
   const seek=d=>{scrollTo(0,d*H);render()}
   const poses=[]
   for(const [i,d] of stops.entries()){
    seek(d)
    stageStart=elapsed
    const frames=[]
    for(const ms of [100,540,1250,2350]){
     elapsed=stageStart+ms
     render()
     check(active===i&&status.textContent===changes[i][Number(ms>=1750)],'caption '+i)
     check(!preview.hidden&&parts.canvas.hidden===(i===2&&ms===2350),'visibility '+i)
     frames.push(parts.canvas.hidden?'':parts.canvas.toDataURL())
    }
    check(new Set(frames).size===4,'frozen details '+i)
    poses.push(previousPose)
   }
   check(new Set(poses).size===4,'duplicated drawing')
   for(const d of [4.56,5.72,6.88,6.88,5.72,4.56]){
    seek(d)
    const before=scrollY,selected=active
    elapsed+=600;render()
    check(active===selected&&previousPose===poses[active]&&scrollY===before,'stopped gesture '+d)
   }
   // At small scroll intervals, every frame of each transformation should
   // be reachable in either direction, with the same pose at the same y.
   const sweep=reverse=>{
    const ids=[]
    for(let n=0;n<=480;n++){
     elapsed+=16
     seek(stops[0]+(stops[3]-stops[0])*(reverse?480-n:n)/480)
     check(!preview.hidden&&(preview.style.transform===parts.canvas.style.transform||parts.canvas.hidden),'layers drift')
     check(toggles[active].getAttribute('aria-expanded')==='true'&&labels[active].classList.contains('active'),'dial')
     // The end of sheet 2 and start of sheet 3 share the same map.
     ids.push(previousPose===bundleSheets[3].id?poses[1]:previousPose)
    }
    return ids
   }
   const fwd=sweep(false),back=sweep(true).reverse()
   check(fwd.every((id,i)=>id===back[i]),'reverse mismatch')
   check(new Set(fwd).size===106,'missing frames')
   return {poses,samples:fwd.length+back.length,distinct:new Set(fwd).size}
  })
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!run&&!moving&&thread.hidden)
  const stills=await p.evaluate(()=>all('.process-still').map(c=>{
   const b=c.getBoundingClientRect()
   const text=c.previousElementSibling.getBoundingClientRect()
   return b.width>80&&b.right<=W&&b.left>=text.right&&
    c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)
  }))
  assert.deepEqual(stills,[true,true,true,true])
  assert.deepEqual(errors,[])
  console.log({width,keyboard:true,replay:true,stills,...report,errors})
  await p.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
