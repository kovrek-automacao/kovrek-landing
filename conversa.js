// O formulário guarda as respostas apenas nos próprios campos. Não há rascunho
// persistente, parâmetros de URL ou requisições enquanto a pessoa responde.
;(()=>{
 const form=document.querySelector('#contato form')
 const find=s=>form.querySelector(s)
 const scenes=[...form.querySelectorAll('.scene')]
 const options=[...form.querySelectorAll('.choices button')]
 const steps=['O desafio','Sua rotina','A conversa','Seu resumo']
 const next=find('#avancar'),back=find('#voltar'),save=find('#baixar')
 const note=find('#destino'),alert=find('#aviso'),status=find('[role=status]')
 const localNotice=note.textContent
 const channel=find('#canal'),contact=find('#resposta')
 const endpoint=window.contatoKovrek?.endpoint?.trim()
 let online=false
 try{online=new URL(endpoint).protocol==='https:'}catch{/* Apenas resumo local. */}
 let step=0,editing=false,busy=false,sent=false,submission
 const value=id=>find('#'+id).value.trim()
 const selected=()=>options.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent)
 function collect(){
  const data={atrasos:selected(),relato:value('dor'),empresa:value('empresa'),ramo:value('ramo'),
   area:value('area'),frequencia:value('frequencia'),objetivo:value('objetivo'),duvidas:value('duvidas')}
  if(online)Object.assign(data,{nome:value('nome'),canal:channel.value,resposta:value('resposta')})
  return data
 }
 function groups(){
  const d=collect()
  return [
   [['Dificuldades',d.atrasos.join(', ')],['Relato',d.relato]],
   [['Empresa',d.empresa],['Atividade',d.ramo],['Área',d.area],['Frequência',d.frequencia]],
   [['Objetivo',d.objetivo],['Dúvidas',d.duvidas],['Nome',d.nome],[d.canal,d.resposta]]
  ].map(group=>group.filter(([,answer])=>answer))
 }
 function element(tag,text){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  return el
 }
 function review(){
  const summary=find('#resumo')
  summary.replaceChildren()
  groups().forEach((items,i)=>{
   const block=element('section'),header=element('div'),edit=element('button','Editar')
   header.className='summary-head'
   edit.type='button'
   edit.setAttribute('aria-label','Editar — '+steps[i])
   edit.onclick=()=>{editing=true;show(i)}
   header.append(element('strong',steps[i]),edit)
   block.append(header)
   const list=element('dl')
   for(const [label,answer] of items)list.append(element('dt',label),element('dd',answer))
   block.append(items.length?list:element('p','Sem informações adicionais.'))
   summary.append(block)
  })
 }
 function resetError(){
  alert.textContent=''
  status.textContent=''
  form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'))
 }
 function show(index,first=false){
  const last=index===scenes.length-1
  if(last){editing=false;review()}
  resetError()
  form.style.setProperty('--slide',index<step?'-16px':'16px')
  form.style.setProperty('--progress',index)
  form.querySelectorAll('.route i').forEach((dot,i)=>dot.classList.toggle('done',i<index))
  step=index
  find('#passo').textContent='0'+(step+1)+' / 04 · '+steps[step]
  scenes.forEach((scene,i)=>{
   scene.hidden=i!==step
   scene.classList.toggle('arrive',!first&&i===step)
  })
  next.querySelector('span').textContent=last?'Enviar':step===2||editing?'Revisar':'Continuar'
  next.disabled=last&&!online
  back.hidden=step===0||editing
  save.hidden=!last
  note.hidden=!last&&(online||step!==0)
  if(note.hidden)next.removeAttribute('aria-describedby')
  else next.setAttribute('aria-describedby','destino')
  if(!online&&last)note.textContent='O envio ainda está indisponível. Baixe o resumo para guardar suas respostas.'
  else if(!online)note.textContent=localNotice
  if(!first){
   scenes[step].querySelector('h3').focus({preventScroll:true})
   const rect=form.getBoundingClientRect()
   const inset=document.querySelector('header').offsetHeight+16
   if(rect.top<inset||rect.top>innerHeight*.25||rect.bottom>innerHeight&&rect.top>inset)
    window.scrollBy(0,rect.top-inset)
  }
 }
 function invalid(id,message){
  const control=find('#'+id)
  control.setAttribute('aria-invalid','true')
  control.after(alert)
  alert.textContent=message
  control.focus()
  return false
 }
 function valid(){
  if(step===0&&!selected().length&&!value('dor'))
   return invalid('dor','Marque uma dificuldade ou descreva o que toma seu tempo.')
  if(step===1){
   if(!value('ramo'))return invalid('ramo','Conte em que ramo você trabalha.')
   if(!value('area'))return invalid('area','Indique a área ou a tarefa que costuma atrasar.')
  }
  if(step===2&&online){
   if(!value('nome'))return invalid('nome','Informe como podemos chamar você.')
   if(channel.value==='E-mail'){
    if(!value('resposta')||!contact.validity.valid)return invalid('resposta','Confira o endereço de e-mail.')
   }else if(!/^\+?[\d ().-]+$/.test(value('resposta'))||!/^\d{10,15}$/.test(value('resposta').replace(/\D/g,'')))
    return invalid('resposta','Informe o WhatsApp com DDD.')
  }
  return true
 }
 function lock(state){
  busy=state
  form.setAttribute('aria-busy',String(state))
  for(const button of form.querySelectorAll('button:not(#baixar)'))button.disabled=state||sent
 }
 async function send(){
  if(!online||busy||sent)return
  lock(true)
  status.textContent='Enviando para a Kovrek…'
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),20000)
  try{
   const data=collect()
   const snapshot=JSON.stringify(data)
   if(submission?.snapshot!==snapshot)submission={id:crypto.randomUUID(),snapshot}
   const result=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({id:submission.id,data})})
   const reply=await result.json()
   if(reply.id!==submission.id)throw Error()
   sent=result.ok&&reply.email===true&&reply.whatsapp===true
   if(sent){
    status.textContent='Relato enviado à Kovrek por e-mail e WhatsApp. Obrigado por compartilhar sua rotina!'
    note.hidden=true
   }else{
    status.textContent=reply.email===true?'E-mail aceito. O WhatsApp ainda não confirmou.':
     reply.whatsapp===true?'WhatsApp aceito. O e-mail ainda não confirmou.':'Não conseguimos confirmar o envio. Tente novamente ou baixe o resumo.'
   }
  }catch{
   status.textContent='Não conseguimos confirmar o envio. Suas respostas continuam aqui. Tente novamente ou baixe o resumo.'
  }finally{
   clearTimeout(timer)
   lock(false)
  }
 }
 form.addEventListener('input',resetError)
 options.forEach(button=>button.onclick=()=>{
  resetError()
  button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')!=='true')
 })
 back.onclick=()=>show(step-1)
 save.onclick=()=>{
  const content=groups().flat().map(([label,answer])=>label+'\n'+answer).join('\n\n')
  const file=new Blob(['Meu relato para a Kovrek\n\n'+content],{type:'text/plain;charset=utf-8'})
  const link=element('a')
  link.href=URL.createObjectURL(file)
  link.download='meu-relato-kovrek.txt'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(busy||sent||!valid())return
  if(step===3)send()
  else show(editing?3:step+1)
 }
 if(online){
  note.textContent='Ao enviar, você compartilha o relato e seu contato com a Kovrek por e-mail e WhatsApp para conversarmos sobre sua demanda.'
  find('#retorno-cliente').hidden=false
  contact.required=find('#nome').required=true
  channel.onchange=()=>{
   const mail=channel.value==='E-mail'
   find('label[for="resposta"]').textContent=mail?'Seu e-mail':'Seu WhatsApp com DDD'
   contact.type=contact.autocomplete=mail?'email':'tel'
   contact.value=''
  }
 }
 form.hidden=false
 show(0,true)
})()
