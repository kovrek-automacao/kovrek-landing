// Run against the built preview, e.g. node tools/header-m.cjs http://127.0.0.1:4327/
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {fps,seconds,frames}=require('../src/data/header-m-anchors.json')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const output='review/header-m-loop'
const count=fps*seconds
const selector='.wave-art video'
fs.mkdirSync(output,{recursive:true})

async function watch(page,loops){
  // Compare the DOM after paint against presented video timestamps, not elapsed wall time.
  return page.evaluate(async ({loops,count,fps,selector})=>{
    const video=document.querySelector(selector)
    const art=video.parentElement
    const quality=video.getVideoPlaybackQuality()
    let wraps=0,last=null,firstTime,seen=0,maxLag=0,minGap=Infinity,cut=false
    const groups=[],badges=[],lags=[],times=[],outliers=[]
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Playback stalled')),loops*10000+5000)
      function sample(now,{mediaTime}){
        const index=Math.round(mediaTime*fps)
        if(last!==null&&index<last-count/2)wraps++
        last=index
        const epoch=wraps
        if(firstTime===undefined)firstTime=now
        if(epoch===0)times.push(now)
        seen++
        requestAnimationFrame(()=>{
          const current=Number(art.dataset.frame)
          const diff=Math.abs(index-current)
          const lag=Math.min(diff,count-diff)
          if(lag>1)outliers.push([epoch,index,current])
          lags.push(lag)
          maxLag=Math.max(maxLag,lag)
          const nodes=[...art.querySelectorAll('.m-label')]
          let bottom
          for(const node of nodes){
            const box=node.getBoundingClientRect()
            if(bottom!==undefined)minGap=Math.min(minGap,box.top-bottom)
            if(box.left<0||box.right>innerWidth||node.scrollWidth>node.clientWidth+1)cut=true
            bottom=box.bottom
          }
          if(nodes.length===3 && nodes.every(n=>Number(n.style.opacity)>.95)){
            const words=nodes.map(n=>n.textContent).join('|')
            if(groups.at(-1)!==words)groups.push(words)
          }
          if(art.querySelector('.m-resolved')&&badges.at(-1)!==nodes[0].textContent)
            badges.push(nodes[0].textContent)
          if(epoch>=loops&&index>=8){
            clearTimeout(timer)
            const end=video.getVideoPlaybackQuality()
            const p95=values=>values.sort((a,b)=>a-b)[Math.floor(values.length*.95)]
            resolve({wraps,groups,badges,outliers,seen,maxLag,p95Lag:p95(lags),minGap,cut,
              fps:1000*(seen-1)/(now-firstTime),
              p95IntervalMs:p95(times.slice(1).map((t,i)=>t-times[i])),
              decoded:end.totalVideoFrames-quality.totalVideoFrames,
              dropped:end.droppedVideoFrames-quality.droppedVideoFrames})
          }else video.requestVideoFrameCallback(sample)
        })
      }
      video.requestVideoFrameCallback(sample)
    })
  },{loops,count,fps,selector})
}

async function inspect(browser,width,height,loops){
  const mobile=width===390,errors=[]
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',isMobile:mobile,hasTouch:mobile})
  p.on('pageerror',err=>errors.push(err.message))
  p.setDefaultTimeout(12000)
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'})
    await p.waitForFunction(s=>document.querySelector(s)?.currentTime>0,selector)
    const video=p.locator(selector)
    const meta=await video.evaluate(v=>[v.duration,v.muted,v.loop,v.autoplay,v.playsInline,v.videoWidth,v.videoHeight])
    assert.deepEqual(meta,[seconds,true,true,true,true,1280,824])
    const report=await watch(p,loops)
    fs.writeFileSync(output+'/'+width+'.json',JSON.stringify(report,null,2))
    console.log(width,JSON.stringify(report))
    assert(report.wraps>=loops&&!report.cut&&report.minGap>0)
    assert(report.p95Lag<=1)
    assert(report.groups[0].startsWith('WhatsApp mudo|Dados soltos|Lead sem resposta'))
    assert(report.badges[0]==='Em ordem')
    assert.equal(new Set(report.groups.slice(0,loops*2).flatMap(s=>s.split('|'))).size,loops*6)
    if(loops===7)assert.equal(report.groups[14],report.groups[0])

    // Inspect the actual decoded frames at precise timecodes, after real-time sampling.
    await video.evaluate(v=>v.pause())
    for(const frame of (mobile?[12,64,156]:[12,36,64,88,114,134,156,181])){
      await video.evaluate((v,time)=>v.currentTime=time,(frame+.1)/fps)
      await p.waitForFunction(n=>Number(document.querySelector('.m-motion').dataset.frame)===n,frame)
      const state=await p.locator('.wave-art').evaluate(el=>[...el.querySelectorAll('.m-label')].map(label=>({
        x:parseFloat(label.style.left)/100,y:parseFloat(label.style.top)/100,
        lane:label.dataset.lane,caption:label.textContent
      })))
      if(frame===12||frame===64){
        assert.equal(state.length,3)
        const batch=frame===12?0:1
        for(const label of state){
          assert(Math.abs(label.x-frames[frame][batch][label.lane][0])<.00001)
          assert(Math.abs(label.y-frames[0][batch][label.lane][1])<.00001)
        }
      }
      if(frame===156)assert.equal(state.length,1)
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await p.screenshot({path:output+'/'+width+'-'+String(frame).padStart(3,'0')+'.png'})
    }
    await video.evaluate(v=>v.play())
    await p.evaluate(()=>window.scrollTo({top:innerHeight*2,behavior:'instant'}))
    await p.waitForFunction(s=>document.querySelector(s).paused,selector)
    await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    await p.waitForFunction(s=>!document.querySelector(s).paused,selector)
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.locator('.wave-art img').evaluate(img=>img.decode())
    assert.equal(await video.count(),0)
    assert.equal(await p.locator('.m-resolved').innerText(),'Em ordem')
    await p.emulateMedia({reducedMotion:'no-preference'})
    await p.waitForFunction(s=>document.querySelector(s)?.currentTime>.1,selector)
    assert.deepEqual(errors,[])
  }finally{await p.close()}
}
async function sheet(browser) {
  const page=await browser.newPage({viewport:{width:1360,height:1888}})
  const times=[12,36,64,88,114,134,156,181]
  const cells=times.map(frame=>{
    const file=output+'/1440-'+String(frame).padStart(3,'0')+'.png'
    const src=fs.readFileSync(file).toString('base64')
    return '<figure><div><img src="data:image/png;base64,'+src+'"></div><figcaption>'+
      (frame/fps).toFixed(2).replace('.',',')+' s</figcaption></figure>'
  })
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}
    body{background:#f3f4f6;margin:0;padding:32px;color:#111113;font:18px Arial,sans-serif}
    header{display:flex;align-items:center;justify-content:space-between;height:64px;margin-bottom:24px}
    strong{font-size:36px;letter-spacing:-1.5px}
    main{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}
    figure{position:relative;background:white;border-radius:18px;margin:0;overflow:hidden;height:420px}
    div{position:absolute;inset:0;overflow:hidden}
    img{position:absolute;width:1080px;left:-454px;top:-128px}
    figcaption{position:absolute;bottom:16px;left:20px;color:#505057;font:16px monospace}
  </style><header><strong>MaatUp</strong><span>Do gargalo à solução · 8 s · 24 fps</span></header>
  <main>${cells.join('')}</main>`)
  await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
  await page.screenshot({path:output+'/grade.png'})
  await page.close()
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try{
    await inspect(browser,1440,900,7)
    await sheet(browser)
    await inspect(browser,390,844,1)
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
