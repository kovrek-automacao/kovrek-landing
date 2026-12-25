// Exercise the published markup with local fixtures. Intercept every draft
// before navigation. Never open an email client or send a WhatsApp message.
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/orbita/testes'
fs.mkdirSync(dir,{recursive:true})
const email='qa+kovrek@example.invalid',whatsapp='+1 (202) 555-0140'
const story='Orçamento & aprovação #1? 50% + prazo.\nTambém faço a conferência.\n&bcc=teste'
const cases=[
 ['local',null,[]],
 ['dois',{email,whatsapp},['email','whatsapp']],
 ['email',{email},['email']],
 ['whatsapp',{whatsapp},['whatsapp']],
 ['invalido',{email:email+'\nbcc=x',whatsapp:'123?text=x'},[]]
]
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [name,config,buttons] of cases){
  const p=await b.newPage({viewport:{width:375,height:812},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin!==new URL(url).origin){
    errors.push('Unexpected external request')
    return route.abort()
   }
   if(config&&u.pathname.endsWith('/contato.js'))return route.fulfill({contentType:'application/javascript',body:'window.contatoKovrek='+JSON.stringify(config)})
   return route.continue()
  })
  await p.addInitScript(()=>{
   window.drafts=[]
   HTMLAnchorElement.prototype.click=function(){drafts.push({href:this.href,target:this.target,rel:this.rel})}
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}})
  })
  await p.goto(url+'#contato')
  await p.waitForFunction(()=>+contact.style.opacity===1)
  const getState=()=>p.evaluate(()=>({
   channels:all('.contact-actions button:not([hidden])').map(el=>el.id),
   primary:$('.contact-actions .primary:not([hidden])').id,
   drafts:window.drafts,story:field.value,message:response.textContent
  }))
  const initial=await getState()
  assert.deepEqual(initial.channels,[...buttons,'copiar'])
  assert.equal(initial.primary,initial.channels[0])
  if(config===null||name==='dois'){
   for(const [width,height] of [[375,812],[1366,820],[360,640],[820,680],[320,568]]){
    await p.setViewportSize({width,height})
    await p.waitForFunction(w=>W===w,width)
    await p.evaluate(()=>{scrollTo(0,contact.offsetTop);render()})
    const metrics=await p.evaluate(()=>({
     overflow:root.scrollWidth>W,
     inBounds:all('.contact-actions button:not([hidden])').every(b=>{
      const r=b.getBoundingClientRect()
      return r.left>=0&&r.right<=W&&r.height>=44
     })
    }))
    assert(!metrics.overflow&&metrics.inBounds,JSON.stringify({width,metrics}))
    await p.screenshot({path:dir+'/'+width+'-contato-'+name+'.jpg',quality:94})
   }
   await p.setViewportSize({width:375,height:812})
   await p.waitForFunction(()=>W===375)
  }
  await p.locator('#dor').fill('   ')
  await p.locator('#'+initial.primary).tap()
  assert(await p.evaluate(()=>document.activeElement===field&&response.textContent.length>0&&drafts.length===0))
  await p.locator('#dor').fill(story)
  assert.deepEqual((await getState()).drafts,[])
  for(const channel of buttons){
   await p.locator('#'+channel).focus()
   await p.keyboard.press('Enter')
   const state=await getState()
   assert.equal(state.story,story)
   const draft=state.drafts.at(-1),link=new URL(draft.href)
   assert(draft.rel.includes('noreferrer'))
   if(channel==='email'){
    assert.equal(link.protocol,'mailto:')
    assert.equal(link.pathname,email)
    assert.deepEqual([...link.searchParams.keys()],['subject','body'])
    assert(link.searchParams.get('body').replaceAll('\r','').endsWith(story))
   }else{
    assert.equal(link.origin,'https://wa.me')
    assert.equal(link.pathname,'/12025550140')
    assert.deepEqual([...link.searchParams.keys()],['text'])
    assert(link.searchParams.get('text').endsWith(story))
    assert.equal(draft.target,'_blank')
   }
  }
  await p.locator('#copiar').tap()
  assert(await p.evaluate(()=>copied===field.value))
  assert.equal((await getState()).drafts.length,buttons.length)
  assert.deepEqual(errors,[])
  results.push({name,channels:initial.channels,primary:initial.primary,drafts:buttons.length,errors})
  console.log(name,'ok')
  fs.writeFileSync(dir+'/contato.json',JSON.stringify(results,null,2))
  await p.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
