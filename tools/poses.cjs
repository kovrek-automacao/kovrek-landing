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
 for(let j=Number(process.argv[2]||0);j<=Number(process.argv[3]||8);j++){
  const data=await page.evaluate(j=>{
   const sheet=document.createElement('canvas'),n=360
   const {from,to,columns,count}=bundleSheets[j]
   sheet.width=n*columns
   sheet.height=n*Math.ceil(count/columns)
   const ctx=sheet.getContext('2d')
   ctx.imageSmoothingQuality='high'
   for(let i=0;i<count;i++){
    const t=i/(count-1),phase=from+(to-from)*t
    const {yaw,tilt}=bundleCamera(phase,j===0?t:0)
    const light=j===1?t:Math.max(0,phase)
    paint(phase,yaw,tilt,0,.18+light*.16)
    ctx.drawImage(src,i%columns*n,Math.floor(i/columns)*n,n,n)
   }
   return sheet.toDataURL('image/webp',.88).split(',')[1]
  },j)
  const path='site/assets/feixe-'+j+'.webp'
  fs.writeFileSync(path,Buffer.from(data,'base64'))
  console.log(path,fs.statSync(path).size)
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
