// Mede o deslocamento do texto e da seção de contato em relação ao gesto nativo.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'), fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/conversa/testes'
fs.mkdirSync(dir,{recursive:true})

async function swipe(cdp,dy){
 const event=(type,y)=>cdp.send('Input.dispatchTouchEvent',{
  type,touchPoints:y?[{x:166,y}]:[]
 })
 const start=dy>0?565:245
 await event('touchStart',start)
 for(let i=1;i<=6;i++)await event('touchMove',Math.round(start-dy*i/6))
 await new Promise(resolve=>setTimeout(resolve,150))
 await event('touchEnd')
}

;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 const results=[]
 for(const [width,height] of [[1366,820],[375,812]]){
  const mobile=width===375,errors=[]
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const session=await page.context().newCDPSession(page)
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url+'#faq')
  await page.waitForFunction(()=>previousPose===339&&sheets.filter(s=>s.ready).length===9)
  const sample=()=>page.evaluate(()=>({
   y:scrollY,top:document.querySelector('summary').getBoundingClientRect().top,
   c:contact.getBoundingClientRect().top,delay:Math.abs(displayY-scrollY)
  }))
  const read=async()=>{
   await page.waitForFunction(()=>Math.abs(displayY-scrollY)<1)
   return sample()
  }
  const fromFAQ=[await sample()]
  for(let i=0;i<5;i++){
   await page.mouse.wheel(0,120)
   await page.waitForTimeout(250)
   fromFAQ.push(await read())
  }
  const first=fromFAQ[0]
  assert(Math.abs(first.y+600-fromFAQ.at(-1).y)<=1)
  await page.evaluate(()=>scrollTo(0,faqTop-H+5))
  const sweep=[await read()]
  for(const d of [1,-1]){
   for(let i=0;i<7;i++){
    if(mobile)await swipe(session,d*242)
    else await page.mouse.wheel(0,226*d)
    await page.waitForTimeout(200)
    const now=await read()
    assert((now.y-sweep.at(-1).y)*d>50,JSON.stringify(now))
    sweep.push(now)
   }
  }
  const drift=values=>Math.max(...values.flatMap(({top,y,c})=>['top','c'].map((key,i)=>
   Math.abs((i?c:top)+y-values[0][key]-values[0].y))))
  const maxError=Math.max(drift(fromFAQ),drift(sweep))
  assert(maxError<1,JSON.stringify({maxError,fromFAQ,sweep}))
  assert.deepEqual(errors,[])
  const result={width,gesture:mobile?'touch':'wheel',maxError,fromFAQ,sweep,errors}
  results.push(result)
  console.log(width,'variação máxima (px)',maxError)
  fs.writeFileSync(dir+'/passagem.json',JSON.stringify(results,null,2))
  await page.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
