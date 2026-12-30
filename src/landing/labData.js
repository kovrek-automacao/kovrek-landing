// Dados de demonstração. Ações e estados desta fila nunca saem do navegador.
export const workflows = [
  {
    label:'Imobiliárias', ramo:'Imobiliária', volume:'Pedidos', series:'Fluxo de visitas', icon:'house', title:'Central de visitas', group:'Visualização',
    filters:[['grid','Visão geral'],['paper','Pedidos'],['calendar','Visitas']],
    cases:[
      {id:'IM-042',request:'Quero cruzar os horários dos interessados e dos corretores para agendar visitas sem perder pedidos.',icon:'calendar',issue:'Visita sem confirmação',context:'Apartamento 302 · Centro',owner:'Corretora Ana',
        steps:['Pedido recebido pelo site','Agenda da corretora conferida','Sábado às 10h disponível'],action:'Agendar visita',result:'Visita marcada · sáb. 10h'},
      {id:'IM-043',request:'Quero encaminhar cada contato ao corretor de plantão na região do imóvel.',icon:'person',issue:'Contato sem corretor',context:'Casa 18 · Jardim das Flores',owner:'Equipe comercial',
        steps:['Interesse em uma casa','Região e plantão verificados','João disponível na região'],action:'Atribuir corretor',result:'Pedido atribuído a João'},
      {id:'IM-044',request:'Quero lembrar a equipe de retomar propostas que ficaram sem resposta.',icon:'chat',issue:'Retorno atrasado',context:'Studio 26 · Vila Nova',owner:'Atendimento',
        steps:['Proposta sem resposta','Histórico do pedido conferido','Lembrete pronto para a equipe'],action:'Programar retorno',result:'Retorno marcado · 14h'}
    ]
  },
  {
    label:'Clínicas', ramo:'Clínica', volume:'Solicitações', series:'Atendimentos', icon:'clinic', title:'Agenda da clínica', group:'Especialidade',
    filters:[['clinic','Clínica geral'],['pulse','Cardiologia'],['joint','Ortopedia']],
    cases:[
      {id:'CL-018',request:'Quero oferecer horários liberados por cancelamentos às pessoas da lista de espera.',icon:'team',issue:'Vaga por cancelamento',context:'Lista de espera',owner:'Recepção',
        steps:['Consulta cancelada','Fila em ordem de inscrição','Convite pronto para a 1ª pessoa'],action:'Oferecer vaga',result:'Aguardando confirmação'},
      {id:'CL-019',request:'Quero identificar guias pendentes e pedir os documentos antes da consulta.',icon:'paper',issue:'Guia pendente',context:'Documentação',owner:'Convênios',
        steps:['Guia ausente no cadastro','Documentos exigidos conferidos','Solicitação pronta para envio'],action:'Solicitar guia',result:'Guia solicitada ao paciente'},
      {id:'CL-020',request:'Quero enviar lembretes das consultas que ainda não foram confirmadas.',icon:'chat',issue:'Consulta sem resposta',context:'Lembrete de consulta',owner:'Atendimento',
        steps:['Confirmação em aberto','Horário e contato conferidos','Lembrete com opção de remarcação'],action:'Enviar lembrete',result:'Lembrete encaminhado'}
    ]
  },
  {
    label:'Energia solar', ramo:'Energia solar', volume:'Demandas', series:'Fluxo de projetos', icon:'sun', title:'Pré-análise solar', group:'Projeto',
    filters:[['house','Casa térrea'],['building','Sobrado'],['factory','Galpão']],
    cases:[
      {id:'ES-031',request:'Quero reunir as faturas e preparar o histórico de consumo para revisão técnica.',icon:'bolt',issue:'Faturas dispersas',context:'Histórico de consumo',owner:'Projetista',
        steps:['Faturas reunidas','Consumo mensal consolidado','Resumo pronto para conferência'],action:'Preparar resumo',result:'Pronto para revisão técnica'},
      {id:'ES-032',request:'Quero combinar a rota da equipe com os horários disponíveis para vistorias.',icon:'pin',issue:'Vistoria sem data',context:'Inspeção da cobertura',owner:'Equipe de campo',
        steps:['Endereço localizado','Rota da equipe conferida','Janela livre na quinta às 9h'],action:'Propor vistoria',result:'Horário sugerido · qui. 9h'},
      {id:'ES-033',request:'Quero identificar fotos que faltam para a análise do projeto e solicitar o envio.',icon:'paper',issue:'Foto do quadro ausente',context:'Pendência do projeto',owner:'Equipe técnica',
        steps:['Anexos do pedido verificados','Falta uma foto do quadro','Instruções de envio prontas'],action:'Solicitar foto',result:'Solicitação encaminhada'}
    ]
  }
]

// Trinta e dois dias fictícios, encerrados em 18 de junho. Cada par é entrada / tratativa.
export const activity=[
  [[24,17],[20,13],[19,13],[23,12],[17,14],[32,24],[26,21],[28,15],[19,9],[30,21],[33,14],[28,22],[17,14],[31,20],
   [28,24],[25,21],[22,19],[24,14],[23,17],[27,20],[34,17],[29,21],[34,14],[38,17],[27,20],[39,21],[38,35],[35,18],[23,15],[26,17],[27,19],[38,25]],
  [[18,12],[14,11],[21,16],[26,21],[20,13],[24,15],[33,28],[14,8],[11,9],[28,22],[23,17],[32,24],[20,16],[14,12],
   [26,17],[22,16],[31,26],[32,19],[29,16],[12,7],[16,13],[34,27],[27,19],[36,28],[32,23],[26,18],[17,13],[14,6],[31,24],[36,22],[32,27],[39,27]],
  [[9,4],[10,7],[10,5],[7,4],[11,7],[3,1],[8,5],[12,7],[9,5],[5,3],[14,9],[7,4],[12,8],[11,7],
   [9,5],[10,4],[8,6],[6,3],[12,7],[10,8],[12,8],[11,6],[8,4],[9,6],[14,10],[10,7],[16,12],[12,9],[14,11],[18,13],[15,11],[19,14]]
]

export const channels=[
  [['house','Portais'],['grid','Site'],['chat','Chat'],['phone','Ligações'],['mail','E-mail'],['team','Indicações']],
  [['calendar','Consultas'],['clock','Retornos'],['pulse','Exames'],['paper','Guias'],['chat','Avisos'],['team','Espera']],
  [['bolt','Faturas'],['pin','Vistorias'],['house','Projetos'],['paper','Propostas'],['stack','Anexos'],['chat','Retornos']]
]
export const schedules=[
  ['08h30','09h00','09h30','10h00'],
  ['13h00','13h40','14h20','15h00'],
  ['15h00','15h30','16h00','16h30']
]
export const projects=[
  {roof:'Cerâmica',usage:[432,410,384,391,425,478,462,425,383,370,460,420]},
  {roof:'Fibrocimento',usage:[605,652,720,695,618,646,588,621,697,752,711,680]},
  {roof:'Metálica',usage:[1650,1530,1780,1710,1650,1890,1620,1720,1970,1820,1650,1850]}
]
