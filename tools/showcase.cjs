// Local-only interaction checks for the photographic service menu.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')

async function exercise(browser,width,height){
  const mobile=width<1024
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const url=(process.argv[3]||'http://127.0.0.1:4327/')+'#automacoes'
  const get=s=>p.locator(s)
  const cards=get('.service')
  const step=get('.show-controls button').last()
  p.setDefaultTimeout(5000)
  await p.goto(url)
  await p.waitForFunction(()=>document.documentElement.classList.contains('motion'))
  const bounds=async i=>(await cards.nth(i).boundingBox())
  const fullyVisible=async i=>{
    const b=await bounds(i)
    assert(b.x>=-1 && b.x+b.width<=width+1,JSON.stringify({width,i,b}))
    assert(await cards.nth(i).locator('img').evaluate(img=>img.naturalWidth>0))
  }
  await p.waitForFunction(()=>!document.documentElement.classList.contains('wave-intro'),null,{timeout:14000})
  const stage=get('.show-stage')
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForFunction(()=>document.querySelector('.show-stage[data-expanded]')?.style.getPropertyValue('--closed')==='0')
  const [end,travel]=await stage.evaluate(el=>[scrollY,el.parentElement.offsetHeight-el.offsetHeight])
  const seek=async y=>{
    await p.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y)
    await stage.evaluate(async el=>{
      const next=()=>new Promise(requestAnimationFrame)
      await next()
      await next()
      let value
      do{
        value=el.style.getPropertyValue('--closed')
        await next()
      }while(value!==el.style.getPropertyValue('--closed'))
    })
    return get('.show-frame').boundingBox()
  }
  if(travel){
    const full=await get('.show-frame').boundingBox()
    const start=await seek(end-travel)
    const middle=await seek(end-travel*.55)
    assert(start.width<middle.width && middle.width<full.width && start.height<full.height*.9,
      JSON.stringify({width,end,travel,start,middle,full}))
    assert(Math.abs((await stage.boundingBox()).y-(await get('header .bar').boundingBox()).height)<2)
    const reverse=await seek(end-travel)
    assert(Math.abs(reverse.width-start.width)<2,JSON.stringify({width,start,middle,reverse}))
    await seek(end)
  }
  await get('.lights').click()
  assert.equal(await get('.lights').getAttribute('aria-checked'),'true')
  const original=await bounds(0)
  if(mobile){
    assert(await step.isVisible())
    for(let i=1;i<=3;i++){
      await step.tap()
      await p.waitForTimeout(860)
      await fullyVisible(i)
    }
    assert.equal((await bounds(3)).width,original.width)
  }else{
    // Enter with a stationary cursor, then move across the entire row.
    const x=original.x+original.width/2
    const y=original.y+original.height/2
    const settled=async index=>p.waitForFunction(({index,width})=>{
      return [...document.querySelectorAll('.service')].every((card,i)=>{
        const ratio=card.getBoundingClientRect().width/width
        const target=index<0?1:i===index?1.27:.91
        return Math.abs(ratio-target)<.001
      })
    },{index,width:original.width})
    await p.mouse.move(x,y)
    await settled(0)
    await p.mouse.wheel(0,-Math.ceil(original.height*.9))
    await p.waitForFunction(()=>!document.querySelector(".show-stage[data-expanded]"))
    await p.mouse.wheel(0,Math.ceil(original.height*.9))
    for(let i=0;i<4;i++){
      if(i){
        // locator.hover() can scroll the page before moving the mouse.
        const b=await bounds(i)
        await p.mouse.move(b.x+b.width/2,b.y+b.height/2)
      }
      await settled(i)
      assert(Math.abs((await get('.show-stage').boundingBox()).y-(await get('header .bar').boundingBox()).height)<2)
      let right=0
      for(let j=0;j<4;j++){
        const b=await bounds(j)
        assert(j===i ? b.width>original.width*1.24 : b.width<original.width,JSON.stringify({width,i,j,b}))
        assert(b.x>right && b.x+b.width<width && b.y+b.height<height)
        right=b.x+b.width
      }
    }
    await p.mouse.move(width/2,125)
    await settled(-1)
    for(let i=0;i<4;i++)assert(Math.abs((await bounds(i)).width-original.width)<1)
  }
  const pause=await get('#pause').boundingBox()
  await p.mouse.click(pause.x+10,pause.y+10)
  await p.waitForTimeout(100)
  if(!mobile)await p.mouse.move(original.x+20,original.y+50)
  assert(await get('.show-stage').evaluate(e=>e.getAnimations({subtree:true}).length===0))
  assert.equal((await bounds(0)).width,original.width)
  assert((await get('.show-stage').boundingBox()).y>=0)
  await p.mouse.click(pause.x+10,pause.y+10)
  for(const [i,dest] of ['imobiliarias','clinicas','energia','contato'].entries()){
    await get('.lights').focus()
    await p.keyboard.press('Tab')
    for(let k=0;k<i;k++)await p.keyboard.press('ArrowRight')
    if(mobile)await p.waitForTimeout(200)
    else await p.waitForFunction(i=>document.querySelectorAll(".service")[i].getBoundingClientRect().width>document.querySelector(".show-rail").clientWidth*.295,i)
    await fullyVisible(i)
    assert(await cards.nth(i).evaluate(el=>el===document.activeElement))
    await p.keyboard.press('Enter')
    await p.waitForURL('**#'+dest)
    await p.waitForSelector('#'+dest+':visible')
    await p.goto(url)
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!document.documentElement.classList.contains('motion'))
  await get('.lights').click()
  assert.equal(await get('.show-stage').evaluate(e=>e.getAnimations({subtree:true}).length),0)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.deepEqual(errors,[])
  console.log(width,'OK')
  await p.close()
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-webgl']})
  try{
    for(const [w,h] of [[1366,820],[390,844],[768,1024],[1920,1080],[320,650]]){
      if(!process.argv[2]||process.argv[2].includes(String(w)))await exercise(browser,w,h)
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
