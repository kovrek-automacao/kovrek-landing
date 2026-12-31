# Landing MaatUp

A landing React é pré-renderizada em `site/`. Após editar os componentes, execute `npm run build`. Execute `npm run preview` na raiz para servir essa pasta por HTTP em [localhost](http://127.0.0.1:4327/), com suporte a intervalos de bytes para o vídeo.

## A matéria do fluxo

- A árvore React começa em `src/landing/App.jsx`. O build renderiza a mesma árvore que `main.jsx` hidrata no navegador. Edite metadados em `template.html`. Mantenha caminhos relativos para o subdiretório do GitHub Pages.
- Em `src/landing/`, a marca e os símbolos ficam em `Artwork.jsx`, a abertura em `Hero.jsx`, o método em `Method.jsx` e as demonstrações em `Sectors.jsx`. A comparação fica em `Overview.jsx` e a onda de fios em `VisitRibbon.jsx`. O filme, a FAQ e o rodapé ficam em `Page.jsx`.
- A navegação está em `src/landing/Navigation.jsx` e `site/navigation.css`. No desktop, o painel compartilhado acompanha o item ativo e ajusta as dimensões ao conteúdo. Até 900 px, os grupos abrem dentro do menu. O método compartilha o estado da etapa selecionada com o cabeçalho. Execute `node tools/navigation.cjs` com a prévia ativa para testar mouse, teclado, toque e movimento reduzido.
- O Vite empacota o cliente e preserva os demais recursos de `site/assets/`. A base visual fica em `site/dobra.css`, os estilos compartilhados em `site/materia.css`, a abertura em `site/wave.css` e as seções seguintes em `site/chapters.css`.
- A abertura em `Hero.jsx` combina Inter com Instrument Serif. `ribbon.mjs` controla curva, malha e torção. `solidFlow.js` usa uma câmera ortográfica, material físico e iluminação de estúdio em Three.js. A oclusão é calculada na projeção da placa vizinha. Se o contexto falhar, o Canvas 2D acompanha a mesma curva. A altura da faixa acompanha a largura da janela no desktop. O desenho usa antisserrilhado nativo e superamostragem com limites de 2×, 3200 px de largura e 4,25 megapixels para o quadro inteiro. A animação para quando o desenho sai da tela ou a aba fica oculta. Com movimento reduzido, a composição permanece estática. Os três botões de exemplo funcionam por teclado e toque.
- No servidor local, [avaliar a animação completa](http://127.0.0.1:4327/?motion=on) grava a escolha no navegador mesmo com o movimento reduzido do sistema. Para voltar à preferência do sistema, use [restaurar o padrão](http://127.0.0.1:4327/?motion=system). A versão pública respeita a preferência do dispositivo.
- `sequence.js` carrega GSAP e ScrollTrigger com a animação ativa. Usa a rolagem nativa e desfaz as transformações ao solicitar movimento reduzido. O filme mantém MP4 e VTT originais e usa pôster WebP responsivo.
- `hooks.js` centraliza o movimento e os atalhos. A seleção do setor passa pelo estado de `App.jsx` até `Contact.jsx`. `report.js` reúne validação, geração do resumo e envio. Confira o [guia de contato](contato.md) antes de configurar um destino.
- O evento local `maatup:acao` sinaliza cliques em contato, CTA de setor, canal direto e abertura do resumo. O campo `detail` contém somente o nome da ação. Nenhuma ferramenta de análise externa é carregada. Abrir uma conversa não confirma o envio da mensagem.
- As decisões e referências estão no [mapeamento](../MAPEAMENTO.md). A página não importa o pacote 3D antigo. Preserve o aviso em `site/assets/react-bits-LICENSE.txt`.
- Para os testes de interface, use um ambiente com Playwright resolvível pelo Node e `CHROME_PATH` apontando para o executável do Chrome. Com a prévia ativa, rode `node tools/dobra.cjs` e `node tools/contato.cjs`. O teste de servidor `node tools/relatos.mjs` é independente. As capturas ficam em `review/`.

### Comparar o fundo 3D com Cycles

A abertura usa [Three.js](http://127.0.0.1:4327/?motion=on) por padrão. As prévias [WebP](http://127.0.0.1:4327/?hero=cycles) e [AVIF](http://127.0.0.1:4327/?hero=cycles&format=avif) usam o quadro fixo do Blender. O texto e o menu permanecem em HTML. A câmera foi calibrada em 1440 × 900 e o arquivo tem 2880 × 1800. A luz física do Cycles e a aproximação de tempo real produzem reflexos diferentes.

Na raiz do projeto, com Node no PATH, use Blender 4.5 LTS para renderizar. Para usar uma placa NVIDIA compatível, acrescente `-- --cuda` à primeira linha. A segunda linha gera uma cópia AVIF do WebP com FFmpeg. Se já existir um AVIF, o FFmpeg pedirá confirmação de substituição.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/render_ribbon.py
ffmpeg -hide_banner -loglevel error -i site/assets/fita-cycles.webp -frames:v 1 -c:v libaom-av1 -still-picture 1 -cpu-used 5 -crf 16 -pix_fmt yuv444p10le site/assets/fita-cycles.avif
```

### Menu de automações

A seção `#automacoes` fica entre a abertura e a comparação. Em `src/landing/Showcase.jsx` os três primeiros links levam às demonstrações e o quarto abre o contato. As ilustrações de interface são HTML e SVG sobre fotos reais de referência. Nenhum local fotografado é apresentado como cliente. As cores e os estados de iluminação ficam em `site/showcase.css`.

O arquivo `src/landing/useScrollExpand.js` adapta o [Scroll Expand do React Bits](https://reactbits.dev/animations/scroll-expand) com o código fornecido e a licença em `site/assets/react-bits-LICENSE.txt`. Ao rolar, uma moldura central se expande e as fotos recuam até os cartões ficarem legíveis. Em telas com pelo menos 600 px de altura, a galeria permanece fixa durante parte do movimento. A preferência por movimento reduzido mostra a galeria inteira sem esse trecho extra. O atalho Automações leva à faixa aberta em 960 ms e cede ao primeiro gesto manual. Na tela ampla, passar o mouse ou focar pelo teclado aproxima um cartão por vez. Ao sair, o conjunto volta à escala original. Nas telas menores a faixa usa a rolagem horizontal nativa e encaixa cada cartão. Execute `node tools/showcase.cjs` com a prévia local ativa para conferir os atalhos, a navegação e a redução de movimento.

Os símbolos em SVG adaptam as camadas dos [Glass Icons](https://reactbits.dev/components/glass-icons) a pequenos discos coloridos. A galeria compartilha a fonte variável Inter da abertura, com licença em `site/assets/fonts/inter-LICENSE.txt`. A escolha aproxima as proporções das letras da gravação.

As fotos foram obtidas no Unsplash e otimizadas em WebP para uso local, sob a [licença Unsplash](https://unsplash.com/license).

- [Imóvel fotografado por Michael Brown](https://unsplash.com/photos/modern-luxury-home-with-swimming-pools-at-dusk-q6eSeT3euLU)
- [Consultório fotografado por Kari Bjorn](https://unsplash.com/photos/a-dental-room-with-a-desk-and-chairs-Fdku_oMrDvk)
- [Sistema fotovoltaico fotografado por Markus Winkler](https://unsplash.com/photos/a-house-with-solar-panels-on-the-roof-VX0ZEZSwqnY)
- [Escritório fotografado por Caroline Badran](https://unsplash.com/photos/modern-office-space-with-plants-and-artwork-xTmez98cqAM)

---

## Arquivo da versão anterior com o nó de vidro

As instruções abaixo documentam a versão anterior e os seus testes. O HTML novo não usa esses módulos.

### Onde editar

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
