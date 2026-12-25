# Canais de contato da Kovrek

O arquivo [site/contato.js](../site/contato.js) reúne os dois destinos públicos. Preencha entre as aspas apenas os campos que deseja ativar.

- Em `email`, use o endereço comercial que deve receber o relato.
- Em `whatsapp`, informe o número empresarial com código do país, DDD e número. Pode usar o sinal de mais, espaços, parênteses e hífens.

A página dá prioridade ao e-mail quando os dois canais estão configurados. Se faltar um destino ou o formato for inválido, o botão correspondente fica oculto. A opção de copiar continua disponível. Não coloque credenciais nesse arquivo.

## Publicação e teste

O GitHub Pages publica o conteúdo de `site/` na raiz de `gh-pages`. Ao configurar os destinos, mantenha `site/contato.js` na branch `main` e `contato.js` na branch `gh-pages` com os mesmos dados. Uma alteração apenas em `main` não atualiza o site publicado.

No site atualizado, escreva uma frase de teste em “Vamos conversar”. Confira o destinatário, o assunto e o texto no aplicativo de e-mail. Repita pelo WhatsApp e confira o número que aparece na conversa. Feche os rascunhos sem enviar. Se o dispositivo não tiver aplicativo configurado, use a opção de cópia.

O site cria o rascunho por `mailto:` ou pelo link do WhatsApp somente quando o visitante escolhe um canal. O aplicativo escolhido recebe o texto para revisão. A confirmação de envio é feita pelo visitante. A landing não armazena relatos em servidor próprio.
