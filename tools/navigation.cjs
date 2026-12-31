// node tools/navigation.cjs [URL da prévia]
const widths=[[1366,820],[390,844],[768,1024],[320,568,true],[901,520],[1920,1080,true]]
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function exercise(b,width,height,reduce){
  const small=width<=900
  const p=await b.newPage({viewport:{width,height},isMobile:small,hasTouch:small,reducedMotion:reduce?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(4000)
  const get=s=>p.locator(s), key=k=>p.keyboard.press(k)
  const trigger=i=>get('.nav-link').nth(i)
  const press=el=>small?el.tap():el.click()
  const nav=async i=>{
    if(small&&await get('#menu').getAttribute('aria-expanded')!=='true')await get('#menu').tap()
    if(await trigger(i).getAttribute('aria-expanded')!=='true')await press(trigger(i))
    await p.waitForFunction(i=>document.querySelectorAll('.nav-link')[i].getAttribute('aria-expanded')==='true',i)
  }
  const visible=async()=>{
    const box=await get(small?'#nav':'.nav-flyout').boundingBox()
    assert(box.x>=0 && box.y>0 && box.x+box.width<=width+1 && box.y+box.height<=height+1,JSON.stringify({width,box}))
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await p.goto(process.argv[2]||'http://127.0.0.1:4327/')
  if(!small){
    await trigger(0).hover()
    await p.waitForSelector('.nav-flyout[data-visible=true]')
    await p.waitForTimeout(510)
    await visible()
    const initial=await get('.nav-flyout').boundingBox()
    for(const i of [0,2,1,3]){
      const item=get('.nav-options>a').nth(i)
      await item.hover()
      await p.waitForTimeout(200)
      assert.equal(await get('.nav-photo img').nth(i).getAttribute('data-preview'),'true')
      assert.equal(await trigger(0).getAttribute('aria-expanded'),'true')
    }
    await trigger(1).hover()
    await p.waitForFunction(()=>document.querySelector('#nav-visao').dataset.open==='true')
    await p.waitForTimeout(100)
    const between=await get('.nav-flyout').boundingBox()
    await p.waitForTimeout(460)
    const end=await get('.nav-flyout').boundingBox()
    if(!reduce)assert(initial.width>between.width && between.width>end.width)
    else assert.equal(between.width,end.width)
    // Repeated reversals should not close the glass or blank every pane.
    await get('.nav-flyout').evaluate(shell=>{
      shell.minLight = 1
      function sample(){
        const light = Array.from(shell.children).reduce((sum,pane)=>sum+Number(getComputedStyle(pane).opacity),0)
        shell.minLight = Math.min(shell.minLight,light,Number(getComputedStyle(shell).opacity))
        shell.sampleFrame = requestAnimationFrame(sample)
      }
      sample()
    })
    for(const i of [2,0,1,2]) {
      await trigger(i).hover()
      await p.waitForTimeout(120)
    }
    const minLight = await get('.nav-flyout').evaluate(shell=>{
      cancelAnimationFrame(shell.sampleFrame)
      return shell.minLight
    })
    assert(minLight>.18,'Blank menu during reversal at '+width)
    await p.mouse.move(10,height-10)
    await p.waitForTimeout(200)
    await trigger(0).hover()
    await get('#nav-automacoes[data-open=true]').waitFor()
    await p.waitForTimeout(530)
    assert.equal(await get('.nav-pane:not([inert])').count(),1)
    assert.equal(await get('#nav-automacoes').evaluate(el=>getComputedStyle(el).opacity),'1')
    await p.mouse.move(10,height-10)
    await get('.nav-flyout').waitFor({state:'hidden',timeout:1200})
    await trigger(0).focus()
    await key('ArrowDown')
    await p.waitForFunction(()=>document.activeElement.matches('.nav-options>a'))
    await key('ArrowDown')
    assert.equal(await get('.nav-photo img').nth(1).getAttribute('data-preview'),'true')
    await key('Escape')
    assert(await trigger(0).evaluate(e=>e===document.activeElement))
    await key('ArrowRight')
    await key('Enter')
    await key('Tab')
    await p.waitForFunction(()=>document.activeElement.matches('.nav-stories a'))
    await key('Shift+Tab')
    assert(await trigger(1).evaluate(e=>e===document.activeElement))
    await key('Escape')
  }
  for(let i=0;i<3;i++){
    await nav(i)
    await p.waitForTimeout(480)
    await visible()
    if(reduce)assert.equal(await get('#nav').evaluate(e=>e.getAnimations({subtree:true}).length),0)
    await key('Escape')
    if(small)await key('Escape')
  }
  await nav(0)
  await press(get('.nav-options>a').nth(1))
  await p.waitForSelector('#clinicas:visible')
  // A troca de aba mantém o hash anterior. A mesma opção deve reabrir a clínica.
  await get('.switcher button').nth(2).click()
  await nav(0)
  await press(get('.nav-options>a').nth(1))
  await p.waitForSelector('#clinicas:visible')
  await nav(2)
  await press(get('.nav-method a').last())
  await p.waitForSelector('#step3:visible')
  assert.equal(new URL(p.url()).hash,'#processo')
  if(reduce)assert.equal(await get('#nav').evaluate(e=>e.getAnimations({subtree:true}).length),0)
  assert.deepEqual(errors,[])
  console.log(width,height,reduce?'reduced':'motion','ok')
  await p.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  for(const [width,height,reduce] of widths)await exercise(b,width,height,reduce)
 }finally{await b.close()}
})()
