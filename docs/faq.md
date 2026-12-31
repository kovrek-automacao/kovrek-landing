# Perguntas frequentes da MaatUp

A MaatUp atende pessoas físicas e jurídicas de qualquer setor, inclusive quem trabalha por conta própria. Imobiliárias, clínicas e empresas de energia solar são exemplos de aplicação. O ponto de partida é o gargalo de um processo interno. Cada automação é feita sob medida, com valor sob consulta.

## A dobra que decide

Edite os cinco blocos nativos `details` em `#faq` no componente `FAQ` de `src/landing/Page.jsx` e execute `npm run build`. O primeiro começa aberto. Teclas de seta, Home e End movem o foco entre os títulos, Enter e espaço alternam a resposta. A abertura não fecha as demais. O link para o relato permanece no início da seção.

## Arquivo do percurso de leitura anterior

- Logo após os três exemplos, o horizonte do sol se enrola e vira o ponto da interrogação. Os arcos formam o gancho. A lista acompanha a rolagem nativa. No desktop, a arte fica à esquerda enquanto as respostas abertas ocupam mais de uma tela. No celular, os fios se recolhem na margem para não cobrir a leitura.
- A primeira resposta começa aberta para esclarecer quem pode contratar. As demais ajudam a identificar tarefas repetitivas, explicar um caso, escolher o que precisa de aprovação e entender o orçamento. Cada resposta pode ficar aberta para comparação.
- O fim da lista leva ao relato. A interrogação vira o balão de conversa e o campo aceita uma descrição em primeira pessoa. A [conversa guiada](contato.md) permite rever e baixar o resumo.
- A rolagem controla a transformação nos dois sentidos. Toque, Enter ou Espaço alternam a resposta. As setas para cima e para baixo movem o foco entre perguntas. Início e Fim levam à primeira e à última pergunta. Com movimento reduzido, a arte é estática e a leitura segue a ordem do documento.

## Verificação local

Com a pasta `site/` servida localmente, execute `node tools/faq.cjs http://127.0.0.1:4327/` ajustando a porta ao servidor. As capturas e medições ficam em `review/faq/testes/`. O teste percorre a transformação nos dois sentidos, abre as respostas, verifica foco, toque, conteúdo e acesso ao relato, e compara duas capturas com movimento reduzido.

O teste `node tools/passagem.cjs` usa roda do mouse e gestos de toque simulados no Chromium. Compara a posição da primeira pergunta e do contato com o deslocamento real do documento nos dois sentidos. O relatório fica em `review/conversa/testes/passagem.json`.
