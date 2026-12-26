// Somente transporte simulado. Nenhuma chamada real de e-mail ou WhatsApp.
import assert from 'node:assert/strict'
import {handle} from '../server/relatos.mjs'
const env={SITE_ORIGIN:'https://site.invalid',EMAIL_URL:'https://mail.invalid',WHATSAPP_URL:'https://chat.invalid',
 EMAIL_TO:'teste@example.invalid',WHATSAPP_TO:'5500000000000',EMAIL_TOKEN:'teste-1',WHATSAPP_TOKEN:'teste-2'}
const id=crypto.randomUUID()
const data={atrasos:[],relato:'revisão & prazo\n'.repeat(5000),empresa:'',ramo:'exemplo',area:'exemplo',frequencia:'',
 objetivo:'',duvidas:'',nome:'Teste',canal:'E-mail',resposta:'teste@example.invalid'}
const req=(payload={id,data},origin=env.SITE_ORIGIN,method='POST')=>new Request('https://api.invalid',{
 method,headers:{Origin:origin,'Content-Type':'application/json'},body:method==='POST'?JSON.stringify(payload):undefined})
let calls=[]
let release
const wait=new Promise(resolve=>{release=resolve})
async function deliver(url,init){
 const {channel,to,id:ref,data:body}=JSON.parse(init.body)
 const key=channel.toUpperCase()
 assert.equal(url,env[key+'_URL'])
 assert.equal(to,env[key+'_TO'])
 assert.equal(init.headers.Authorization,'Bearer '+env[key+'_TOKEN'])
 assert.equal(init.headers['Idempotency-Key'],id+'-'+channel)
 assert.deepEqual(body,data)
 calls.push(channel)
 if(channel==='email')await wait
 else release()
 return Response.json({accepted:true,id:ref})
}
for(const [request,config,status] of [[req(null,env.SITE_ORIGIN,'OPTIONS'),env,204],[req({},'https://wrong.invalid'),env,403],
 [req(),{...env,WHATSAPP_TOKEN:''},503],[req({id,data:{...data,to:'destino'}}),env,400],[req({id,data:{...data,ramo:''}}),env,400]]){
 assert.equal((await handle(request,config,deliver)).status,status)
}
assert.equal(calls.length,0)
const res=await handle(req(),env,deliver)
assert.deepEqual(await res.json(),{id,email:true,whatsapp:true})
assert.deepEqual(calls,['email','whatsapp'])
const partial=await handle(req(),env,(url,init)=>url===env.WHATSAPP_URL?Promise.reject(Error()):deliver(url,init))
assert.equal(partial.status,502)
assert.deepEqual(await partial.json(),{id,email:true,whatsapp:false})
const error=await handle(req(),env,async()=>Response.json({accepted:true,id:crypto.randomUUID()}))
assert.deepEqual(await error.json(),{id,email:false,whatsapp:false})
console.log('OK — validação, origem, pré-voo, destinatários fixos, paralelismo, texto integral, falha parcial e recibos.')
