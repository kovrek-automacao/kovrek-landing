# Conversa guiada da Kovrek

## O que está publicado

A página reúne a dificuldade, o ramo e a área afetada. O nome da empresa, a frequência, o objetivo e as dúvidas são opcionais. Quem trabalha por conta própria também pode responder. A pessoa pode marcar várias dificuldades ou escrever o relato livremente, revisar as respostas e editar cada etapa.

Com `endpoint` vazio em [site/contato.js](../site/contato.js), o formulário não pede nome pessoal nem dados para retorno. Não há transmissão de respostas nem armazenamento local pelo código. O botão **Enviar** fica desabilitado com aviso desde a primeira etapa. **Baixar resumo** gera um arquivo de texto no dispositivo.

## Como habilitar os dois canais

O Pages serve apenas `site/`. O envio automático depende de um serviço separado e de conectores comerciais reais. Preencher apenas um e-mail e um telefone não habilita o envio.

1. Prepare o e-mail de destino e o WhatsApp empresarial de destino com DDI e DDD. Configure os respectivos provedores, remetentes autorizados e, conforme o caso, modelo aprovado e destinatário apto a receber a mensagem empresarial.
2. Hospede [server/relatos.mjs](../server/relatos.mjs) em um ambiente com as APIs Fetch e suporte a variáveis de ambiente. O módulo expõe `handle(request, env)` e um manipulador padrão `fetch`. Disponibilize uma rota HTTPS com proteção contra abuso, limites de requisições, política de privacidade e logs sem corpos ou credenciais.
3. Configure os valores abaixo no ambiente do servidor. Os dois conectores devem seguir o contrato a seguir. URLs de APIs de fornecedores que usem outro formato exigem um adaptador.
4. Valide com destinos de teste autorizados, inclusive falha parcial e repetição do envio. Depois, coloque somente a URL pública HTTPS da rota de envio em `endpoint` e atualize o Pages. O formulário passará a pedir nome e meio de retorno preferido. A preferência do visitante não muda os dois destinos internos da Kovrek.

| Variável privada do serviço | Valor |
| --- | --- |
| SITE_ORIGIN | `https://kovrek-automacao.github.io` sem barra nem caminho |
| EMAIL_TO | E-mail da Kovrek |
| WHATSAPP_TO | Número de destino da Kovrek com código do país |
| EMAIL_URL e WHATSAPP_URL | URLs HTTPS dos conectores privados |
| EMAIL_TOKEN e WHATSAPP_TOKEN | Credenciais Bearer distintas para os conectores |

Nunca inclua tokens no repositório, no navegador ou na URL. A validação de origem no serviço limita acessos entre sites no navegador. Para controlar abuso fora do navegador, aplique também proteção no provedor de hospedagem.

## Contrato e tratamento de falhas

A página envia um único POST JSON com `id` e `data`. Os campos de `data` são `atrasos` (lista de textos), `relato`, `empresa`, `ramo`, `area`, `frequencia`, `objetivo`, `duvidas`, `nome`, `canal` e `resposta` (textos). As respostas do visitante são conteúdo de texto simples. Não use os valores em cabeçalhos de mensagem ou como HTML.

O serviço verifica os dados e dispara os dois POSTs em paralelo. Cada conector recebe `id`, `channel` (`email` ou `whatsapp`), `to` fixado pelo servidor e o objeto `data` integral. Deve devolver HTTP 2xx com `{"id":"mesmo UUID recebido","accepted":true}` somente após o aceite pelo provedor. Cada conector deve deduplicar pelo cabeçalho `Idempotency-Key` e devolver o mesmo recibo ao repetir uma operação já aceita. O texto livre não tem limite de caracteres na interface. Se um canal limitar a mensagem, divida o conteúdo sem perder trechos e confirme o aceite de todas as partes.

A resposta do serviço contém `id`, `email` e `whatsapp`. Só há sucesso completo com os dois aceites, o que não garante a leitura das mensagens. Em caso de falha ou ausência de confirmação, a página conserva as respostas e permite baixar o resumo ou tentar outra vez. Uma nova tentativa com o mesmo conteúdo na mesma página reutiliza o identificador.

## Verificação sem envio real

Com `site/` servido em `http://127.0.0.1:4327/`, execute `node tools/contato.cjs` para testar a navegação, a edição, os textos longos, o download e a confirmação simulada. Execute `node tools/relatos.mjs` para validar o serviço sem rede. Os testes usam um transporte simulado e nenhuma conta comercial.
