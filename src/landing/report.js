export function destination(config = {}) {
  const phone = config.whatsapp?.trim() || ''
  const email = config.email?.trim() || ''
  if (/^\d{10,15}$/.test(phone)) return {href:'https://wa.me/'+phone, label:'Conversar no WhatsApp'}
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(email)) return {href:'mailto:'+email, label:'Escrever para '+email}
  return {}
}
