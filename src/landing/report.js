export function destination(config = {}) {
  const endpoint = config.endpoint?.trim()
  try {
    if (new URL(endpoint).protocol === 'https:') return {endpoint}
  } catch { /* A instalação estática também funciona sem serviço de envio. */ }
  const phone = config.whatsapp?.trim() || ''
  const email = config.email?.trim() || ''
  if (/^\d{10,15}$/.test(phone)) return {href:'https://wa.me/'+phone, label:'Conversar no WhatsApp'}
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(email)) return {href:'mailto:'+email, label:'Escrever para '+email}
  return {}
}

export function collect(fields, choices, online) {
  const read = key => fields[key]?.trim() || ''
  const data = {
    atrasos:choices, relato:read('dor'), empresa:read('empresa'), ramo:read('ramo'),
    area:read('area'), frequencia:read('frequencia'), objetivo:read('objetivo'), duvidas:read('duvidas')
  }
  if (online) Object.assign(data, {nome:read('nome'), canal:fields.canal, resposta:read('resposta')})
  return data
}

export function validate(step, d, form) {
  if (step === 0 && !d.atrasos.length && !d.relato)
    return ['dor','Marque uma dificuldade ou descreva o que toma seu tempo.']
  if (step === 1) {
    if (!d.ramo) return ['ramo','Conte em que ramo você trabalha.']
    if (!d.area) return ['area','Indique a área ou a tarefa que costuma atrasar.']
  }
  if (step === 2 && d.canal) {
    if (!d.nome) return ['nome','Informe como podemos chamar você.']
    if (d.canal === 'E-mail') {
      if (!d.resposta || !form.elements.resposta.validity.valid) return ['resposta','Confira o endereço de e-mail.']
    } else if (!/^\+?[\d ().-]+$/.test(d.resposta) || !/^\d{10,15}$/.test(d.resposta.replace(/\D/g,''))) {
      return ['resposta','Informe o WhatsApp com DDD.']
    }
  }
}

export function summary(d) {
  return [
    [['Dificuldades',d.atrasos.join(', ')],['Relato',d.relato]],
    [['Empresa',d.empresa],['Atividade',d.ramo],['Área',d.area],['Frequência',d.frequencia]],
    [['Objetivo',d.objetivo],['Dúvidas',d.duvidas],['Nome',d.nome],[d.canal,d.resposta]]
  ].map(group => group.filter(([,answer]) => answer))
}

export function report(data) {
  return 'Meu relato para a MaatUp\n\n' + summary(data).flat().map(([k,v]) => k+'\n'+v).join('\n\n')
}

export function download(text) {
  const file = new Blob([text], {type:'text/plain;charset=utf-8'})
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'meu-relato-maatup.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export async function sendReport(endpoint, data, id, signal) {
  const result = await fetch(endpoint, {
    method:'POST', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json'}, signal, body:JSON.stringify({id, data})
  })
  const reply = await result.json()
  if (reply.id !== id) throw new Error('Recibo inválido')
  if (result.ok && reply.email === true && reply.whatsapp === true)
    return {sent:true, message:'Relato enviado à MaatUp por e-mail e WhatsApp. Obrigado por compartilhar sua rotina!'}
  if (reply.email === true && reply.whatsapp !== true) return {message:'E-mail aceito. O WhatsApp ainda não confirmou.'}
  if (reply.whatsapp === true && reply.email !== true) return {message:'WhatsApp aceito. O e-mail ainda não confirmou.'}
  throw new Error('Envio não confirmado')
}
