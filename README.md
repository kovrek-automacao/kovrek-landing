# Kovrek

[Landing em produção](https://kovrek-automacao.github.io/kovrek-landing/) · [Guia de edição](docs/landing.md) · [Contato](docs/contato.md) · [FAQ](docs/faq.md)

## Prévia local

Com Node.js e npm disponíveis, execute `npm run preview` na raiz e abra [a prévia](http://127.0.0.1:4327/). A página já inclui os arquivos compilados. Para escolher outra porta, use `npm run preview -- 4330`.

## Estrutura

- `site/` contém a landing estática, os arquivos do vídeo e as dez demonstrações ilustrativas com desfoque aplicado.
- `src/` contém os fontes dos efeitos 3D. Depois de editá-los, use `npm run build` com as dependências do projeto disponíveis.
- `tools/` reúne o servidor local, testes e utilitários de renderização.
- `server/` contém o serviço opcional do formulário. O envio está desativado na versão publicada. O resumo pode ser baixado no dispositivo.

## Publicação

O GitHub Pages publica a raiz de `gh-pages`. A pasta `site/` da branch `main` corresponde a essa raiz. Para comparar as duas versões após atualizar as referências remotas, execute `git diff origin/main:site origin/gh-pages`. Sem diferenças, o comando não imprime nada.

Mantenha as capturas originais fora de `site/` e do histórico do Git. A pasta local `review/` é ignorada.
