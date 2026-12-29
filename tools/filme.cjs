// Serve site/ locally with support for HTTP Range requests.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4487/'
const dir=process.argv[3]||'review/filme'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const sizes=[[390,844],[1440,900],[320,568],[360,640],[768,1024],[800,600],[820,680],[1366,650],[390,844,true],[1280,720,true]]
 for(const [width,height,reduce] of sizes){
  const phone=width<=800
  const p=await b.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:reduce?'reduce':'no-preference'})
  const errors=[],requests=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('request',r=>{if(r.url().includes('.mp4'))requests.push(r.url())})
  await p.goto(url)
  await p.evaluate(()=>document.fonts.ready)
  const mode=await p.evaluate(()=>run)
  if(mode&&width===1440){
   await p.locator('.film-skip').focus()
   await p.keyboard.press('Enter')
   await p.waitForFunction(()=>!jump&&document.activeElement===watch)
  }else{
   await p.evaluate(()=>run?scrollTo(0,filmStop*H):film.scrollIntoView({block:'center'}))
   await p.waitForFunction(()=>!film.inert&&Number(film.style.opacity)===1)
  }
  await p.waitForTimeout(250)
  const info=await p.evaluate(()=>{
   const rect=$('.film-layout').getBoundingClientRect()
   return {top:rect.top,bottom:rect.bottom,overflow:document.documentElement.scrollWidth-innerWidth,
    visible:!film.inert&&getComputedStyle(film).visibility==='visible',formOff:!window.contatoKovrek.endpoint}
  })
  const key=width+(reduce?'-estatico':'')
  console.log(key,info)
  assert(info.visible&&info.formOff&&info.overflow===0&&info.top>=-1&&info.bottom<=height+1)
  assert.equal(requests.length,0)
  const shot=label=>p.screenshot({path:dir+'/'+key+'-'+label+'.jpg',quality:93})
  await shot('capa')
  if(width===1440||width===390||width===320){
   if(phone)await p.locator('.film-player button').tap()
   else await p.keyboard.press('Enter')
   await p.waitForFunction(()=>player.currentTime>.28&&!player.paused)
   assert.deepEqual(await p.evaluate(()=>[player.videoWidth,player.videoHeight,player.duration]),[1920,1080,46])
   await p.evaluate(()=>{player.textTracks[0].mode='showing';player.currentTime=31.5})
   await p.waitForFunction(()=>player.readyState>=2&&player.currentTime>=32&&player.textTracks[0].cues?.length===13)
   await shot('reproducao')
   await p.evaluate(()=>scrollTo(0,run?stops[0]*H:document.body.scrollHeight))
   await p.waitForFunction(()=>player.paused&&(!run||!stage.inert))
   assert(requests.length)
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
