// Página local. O POST e a escrita na área de transferência não saem do teste.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir='review/materia'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-audio-output','--disable-features=AudioServiceOutOfProcess']})
 try{
 for(const [width,height,scale=1] of [[390,844],[768,1024],[1366,820],[1920,1080],[683,410,2],[195,422,2]]){
  if(process.argv[3]&&!process.argv[3].split(",").includes(String(width)))continue
  const mobile=width<=768&&width!==683
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,hasTouch:mobile,isMobile:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(6000)
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.clip=t}}))
  await p.route('**/*',r=>{
   const req=r.request()
   if(req.method()==='GET'&&new URL(req.url()).origin===new URL(url).origin)return r.continue()
   errors.push(req.method()+' '+req.url())
   return r.abort()
  })
  const get=s=>p.locator(s)
  const click=async(s,i=0)=>{
   const el=get(s).nth(i)
   try{await el.evaluate(e=>e.scrollIntoView({block:'center'}))
    if(mobile)await el.tap()
    else await el.click()
   }catch(e){console.log(width,s,i);throw e}
  }
  const shot=async name=>{
   await p.waitForTimeout(375)
   const bad=await p.evaluate(()=>{
    const nodes=[...document.querySelectorAll('button,a,input,textarea,select,summary,p,h1,h2,h3,.scene,.form,.bar,.actions,#processo,.lens,.wrap')]
    return nodes.filter(e=>e.offsetHeight&&(
     (e.matches('button,a,input,textarea,select,summary')&&(e.offsetHeight<44||e.offsetWidth<44))||
     (!e.closest('.show-rail,.lens-window')&&(e.getBoundingClientRect().left < -1||e.getBoundingClientRect().right>innerWidth+1))||
     (e.matches('.form,.scene,input,textarea,select,p,h2,h3')&&e.scrollWidth>e.clientWidth+2)
    )).map(e=>[e.id||e.className||e.tagName,e.offsetWidth,e.scrollWidth,e.innerText?.slice(0,14)])
   })
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   if(bad.length)errors.push(JSON.stringify(bad))
   await p.screenshot({path:dir+'/'+width+'-'+name+'.jpg',quality:85})
  }
  const go=s=>get(s).evaluate(e=>e.scrollIntoView())
  const nav=async i=>{
   if(await get('#menu').isVisible())await click('#menu')
   const id=['automacoes','visao','processo','setores','faq'][i]
   await click('#nav .nav-link',i)
   if(i<3)await click('#nav a[href="#'+id+'"]')
   assert.equal(new URL(p.url()).hash,'#'+id)
  }
  await p.goto(url)
  await p.evaluate(()=>document.fonts.ready)
  assert(await p.evaluate(()=>[...document.fonts].every(f=>f.status==='loaded')))
  await p.waitForFunction(()=>!document.documentElement.classList.contains('wave-intro'),null,{timeout:14000})
  assert.equal(await get('#pause,.lab-play').count(),0)
  await shot('hero')
  const art=get('.wave-art')
  if(await art.locator('video').count()){
   const video=art.locator('video')
   const t=await video.evaluate(v=>v.currentTime)
   await p.waitForFunction(t=>Math.abs(document.querySelector('.wave-art video').currentTime-t)>.12,t)
   await p.waitForFunction(()=>document.querySelectorAll('.m-issue').length===3)
  }else{
   await art.locator('img').evaluate(e=>e.decode())
   assert.equal(await art.locator('.m-resolved').count(),1)
  }
  const boxes=await art.locator('.m-label').evaluateAll(nodes=>nodes.map(e=>e.getBoundingClientRect().toJSON()))
  boxes.forEach((box,i)=>{
   assert(box.left>=0&&box.right<=width,'rótulo cortado')
   if(i)assert(box.top>boxes[i-1].bottom,'rótulos sobrepostos')
  })
  if(await get('#menu').isVisible()){
   await click('#menu');await shot('menu');await p.keyboard.press('Escape')
   assert(await get('#menu').evaluate(e=>e===document.activeElement))
  }
  for(let i=0;i<3;i++){
   await click('.wave-step button',i)
   assert(await get('#moment-'+i).isVisible())
   await p.keyboard.press('Escape')
   assert(await get('#moment-'+i).isHidden())
  }
  await nav(0)
  await p.waitForFunction(()=>document.querySelector('.show-stage[data-expanded]') && Math.abs(document.querySelector('.show-stage').getBoundingClientRect().top-document.querySelector('header .bar').offsetHeight)<2)
  await shot('automacoes')
  await get('.lights').click()
  await shot('noite')
  await get('.lights').click()
  await nav(1);await shot('visao')
  await click('.compare-text button',1)
  assert.equal(await get('.comparison').getAttribute('data-rule'),'true')
  await click('.compare-text button',0)
  await click('header .brand')
  await click('.wave-actions a');assert.equal(new URL(p.url()).hash,'#setores');await click('header .brand')
  await click('.wave-actions a',1);assert.equal(new URL(p.url()).hash,'#contato');await nav(1)
  await go('#filme');await shot('film')
  assert(await get('#filme video').evaluate(v=>v.paused))
  await click('.screen button')
  await p.waitForFunction(()=>document.querySelector('#filme video').currentTime>.12)
  await get('#filme video').press('Space')
  await p.waitForFunction(()=>document.querySelector('#filme video').paused)
  await get('#filme video').evaluate(v=>{v.textTracks[0].mode='showing';v.currentTime=12})
  await p.waitForFunction(()=>document.querySelector('#filme video').textTracks[0].cues.length>0)
  await shot('player')
  await nav(2)
  for(let i=0;i<4;i++){
   await click('.flow-method button',i)
   assert.equal(await get('#step'+i).getAttribute('aria-pressed'),'true')
   assert((await get('#flow-detail').innerText()).length>0)
   await go('#processo');await shot('step'+i)
  }
  for(let i=0;i<3;i++){
   await click('.from .flow-pill',i)
   assert(await get('#flow-tip').isVisible())
   assert.equal(await get('#processo').getAttribute('data-route'),String(i))
  }
  await click('.flow-actions a')
  assert.equal(new URL(p.url()).hash,'#setores')
  await get('#setores[data-renderer]').waitFor()
  if(await get('[aria-label="Pausar carrossel"]').isVisible())await click('[aria-label="Pausar carrossel"]')
  await click('.lens-filters button',1)
  assert.equal(await get('#setores').getAttribute('data-current'),'01')
  await click('.lens-filters button',2)
  for(let i=0;i<3;i++){
   await nav(3)
   if(i)await get('#setores .lens-foot button').last().click()
   await p.waitForFunction(id=>document.querySelector('#setores').dataset.current===id,'0'+(2*i+2))
   await go('#setores');await shot('sector'+i)
   await get('.lens-tile[tabindex="0"]').press('Enter')
   await shot('result'+i)
   await click('.lens-detail a')
   assert.equal(await get('#ramo').inputValue(),['Imobiliária','Clínica','Energia solar'][i])
   assert(await get('#preselection').isVisible())
  }
  await nav(4)
  for(let i=0;i<5;i++){
   await click('summary',i)
   if(!i)await get('summary').first().press('Enter')
   assert(await get('details').nth(i).evaluate(e=>e.open))
   await get('details').nth(i).evaluate(e=>e.scrollIntoView())
   await shot('faq'+i)
  }
  await click('.answers .line')
  if(await get('header .cta').isVisible())await click('header .cta')
  const next=()=>click('#avancar')
  await next()
  assert.equal(await get('#dor').getAttribute('aria-invalid'),'true')
  for(let j=0;j<4;j++)await click('.choices button',j)
  await get('#dor').fill('Exemplo de visita')
  await go('form');await shot('form0')
  await next();await click('#voltar');await next()
  await get('#empresa').fill('Exemplo ilustrativo')
  await get('#frequencia').selectOption({index:1})
  await go('form');await shot('form1')
  await next()
  await get('#objetivo').fill('Conferir documentos')
  await get('#duvidas').fill('Quem decide?')
  await go('form');await shot('form2')
  await next()
  for(let j=0;j<3;j++){await click('.summary-head button',j);await next()}
  await go('form');await shot('review')
  await click('#copiar')
  assert(await p.evaluate(()=>window.clip.includes('Energia solar')))
  const link=new URL(await get('#whatsapp').getAttribute('href'))
  assert.equal(link.origin+link.pathname,'https://wa.me/5541988487396')
  assert.equal(link.searchParams.get('text'),await p.evaluate(()=>window.clip))
  const [file]=await Promise.all([p.waitForEvent('download'),click('#baixar')])
  assert.equal(fs.readFileSync(await file.path(),'utf8'),await p.evaluate(()=>window.clip))
  await shot('footer')
  await click('footer a[href="#faq"]');await click('footer .back-top');await click('footer .brand')
  const length=await p.evaluate(()=>document.body.scrollHeight)
  for(let y=0;y<length;y+=Math.round(height*.68)){
   await p.evaluate(y=>window.scrollTo(0,y),y)
   await p.waitForTimeout(70)
  }
  await p.evaluate(()=>scrollTo(0,document.body.scrollHeight))
  await p.emulateMedia({reducedMotion:'reduce'})
  const preference=new URL(url)
  preference.searchParams.set('motion','system')
  await p.goto(preference.href+'#inicio')
  assert.equal(await get('#pause,.lab-play').count(),0)
  await click('.wave-step button',1)
  await click('.flow-method button',1)
  await click('.from .flow-pill',1);await click('.lens-filters button',1)
  assert(await p.evaluate(()=>!document.getAnimations().length))
  await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await art.locator('img').evaluate(img=>img.decode())
  await p.waitForFunction(()=>window.scrollY===0)
  assert.equal(await art.locator('video').count(),0)
  const artFrame=()=>art.locator('img').screenshot({animations:'disabled'})
  const still=await artFrame()
  await p.waitForTimeout(270)
  assert(still.equals(await artFrame()),'blocos em movimento com redução ativa')
  // A fresh visit must play without a link parameter or a stored opt-in.
  const heroPlaying=()=>p.waitForFunction(()=>{
    const player=document.querySelector('.wave-art video')
    return player && !player.paused && player.currentTime>.3 &&
      Number(player.closest('.wave-art').dataset.frame)>0
  })
  preference.searchParams.delete('motion')
  await p.evaluate(()=>localStorage.removeItem('maatup:motion'))
  await p.goto(preference.href)
  await get('html.motion').waitFor()
  await heroPlaying()
  assert.equal(await p.evaluate(()=>localStorage.getItem('maatup:motion')),null)
  await go('#processo')
  await p.waitForFunction(()=>document.querySelector('video.flow-silk')?.currentTime>0)
  await go('#setores')
  await p.mouse.move(1,1)
  await get('#setores[data-current]').waitFor()
  const first=await get('#setores').getAttribute('data-current')
  await p.waitForFunction(id=>document.querySelector('#setores').dataset.current!==id,first)
  preference.searchParams.set('motion','system')
  await p.goto(preference.href)
  await get('#setores').evaluate(e=>e.scrollIntoView())
  await get('#setores[data-renderer]').waitFor()
  assert(!await get('html').evaluate(e=>e.classList.contains('motion')))
  assert.equal(await get('.wave-art video').count(),0)
  await get('.wave-art img').waitFor({state:'attached'})
  console.log(width,height,scale,length,'errors',Array.from(new Set(errors)).slice(0,3))
  if(errors.length)process.exitCode=1
  await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
