# 03 · 04h20 (Portal Imersivo) — notas de design

## Tese
Entrar no Quintal Crônico é adormecer às 4h20 de uma quinta-feira. A rolagem é a descida da vigília ao sonho e o despertar: vigília (relógio) → limbo (Sobre) → quartos do sonho (Projetos) → diário de sonhos (Histórias) → despertar às 04:21 (Contato). A obra é a psicodelia; a interface é a noite quieta em volta dela.

## Paleta (contraste medido sobre #00020B, fórmula WCAG)
| token | hex | papel | contraste |
|---|---|---|---|
| noite | #00020B | fundo, texto de botão claro | — |
| índigo | #0C1240 | névoa do shader, campos do formulário | — |
| tinta | #ECE6DA | texto principal, botões preenchidos | 16,7:1 |
| tinta-suave | #ABA8C4 | apoio, datas, legendas | 9,0:1 |
| luar | #C9C3FF | foco, seleção, sublinhado, hover, rádio marcado | 12,6:1 |
| alerta | #FFB38A | erros do formulário (sempre com ícone + texto) | 11,9:1 |
| LED | #FF4B2B | exclusivo do relógio de sete segmentos | 6,2:1 |
| fio | #2A2E5C | linhas de 1px, scrollbar | decorativo |
| bruma / magenta | #2E336B / #D43F8D | só dentro do shader: veios em bruma índigo, magenta como único acento (até 55% da mistura) | — |

Garantia de contraste sem caixas: o fragment shader limita o pico de cada pixel a 0,22 preservando o matiz (pior caso teórico #383838). Sobre ele, tinta = 9,4:1 e tinta-suave = 5,1:1, então nenhum texto precisa de painel. Não há mais "caixa-noite": os blocos de texto em área de sonho usam só um véu sem borda (`.veu`, text-shadow escuro de 1px + desfoque de 1,4em) e o shader escurece a coluna central (máscara radial de leitura, até 50%). Medido na captura de pico (Colagens, 1440×900): fundo com canal máximo 0,13 contra 0,36 antes (≈37%).

## Tipografia
- Instrument Serif (narração, títulos, citações; itálico = voz do narrador/sonho). Figtree (interface, corpo, rótulos).
- Escala fluida: −1 `clamp(.82rem….9rem)` · 0 `clamp(1rem…1.125rem)` · 1 `clamp(1.2rem…1.5rem)` · 2 `clamp(1.5rem…2.25rem)` · 3 `clamp(2rem…3.5rem)` · 4 `clamp(2.6rem…5.5rem)`. Frase do hero `clamp(1.85rem…3.4rem)`, 22ch.
- Corpo 1.6; serifas médias 1.3; display 1.08–1.15. Medida 44–62ch. `text-wrap: balance` em títulos, `pretty` em parágrafos. Datas em numerais tabulares.

## Grid e espaçamento
- Coluna única fluida, máximo 78rem (filme 72rem), margem `clamp(1.25rem…4rem)`. Quartos em 2 colunas a partir de 960px (1.15/0.85; livro 1.4/0.8, texto ao lado da imagem, sem sobreposição, já que não há painel atrás do texto). Destaques alternam capa/texto a partir de 720px.
- Escala de espaço 0.5 / 1 / 1.5 / 2.5 / 4rem e respiro entre capítulos `clamp(5rem…10rem)`. Mais espaço acima dos títulos que abaixo.

## Imagens
- Capas reais 4:5 sempre inteiras na faixa, no diário e em Samarcanda; recortes retangulares (escala + transform-origin, sem máscara geométrica) nas camadas de profundidade dos Artefatos: fundo desfocado 3px e escurecido, meio 1.2px, frente nítida com sombra macia deslocada. O deslocamento do parallax é limitado (no máximo 12% da tela para baixo, 50% para cima) para as camadas nunca invadirem o texto vizinho.
- Samarcanda: a capa real lidera, sozinha, com pálpebra e legenda "Capa de Samarcanda, a colagem que saiu com o texto." A placa gerada por IA (jardineiro, cena orientalista) saiu da página.
- Livro em circuito e pôster do vídeo: composições temporárias feitas com ImageMagick a partir das capas reais (`p03-portal/assets/*.webp`, proveniência em `*.webp.txt`). Nada de imagem gerada por IA nesta página.
- Todas com width/height, `loading="lazy"` abaixo da dobra, alt descritivo; capas duplicadas ao lado de um título ficam com alt vazio e link fora da ordem de tabulação.

## Botões e links
- Botão de contorno 1px tinta 55%, raio 2px, min 44–52px. Hover/foco: preenche com tinta, texto noite (expo-out 0.45s). "Fechar os olhos": o ícone de olho aberto vira olho fechado com cílios.
- Botão primário do formulário: preenchido tinta → luar no hover.
- Links: sublinhado 1px luar 55%, offset .24em; hover luar. Foco: contorno luar 2px, offset 4px. Seleção luar/noite, caret luar, scrollbar fina fio/noite.

## Elementos gráficos, ícones, textura
- Relógio de sete segmentos desenhado em SVG (polígonos chanfrados, inclinação −7°). Segmentos apagados a 8% de opacidade: a ausência é desenhada. Brilho por filtro SVG (blur 2.2, 55%). Dois-pontos pisca em degrau (2s) só na vigília.
- Ícones SVG autorais, traço 1.5 (olho aberto/fechado, play, saída, menu, fechar, alerta, envelope).
- Textura única: grão estático de ±0,6% no shader. Sem gradientes na interface; o fundo CSS (degradê vertical noite → #070B2A → noite, sem halo) fica coberto pelo canvas e só aparece sem WebGL.

## Movimento
- Uma assinatura: shader de fluido (fbm com domain warp duplo) dirigido por `u_progress` (rolagem 0→1) e `u_depth` (curva por âncoras de capítulo: 0,07 vigília → 0,3–0,6 limbo → 1 sonho → 0,75–0,42 diário → 0,03 despertar). Velocidade e warp crescem com a profundidade; a intensidade dos veios no pico caiu para ~38% da versão anterior (brilho 0,02 + 0,24·d² contra 0,03 + 0,62·d²), os veios ficaram largos e macios (expoente 6, não 14) para não desenhar contornos, e a névoa índigo também foi reduzida. Quase invisível, como pede o contrato.
- Relógio do hero esmaece, desfoca (até 10px) e encolhe 8% ao descer. Limbo: três quadros sticky de duas frases cada (frase de apoio em tinta-suave + afirmação grande em itálico); a afirmação entra 0,45s depois da frase de apoio, em blur+opacidade (1.2–1.6s expo-out). O título "Sobre o quintal" fica só para leitores de tela (`visualmente-oculto`), para não virar eyebrow repetido. Pálpebras: imagens abrem por clip-path do centro para fora (1.8s). Faixa de colagens desliza na horizontal com a rolagem vertical. Despertar: 04:20 → 04:21 por troca instantânea de segmentos, e o shader para.
- Um único rAF para DOM + shader; shader a ~30fps, render a 0,6× (0,5× em toque), DPR ≤1,5 (≤1 em toque), pausa com visibilitychange e com IntersectionObserver no despertar.

## Composição e personalidade
Uma cena por vez, centro forte, muito preto. As colagens são as únicas coisas saturadas da página; o vermelho só existe no relógio. Voz: frases curtas, ironia leve ("só o pôster sonha", "a porta do quintal fica encostada").

## Degradação
- `prefers-reduced-motion`: um frame estático do shader (profundidade 0,82), sem digitação, sem sticky, sem parallax, faixa vira rolagem horizontal nativa, todo conteúdo visível.
- Sem WebGL: fundo CSS estático (degradê vertical noite/índigo). Sem JS: tudo visível, relógio 04:20, frase completa (failsafe CSS revela a frase após 2,5s se o script falhar), menu mobile vira lista inline, cabeçalho deixa de ser fixo (sem JS ele não ganha fundo ao rolar e cobriria o texto).

## Imagens temporárias (trocar por material real)
`p03-portal/assets/livro-circuito.webp` (Livro em circuito: cinco capas reais coladas como lambe-lambe num muro noturno) e `p03-portal/assets/filme-presente.webp` (pôster do vídeo: recorte 16:9 escurecido da capa de Presente). Ambas montadas com ImageMagick a partir de `assets/substack/`, rotuladas na página como temporárias, proveniência em `.webp.txt` ao lado. Não usadas mais nesta direção: todas as imagens de `assets/gen/`.

## Para o Design System
Tokens de cor/escala/espaço acima; relógio de sete segmentos como componente (`data-digito`, segmentos por variáveis CSS); teto de luminância do shader (0,22) como regra de contraste sobre mídia viva, em vez de painéis; padrão de pálpebra (clip-path) para revelação; entrada de diário datada "Quinta, DD mmm AAAA, 4h20"; formulário-carta com validação nomeando o problema.

## Riscos honestos
- GPU: 15 chamadas de fbm por pixel. Mitigado por resolução reduzida, 30fps e pausas, mas em notebooks fracos o sonho ainda aquece a máquina; considerar 3 oitavas em mobile ou frame pré-renderizado.
- Rolagem: o limbo caiu de ~5,3 para ~3,3 telas (3 quadros); página a 1440×900 foi de 18 430 px para 15 969 px (390: 18 372 → 15 905; 768: 20 432 → 17 499). A faixa de colagens ainda ocupa ~3 telas.
- O véu de text-shadow é leve; a legibilidade depende do teto de 0,22 no shader. Se alguém subir esse teto, volta a precisar de proteção.
- `svh` e sticky têm pequenas diferenças entre navegadores móveis; validado só em Chromium (headless, SwiftShader).
- Itálico serifado no hero é marcado como clichê pelo detector; aqui é a voz citada do narrador, decisão consciente.
