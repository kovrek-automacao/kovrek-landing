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
    const nodes=[...document.querySelectorAll('button,a,input,textarea,select,summary,p,h1,h2,h3,.scene,.form,.bar,.actions,.relay,.demo,.wrap')]
    return nodes.filter(e=>e.offsetHeight&&(
     (e.matches('button,a,input,textarea,select,summary')&&(e.offsetHeight<44||e.offsetWidth<44))||
     (!e.closest('.show-rail')&&(e.getBoundingClientRect().left < -1||e.getBoundingClientRect().right>innerWidth+1))||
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
   await click('nav a',i)
   assert.equal(new URL(p.url()).hash,await get('nav a').nth(i).getAttribute('href'))
  }
  await p.goto(url)
  await p.evaluate(()=>document.fonts.ready)
  assert(await p.evaluate(()=>[...document.fonts].every(f=>f.status==='loaded')))
  await p.waitForFunction(()=>!document.documentElement.classList.contains('wave-intro'),null,{timeout:14000})
  assert.equal(await get('#pause').getAttribute('aria-label'),'Pausar animações')
  await shot('hero')
  const wave=get('.wave-art video')
  await p.waitForFunction(()=>document.querySelector('.wave-art video').currentTime>0)
  assert(await wave.evaluate(v=>v.loop&&v.muted))
  await click('#pause')
  await p.waitForFunction(()=>document.querySelector('.wave-art video').paused)
  const paused=await wave.evaluate(v=>v.currentTime)
  await p.waitForTimeout(180)
  assert.equal(await wave.evaluate(v=>v.currentTime),paused)
  await click('#pause')
  await p.waitForFunction(t=>document.querySelector('.wave-art video').currentTime>t,paused)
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
   await click('.method-index [aria-controls]',i)
   assert(await get('#step'+i).isVisible())
   await click('.branches button',i%2)
   assert.equal(await get('.branches button').nth(i%2).getAttribute('aria-pressed'),'true')
   await go('.workshop');await shot('step'+i)
   if(i===3){await click('.period button',1);assert.match(await get('.resolution p').innerText(),/tarde/);await go('.relay');await shot('decision')}
  }
  await click('.paging button');await click('.paging button',1);await click('.paging button',1)
  assert.equal(new URL(p.url()).hash,'#setores')
  await get('.switcher button').first().press('End')
  assert(await get('#energia').isVisible())
  for(let i=0;i<3;i++){
   await nav(3)
   await click('.switcher button',i)
   await click('.demo:visible .reset')
   const controls='.demo:visible .inputs button[aria-pressed]'
   for(let j=0;j<await get(controls).count();j++){
    const before=await get(controls).nth(j).getAttribute('aria-pressed')
    await click(controls,j)
    assert.equal(await get(controls).nth(j).getAttribute('aria-pressed'),String(i!==2||before==='false'))
   }
   await go('.switcher');await shot('sector'+i)
   await go('.demo:visible .receipt');await shot('result'+i)
   await click('.demo:visible a')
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
  await p.goto(url+'#inicio')
  assert.equal(await get('#pause').getAttribute('aria-label'),'Ativar animações')
  await click('.wave-step button',1)
  await click('.branches button',1);await click('.switcher button',1)
  assert(await p.evaluate(()=>!document.getAnimations().length))
  assert(await wave.evaluate(v=>v.paused))
  console.log(width,height,scale,length,'errors',Array.from(new Set(errors)).slice(0,3))
  if(errors.length)process.exitCode=1
  await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
