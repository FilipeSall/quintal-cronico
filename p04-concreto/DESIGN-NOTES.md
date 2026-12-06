# 04 — Concreto Onírico: notas de design

## Tese
O concreto de Brasília sonhado. A página abre numa grade de laje rígida (poema concreto, placa de eixo, blocos de superquadra) e afrouxa faixa a faixa: Projetos alinhado, Histórias com rotações de 0,4–1,5° e a lista "Mais para trás" em degraus de módulo inteiro, Sobre com letras derivando e blocos sobrepostos, Contato e rodapé soltos. A regra da progressão: ou o deslocamento é grande e intencional (módulo inteiro, rotação clara), ou não existe; recuos de 10–30px foram eliminados porque liam como erro. A grade de juntas continua rígida ao fundo; quem se solta é o conteúdo.

## Paleta (contraste medido, WCAG)
| Token | Hex | Papel | Contraste |
|---|---|---|---|
| concreto | #C9C7C0 | superfície | tinta sobre ele 12,25:1 |
| concreto-claro | #D8D6D0 | laje, quadros, hover | tinta 14,26:1 |
| tinta | #00020B | texto, fios, placa | concreto sobre ela 12,25:1 |
| tinta-suave | #3A3B40 | texto secundário | 6,60:1 no concreto |
| azul azulejo | #1D3FA0 | campo (Bloco B, tese), poema sonhado, seleção, foco | branco 9,25:1; sobre concreto 5,47:1 |
| rosa | #B3122E | campo (Samarcanda), botão play, rosa | branco 6,90:1; sobre concreto 4,08:1, então só em campo ou forma, nunca como texto |
| rosa-funda | #8E1028 | texto vermelho sobre concreto, erros | 5,51:1 (6,41:1 na laje) |
| rosa-claro / azul-claro | #F2D9DD / #D9E0F5 | texto secundário dentro dos campos | 5,17:1 / 7,02:1 |
| juntas | tinta a 12% (verticais), 7% (horizontais), 34% (células) | estrutura | decorativo |
No rodapé escuro: #A9A7A0 (8,61:1), azul #6F86D6 (5,98:1), rosa #E0405A (4,98:1).

## Tipografia
- Jost (linhagem Futura da poesia concreta) para estrutura e poemas: caixa-alta espaçada (0,14–0,22em) em placas, rótulos e botões; caixa-baixa leve (300) nos poemas.
- Spectral itálico só para a voz literária: trechos, subtítulos dos posts, comentários de leitores.
- Escala: corpo `clamp(1.0625rem, .98rem + .3vw, 1.1875rem)`/1.6; rótulo .8125rem; h3 `clamp(1.625rem, 1.15rem + 1.9vw, 2.625rem)`; h2 `clamp(2.5rem, 1.3rem + 4.6vw, 5.25rem)` caixa-alta; letra do poema = 74% da célula (`100cqi / 7 * .74`, container query), ~86px a 1440; palavras do manifesto até 9rem.
- Medida: parágrafos limitados a 42–62ch.

## Grade e espaçamento
- 12 módulos dentro de `min(100% - 2·margem, 90rem)`, margem `clamp(1rem, 4.2vw, 4.5rem)`, sem gap: as juntas verticais (overlay fixo) caem exatamente nas bordas das colunas; no mobile aparecem 6.
- Juntas horizontais a cada 7,5rem (6rem no mobile) e, dentro de cada módulo, 4 tábuas de fôrma (`--tabua` = módulo/4) com junta fina de 1px.
- No desktop, as 7 células do poema ocupam 7 colunas da página e coincidem com as juntas.
- Respiro interno `clamp(.75rem, 1.4vw, 1.25rem)`; seções `clamp(4rem, 7.5vw, 7rem)`; blocos `clamp(4.5rem, 9vw, 8rem)`.

## Imagens
Capas reais sempre inteiras (4:5), com fio de 2px em tinta. As placas de contexto (lambe-lambe do Bloco B, pôster do vídeo, galeria de "Artefato Bidimensional") são montagens com a capa real aplicada sobre uma foto neutra de concreto, nunca colagens inventadas; nas Histórias elas giram e ganham sombra difusa (offset vertical, blur grande). A foto do hero fica num quadro de laje (concreto-claro + fio + legenda em placa). Miniaturas da lista com `alt=""`, porque o título vem ao lado e a mesma capa já tem alt descritivo na grade de Colagens. Abaixo da dobra: `loading="lazy"`, sempre com width/height.

## Botões e links
- Botão tinta: fundo tinta e texto concreto; no hover vira azul; a seta anda 3–4px na direção dela.
- Botão fio: só o contorno de 2px; no hover enche de rosa com texto branco.
- Botão claro (dentro dos campos): contorno branco; no hover enche de branco.
- Links: sublinhado de 2px com `text-underline-offset: .22em`; no hover o sublinhado vira rosa e engrossa para 3px.
- Foco: contorno de 3px em azul, ou branco sobre campos, placa e rodapé. Sem cantos arredondados, exceto o rádio (círculo, como o furo do cobogó).

## Elementos gráficos e iconografia
Setas de placa, play, pausa e fechar desenhadas em SVG (`<symbol>`), traço 2,25 com ponta quadrada; a placa gira as setas (0°, 45°, 90°, 135°). Faixa de cobogó original (módulo 120px: furo circular central, quartos de círculo nos cantos, losangos nas bordas, junta de 1px, sombra interna deslocada) sobre o azul. Mapa esquemático do circuito (dois eixos, quadras, seis QR, caminho tracejado). Rosa geométrica de quadrados girados reduzida a um único módulo da grade (célula quadrada com junta de 1px, sem caule): no desktop fica na coluna 1, alinhada ao pé da laje-formulário; no tablet e no mobile, abaixo dela. Não invade mais o rodapé. Placas de bloco A–D.

## Texturas
Tom chapado #C9C7C0 com juntas de fôrma de tábua desenhadas em CSS puro (três `repeating-linear-gradient`): junta de módulo a 7%, junta de tábua de 1px a 4,5% e variação mínima entre tábuas num ciclo de três (branco a 3,5%, nada, tinta a 1%), que não coincide com o módulo e por isso não vira listra regular. Sem feTurbulence: o ruído anterior rendia "nuvens de render" e, no tablet, um veio horizontal que escurecia o fundo para ~#ACABA6. Tom medido em área vazia: #C9C7C0 a 1440, 1024 e 768; #C8C6C0 a 390.

## Movimento
O único momento autoral é o poema do hero. Ele permuta QUINTAL/CRÔNICO ⇄ "sonhei / ou vivi" célula a célula, em ordem aleatória: cada célula inverte para tinta por 120ms e troca a letra, sem deslizar. O ciclo é 6,2s acordado e 3,6s sonhando, e um clique no poema força a troca. A água é um feDisplacementMap localizado no ponteiro por um fePointLight usado como máscara, com escala proporcional à velocidade e decaindo até 0. O filtro só entra enquanto há movimento e o hero está visível. Fora isso, só transições de hover com `cubic-bezier(.16,1,.3,1)`.
Como se degrada: `prefers-reduced-motion` deixa o poema estático em QUINTAL CRÔNICO, sem água, sem permutação e sem botão de pausa. Sem JS, o poema fica estático e o resto funciona por âncora. O botão "Pausar o poema" atende WCAG 2.2.2. O ciclo para fora da viewport e em aba oculta.

## Composição e personalidade
Placa monumental no topo; títulos de seção em caixa-alta sobre fio de 2px; vermelho e azul só como notas grandes e raras (Bloco B, Samarcanda, tese, play, rosa). Personalidade: mineral, precisa e seca no começo; no fim, de madrugada (o rodapé em tinta), com as letras de "quintal crônico" caindo.

## Imagens temporárias (substituir por material real)
- `assets/gen/brutal-pilotis.webp` (hero) e `assets/gen/quarto-0420.webp` (Sobre): geradas por Codex gpt-6-luna.
- `p04-concreto/assets/lambe-relato-de-campo.webp` (Bloco B), `projecao-deja-vu.webp` (pôster do vídeo) e `galeria-artefato.webp` (Últimas quintas, Artefato Bidimensional): montagens temporárias com as capas reais de Relato de Campo, Déjà-Vu e Artefato Bidimensional aplicadas com ImageMagick (perspectiva, multiplicação pela luz e textura do suporte) sobre fotos neutras geradas por Codex gpt-6-luna com o cartaz, a projeção e a moldura em branco. Proveniência completa em `<arquivo>.webp.txt`. O QR do lambe é esquemático e não funciona.
- As capas de `assets/substack/` são reais.

## Para o Design System
Tokens de cor e de contraste acima; a escala tipográfica; o padrão `--deriva` (multiplicador de rotação, 1 no desktop e .5 no mobile) para dosar a progressão; placas (bloco e eixo); botões tinta, fio e claro; o campo de formulário de 2px; os símbolos SVG; o padrão de cobogó; o overlay de juntas.

## Riscos honestos
- A progressão rotaciona texto real (até 3°). Conferido a 390px com DPR 3: o texto girado fica nítido; só em telas de DPR 1 a borda das letras serrilha um pouco.
- "Eixo das quintas · 4h20" e a legenda do hero são microcopy autoral, não fatos; o cliente precisa validar.
- O efeito de água usa lighting de SVG: o custo é baixo e localizado, mas não foi medido em celular fraco.
- Pendências do `impeccable detect` (mesmas 24 da versão anterior): "cramped-padding" (falsos positivos em elementos com padding via `clamp`/variável e no link esticado da lista), um "tight-leading" 1.15 em texto display e as listras de junta (intencionais, pedidas pelo contrato; o ignore existe para `style.css`, mas o detector reporta o achado no `index.html`).
- Navegação no mobile: linha única de 48px de altura, sem as setas; cabe inteira de 360px para cima. Abaixo disso (320px) a linha rola na horizontal, sem barra visível.
- O resumo de Samarcanda e as descrições de projeto são [texto de protótipo] de `shared/content.md`.
