# Landing Kovrek

A página em `site/` é estática. Execute `npm run preview` na raiz para servir essa pasta por HTTP em [localhost](http://127.0.0.1:4327/), com suporte a intervalos de bytes para o vídeo.

## Onde editar

- `site/index.html` contém os textos, os links e os símbolos SVG. Os 16 pares de problema e ícone ficam em `bottlenecks`, em `site/app.js`.
- `site/app.js` coordena rolagem, pausa, movimento reduzido e a troca de problema. Cada giro (`turnMs`) mostra dois cartões consecutivos, com duração individual de `cardMs`. A chave de cada ícone é a referência ao símbolo SVG.
- `site/glass.css` e `site/interacoes.js` adaptam Glass Icons, Gooey Nav, Magnet, Spotlight Card e Border Glow do [React Bits](https://reactbits.dev/) aos controles nativos da landing.
- `src/visuals.js` adapta os shaders Color Bends e Orb ao relógio da página. `src/knot.js` gera o nó de vidro com geometria própria, inspirado em [Glass Knot Vortex](https://community.spline.design/file/90d98893-bcd5-4c28-8338-d322ff5c3655). O eixo varia quando o giro se completa. Sem WebGL 2, a abertura usa `site/assets/vortex.webp`, uma imagem renderizada do mesmo modelo.
- Em `src/sectorOrb.js`, o Orb dos setores acompanha o relógio da página e reage ao cursor. Com movimento reduzido, cada exemplo exibe uma ilustração estática. O Orb do contato tem configuração independente.
- O serviço de envio segue a configuração descrita em [Contato](contato.md).

## Fluxo claro, energia âmbar

A composição em marfim, grafite e laranja está em `site/ambar.css`. Os traços e a textura usam `site/assets/fluxo.svg` e `site/assets/grao.svg`. O diagrama da visita e a navegação das quatro etapas usam `site/processo.css`.

Em `site/fluxo.css` ficam a trama âmbar, a iluminação da capa do filme e o menu ilustrado de setores. O link `#explorar-setores` abre o menu. Os links `#imobiliarias`, `#clinicas` e `#energia` vão aos exemplos. O filme em `#filme` começa após a ativação do botão Reproduzir.

A seção `#galeria` fica entre o método e os setores. A lista `slides` em `site/galeria.js` associa as dez demonstrações com dados fictícios aos respectivos títulos e descrições. Os arquivos em `site/assets/galeria/` já contêm o desfoque de marcas e nomes, inclusive ao abrir a imagem diretamente. Antes de substituir uma tela, aplique o desfoque no próprio arquivo e confira a ampliação. As três primeiras telas usam uma transição em pixels ao abrir o detalhe quando o movimento está habilitado.

A galeria adapta a passagem lateral do [Flex Carousel](https://reactbits.dev/components/flex-carousel) com Canvas 2D e CSS. A navegação manual interrompe o avanço automático. Use as setas laterais, Início e Fim para navegar, Ampliar para inspecionar uma tela e Esc para sair. A pausa da página e a preferência de movimento reduzido têm prioridade sobre a reprodução da galeria.

## Compilação e verificação

O pacote de produção `site/assets/visuals.js` já está incluído. Para recriá-lo depois de editar `src/`, execute `npm ci` e `npm run build` na raiz. As dependências vêm do registro npm. O navegador carrega os arquivos locais.

Os testes em `tools/` usam Playwright e Chrome. Para indicar o executável, defina `CHROME_PATH`. Com o site já servido em uma porta local, execute por exemplo

```sh
node tools/ciclo.cjs http://127.0.0.1:4327/
node tools/fluxo.cjs http://127.0.0.1:4327/
node tools/filme.cjs http://127.0.0.1:4327/
node tools/orbita.cjs http://127.0.0.1:4327/
node tools/processo.cjs http://127.0.0.1:4327/
node tools/galeria.cjs http://127.0.0.1:4327/
node tools/faq.cjs http://127.0.0.1:4327/
node tools/contato.cjs http://127.0.0.1:4327/
```

O teste de contato intercepta a entrega e simula as respostas do serviço. O teste de ciclo verifica a renderização WebGL, a pausa e a preferência de movimento reduzido.
