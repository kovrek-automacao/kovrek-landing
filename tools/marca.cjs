// Execute com site/ servido localmente. A captura usa apenas a marca da página.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/marca/testes'
fs.mkdirSync(dir,{recursive:true})

;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [width,height,reduced] of [[1366,820,false],[375,812,false],[320,568,true],[375,812,true]]){
  const mobile=width<800,errors=[]
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
   reducedMotion:reduced?'reduce':'no-preference'})
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  // Record animation starts before the first paint, including slow machines.
  await p.addInitScript(()=>{
   window.starts=[]
   document.addEventListener('animationstart',e=>{
    if(e.target.closest('.brand'))window.starts.push([e.target.closest('header')?'top':'end',e.animationName])
   })
  })
  await p.goto(url)
  const path=dir+'/'+width+(reduced?'-reduzido':'')
  const shot=s=>p.screenshot({path:path+'-'+s+'.jpg',quality:94})
  const brand=p.locator('header .brand')
  const pause=p.locator('#pause')
  const end=p.locator('footer .brand')
  assert.equal(await p.getByRole('link',{name:'Kovrek — Início'}).count(),2)
  const check=async target=>{
   const layout=await target.evaluate(el=>{
    const svg=el.querySelector('svg'),r=el.getBoundingClientRect(),siblings=[...el.parentElement.children]
    const bounds=svg.getBoundingClientRect()
    const overlap=siblings.some(s=>s!==el&&s.offsetWidth&&s.getBoundingClientRect().left<r.right)
    const letters=[...el.querySelectorAll('.nome use')]
    const visible=letters.every(item=>{
     const b=item.getBoundingClientRect()
     return b.width>0&&b.left>=bounds.left&&b.right<=bounds.right&&getComputedStyle(item).opacity==='1'
    })
    return {w:r.width,h:r.height,overlap,visible,letters:letters.length,overflow:document.documentElement.scrollWidth>innerWidth}
   })
   assert(layout.h>=44&&!layout.overlap&&layout.visible&&layout.letters===6&&!layout.overflow,JSON.stringify(layout))
   return layout
  }
  const finish=el=>el.evaluate(async link=>{await Promise.all(link.getAnimations({subtree:true}).map(a=>a.finished))})
  await finish(brand)
  const top=await check(brand)
  if(!reduced){
   await p.waitForFunction(()=>elapsed>2220)
   const started=await p.evaluate(()=>starts.filter(([zone])=>zone==='top').map(([,name])=>name))
   assert.equal(started.filter(n=>n==='kv-tipo').length,6)
   assert.equal(started.filter(n=>n==='kv-fio').length,3)
  }
  await shot('abertura')
  await p.keyboard.press('Tab')
  assert(await brand.evaluate(el=>el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle!=='none'))
  await shot('foco')
  if(!reduced){
   await p.waitForFunction(()=>starts.some(([,n])=>n==='kv-onda'))
   await p.waitForFunction(()=>!document.querySelector('header .brand').classList.contains('acender'))
   if(!mobile){
    await brand.hover()
    await p.waitForFunction(()=>document.querySelector('header .brand').classList.contains('acender'))
   }
   await pause.click()
   assert(await brand.evaluate(el=>el.getAnimations({subtree:true}).length===0))
   await check(brand)
   await pause.click()
  }else{
   await p.waitForTimeout(450)
   assert.deepEqual(await p.evaluate(()=>starts),[])
  }
  await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
  if(!reduced)await p.waitForFunction(()=>starts.some(([zone,n])=>zone==='end'&&n==='kv-tipo'))
  await finish(end)
  const bottom=await check(end)
  await shot('rodape')
  if(reduced)assert.deepEqual(await p.evaluate(()=>starts),[])
  if(mobile)await end.tap()
  else {await end.focus();await p.keyboard.press('Enter')}
  await p.waitForFunction(()=>scrollY===0&&location.hash==='#inicio')
  assert.deepEqual(errors,[])
  results.push({width,height,reduced,top,bottom,keyboard:true,backToTop:true,errors})
  console.log(width,reduced?'reduzido':'animado','OK')
  fs.writeFileSync(dir+'/marca.json',JSON.stringify(results,null,2))
  await p.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
