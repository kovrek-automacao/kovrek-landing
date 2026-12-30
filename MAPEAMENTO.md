# Kovrek · auditoria e direção de arte

Registro anterior à reconstrução. Base em [produção](https://kovrek-automacao.github.io/kovrek-landing/) no commit [7bcc82f](https://github.com/kovrek-automacao/kovrek-landing/commit/7bcc82ffba3220cdba7629390b25bb3ea5a060b7), sincronizado com [main](https://github.com/kovrek-automacao/kovrek-landing/commit/199df3f59afa06138ee5627f4db45b801a0d260a). A versão original pode ser recuperada integralmente pelo histórico.

## 1. Visita à landing publicada

O leitor web não abriu o domínio, mas o Chrome automatizado abriu a página pública. Na janela de 1366 × 820, comecei com preferência reduzida para testar o comando **Ativar animações**, cliquei e confirmei o modo animado e o comando de pausa. Sem a preferência, o código anterior já habilitava movimento. Faltava um rótulo visível. Percorri a sequência e repeti a rolagem em intervalos de 540 px até o fim (14.200 + 820 px com perguntas abertas). Também abri o menu a 390 px. Evidências locais em `review/audit.log` e `review/antes-*.jpg`. As fricções abaixo são hipóteses de usabilidade, sem dados de abandono.

| Trecho | Ação e resultado observado | Decisão de projeto |
|---|---|---|
| Topo | Marca, três links, CTA, pausa e menu móvel funcionam. O símbolo isolado não distingue movimento da página e vídeo. | Texto persistente e régua de leitura. Uma ação de contato por contexto. |
| Abertura | O nó de vidro gira, libera pedidos e traz volume. Testei os dois CTAs e Role para explorar. A explicação inteira e o cartão competem com o título. | Conservar a transformação e retirar o nó. Uma escultura dobra a tarefa diante do visitante. |
| Problema | A frase em palavras e a tríade gargalo, regra, entrega explicam a lógica. A espera entre quadros fixos é longa. | Mostrar antes e depois na mesma frase operacional, permitindo comparar sem esperar. |
| Filme | Reproduzir iniciou o MP4 de 46 s. Testei pausa por teclado. A capa é clara, o reflexo e os raios não explicam a ação. | Preservar vídeo, pôster, legendas, controles e carregamento sob demanda. Abrir a moldura com a rolagem. |
| Método | Acionei Ouvir, Mapear, Criar, Ajustar, Sim, Não, anterior e próxima. Decidir sobre o corretor é a melhor interação. A longa área presa muda a etapa ao rolar. | Manter as duas decisões e as quatro ações, deixar o leitor controlar a troca e mostrar o destino da tarefa. |
| Galeria | Testei pausa, anterior, próxima, início, dez ampliações, zoom nos dois sentidos e fechar. O enquadramento é consistente, mas aumentar fotos não permite experimentar a regra. | Três painéis funcionais, sem avanço automático, com dados fictícios rotulados. |
| Índice e exemplos | Cliquei nas três linhas, nos três seletores e em cada CTA. A narrativa visual responde, mas há dois menus e três repetições da mesma grade. O campo de ramo permaneceu vazio nas três entradas. | Unificar seleção e painel. Mostrar a exceção como consequência e levar ramo e tarefa para o contato. |
| Dúvidas | Alternei as cinco perguntas e segui o CTA. É útil deixar várias abertas. A interrogação ocupa espaço que poderia acolher a pergunta. | Manter details, summary e atalhos. Resposta abre na dobra de uma pauta editorial. |
| Relato | Validação vazia, quatro escolhas, texto, voltar, empresa, ramo, área, frequência, objetivo, dúvidas, três edições, revisão e download testados. Enviar desabilitado. | Tornar o destino explícito, preservar revisão e download. Não prometer entrega sem confirmação. |
| Rodapé | Marca, dúvidas e volta ao início funcionam. O fim é visualmente igual ao painel anterior. | Fechar com uma assinatura larga, navegação curta e retorno visível. |

### As dez ampliações

| Tela | Leitura e destino |
|---|---|
| Visitas a imóveis | Planta e gráficos não mostram quem recebe. Substituir por uma distribuição testável. |
| Agenda da clínica | O calendário é reconhecível, mas os horários são pequenos. Permitir selecionar disponibilidade. |
| Geração de energia | Fotografia e inglês não ajudam a preparar uma proposta brasileira. Conferir documentos em português. |
| Triagem de pedidos | O diagrama minúsculo repete o método. Incorporar a bifurcação ao método. |
| Monitoramento de fluxos | O organograma vende infraestrutura. O gestor quer saber a quem cabe agir. |
| Operação por turno | Tabela densa, outro contexto. Retirar sem restringir os ramos atendidos. |
| Central de atendimento | Muitos nomes ocultos e conversas simultâneas. Mostrar só o pedido ilustrativo. |
| Tráfego e campanhas | Mistura aquisição com operação e sugere métricas de resultado. Retirar. |
| Fluxo de caixa | Inglês e valores podem parecer prova comercial. Retirar. |
| Gestão de projetos | Outro quadro de tarefas sem uma escolha da equipe. Retirar. |

## 2. Pesquisa e conceito

Consulta à [seleção de sites Awwwards](https://www.awwwards.com/websites/) e às fichas públicas via HTML. A abertura individual pelo leitor web retornou erro, mas a consulta HTTP direta trouxe as descrições e os elementos destacados. Os princípios abaixo derivam dessas fichas e dos estudos indicados. Não houve avaliação presencial dos produtos nem medição de desempenho de terceiros.

- [Route 66 Centennial](https://www.awwwards.com/sites/route-66-centennial) associa narrativa editorial, viagem e mapa 3D. Aqui o mesmo pedido funciona como orientação ao longo da página.
- [Fitosauna](https://www.awwwards.com/sites/fitosauna) destaca camadas de movimento na abertura e luz quente. Separar a matéria da peça, a luz e a tipografia. Manter uma fonte de movimento dominante.
- [Dwell](https://www.awwwards.com/sites/dwell-a-new-way-home) destaca FAQ, vídeo e registro de interesse como experiências distintas. Cada pergunta deve ter uma saída curta até o contato.
- [Loopsii](https://www.awwwards.com/sites/loopsii) separa abertura, explicação e CTA em um produto com várias funções. Mostrar uma tarefa por vez, sem simular uma suíte.
- [Aether 1, vencedor Webby 2026 em motion](https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-use-of-animation-or-motion-graphics) e [estudo do estúdio](https://tympanus.net/codrops/2025/08/06/building-aether-1-sound-without-boundaries/). A sequência usa âncoras reversíveis. Aqui cada estado pode ser retomado por controle direto, inclusive sem animação.
- [Cadillac LYRIQ, The Motion Awards](https://2021.motionawards.com/award-category/interactive-experiential/ui-ux/) e [Territory Studio](https://territorystudio.com/project/cadillac-lyriq/). A interface reúne instrumento e controle ao alcance do motorista. Mudanças da simulação devem confirmar a consequência perto da escolha.

### Duas direções consideradas

**A · Mesa de despacho.** Uma mesa clara com carimbos, fichas e protocolos que percorrem bandejas. Mostra o trabalho de modo literal, mas a repetição de fichas mantém o problema dos cartões e pode sugerir burocracia.

**B · A dobra que decide. Recomendada.** Uma pilha de folhas de cobre se curva numa única passagem e se abre em dois destinos quando a regra precisa de uma pessoa.

A segunda ideia permite reconhecer a marca pela silhueta, sem alegar exclusividade de mercado. Também funciona em uma imagem parada e liga o gesto a uma decisão observável. Um dono de empresa ou responsável pela operação deve sentir que pode delegar a repetição sem perder a palavra final. A surpresa é poder mudar a própria escultura da abertura e enxergar o sentido do movimento na rota do método.

- Fundo marfim #fffaf2, pêssego #ffe3ca, grafite #211f1b e cobre #b63b09. Laranja claro para luz e superfícies, cobre escuro para ler e agir. Ritmo de 4 e 8 px.
- DM Sans variável e Instrument Serif itálica, ambas WOFF2 locais. Sans organiza o trabalho e a itálica sublinha a escolha humana.
- Assinatura em três tempos. Agrupar, vincar e abrir. As linhas do título giram no vinco, o filme abre a margem, o diagrama traça o ramo e a FAQ desdobra a resposta. Sem capturar a rolagem. No celular reduzir amostras e retirar reação contínua ao ponteiro.
- Pictogramas próprios de 24 × 24, traço de 1,75, cantos e pontas arredondados. O corte oblíquo remete à diagonal do K. A marca original permanece.
- Um relógio para a cena inicial. Pausa rotulada e preferência do sistema. Dados sempre ilustrativos, sem números promocionais ou clientes. O endpoint encontrado está vazio e não foi localizado contato empresarial confirmado. Não enviar relatos a terceiros improvisados.

## 3. Catálogo gratuito completo

[Índice oficial React Bits](https://reactbits.dev/llms.txt). Classificação pelas descrições de todos os itens das cinco seções gratuitas, excluídos Pro, variantes e documentação. São 240 itens, 9 entram, 52 ficam como alternativas e 179 ficam fora. Não executei 240 demonstrações. Consultei também os arquivos JS e CSS do registro oficial dos nove escolhidos. As adaptações usam recursos nativos da stack existente, sem inferir dependências dos componentes. [Licença de origem](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md).


### Text Animations · 34

| Nº | Componente | Decisão | Por quê |
|---:|---|---|---|
| 1 | [ASCII Text](https://www.reactbits.dev/text-animations/ascii-text) | Não entra | Caracteres simulados fazem a marca parecer um terminal. |
| 2 | [Blur Text](https://www.reactbits.dev/text-animations/blur-text) | Talvez | Poderia suavizar uma legenda, mas atrasa o título. |
| 3 | [Circular Text](https://www.reactbits.dev/text-animations/circular-text) | Não entra | Curvar o título prejudica a leitura em tela estreita. |
| 4 | [Count Up](https://www.reactbits.dev/text-animations/count-up) | Não entra | Faltam métricas reais para contar. |
| 5 | [Curved Loop](https://www.reactbits.dev/text-animations/curved-loop) | Não entra | Não há faixa contínua de notícias. |
| 6 | [Decrypted Text](https://www.reactbits.dev/text-animations/decrypted-text) | Não entra | Decifrar uma promessa aumenta a espera. |
| 7 | [Depth Text](https://www.reactbits.dev/text-animations/depth-text) | Talvez | O relevo conversa com o papel, mas disputa com a escultura. |
| 8 | [Echo Text](https://www.reactbits.dev/text-animations/echo-text) | Não entra | A repetição da frase cria ruído. |
| 9 | [Falling Text](https://www.reactbits.dev/text-animations/falling-text) | Não entra | Desmontar a frase contradiz a organização proposta. |
| 10 | [Fold Text](https://www.reactbits.dev/text-animations/fold-text) | Entra | As linhas do título se abrem como papel, com origem no vinco. |
| 11 | [Fuzzy Text](https://www.reactbits.dev/text-animations/fuzzy-text) | Não entra | Vibração reduz a nitidez de caracteres pequenos. |
| 12 | [Glitch Text](https://www.reactbits.dev/text-animations/glitch-text) | Não entra | Interferência sugere falha no serviço. |
| 13 | [Gradient Text](https://www.reactbits.dev/text-animations/gradient-text) | Talvez | Acento móvel só caberia em texto grande com contraste testado. |
| 14 | [Masked Heading](https://www.reactbits.dev/text-animations/masked-heading) | Talvez | Uma máscara poderia apresentar o destaque, mas a dobra já o faz. |
| 15 | [Neon Text](https://www.reactbits.dev/text-animations/neon-text) | Não entra | Luminosidade de letreiro conflita com a luz diurna. |
| 16 | [Particle Text](https://www.reactbits.dev/text-animations/particle-text) | Não entra | Partículas atrasam a compreensão da manchete. |
| 17 | [Rotating Text](https://www.reactbits.dev/text-animations/rotating-text) | Talvez | Alternar gargalos é útil, mas a promessa deve ficar fixa. |
| 18 | [Scrambled Text](https://www.reactbits.dev/text-animations/scrambled-text) | Não entra | O visitante não deve embaralhar o que lê. |
| 19 | [Scroll Float](https://www.reactbits.dev/text-animations/scroll-float) | Talvez | Bom para um manifesto longo, aqui a frase é curta. |
| 20 | [Scroll Reveal](https://www.reactbits.dev/text-animations/scroll-reveal) | Não entra | Não condicionar a nitidez ao deslocamento. |
| 21 | [Scroll Velocity](https://www.reactbits.dev/text-animations/scroll-velocity) | Não entra | Marquee acelerado desvia do pedido. |
| 22 | [Shiny Text](https://www.reactbits.dev/text-animations/shiny-text) | Não entra | Brilho sobre a serifada prejudica os fios finos. |
| 23 | [Shuffle](https://www.reactbits.dev/text-animations/shuffle) | Não entra | Aleatoriedade não ajuda a explicar decisões. |
| 24 | [Split Flap Text](https://www.reactbits.dev/text-animations/split-flap-text) | Talvez | O painel mecânico serviria a horários, com custo de leitura. |
| 25 | [Split Text](https://www.reactbits.dev/text-animations/split-text) | Talvez | A separação por palavras pode quebrar linhas em português. |
| 26 | [Stroke Text](https://www.reactbits.dev/text-animations/stroke-text) | Não entra | Contorno vazio perde contraste no creme. |
| 27 | [Tech Text](https://www.reactbits.dev/text-animations/tech-text) | Não entra | O logotipo não é um esquema técnico. |
| 28 | [Text Cursor](https://www.reactbits.dev/text-animations/text-cursor) | Não entra | O cursor não precisa escrever. |
| 29 | [Text Loop](https://www.reactbits.dev/text-animations/text-loop) | Não entra | Não há uma lista contínua a promover. |
| 30 | [Text Pressure](https://www.reactbits.dev/text-animations/text-pressure) | Não entra | Pressão variável desestabiliza a composição. |
| 31 | [Text Type](https://www.reactbits.dev/text-animations/text-type) | Talvez | A mensagem de exemplo poderia ser digitada, mas é melhor lê-la inteira. |
| 32 | [True Focus](https://www.reactbits.dev/text-animations/true-focus) | Não entra | Desfocar termos esconde a relação entre eles. |
| 33 | [Variable Proximity](https://www.reactbits.dev/text-animations/variable-proximity) | Não entra | Peso por proximidade não atende igualmente ao toque. |
| 34 | [Warp Text](https://www.reactbits.dev/text-animations/warp-text) | Não entra | Refração sobre texto prejudica a leitura. |

### Animations · 39

| Nº | Componente | Decisão | Por quê |
|---:|---|---|---|
| 35 | [Animated Content](https://www.reactbits.dev/animations/animated-content) | Talvez | Entrada pontual possível, mas não como regra para todas as seções. |
| 36 | [Blob Cursor](https://www.reactbits.dev/animations/blob-cursor) | Não entra | Ponteiro líquido compete com a peça central. |
| 37 | [Click Spark](https://www.reactbits.dev/animations/click-spark) | Não entra | Faísca não confirma uma alteração de estado. |
| 38 | [Crosshair](https://www.reactbits.dev/animations/crosshair) | Não entra | Coordenadas não têm utilidade para o gestor. |
| 39 | [Crystalized Ball](https://www.reactbits.dev/animations/crystalized-ball) | Não entra | Esfera elétrica não explica o gargalo. |
| 40 | [Cubes](https://www.reactbits.dev/animations/cubes) | Não entra | Uma matriz de cubos sugere módulos prontos. |
| 41 | [Cursor Grid](https://www.reactbits.dev/animations/cursor-grid) | Não entra | Acender células atrás do mouse é redundante. |
| 42 | [Dither Veil](https://www.reactbits.dev/animations/dither-veil) | Não entra | Não há retrato oculto a revelar. |
| 43 | [Elastic Mesh](https://www.reactbits.dev/animations/elastic-mesh) | Talvez | A elasticidade interessa, mas deformar a marca enfraquece a assinatura. |
| 44 | [Electric Border](https://www.reactbits.dev/animations/electric-border) | Não entra | Arcos elétricos tornam a borda um segundo protagonista. |
| 45 | [Electric Logo](https://www.reactbits.dev/animations/electric-logo) | Não entra | A marca precisa permanecer estável. |
| 46 | [Fade Content](https://www.reactbits.dev/animations/fade-content) | Não entra | Evitar o mesmo desaparecimento em toda transição. |
| 47 | [Ghost Cursor](https://www.reactbits.dev/animations/ghost-cursor) | Talvez | O pôster aceita luz, mas a expansão deve prevalecer. |
| 48 | [Glare Hover](https://www.reactbits.dev/animations/glare-hover) | Não entra | Rastro de fumaça interfere na leitura. |
| 49 | [Glow Cursor](https://www.reactbits.dev/animations/glow-cursor) | Não entra | Halo do cursor cobre botões. |
| 50 | [Gradual Blur](https://www.reactbits.dev/animations/gradual-blur) | Talvez | Só faria sentido no limite da navegação fixa. |
| 51 | [Halftone Reveal](https://www.reactbits.dev/animations/halftone-reveal) | Talvez | Retícula combina com impressão, porém degrada o pôster. |
| 52 | [Image Trail](https://www.reactbits.dev/animations/image-trail) | Não entra | Pilhas de imagens encobrem o texto. |
| 53 | [Laser Flow](https://www.reactbits.dev/animations/laser-flow) | Não entra | Laser não pertence à materialidade do papel. |
| 54 | [Logo Loop](https://www.reactbits.dev/animations/logo-loop) | Não entra | Não há marcas de clientes autorizadas. |
| 55 | [Magnet](https://www.reactbits.dev/animations/magnet) | Talvez | Atrair a seta é possível, deslocar o alvo não. |
| 56 | [Meta Balls](https://www.reactbits.dev/animations/meta-balls) | Não entra | Fusão orgânica comunica outra matéria. |
| 57 | [Metallic Paint](https://www.reactbits.dev/animations/metallic-paint) | Talvez | Metal só cabe como reflexo da dobra, não na marca. |
| 58 | [Neon Logo](https://www.reactbits.dev/animations/neon-logo) | Não entra | Mapa térmico foge do cobre. |
| 59 | [Noise](https://www.reactbits.dev/animations/noise) | Talvez | Grão estático pode dar tato, mas evitar processamento por quadro. |
| 60 | [Orbit Images](https://www.reactbits.dev/animations/orbit-images) | Não entra | Órbitas já foram rejeitadas e dispersam o foco. |
| 61 | [Pixel Swap](https://www.reactbits.dev/animations/pixel-swap) | Não entra | Reconstrução pixelada interrompe a comparação. |
| 62 | [Pixel Trail](https://www.reactbits.dev/animations/pixel-trail) | Não entra | Não usar rastro de pixels sobre campos. |
| 63 | [Pixel Transition](https://www.reactbits.dev/animations/pixel-transition) | Não entra | As novas demonstrações são dados legíveis, sem capa a dissolver. |
| 64 | [Ribbons](https://www.reactbits.dev/animations/ribbons) | Não entra | A forma vem da dobra, não de perseguir o cursor. |
| 65 | [Ripple Distortion](https://www.reactbits.dev/animations/ripple-distortion) | Não entra | Água distorce o conteúdo do filme. |
| 66 | [Scroll Expand](https://www.reactbits.dev/animations/scroll-expand) | Entra | A moldura do filme cresce até a largura editorial e para ao reproduzir. |
| 67 | [Shape Blur](https://www.reactbits.dev/animations/shape-blur) | Não entra | Marca desfocada transmite incerteza. |
| 68 | [Splash Cursor](https://www.reactbits.dev/animations/splash-cursor) | Não entra | Simulação de tinta custa energia sem orientar. |
| 69 | [Star Border](https://www.reactbits.dev/animations/star-border) | Não entra | O botão de contato deve parecer estável. |
| 70 | [Sticker Peel](https://www.reactbits.dev/animations/sticker-peel) | Talvez | Um canto de papel poderia reagir, sem exigir arraste. |
| 71 | [Strands](https://www.reactbits.dev/animations/strands) | Não entra | Fios espectrais voltariam ao conceito anterior. |
| 72 | [Swarm Cursor](https://www.reactbits.dev/animations/swarm-cursor) | Não entra | Enxame criaria um segundo foco móvel. |
| 73 | [Target Cursor](https://www.reactbits.dev/animations/target-cursor) | Não entra | A mira é dispensável com foco nativo visível. |

### Components · 49

| Nº | Componente | Decisão | Por quê |
|---:|---|---|---|
| 74 | [Accordion Gallery](https://www.reactbits.dev/components/accordion-gallery) | Talvez | Expandir um setor seria viável, mas encolheria os vizinhos. |
| 75 | [Animated List](https://www.reactbits.dev/components/animated-list) | Não entra | Perguntas precisam permanecer em posições previsíveis. |
| 76 | [Border Glow](https://www.reactbits.dev/components/border-glow) | Não entra | Luz em todas as bordas voltaria ao vidro antigo. |
| 77 | [Bounce Cards](https://www.reactbits.dev/components/bounce-cards) | Não entra | O salto das fotos não explica os dados. |
| 78 | [Bubble Menu](https://www.reactbits.dev/components/bubble-menu) | Não entra | Bolhas criam uma segunda linguagem geométrica. |
| 79 | [Card Nav](https://www.reactbits.dev/components/card-nav) | Talvez | Três destinos poderiam virar cartões, porém links cabem no topo. |
| 80 | [Card Swap](https://www.reactbits.dev/components/card-swap) | Não entra | Empilhar telas ocultaria controles. |
| 81 | [Carousel](https://www.reactbits.dev/components/carousel) | Não entra | Três setores cabem em acesso direto. |
| 82 | [Chroma Grid](https://www.reactbits.dev/components/chroma-grid) | Não entra | A página não depende de fotografias. |
| 83 | [Circular Carousel](https://www.reactbits.dev/components/circular-carousel) | Não entra | Anel de fotos tira espaço das tarefas. |
| 84 | [Circular Gallery](https://www.reactbits.dev/components/circular-gallery) | Não entra | Curvatura reduz a leitura de dados. |
| 85 | [Counter](https://www.reactbits.dev/components/counter) | Talvez | Algarismos móveis só teriam função no índice de capítulos. |
| 86 | [Curved Input](https://www.reactbits.dev/components/curved-input) | Não entra | Campo curvo prejudica edição e seleção. |
| 87 | [Decay Card](https://www.reactbits.dev/components/decay-card) | Não entra | Desintegrar painéis sugere perda de dados. |
| 88 | [Depth Carousel](https://www.reactbits.dev/components/depth-carousel) | Não entra | Perspectiva diminui a nitidez de tabelas. |
| 89 | [Dock](https://www.reactbits.dev/components/dock) | Não entra | Ícones ampliados não substituem rótulos. |
| 90 | [Dome Gallery](https://www.reactbits.dev/components/dome-gallery) | Não entra | Uma cúpula é excessiva para três casos. |
| 91 | [Drift Wall](https://www.reactbits.dev/components/drift-wall) | Não entra | Mural infinito contradiz a redução da galeria. |
| 92 | [Elastic Slider](https://www.reactbits.dev/components/elastic-slider) | Não entra | Nenhuma resposta pede uma medida contínua. |
| 93 | [Flex Carousel](https://www.reactbits.dev/components/flex-carousel) | Não entra | Sai a coleção de dez capturas para entrar um simulador. |
| 94 | [Flowing Menu](https://www.reactbits.dev/components/flowing-menu) | Talvez | A faixa de seleção é útil, sem duplicar o menu de setores. |
| 95 | [Fluid Glass](https://www.reactbits.dev/components/fluid-glass) | Não entra | A lente de vidro compete com o papel. |
| 96 | [Flying Posters](https://www.reactbits.dev/components/flying-posters) | Não entra | Torcer telas compromete texto em português. |
| 97 | [Folder](https://www.reactbits.dev/components/folder) | Talvez | Pasta combina com documentos, mas esconde ações. |
| 98 | [Glass Icons](https://www.reactbits.dev/components/glass-icons) | Não entra | Os símbolos passam a ser gravados com traço único. |
| 99 | [Glass Surface](https://www.reactbits.dev/components/glass-surface) | Não entra | Refração atrás de formulários prejudica contraste. |
| 100 | [Gooey Nav](https://www.reactbits.dev/components/gooey-nav) | Não entra | A navegação troca o líquido pelo vinco. |
| 101 | [Holo Card](https://www.reactbits.dev/components/holo-card) | Não entra | Holografia conflita com acento único. |
| 102 | [Infinite Menu](https://www.reactbits.dev/components/infinite-menu) | Não entra | Esfera navegável esconde destinos. |
| 103 | [Infinite Spiral](https://www.reactbits.dev/components/infinite-spiral) | Não entra | Uma hélice não tem fim de leitura. |
| 104 | [Lanyard](https://www.reactbits.dev/components/lanyard) | Não entra | Não existe credencial para exibir. |
| 105 | [Line Sidebar](https://www.reactbits.dev/components/line-sidebar) | Talvez | Régua lateral útil em tela ampla, estreita demais no celular. |
| 106 | [Liquid Drag](https://www.reactbits.dev/components/liquid-drag) | Não entra | Não exigir arraste para trocar de exemplo. |
| 107 | [Magic Bento](https://www.reactbits.dev/components/magic-bento) | Não entra | O bloco de cartões anterior já usava essa lógica. |
| 108 | [Masonry](https://www.reactbits.dev/components/masonry) | Não entra | As etapas exigem ordem definida. |
| 109 | [Model Viewer](https://www.reactbits.dev/components/model-viewer) | Não entra | Não há modelo comercial para inspecionar. |
| 110 | [Morph Slider](https://www.reactbits.dev/components/morph-slider) | Não entra | Fusão de imagens confundiria mudança de estado. |
| 111 | [Option Wheel](https://www.reactbits.dev/components/option-wheel) | Não entra | Roda dificulta comparar três opções. |
| 112 | [Pill Nav](https://www.reactbits.dev/components/pill-nav) | Não entra | Pílulas no cabeçalho repetiriam a versão anterior. |
| 113 | [Pixel Card](https://www.reactbits.dev/components/pixel-card) | Não entra | A trama de pixels não pertence à nova linguagem. |
| 114 | [Profile Card](https://www.reactbits.dev/components/profile-card) | Não entra | Sem perfil real aprovado. |
| 115 | [Reflective Card](https://www.reactbits.dev/components/reflective-card) | Não entra | Sem motivo para solicitar câmera. |
| 116 | [Scroll Stack](https://www.reactbits.dev/components/scroll-stack) | Não entra | Evitar prender a rolagem em camadas. |
| 117 | [Specular Button](https://www.reactbits.dev/components/specular-button) | Talvez | Reflexo de ação possível, mas reservamos a luz à escultura. |
| 118 | [Spotlight Card](https://www.reactbits.dev/components/spotlight-card) | Não entra | A FAQ aponta a resposta por uma dobra, sem halo. |
| 119 | [Stack](https://www.reactbits.dev/components/stack) | Não entra | Empilhar dados atrapalha a comparação. |
| 120 | [Staggered Menu](https://www.reactbits.dev/components/staggered-menu) | Entra | No celular os destinos se desdobram em sequência curta. |
| 121 | [Stepper](https://www.reactbits.dev/components/stepper) | Não entra | Controle rejeitado, o método pede uma regra testável. |
| 122 | [Tilted Card](https://www.reactbits.dev/components/tilted-card) | Não entra | Inclinação na prévia já foi explorada e sai nesta edição. |

### Micro · 50

| Nº | Componente | Decisão | Por quê |
|---:|---|---|---|
| 123 | [Activity Ribbon](https://www.reactbits.dev/micro/activity-ribbon) | Talvez | Uma curva de consumo serviria ao solar, mas o gargalo é documental. |
| 124 | [Agent Gate](https://www.reactbits.dev/micro/agent-gate) | Talvez | Revisão explícita é boa, permissões de agente seriam fictícias. |
| 125 | [Agent Relay](https://www.reactbits.dev/micro/agent-relay) | Entra | O traço muda de rota conforme a presença de corretor. |
| 126 | [Bell Toggle](https://www.reactbits.dev/micro/bell-toggle) | Não entra | Não há assinatura de notificações. |
| 127 | [Branched Menu](https://www.reactbits.dev/micro/branched-menu) | Talvez | A bifurcação serve ao método, não à navegação global. |
| 128 | [Call Chip](https://www.reactbits.dev/micro/call-chip) | Não entra | Não existe chamada de ferramenta real no painel. |
| 129 | [Chapter Rail](https://www.reactbits.dev/micro/chapter-rail) | Talvez | Uma régua com miniaturas duplicaria a navegação e o progresso. |
| 130 | [Code Slots](https://www.reactbits.dev/micro/code-slots) | Não entra | Nenhum código temporário é solicitado. |
| 131 | [Comet Dial](https://www.reactbits.dev/micro/comet-dial) | Não entra | Giro impreciso para escolher horários. |
| 132 | [Context Meter](https://www.reactbits.dev/micro/context-meter) | Não entra | Não há orçamento de tokens. |
| 133 | [Dodge Field](https://www.reactbits.dev/micro/dodge-field) | Não entra | Alvos que fogem impedem o clique. |
| 134 | [Flip Card](https://www.reactbits.dev/micro/flip-card) | Talvez | Verso interessante para exceções, mas elas precisam ficar visíveis. |
| 135 | [Focus Lens](https://www.reactbits.dev/micro/focus-lens) | Não entra | A nova tipografia deve dispensar lupa. |
| 136 | [Folder Float](https://www.reactbits.dev/micro/folder-float) | Talvez | Pasta soltar papéis narra acúmulo, mas duplicaria o hero. |
| 137 | [Fold Send](https://www.reactbits.dev/micro/fold-send) | Não entra | Voo do avião poderia sugerir entrega não confirmada. |
| 138 | [Fuse Button](https://www.reactbits.dev/micro/fuse-button) | Talvez | Desfazer é útil, porém o resumo já permite editar. |
| 139 | [Ghost Complete](https://www.reactbits.dev/micro/ghost-complete) | Não entra | Não presumir as respostas de quem trabalha. |
| 140 | [Glide Select](https://www.reactbits.dev/micro/glide-select) | Talvez | Ramo é aberto a outros negócios, manter campo livre. |
| 141 | [Hold Button](https://www.reactbits.dev/micro/hold-button) | Não entra | Sem ação destrutiva que exija pressão longa. |
| 142 | [Jelly Radio](https://www.reactbits.dev/micro/jelly-radio) | Talvez | Elasticidade leve só em escolhas exclusivas. |
| 143 | [Key Reveal](https://www.reactbits.dev/micro/key-reveal) | Não entra | Nenhuma chave privada deve aparecer. |
| 144 | [Lattice Loader](https://www.reactbits.dev/micro/lattice-loader) | Não entra | Carga teatral sugeriria processamento inexistente. |
| 145 | [Mention Deck](https://www.reactbits.dev/micro/mention-deck) | Não entra | Não há diretório de pessoas. |
| 146 | [Paper Crumple](https://www.reactbits.dev/micro/paper-crumple) | Não entra | Amassar o relato comunica descarte. |
| 147 | [Peek Rating](https://www.reactbits.dev/micro/peek-rating) | Não entra | Não há avaliação solicitada. |
| 148 | [Pin Cluster](https://www.reactbits.dev/micro/pin-cluster) | Não entra | A visita não precisa de endereços ou mapa. |
| 149 | [Prompt Bar](https://www.reactbits.dev/micro/prompt-bar) | Não entra | A entrada é guiada, sem promessa de chat. |
| 150 | [Pulse Heart](https://www.reactbits.dev/micro/pulse-heart) | Não entra | Não há votação ou curtida. |
| 151 | [Refine Frame](https://www.reactbits.dev/micro/refine-frame) | Não entra | Nenhuma geração de imagem faz parte da entrega. |
| 152 | [Rewrite Diff](https://www.reactbits.dev/micro/rewrite-diff) | Não entra | Revisão é do próprio texto, sem reescrita automática. |
| 153 | [Rubber Segment](https://www.reactbits.dev/micro/rubber-segment) | Entra | O marcador acompanha a troca de setor e pousa no selecionado. |
| 154 | [Scrub Field](https://www.reactbits.dev/micro/scrub-field) | Não entra | Arraste numérico não se aplica ao relato. |
| 155 | [Shredder](https://www.reactbits.dev/micro/shredder) | Não entra | Destruir dados seria uma metáfora ambígua. |
| 156 | [Signal Orb](https://www.reactbits.dev/micro/signal-orb) | Não entra | Não captamos voz. |
| 157 | [Slide Commit](https://www.reactbits.dev/micro/slide-commit) | Não entra | Deslizar para confirmar cria atrito com teclado. |
| 158 | [Sling Button](https://www.reactbits.dev/micro/sling-button) | Não entra | Lançamento gestual dificulta conversão. |
| 159 | [Slosh Gauge](https://www.reactbits.dev/micro/slosh-gauge) | Não entra | Medidor líquido sugeriria pontuação inventada. |
| 160 | [Source Stack](https://www.reactbits.dev/micro/source-stack) | Não entra | As demonstrações não representam fontes externas. |
| 161 | [Spring Check](https://www.reactbits.dev/micro/spring-check) | Entra | A marca de seleção desenha a confirmação de cada dificuldade. |
| 162 | [Squish Switch](https://www.reactbits.dev/micro/squish-switch) | Talvez | A pausa requer texto claro mais que um interruptor elástico. |
| 163 | [Status Mark](https://www.reactbits.dev/micro/status-mark) | Entra | Círculo vira confirmação de etapa preenchida, sem simular entrega. |
| 164 | [Swipe Row](https://www.reactbits.dev/micro/swipe-row) | Não entra | Não esconder edição atrás de gesto lateral. |
| 165 | [Swipe Toast](https://www.reactbits.dev/micro/swipe-toast) | Talvez | Aviso dispensável no lugar de confirmação persistente. |
| 166 | [Tear Ticket](https://www.reactbits.dev/micro/tear-ticket) | Talvez | Bilhete combina com papel, mas rasgar o resumo é destrutivo. |
| 167 | [Thought Line](https://www.reactbits.dev/micro/thought-line) | Não entra | Não há processo de raciocínio de IA. |
| 168 | [Time Wheel](https://www.reactbits.dev/micro/time-wheel) | Talvez | Agenda ilustrativa usa poucas horas, todas expostas. |
| 169 | [Trim Range](https://www.reactbits.dev/micro/trim-range) | Não entra | Não se recorta a trilha do vídeo. |
| 170 | [Voice Pill](https://www.reactbits.dev/micro/voice-pill) | Não entra | Sem acesso ao microfone. |
| 171 | [Wake Slider](https://www.reactbits.dev/micro/wake-slider) | Não entra | Barras contínuas não identificam capítulos. |
| 172 | [Warm Tooltip](https://www.reactbits.dev/micro/warm-tooltip) | Talvez | Complemento para ícones, nunca substituto de rótulo. |

### Backgrounds · 68

| Nº | Componente | Decisão | Por quê |
|---:|---|---|---|
| 173 | [Acid Squares](https://www.reactbits.dev/backgrounds/acid-squares) | Não entra | Quadrados plásticos competem com as folhas. |
| 174 | [Aero Shards](https://www.reactbits.dev/backgrounds/aero-shards) | Talvez | O fluxo diagonal funciona, mas estilhaços sugerem ruptura. |
| 175 | [Antigravity](https://www.reactbits.dev/backgrounds/antigravity) | Não entra | Fragmentos soltos dispersam a atenção. |
| 176 | [Aurora](https://www.reactbits.dev/backgrounds/aurora) | Não entra | Luz polar dilui a direção do cobre. |
| 177 | [Balatro](https://www.reactbits.dev/backgrounds/balatro) | Não entra | Turbilhão de jogo distancia do escritório. |
| 178 | [Ballpit](https://www.reactbits.dev/backgrounds/ballpit) | Não entra | Bolas com física são brinquedo sem função. |
| 179 | [Beams](https://www.reactbits.dev/backgrounds/beams) | Talvez | Lâminas de luz interessam como sombra, sem cenário escuro. |
| 180 | [Color Bends](https://www.reactbits.dev/backgrounds/color-bends) | Não entra | Era o fundo anterior, pouco relacionado ao pedido. |
| 181 | [CRT Warp](https://www.reactbits.dev/backgrounds/crt-warp) | Não entra | Curvatura de monitor remete a equipamento antigo. |
| 182 | [Dark Veil](https://www.reactbits.dev/backgrounds/dark-veil) | Não entra | O véu escuro abandona a luminosidade da marca. |
| 183 | [Dither](https://www.reactbits.dev/backgrounds/dither) | Não entra | Pontilhado diminui precisão visual. |
| 184 | [Dot Field](https://www.reactbits.dev/backgrounds/dot-field) | Não entra | Campo de pontos já descartado. |
| 185 | [Dot Grid](https://www.reactbits.dev/backgrounds/dot-grid) | Não entra | Grade reativa não traduz a nova assinatura. |
| 186 | [Faulty Terminal](https://www.reactbits.dev/backgrounds/faulty-terminal) | Não entra | Terminal em falha comunica indisponibilidade. |
| 187 | [Ferrofluid](https://www.reactbits.dev/backgrounds/ferrofluid) | Não entra | Líquido magnético pesa sobre a composição. |
| 188 | [Floating Lines](https://www.reactbits.dev/backgrounds/floating-lines) | Talvez | Linhas finas poderiam ligar títulos, sem virar nova trama. |
| 189 | [Flux Lines](https://www.reactbits.dev/backgrounds/flux-lines) | Não entra | Magnetismo turbulento rouba a atenção das escolhas. |
| 190 | [Galaxy](https://www.reactbits.dev/backgrounds/galaxy) | Não entra | Estrelas transformam a página em ficção científica. |
| 191 | [Ghost Fibers](https://www.reactbits.dev/backgrounds/ghost-fibers) | Talvez | Fibras podem lembrar papel, mas têm detalhe excessivo. |
| 192 | [Gradient ASCII](https://www.reactbits.dev/backgrounds/gradient-ascii) | Não entra | ASCII volta à linguagem de programação. |
| 193 | [Gradient Blinds](https://www.reactbits.dev/backgrounds/gradient-blinds) | Talvez | Persianas próximas da dobra, sem necessidade de holofote. |
| 194 | [Gradient Waves](https://www.reactbits.dev/backgrounds/gradient-waves) | Talvez | Ondas acetinadas servem à luz, sem segunda superfície. |
| 195 | [Grainient](https://www.reactbits.dev/backgrounds/grainient) | Não entra | Textura anterior já não diferencia a abertura. |
| 196 | [Grid Distortion](https://www.reactbits.dev/backgrounds/grid-distortion) | Não entra | Não distorcer cenas nem texto do filme. |
| 197 | [Grid Motion](https://www.reactbits.dev/backgrounds/grid-motion) | Não entra | Parede de telas repetiria a galeria antiga. |
| 198 | [Grid Scan](https://www.reactbits.dev/backgrounds/grid-scan) | Não entra | Varredura espacial parece monitoramento. |
| 199 | [Heatwave](https://www.reactbits.dev/backgrounds/heatwave) | Não entra | Calor não descreve o trabalho. |
| 200 | [Holo Mosaic](https://www.reactbits.dev/backgrounds/holo-mosaic) | Não entra | Mosaico holográfico acrescenta cores fora da marca. |
| 201 | [Hyperspeed](https://www.reactbits.dev/backgrounds/hyperspeed) | Não entra | Velocidade de estrada contraria a leitura cuidadosa. |
| 202 | [Iridescence](https://www.reactbits.dev/backgrounds/iridescence) | Não entra | Reflexos multicoloridos desviam do cobre. |
| 203 | [Letter Glitch](https://www.reactbits.dev/backgrounds/letter-glitch) | Não entra | Letras embaralhadas pareciam erro de carregamento. |
| 204 | [Lightfall](https://www.reactbits.dev/backgrounds/lightfall) | Não entra | Túnel cria deslocamento desnecessário. |
| 205 | [Lightning](https://www.reactbits.dev/backgrounds/lightning) | Não entra | Relâmpagos interrompem leitura e foco. |
| 206 | [Light Pillar](https://www.reactbits.dev/backgrounds/light-pillar) | Não entra | Coluna central divide o título. |
| 207 | [Light Rays](https://www.reactbits.dev/backgrounds/light-rays) | Não entra | Raios já compunham a versão anterior do filme. |
| 208 | [Light Tunnel](https://www.reactbits.dev/backgrounds/light-tunnel) | Não entra | Túnel luminoso não orienta a próxima decisão. |
| 209 | [Line Spiral](https://www.reactbits.dev/backgrounds/line-spiral) | Não entra | Espiral infinita contradiz um processo com destino. |
| 210 | [Line Waves](https://www.reactbits.dev/backgrounds/line-waves) | Talvez | Uma faixa de luz pode acompanhar um vinco. |
| 211 | [Liquid Chrome](https://www.reactbits.dev/backgrounds/liquid-chrome) | Não entra | Cromo líquido retomaria o nó. |
| 212 | [Liquid Ether](https://www.reactbits.dev/backgrounds/liquid-ether) | Não entra | Fluido sem forma não ilustra a regra. |
| 213 | [Magic Rings](https://www.reactbits.dev/backgrounds/magic-rings) | Não entra | Círculos repetem as órbitas rejeitadas. |
| 214 | [Magnet Lines](https://www.reactbits.dev/backgrounds/magnet-lines) | Talvez | Direção do ponteiro é útil, dezenas de bússolas não. |
| 215 | [Micro Slats](https://www.reactbits.dev/backgrounds/micro-slats) | Entra | Lâminas sucessivas se inclinam em onda no fundo e respondem ao gesto. |
| 216 | [Molten Metal](https://www.reactbits.dev/backgrounds/molten-metal) | Não entra | Metal fundido traz brilho e contraste agressivos. |
| 217 | [Neon Glyphs](https://www.reactbits.dev/backgrounds/neon-glyphs) | Não entra | Símbolos neon não têm função semântica. |
| 218 | [Orb](https://www.reactbits.dev/backgrounds/orb) | Não entra | Sai o anel anterior, entram mudanças funcionais do painel. |
| 219 | [Particle Rays](https://www.reactbits.dev/backgrounds/particle-rays) | Não entra | Feixes de partículas competem com as lâminas. |
| 220 | [Particles](https://www.reactbits.dev/backgrounds/particles) | Não entra | Poeira móvel sem papel narrativo. |
| 221 | [Pattern Waves](https://www.reactbits.dev/backgrounds/pattern-waves) | Talvez | Padronagem discreta seria opção para separadores estáticos. |
| 222 | [Pixel Blast](https://www.reactbits.dev/backgrounds/pixel-blast) | Não entra | Nuvens digitais diminuem a percepção artesanal. |
| 223 | [Pixel Snow](https://www.reactbits.dev/backgrounds/pixel-snow) | Não entra | Neve é sazonal e fora de contexto. |
| 224 | [Plasma](https://www.reactbits.dev/backgrounds/plasma) | Talvez | Sombra de tecido caberia na dobra, sem shader separado. |
| 225 | [Plasma Wave](https://www.reactbits.dev/backgrounds/plasma-wave) | Não entra | Duas ondas entrelaçadas repetem o nó. |
| 226 | [Prism](https://www.reactbits.dev/backgrounds/prism) | Não entra | Prisma acrescenta espectro à cor única. |
| 227 | [Prismatic Burst](https://www.reactbits.dev/backgrounds/prismatic-burst) | Não entra | Explosão de luz não informa uma ação. |
| 228 | [Radar](https://www.reactbits.dev/backgrounds/radar) | Não entra | Radar sugere rastreamento. |
| 229 | [Ripple Grid](https://www.reactbits.dev/backgrounds/ripple-grid) | Não entra | Ondas em grade conflitam com a régua de leitura. |
| 230 | [Scanner](https://www.reactbits.dev/backgrounds/scanner) | Não entra | Varredura sugeriria análise de dados reais. |
| 231 | [Shape Grid](https://www.reactbits.dev/backgrounds/shape-grid) | Não entra | Outra malha de formas decorativas. |
| 232 | [Shape Waves](https://www.reactbits.dev/backgrounds/shape-waves) | Não entra | Misturar figuras elimina o motivo único. |
| 233 | [Side Rays](https://www.reactbits.dev/backgrounds/side-rays) | Talvez | Luz lateral é boa referência de volume estático. |
| 234 | [Silk](https://www.reactbits.dev/backgrounds/silk) | Talvez | Seda é alternativa tátil, mais fluida que o papel escolhido. |
| 235 | [Sliced Waves](https://www.reactbits.dev/backgrounds/sliced-waves) | Entra | Fatias em profundidade formam a escultura que muda com o pedido. |
| 236 | [Soft Aurora](https://www.reactbits.dev/backgrounds/soft-aurora) | Não entra | Aurora suave seria um plano abstrato sem história. |
| 237 | [Threads](https://www.reactbits.dev/backgrounds/threads) | Não entra | A trama já foi o gesto anterior. |
| 238 | [Topography](https://www.reactbits.dev/backgrounds/topography) | Talvez | Curvas de nível explicariam caminhos, mas pedem outra metáfora. |
| 239 | [Waves](https://www.reactbits.dev/backgrounds/waves) | Não entra | Ondulação de linhas se aproxima demais da abertura anterior. |
| 240 | [Web Threads](https://www.reactbits.dev/backgrounds/web-threads) | Não entra | Fios convergentes repetem a identidade que está saindo. |

## 4. Registro posterior à implementação

### O que mudou na revisão de arte

O primeiro estudo da abertura ainda parecia um objeto que só girava. Diferenciei três estados controláveis da mesma pilha de folhas. O pedido chega em um volume enrolado, a regra alinha as folhas e a decisão abre dois braços. A extensão projetada de cada folha limita o enquadramento. Aumentei a distância entre letras e reservei área para a escultura no tablet.

Os recibos dos exemplos eram intercambiáveis. Desenhei uma casa dobrada, uma agenda de mesa e um painel ao sol para distinguir as tarefas antes da leitura. Troquei a repetição de cartões por uma página dupla, uma oficina em grafite, um comprovante destacável e uma pauta de perguntas. No celular o método se lê em sequência. No zoom mais estreito, os setores se empilham e os campos de empresa e tarefa crescem para caber o texto.

| Área | Adaptação aplicada | Ação |
|---|---|---|
| Topo | Staggered Menu | Menu com Escape, foco, índice ativo, pausa rotulada e régua de progresso. |
| Abertura | Fold Text, Micro Slats e Sliced Waves | O título abre uma vez. A escultura e a trama usam o mesmo relógio. As setas também mudam a forma em repouso. |
| Problema e filme | Vinco próprio e Scroll Expand | A comparação abre pelo eixo central. Só a prévia muda de moldura, com o filme, as legendas e os controles originais preservados. |
| Método | Agent Relay | Quatro capítulos, mensagem contextual e dois caminhos escolhidos pelo visitante. O K marca a decisão. |
| Setores | Rubber Segment | Responsável, horário e documentos alteram três resultados locais. Ramo e tarefa seguem para o formulário, com edição. |
| FAQ | Abertura nativa com recorte da resposta | Cinco perguntas independentes. Foco pelas setas, Home e End. |
| Relato | Spring Check e Status Mark | Confirmação visual das escolhas e das etapas concluídas. Editar, copiar e baixar funcionam localmente. |

As nove adaptações são implementações específicas para HTML, CSS, SVG, Canvas 2D e JavaScript. Não há instalação nova nem cópia de uma biblioteca inteira. Confira a [licença](site/assets/react-bits-LICENSE.txt). O Stepper, as órbitas e o cursor personalizado competiam com a decisão da equipe. A galeria antiga foi substituída pelas três tarefas. O vídeo não foi modificado. Os arquivos legados continuam no projeto sem importação nesta página.

### Prova local

- Comparei os caminhos do catálogo com os do relatório. Os mesmos 240 endereços aparecem nos dois conjuntos, sem ausências. Os motivos são editoriais. Não são pareceres sobre o desempenho de 240 implementações.
- Chrome em modo automatizado com a página animada. Percurso por rolagem até o rodapé em 390 × 844, 768 × 1024, 1366 × 820 e 1920 × 1080. Verifiquei fontes carregadas, pausa e retomada do canvas, menu móvel, navegação, controles da escultura, reprodução por ação, pausa do vídeo, busca no tempo e carregamento da faixa de legendas.
- Testei os quatro capítulos, os dois ramos, anterior e próxima, todos os controles das três demonstrações, seleção de setor no relato, as cinco perguntas, CTAs, retorno ao topo e movimento reduzido. Verifiquei rótulos, foco, toque emulado e teclas. A revisão detectou alvos pequenos a 320 px. Corrigi o espaço das setas e da pausa e conferi larguras intermediárias de 320 a 1920 px.
- Para reflow a 200%, repeti o percurso com a metade das dimensões em CSS e escala de dispositivo 2 (683 × 410 e 195 × 422). Também conferi a ampliação por pinça emulada em 390 px com escala 2 em 11 áreas. Este teste é distinto de usar o menu de zoom do navegador. Após ajustar o último campo, repeti a sequência completa em 390 e 195 px e o preenchimento por teclado nas seis larguras. Sem rolagem horizontal da página nas larguras verificadas.
- Conferi numericamente pares de cor, entre eles cobre sobre marfim (5,58:1), grafite secundário sobre pêssego (5,95:1) e texto de exemplo dos campos sobre branco (5,34:1). Escureci o cobre na área do formulário. Não houve certificação formal de acessibilidade nem teste em aparelho físico, Safari ou leitor de tela.
- Na prévia local, HTML e recursos iniciais somaram cerca de 439 kB decodificados, incluindo 304 kB da capa. O MP4 ficou fora da carga inicial. A abertura limita atualização e resolução, reduz as folhas de 108 para 72 em tela compacta ou toque e suspende o desenho fora da seção e na aba oculta. Em amostras locais de 2,2 s, o percentil 95 do intervalo entre callbacks do navegador ficou perto de 11 ms. Houve dois intervalos acima de 50 ms em desktop e nenhum na janela móvel emulada. Isso não mede a taxa de desenho do canvas nem substitui telemetria em aparelhos reais.
- Executei [percurso](tools/dobra.cjs), [formulário](tools/contato.cjs) e [servidor](tools/relatos.mjs). Capturas locais em `review/dobra/`. A cópia foi conferida por interceptação da API, sem sobrescrever a área de transferência do computador. Comparei o conteúdo com o arquivo baixado. Verifiquei validação, textos extensos, revisão, três edições e repetição após falha parcial em transporte de teste. As rotas de e-mail e WhatsApp foram verificadas com configurações de teste sem abrir os aplicativos.
- **Pendente para conversão real.** Não há destino empresarial confirmado em [contato.js](site/contato.js). A prévia indica indisponibilidade e oferece cópia e download. Para ativar um canal, é preciso o WhatsApp ou e-mail público oficial, ou a URL HTTPS de um serviço configurado conforme [Contato](docs/contato.md). Não houve envio real, publicação ou alteração do GitHub.

## 5. Migração posterior para React

O registro acima descreve a reconstrução anterior à migração. A versão local agora usa React e React DOM 19.3.1, com scheduler como dependência transitiva. O esbuild existente gera a aplicação para o navegador e a página pré-renderizada. O [guia atualizado](docs/landing.md) indica os arquivos de edição. O pacote JavaScript gerado mede aproximadamente 270 kB sem compressão e 85 kB com gzip em teste local. Os valores de carga da seção 4 pertencem à versão anterior.

Repeti os percursos em 390, 768, 1366 e 1920 px, com reflow em 195 e 683 px, controles de pausa e teclado, validação e revisão do relato. Conferi também a hidratação no subdiretório do Pages, navegação direta para uma clínica, permanência das escolhas e presença de conteúdo no HTML com o JavaScript desativado. Sem publicação ou envio real.