// Prévia local com suporte a intervalos de bytes para o filme.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../site')
const port=Number(process.argv[2]||4327)
const types={
 '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
 '.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.ico':'image/x-icon','.webp':'image/webp','.avif':'image/avif',
 '.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt','.woff2':'font/woff2','.txt':'text/plain'
}
http.createServer((req,res)=>{
 const fail=status=>res.writeHead(status).end()
 if(!['GET','HEAD'].includes(req.method))return fail(405)
 let file
 try{
  const url=new URL(req.url,'http://localhost')
  const name=decodeURIComponent(url.pathname.slice(1))||'index.html'
  file=fs.realpathSync(path.resolve(root,name))
 }catch{return fail(404)}
 if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())return fail(404)
 const size=fs.statSync(file).size
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 const start=range?Number(range[1]):0
 const end=range?.[2]?Math.min(Number(range[2]),size-1):size-1
 res.setHeader('Accept-Ranges','bytes')
 if(range){
  if(start>end){
   res.setHeader('Content-Range','bytes */'+size)
   return fail(416)
  }
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 }
 res.writeHead(range?206:200,{
  'Content-Type':types[path.extname(file)]||'application/octet-stream',
  'Content-Length':end-start+1
 })
 if(req.method==='HEAD'||!size)return res.end()
 const stream=fs.createReadStream(file,{start,end})
 res.on('close',()=>stream.destroy())
 stream.on('error',()=>res.destroy()).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
