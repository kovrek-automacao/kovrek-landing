// Playwright. Exercita a página local, sem abrir aplicativos ou enviar mensagens.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/conversa/testes'
fs.mkdirSync(dir,{recursive:true})
const endpoint='https://teste.invalid/relatos'
const story='Quando um pedido chega, preciso conferir os dados e cobrar uma aprovação.'
const long='\n<em>Rascunho</em> & dúvidas — '.repeat(1800)
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [width,height,online] of [[390,844,false],[375,812,false],[1366,820,false],[375,812,true],[320,568,false],[820,680,false]]){
  const errors=[],calls=[],mobile=width<=800
  const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
    reducedMotion:online||width===820?'reduce':'no-preference'})
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(String(e)))
  await p.route('**/*',async route=>{
   const request=route.request(),u=new URL(request.url())
   if(online&&u.href===endpoint){
    const {id,data}=request.postDataJSON()
    calls.push({id,data})
    const ok=calls.length===2
    return route.fulfill({status:ok?200:502,headers:{'Access-Control-Allow-Origin':new URL(url).origin},
     json:{id,email:true,whatsapp:ok}})
   }
   if(u.origin!==new URL(url).origin||request.method()!=='GET'){
    errors.push('Unexpected request '+u.origin)
    return route.abort()
   }
   if(online&&u.pathname.endsWith('/contato.js'))
    return route.fulfill({contentType:'application/javascript',body:'window.contatoMaatUp='+JSON.stringify({endpoint})})
   return route.continue()
  })
  await p.goto(url+'#contato')
  const loc=s=>p.locator(s)
  const click=s=>mobile?loc(s).tap():loc(s).click()
  const fill=(s,text)=>loc(s).fill(text)
  const next=()=>click('#avancar')
  const path=dir+'/'+width+(online?'-simulado':'')
  const check=async(stage)=>{
   await p.waitForFunction(()=>!document.querySelector('.scene:not([hidden])').getAnimations({subtree:true}).length)
   const info=await p.evaluate(()=>{
    const form=document.querySelector('.form')
    const active=[...form.querySelectorAll('.scene')].findIndex(e=>!e.hidden)
    const targets=[...form.querySelectorAll('input,select,textarea,button')].filter(e=>e.offsetHeight)
    return {active,min:Math.min(...targets.map(e=>Math.min(e.offsetHeight,e.offsetWidth))),
     overflow:document.documentElement.scrollWidth>innerWidth||form.scrollWidth>form.clientWidth+1,
     reduced:!form.getAnimations({subtree:true}).length,focus:document.activeElement.tagName}
   })
   assert.equal(info.active,stage)
   assert(!info.overflow&&info.min>=44,JSON.stringify({width,stage,...info}))
   if(online||width===820)assert(info.reduced)
   if([375,1366].includes(width))await p.screenshot({path:path+'-passo'+(stage+1)+'.jpg',quality:93})
   return info.min
  }
  await p.evaluate(()=>document.fonts.ready)
  const sizes=[await check(0)]
  await next()
  assert(await loc('#dor').evaluate(e=>document.activeElement===e&&e.getAttribute('aria-invalid')==='true'))
  assert.equal(await loc('#dor').getAttribute('maxlength'),null)
  if(!mobile){
   await loc('.choices button:first-child').focus()
   await p.keyboard.press('Space')
   await p.keyboard.press('Tab')
   assert(await loc('.choices button:nth-child(2)').evaluate(e=>e.matches(':focus-visible')&&getComputedStyle(e).outlineWidth==='3px'))
   await p.screenshot({path:path+'-teclado.jpg',quality:93})
   await p.keyboard.press('Space')
  }else{
   await click('.choices button:first-child')
   await click('.choices button:nth-child(2)')
  }
  const extra=width===320||online?long:''
  if(extra){
   await loc('#dor').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input',{bubbles:true}))},story+extra)
  }else await fill('#dor',story)
  await next()
  sizes.push(await check(1))
  await next()
  assert(await loc('#ramo').evaluate(e=>document.activeElement===e))
  await fill('#ramo','Comércio')
  await fill('#area','Compras')
  await loc('#frequencia').selectOption({label:'Todos os dias'})
  await next()
  sizes.push(await check(2))
  await fill('#duvidas','Posso conferir tudo antes de aprovar?')
  assert.equal(await loc('#nome').isVisible(),online)
  if(online){
   await fill('#nome','Teste')
   await fill('#resposta','invalido')
   await next()
   assert(await loc('#resposta').evaluate(e=>document.activeElement===e))
   await loc('#canal').selectOption('WhatsApp')
   await fill('#resposta','(00) 00000-0000')
  }
  await next()
  sizes.push(await check(3))
  assert.equal(await loc('#avancar').innerText(),'Enviar')
  assert.equal(await loc('#avancar').isVisible(),online)
  assert.equal(await loc('#resumo em').count(),0)
  assert((await loc('#resumo').textContent()).includes((story+extra).trim()))
  if([375,1366].includes(width)){
   await loc('#baixar').scrollIntoViewIfNeeded()
   await p.screenshot({path:path+'-resumo.jpg',quality:93})
  }
  await click('#resumo section:nth-child(2) button')
  assert.equal(await loc('#ramo').inputValue(),'Comércio')
  await fill('#area','Conferência de pedidos')
  await next()
  assert((await loc('#resumo').textContent()).includes('Conferência de pedidos'))
  const download=p.waitForEvent('download')
  await click('#baixar')
  const text=fs.readFileSync(await (await download).path(),'utf8')
  assert(text.includes((story+extra).trim())&&text.includes('Repetir tarefas, Cobrar respostas')&&text.includes('Posso conferir'))
  assert.equal(calls.length,0)
  if (!online) {
   const channel=await p.evaluate(()=>window.contatoMaatUp.whatsapp)
   if (channel) {
    const target=new URL(await loc('#whatsapp').getAttribute('href'))
    assert.equal(target.origin+target.pathname,'https://wa.me/'+channel)
    assert.equal(target.searchParams.get('text'),extra?null:text)
    assert.equal(await loc('footer a[href^="https://wa.me/"]').getAttribute('href'),'https://wa.me/'+channel)
   }
  }
  if(online){
   await next()
   await p.waitForFunction(()=>document.querySelector('.form [role=status]').textContent.includes('ainda não confirmou'))
   assert(await loc('#avancar').isEnabled())
   await next()
   await p.waitForFunction(()=>document.querySelector('.form [role=status]').textContent.includes('Relato enviado'))
   assert(await loc('#avancar').isDisabled())
   assert.equal(calls.length,2)
   assert.deepEqual(calls[0],calls[1])
   assert.equal(calls[1].data.relato,(story+extra).trim())
  }
  assert.deepEqual(errors,[])
  const row={width,height,minTouch:Math.min(...sizes),mode:online?'simulated':'local',download:text.length,
   edit:true,validation:true,keyboard:!mobile,simulatedPosts:calls.length,errors}
  console.log(row)
  results.push(row)
  fs.writeFileSync(dir+'/contato.json',JSON.stringify(results,null,2))
  await p.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
