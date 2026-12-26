// Adaptador HTTP para um servidor com APIs Fetch. Não pertence ao GitHub Pages.
// O destinatário e as credenciais de cada canal são definidos no servidor.
const keys=['atrasos','relato','empresa','ramo','area','frequencia','objetivo','duvidas','nome','canal','resposta']
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
function valid({id,data}){
 if(typeof id!=='string'||!uuid.test(id)||!data||typeof data!=='object')return false
 if(Object.keys(data).length!==keys.length||!keys.slice(1).every(k=>typeof data[k]==='string'))return false
 if(!Array.isArray(data.atrasos)||data.atrasos.length>4||
    !data.atrasos.every(item=>typeof item==='string'&&item.trim()))return false
 if(!data.atrasos.length&&!data.relato.trim())return false
 if(!data.ramo.trim()||!data.area.trim()||!data.nome.trim())return false
 if(data.canal==='E-mail')return /^[^\s@]+@[^\s@]+$/.test(data.resposta)
 return data.canal==='WhatsApp'&&/^\+?[\d ().-]+$/.test(data.resposta)&&/^\d{10,15}$/.test(data.resposta.replace(/\D/g,''))
}
function ready(url,token){
 try{return new URL(url).protocol==='https:'&&!!token?.trim()}catch{return false}
}
async function notify(request,channel,url,token,to,report){
 const key=report.id+'-'+channel
 // Repetir a mesma operação tem de ser seguro mesmo após perda de conexão.
 const response=await request(url,{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'Idempotency-Key':key},
  body:JSON.stringify({channel,to,id:report.id,data:report.data})
 })
 if(!response.ok)return false
 const receipt=await response.json()
 return receipt.accepted===true&&receipt.id===report.id
}

export async function handle(request,env,dispatch=fetch){
 const headers={'Cache-Control':'no-store','Vary':'Origin'}
 const reply=(status,body={})=>Response.json(body,{status,headers})
 if(!env.SITE_ORIGIN||request.headers.get('Origin')!==env.SITE_ORIGIN)return reply(403)
 headers['Access-Control-Allow-Origin']=env.SITE_ORIGIN
 if(request.method==='OPTIONS'){
  headers['Access-Control-Allow-Methods']='POST'
  headers['Access-Control-Allow-Headers']='Content-Type'
  return new Response(null,{status:204,headers})
 }
 if(request.method!=='POST')return reply(405)
 if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return reply(415)
 if(!ready(env.EMAIL_URL,env.EMAIL_TOKEN)||!ready(env.WHATSAPP_URL,env.WHATSAPP_TOKEN)||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.EMAIL_TO||'')||!/^\+?[1-9]\d{7,14}$/.test(env.WHATSAPP_TO||''))return reply(503)
 const report=await request.json().catch(()=>null)
 if(!report||!valid(report))return reply(400)
 const [mail,chat]=await Promise.allSettled([
  notify(dispatch,'email',env.EMAIL_URL,env.EMAIL_TOKEN,env.EMAIL_TO,report),
  notify(dispatch,'whatsapp',env.WHATSAPP_URL,env.WHATSAPP_TOKEN,env.WHATSAPP_TO,report)
 ])
 const email=mail.value===true,whatsapp=chat.value===true
 return reply(email&&whatsapp?200:502,{id:report.id,email,whatsapp})
}

export default {fetch:(request,env)=>handle(request,env)}
