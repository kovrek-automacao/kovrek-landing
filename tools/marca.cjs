// Verifica o build local, sem enviar dados ou visitar o destino do WhatsApp.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4327/'
const dir=process.argv[3]||'review/maatup'
fs.mkdirSync(dir,{recursive:true})

async function favicons(browser) {
  const p=await browser.newPage({viewport:{width:760,height:240}})
  const icon=new URL('assets/brand/favicon.svg',url)
  const row=(theme,name)=>'<section class="'+theme+'"><b>'+name+'</b>'+
    [16,32].map(n=>'<div><img src="'+icon+'" width="'+n+'" height="'+n+'">MaatUp <small>'+n+' px</small><span>×</span></div>').join('')+'</section>'
  await p.setContent(`<!doctype html><html lang="pt-BR"><style>
    *{box-sizing:border-box}body{margin:0;font:16px system-ui;color:#111113}
    section{height:120px;display:grid;grid-template-columns:120px 1fr 1fr;gap:24px;align-items:center;padding:0 32px}
    .light{color-scheme:light;background:#e5e7ec;--tab:white}
    .dark{color-scheme:dark;background:#202124;color:white;--tab:#37393d}
    div{border-radius:16px;display:flex;align-items:center;height:60px;background:var(--tab);gap:12px;padding:0 20px}
    small{opacity:.74}span{margin-left:auto;font-size:18px}
    </style>`+row('light','Aba clara')+row('dark','Aba escura'))
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  await p.screenshot({path:dir+'/favicon.png'})
  await p.close()
}

async function inspect(browser,width,height){
  const mobile=width<768,errors=[]
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    reducedMotion:'reduce',deviceScaleFactor:1})
  p.on('pageerror',err=>errors.push(err.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.goto(url)
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForFunction(()=>document.querySelector('.wave-art canvas')?.width>500)
  await p.waitForTimeout(550)
  assert.equal(await p.getByRole('link',{name:'MaatUp — Início'}).count(),2)
  assert.equal((await p.locator('#headline').textContent()).trim(),'Dados em ordem. O trabalho flui.')
  assert.equal((await p.locator('header [aria-controls="nav-visao"]').textContent()).trim(),'A MaatUp')
  for (const [tag,tone] of [['header','dark'],['footer','light']]) {
    const brand=p.locator(tag+' .brand')
    const img=brand.locator('img')
    await img.evaluate(e=>e.decode())
    assert.equal(await img.getAttribute('src'),'assets/brand/maatup-logo-tricolor-'+tone+'.svg')
    const box=await brand.boundingBox()
    assert(box.height>=44&&box.x>=0&&box.x+box.width<=width)
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const entries=await p.evaluate(()=>performance.getEntriesByType('resource')
    .filter(r=>new URL(r.name).pathname.endsWith('/assets/landing.js')))
  assert.equal(entries.length,1,'A entrada React deve carregar apenas uma vez')
  assert.equal(await p.locator('meta[property="og:image"]').getAttribute('content'),
               await p.locator('meta[name="twitter:image"]').getAttribute('content'))
  const snap=name=>p.screenshot({path:dir+'/'+name+'-'+width+'.png'})
  await snap('hero')
  if(mobile){
    await p.locator('#menu').tap()
    assert(await p.locator('header [aria-controls="nav-visao"]').isVisible())
    await snap('menu')
    await p.keyboard.press('Escape')
    assert(await p.locator('#menu').evaluate(e=>e===document.activeElement))
    await p.locator('#menu').blur()
  }
  await p.locator('.screen img').evaluate(async img=>{
    img.scrollIntoView({block:'center'})
    await img.decode()
  })
  await snap('filme')
  await p.evaluate(()=>scrollTo(0,document.body.scrollHeight))
  await p.waitForTimeout(350)
  await snap('rodape')
  const end=p.locator('footer .brand')
  if(mobile)await end.tap()
  else await end.press('Enter')
  await p.waitForFunction(()=>scrollY===0&&location.hash==='#inicio')
  assert.deepEqual(errors,[])
  console.log(width,height,'OK')
  await p.close()
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  try {
    await favicons(browser)
    for(const [w,h] of [[1440,900],[390,844]])await inspect(browser,w,h)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
