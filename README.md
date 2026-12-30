# Kovrek

[Landing em produção](https://kovrek-automacao.github.io/kovrek-landing/) · [Direção e validação](MAPEAMENTO.md) · [Guia de edição](docs/landing.md) · [Contato](docs/contato.md) · [FAQ](docs/faq.md)

## Prévia local

Com Node.js e npm disponíveis, execute `npm run preview` na raiz e abra [a prévia](http://127.0.0.1:4327/). A prévia serve o último build de **Kovrek com a abertura Agent Wave**. Para trabalhar no React, execute `npm ci` na primeira configuração e `npm run build` após editar os fontes. Para escolher outra porta, use `npm run preview -- 4330`.

## Estrutura

- `src/landing/` contém a aplicação React. O esbuild e o React DOM pré-renderizam `site/index.html`. O Vite gera `site/assets/landing.js` e os módulos `landing-*.js`. Sirva o conjunto com `site/dobra.css`, `site/materia.css`, `site/wave.css`, `site/showcase.css`, `site/chapters.css` e `site/contato.js`. As três demonstrações funcionam localmente. As fontes, o pôster, o filme e as legendas ficam em `site/assets/`.
- `src/visuals.js`, `npm run build:legacy`, os antigos efeitos e as imagens da galeria são da versão anterior. Não participam da nova página.
- `tools/dobra.cjs`, `tools/showcase.cjs`, `tools/contato.cjs` e `tools/relatos.mjs` verificam esta versão. Os demais testes visuais ainda se referem à edição anterior.
- `server/` contém o serviço opcional do formulário. O envio está desativado na versão publicada. Na prévia o visitante pode abrir o WhatsApp comercial, revisar o texto e enviá-lo pessoalmente ou guardar o resumo.

## Publicação

O GitHub Pages publica a raiz de `gh-pages`. A pasta `site/` da branch `main` corresponde a essa raiz. Para comparar as duas versões após atualizar as referências remotas, execute `git diff origin/main:site origin/gh-pages`. Sem diferenças, o comando não imprime nada.

Mantenha as capturas originais fora de `site/` e do histórico do Git. A pasta local `review/` é ignorada.
