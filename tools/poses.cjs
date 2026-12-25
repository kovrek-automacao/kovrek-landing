// Bake the same 3D paths into WebP sheets for devices struggling with live WebGL.
const fs=require('node:fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const page=await browser.newPage()
 await page.addScriptTag({content:fs.readFileSync('site/feixe.js','utf8')})
 await page.evaluate(()=>{
  const surface=document.createElement('canvas')
  surface.width=surface.height=512
  window.paint=makeBundle(surface)
  window.src=surface
 })
 for(let j=0;j<=5;j++){
  const data=await page.evaluate(j=>{
   const sheet=document.createElement('canvas'),n=360
   sheet.width=sheet.height=n*6
   const ctx=sheet.getContext('2d')
   ctx.imageSmoothingQuality='high'
   for(let i=0;i<36;i++){
    const t=i/35,phase=j?j-1+t:0
    const yaw=j ? .34*Math.sin(Math.min(3,phase)*Math.PI):.61*t
    const tilt=.18*(1-Math.min(1,Math.max(0,phase-1)))
    paint(phase,yaw,tilt,0,.18+phase*.16)
    ctx.drawImage(src,i%6*n,Math.floor(i/6)*n,n,n)
   }
   return sheet.toDataURL('image/webp',.88).split(',')[1]
  },j)
  const path='site/assets/feixe-'+j+'.webp'
  fs.writeFileSync(path,Buffer.from(data,'base64'))
  console.log(path,fs.statSync(path).size)
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
