// Bake the same 3D paths into WebP sheets for devices struggling with live WebGL.
const fs=require('node:fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const page=await browser.newPage()
 await page.addScriptTag({content:fs.readFileSync('site/feixe.js','utf8')})
 await page.evaluate(()=>{
  const surface=document.createElement('canvas')
  surface.width=surface.height=900
  window.paint=makeBundle(surface)
  window.src=surface
 })
 for(let j=Number(process.argv[2]||0);j<=Number(process.argv[3]||8);j++){
  // The old process drawings at indices 2 and 3 are retired.
  if(j===2||j===3)continue
  const files=await page.evaluate(j=>{
   const {columns,count}=bundleSheets[j]
   const outputs=[false,true].map(small=>{
    const {size,inset,suffix}=frameFormat(small,j),tile=size-2*inset
    const sheet=document.createElement('canvas')
    sheet.width=tile*columns
    sheet.height=tile*Math.ceil(count/columns)
    const ctx=sheet.getContext('2d')
    ctx.imageSmoothingQuality='high'
    return {sheet,ctx,size,inset,suffix,tile}
   })
   for(let i=0;i<count;i++){
    const phase=phaseAt(bundleSheets[j],i)
    const {yaw,tilt,rotation}=bundleCamera(phase)
    paint(phase,yaw,tilt,rotation,.18+Math.max(0,phase)*.16)
    if(j===0&&i===0)window.poster=src.toDataURL('image/webp',.92).split(',')[1]
    for(const {ctx,size,inset,tile} of outputs){
     const crop=src.width*inset/size,span=src.width-2*crop
     ctx.drawImage(src,crop,crop,span,span,i%columns*tile,Math.floor(i/columns)*tile,tile,tile)
    }
   }
   return outputs.map(({sheet,suffix})=>({
    suffix,data:sheet.toDataURL('image/webp',j<=1 ? .83 : .76).split(',')[1]
   }))
  },j)
  if(j===0)fs.writeFileSync('site/assets/laco.webp',Buffer.from(await page.evaluate(()=>window.poster),'base64'))
  for(const {suffix,data} of files){
   const path='site/assets/feixe-'+j+suffix+'.webp'
   fs.writeFileSync(path,Buffer.from(data,'base64'))
   console.log(path,fs.statSync(path).size)
  }
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
