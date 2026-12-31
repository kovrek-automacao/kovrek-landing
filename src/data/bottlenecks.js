// Each row keeps the full operational issue alongside the two short UI states.
function sector(name,rows){
  return rows.map(([text,short,resolved])=>({sector:name,text,short,resolved}))
}

export const bottlenecks={
  clinics:sector('Clínicas',[
    ['WhatsApp sem resposta','WhatsApp mudo','Respondido'],
    ['Dados repetidos no atendimento','Dados repetidos','Cadastro unificado'],
    ['Transferência entre setores','Troca de setor','Encaminhado'],
    ['Procedimento agendado errado','Agenda incorreta','Agendamento corrigido'],
    ['Cancelamento sem aviso','Cancelou sem avisar','Equipe avisada'],
    ['Preparo de exame incompleto','Preparo parcial','Preparo conferido'],
    ['Resultado de exame incerto','Exame incerto','Resultado conferido'],
    ['Pedido médico pendente','Pedido pendente','Pedido conferido'],
    ['Orçamento odontológico divergente','Orçamento errado','Orçamento revisado'],
    ['Orçamento sem acompanhamento','Sem retorno','Retorno agendado'],
    ['Faltas nas consultas','Faltas na agenda','Consulta confirmada'],
    ['Contato fora do horário','Contato tardio','Retorno agendado'],
    ['Espera sem previsão','Espera indefinida','Previsão enviada'],
    ['Convênio na unidade errada','Unidade errada','Unidade validada']
  ]),
  solar:sector('Energia solar',[
    ['Demora no primeiro contato','Atendimento lento','Contato iniciado'],
    ['Proposta solar parada','Proposta parada','Proposta enviada'],
    ['Dados solares espalhados','Dados soltos','Em ordem'],
    ['Contato sem retorno','Retorno pendente','Respondido'],
    ['Contrato atrasado','Contrato atrasado','Contrato revisado'],
    ['Financiamento com exigências','Crédito pendente','Exigências atendidas'],
    ['Erros na homologação','Erro na análise','Homologado'],
    ['Homologação sem notícias','Sem notícias','Status atualizado'],
    ['Entrega de equipamentos remarcada','Entrega remarcada','Entrega confirmada'],
    ['Instalação sem data','Sem data','Instalação agendada'],
    ['Acordos presos ao vendedor','Acordo perdido','Acordos registrados'],
    ['Garantia sem acompanhamento','Garantia parada','Garantia acompanhada'],
    ['Documentos técnicos indisponíveis','Docs ausentes','Documentos reunidos'],
    ['Projeto divergente da venda','Projeto divergente','Projeto alinhado']
  ]),
  property:sector('Imobiliárias',[
    ['Lead imobiliário sem resposta','Lead sem resposta','Respondido'],
    ['Primeira resposta demorada','Resposta demorada','Respondido'],
    ['Interessado sem acompanhamento','Lead esquecido','Retorno agendado'],
    ['Leads duplicados nos portais','Leads duplicados','Leads unificados'],
    ['Visita cancelada sem reposição','Visita cancelada','Visita reagendada'],
    ['Visitas mal coordenadas','Visitas em conflito','Agenda alinhada'],
    ['Anúncio desatualizado','Anúncio antigo','Anúncio atualizado'],
    ['Documentos reenviados várias vezes','Reenvio de dados','Documentos reunidos'],
    ['Proprietário sem responder','Dono sem retorno','Retorno recebido'],
    ['Contrato de locação parado','Locação parada','Contrato encaminhado'],
    ['Manutenção sem solução','Reparo pendente','Manutenção agendada'],
    ['Vistoria remarcada várias vezes','Vistoria remarcada','Vistoria confirmada'],
    ['Boleto de aluguel ausente','Boleto ausente','Boleto enviado'],
    ['Devolução de chaves travada','Chaves travadas','Chaves devolvidas']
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
