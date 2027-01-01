// After npm run build and npm run preview, run with Playwright in NODE_PATH.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const out=path.resolve(__dirname,'../review/hero-ceramic')
const timeline=require('../site/assets/hero-ceramic.json')
const sel='.wave-art video'
const expected=['WhatsApp mudo','Dados soltos','Lead sem resposta','Respondido','Em ordem','Atendido']
const viewports=[{width:1440,height:900},{width:390,height:844}]
fs.mkdirSync(out,{recursive:true})
const errors=[]
async function check(browser,viewport){
 const {width}=viewport
 const p=await browser.newPage({viewport,isMobile:width===390,reducedMotion:'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url,{waitUntil:'domcontentloaded'})
 const video=p.locator(sel)
 await video.waitFor({timeout:10000})
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForFunction(sel=>{const v=document.querySelector(sel);return v?.currentTime>.04 && !v.paused},sel,{timeout:15000})
 const data=await p.evaluate(({sel,timeline})=>new Promise((resolve,reject)=>{
   const video=document.querySelector(sel)
   const art=video.closest('.wave-art')
   const labels=[...art.querySelectorAll('.m-label')]
   let last=0,frames=0,lag=0,bad=0,overlap=0
   const seen=new Set()
   const timer=setTimeout(()=>reject(Error('Loop timeout')),26000)
   const tick=(_,meta)=>{
      const frame=Math.round(meta.mediaTime*30),dom=Number(art.dataset.frame)
      const err=Math.abs(frame-dom)
      lag=Math.max(lag,Math.min(err,480-err))
      frames++
      const visible=labels.filter(el=>!el.hidden && Number(el.style.opacity)>.1)
      visible.forEach((el,i)=>{
        const lane=Number(el.dataset.lane)
        seen.add(el.textContent)
        const key=el.classList.contains('m-issue')?'problems':'solutions'
        const point=timeline.frames[dom][key][lane]
        if(!point||Math.abs(parseFloat(el.style.top)/100-point[1])>.00001)bad++
        const r=el.getBoundingClientRect()
        if(r.left<8||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
          el.lastElementChild.getBoundingClientRect().right>r.right+1)bad++
        for(const other of visible.slice(i+1)){
          const s=other.getBoundingClientRect()
          if(Math.min(r.bottom,s.bottom)>Math.max(r.top,s.top)&&Math.min(r.right,s.right)>Math.max(r.left,s.left))overlap++
        }
      })
      if(last>=450&&frame<30){
        clearTimeout(timer)
        return resolve({frames,lag,bad,overlap,seen:[...seen],width:video.videoWidth,height:video.videoHeight,
          seconds:video.duration,autoplay:video.autoplay,muted:video.muted,loop:video.loop,inline:video.playsInline})
      }
      last=frame
      video.requestVideoFrameCallback(tick)
   }
   video.requestVideoFrameCallback(tick)
 }),{sel,timeline})
 console.log(width,JSON.stringify(data))
 assert(data.muted&&data.loop&&data.autoplay&&data.inline)
 assert(data.width===1920&&data.height===1280&&data.seconds===16)
 assert.equal(data.bad+data.overlap,0)
 assert.deepEqual(data.seen,expected)
 await p.waitForFunction(()=>document.querySelector('.wave-art').dataset.cycle==='1')
 await p.waitForFunction(()=>document.querySelector('.m-label:not([hidden])')?.textContent==='Faltas na agenda')
 await p.evaluate(()=>scrollTo({top:innerHeight*1.8,behavior:'instant'}))
 await p.waitForFunction(sel=>document.querySelector(sel).paused,sel,{timeout:3000})
 await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
 await p.waitForFunction(sel=>!document.querySelector(sel).paused,sel,{timeout:3000})
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.locator('.m-plane img').waitFor()
 await p.waitForFunction(()=>document.querySelector('.m-plane img')?.currentSrc.includes('ceramic-still'))
 await p.locator('.m-plane img').evaluate(i=>i.decode())
 assert.equal(await video.count(),0)
 await p.screenshot({path:path.join(out,width+'-still.png')})
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForFunction(sel=>document.querySelector(sel)?.currentTime>0,sel)
 await video.evaluate(v=>v.pause())
 const points=width===1440?[0,38,63,92,113,139,176,220,263,300,325,343,367,399,427,458]:[92,427]
 for(const frame of points){
   await video.evaluate((v,f)=>{v.currentTime=(f+.15)/30},frame)
   await p.waitForFunction(({frame,sel})=>{
     const v=document.querySelector(sel)
     return !v.seeking&&Number(v.closest('.wave-art').dataset.frame)===frame
   },{frame,sel},{timeout:4500})
   await p.waitForTimeout(65)
   const dest=path.join(out,width+'-'+frame+'.png')
   if(frame===92||frame===427)await p.screenshot({path:dest})
   if(width===1440)await p.locator('.m-plane').screenshot({path:path.join(out,'shot-'+String(frame).padStart(3,'0')+'.png')})
 }
 if(width===1440){
   const box=await p.locator('.wave-art').boundingBox()
   await p.mouse.move(box.x+box.width*.85,box.y+box.height*.31)
   await p.waitForFunction(()=>document.querySelector('.m-plane').style.transform.includes('rotateY'))
   console.log('tilt',await p.locator('.m-plane').evaluate(a=>a.style.transform))
   await p.mouse.move(0,0)
   await p.waitForTimeout(1500)
 }
 const before=path.join(out,'before-'+width+'.json')
 if(fs.existsSync(before)){
   const prior=JSON.parse(fs.readFileSync(before))
   for(const key of Object.keys(prior)){
     if(['.m-plane','.wave-art'].includes(key))continue
     const after=await p.locator(key).first().boundingBox()
     assert.deepEqual([after.x,after.y,after.width,after.height],prior[key],key)
   }
 }
 console.log('unchanged surrounding layout, pause, resume, reduced motion and next trio OK',width)
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined})
 try{
   for(const viewport of viewports)await check(browser,viewport)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
