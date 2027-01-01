// Each row keeps the full operational issue alongside the two short UI states.
function sector(name,rows){
  return rows.map(([full,short,resolved])=>({sector:name,full,short,resolved}))
}

export const bottlenecks={
  clinics:sector('Clínicas',[
    ['WhatsApp sem resposta','WhatsApp mudo','Respondido'],
    ['Dados repetidos no atendimento','Dados repetidos','Unificados'],
    ['Transferência entre setores','Troca de setor','Direcionado'],
    ['Procedimento agendado errado','Agenda errada','Corrigida'],
    ['Cancelamento sem aviso','Cancelou sem aviso','Reagendado'],
    ['Preparo de exame incompleto','Preparo falho','Enviado'],
    ['Resultado de exame incerto','Exame incerto','Avisado'],
    ['Pedido médico pendente','Pedido pendente','Validado'],
    ['Orçamento odontológico divergente','Orçamento errado','Conferido'],
    ['Orçamento sem acompanhamento','Orçamento parado','Acompanhado'],
    ['Faltas nas consultas','Faltas na agenda','Reduzidas'],
    ['Contato fora do horário','Fora do horário','Atendido'],
    ['Espera sem previsão','Espera incerta','Informada'],
    ['Convênio na unidade errada','Convênio errado','Validado']
  ]),
  solar:sector('Energia solar',[
    ['Demora no primeiro contato','Contato lento','Respondido'],
    ['Proposta solar parada','Proposta parada','Acompanhada'],
    ['Dados solares espalhados','Dados soltos','Em ordem'],
    ['Contato sem retorno','Sem retorno','Retornado'],
    ['Contrato atrasado','Contrato atrasado','Assinado'],
    ['Financiamento com exigências','Crédito travado','Aprovado'],
    ['Erros na homologação','Erro no projeto','Corrigido'],
    ['Homologação sem notícias','Homologação parada','Atualizada'],
    ['Entrega de equipamentos remarcada','Entrega adiada','Confirmada'],
    ['Instalação sem data','Sem data marcada','Agendada'],
    ['Acordos presos ao vendedor','Acordo solto','Registrado'],
    ['Garantia sem acompanhamento','Garantia solta','Monitorada'],
    ['Documentos técnicos indisponíveis','Doc. indisponível','Organizado'],
    ['Projeto divergente da venda','Projeto divergente','Alinhado']
  ]),
  property:sector('Imobiliárias',[
    ['Lead imobiliário sem resposta','Lead sem resposta','Atendido'],
    ['Primeira resposta demorada','Resposta lenta','Imediata'],
    ['Interessado sem acompanhamento','Lead parado','Acompanhado'],
    ['Leads duplicados nos portais','Leads duplicados','Mesclados'],
    ['Visita cancelada sem reposição','Visita cancelada','Remarcada'],
    ['Visitas mal coordenadas','Agenda cruzada','Organizada'],
    ['Anúncio desatualizado','Anúncio antigo','Atualizado'],
    ['Documentos reenviados várias vezes','Doc. reenviado','Centralizado'],
    ['Proprietário sem responder','Sem retorno','Notificado'],
    ['Contrato de locação parado','Contrato parado','Em fluxo'],
    ['Manutenção sem solução','Reparo travado','Acionado'],
    ['Vistoria remarcada várias vezes','Vistoria atrasada','Agendada'],
    ['Boleto de aluguel ausente','Boleto ausente','Enviado'],
    ['Devolução de chaves travada','Chaves travadas','Liberadas']
  ])
}

// Seven rotations, two groups of three per loop. No repeats until all 42 have run.
const {clinics,solar,property}=bottlenecks
const ordered=(list,a,b)=>[list[a],list[b],...list.filter((_,i)=>i!==a&&i!==b)]
const sources=[ordered(clinics,0,10),ordered(solar,2,1),ordered(property,0,5)]
export function cycleLabels(cycle){
  const i=2*(cycle%7)
  return [sources.map(list=>list[i]),sources.map(list=>list[i+1])]
}
