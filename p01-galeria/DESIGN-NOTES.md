# Protótipo 01 — Sala Escura (Galeria Psicodélica)

## Tese
Uma galeria à noite em que o visitante carrega a luz. A interface é parede, etiqueta e silêncio; toda a saturação vem das colagens. Cada obra tem uma parede só, com ficha técnica de museu.

## Paleta (contraste medido, WCAG 2.1)
| papel | hex | uso | contraste |
|---|---|---|---|
| primária: parede | `#00020B` | fundo de tudo, exceto o rodapé | — |
| texto: osso | `#E9E5DC` | títulos e corpo | 16,5:1 sobre a parede |
| secundária: cinza lilás | `#A3A0AE` | apoio, etiquetas, datas | 8,1:1 |
| cinza lilás de borda | `#8D8A99` | linhas dos campos do formulário | 6,1:1 (≥3:1 exigido) |
| destaque: luz quente | `#F4E3C1` | só como luz: spot, foco, hover, botão principal, erro | 16,4:1; texto parede sobre luz 16,4:1 |
| montante | `#000000` | chumbo da vidraça, fundo de obra | osso sobre preto 16,7:1 |
| rodapé aceso | `#E9E5DC` + texto `#00020B`/`#3A3847` | "Saída" | 16,5:1 / 9,1:1 |
Filetes: osso a 16% e 34% de opacidade. Sem gradientes decorativos; os dois radiais existentes são a própria luz.

## Tipografia
- Bodoni Moda (romano) em títulos; itálico só em subtítulos literais do Substack e nas citações do manifesto (é a voz do autor).
- Citações (trechos da Leitura, destaques da semana, manifesto) em peso 500 com `font-optical-sizing: none`, para usar o desenho de texto da Bodoni e não o hairline de display no escuro. A Leitura mostra só dois trechos de Samarcanda, em corpo maior (`clamp(1.5rem, 1.15rem + 1.4vw, 2.375rem)`, medida 24ch).
- Schibsted Grotesk em corpo, etiquetas, botões e formulário.
- Escala: display `clamp(3.25rem, 2rem + 5.6vw, 6rem)` · sala `clamp(2.75rem, 1.7rem + 4.2vw, 5rem)` · obra `clamp(2.125rem, 1.5rem + 2.5vw, 3.5rem)` · citação `clamp(1.375rem, 1.1rem + 1.1vw, 2rem)` · lead `clamp(1.25rem, 1.08rem + 0.7vw, 1.625rem)` · corpo `1.0625rem/1.62` · etiqueta `0.8125rem`.
- Tracking só negativo em display (-0.03em no máximo). Algarismos tabulares só em `<time>` (aplicar `tnum` à etiqueta inteira espaçava vírgulas: a Schibsted tem pontuação tabular).
- Medida: corpo 52–62ch, citações 26–30ch.

## Grid e espaçamento
- 12 colunas, `max-width: 100rem`, margem `clamp(1.25rem, 5vw, 6rem)`, gutter `clamp(1rem, 2.5vw, 2.5rem)`. Abaixo de 768 px vira coluna única (bloco).
- Ritmo entre salas `--ritmo: clamp(7rem, 4rem + 12vw, 15rem)` (mobile 5,5–8rem). Uma obra por parede; o espaço negativo é o material.
- A abertura "Salas" é a legenda da vista de instalação: título à esquerda, intro à direita alinhada pela base, e a vista logo abaixo (2–3,5rem), sem o vão de ritmo entre as duas.
- Navegação: rótulo principal Projetos / Histórias / Sobre / Contato; o nome da sala (Salas, Leitura, Texto de parede, Livro de visitas) vem embaixo, em lilás e menor.
- Composições assimétricas: Artefatos em sangria + texto em duas colunas; Circuito texto à esquerda e obra vertical à direita; destaques da semana alternam lado e tamanho (4, 3 e 5 colunas).

## Imagens
- Colagens nunca são recortadas por máscara de forma; só `object-fit: cover` nos painéis da vidraça.
- Repouso escuro e cor plena ao se aproximar: hero (lanterna, 7% no desktop; 36% de brilho e 70% de saturação em toque ou tela estreita), vidraça do acervo e miniaturas do catálogo (40% de brilho, 50% de saturação: a obra se lê apagada, não some), obras que emergem ao entrar na viewport.
- Etiqueta de museu igual em toda obra do acervo: título em negrito e data completa embaixo.
- `width`/`height` em todas; hero com `fetchpriority="high"` e preload; o resto `loading="lazy"`.

## Botões e links
- `botao--luz`: fundo luz, texto parede; hover clareia (`#FBEFD6`), ativo escurece (`#E6D3AE`).
- `botao--contorno`: filete osso 55%; hover borda e texto em luz e véu de luz a 6%.
- Link: sublinhado 1px, offset 0,24em, hover em luz. `link-seta` usa seta SVG autoral via máscara.
- Foco: contorno 2px luz, offset 4px (no rodapé aceso, contorno parede). Cantos retos em tudo.

## Elementos gráficos, ícones e textura
- Etiqueta de parede: título em negrito + linhas finas em lilás, filete superior.
- Lâmpadas: círculo de 0,7rem — apagado (contorno), aceso (luz), tracejado = "em desenvolvimento".
- Ícones SVG autorais, traço 1,2–1,5: planta baixa (botão Planta), play, seta, alerta quadrado. Nenhum emoji ou glifo unicode como ícone.
- Textura: ruído fractal de 3–6% sobre a parede (SVG inline), estático.

## Movimento (só luz, nada desliza)
- Easing único `cubic-bezier(0.16, 1, 0.3, 1)` (exponencial de saída).
- Abertura: quando a colagem decodifica, a sala apaga em 2,4s e fica só o spot.
- Lanterna: máscara radial em dois lobos (`mask-image`) com inércia exponencial (constante de 260 ms), raio que respira ±3% e segundo lobo deslocado → borda macia e irregular. Também ilumina a parede (radial a 8,5%).
- Obras emergem do escuro por `filter` ao entrar na viewport (1,6s). Vidraça e catálogo acendem em 0,9–1,1s. Rodapé "acende as luzes" (2,2s).
- Sem rolagem suave: a âncora salta, coerente com "nada desliza".

## Degradação
- Sem JS: obra totalmente iluminada, sem dica nem interruptor; planta visível como lista; formulário com validação nativa.
- `prefers-reduced-motion`: sala acesa, sem deriva, sem emergência, vidraça em cor plena, transições a 0,01ms.
- Toque: a sala abre na meia-luz (colagem a 36%) e a lanterna deriva sozinha (Lissajous lento, ~30s por ciclo), segue o toque e retoma a deriva 2,8s depois.
- Mobile (< 768 px): a primeira dobra em 390×844 mostra título, definição, colagem (42svh), etiqueta e "Entrar na exposição"; o texto de apoio e o interruptor vêm depois (ordem visual por `display: contents` + `order`, sem elemento focável fora de ordem).
- Acervo no toque (sem hover): cada linha de painéis acende ao cruzar a faixa central da tela (IntersectionObserver, faixa de 12% da altura). Com reduced-motion o acervo já fica em cor plena e o observador não roda.
- O laço de `requestAnimationFrame` pausa fora da tela (IntersectionObserver), em aba oculta e com o interruptor "Acender a sala" ligado. Não há canvas (DPR irrelevante).

## Princípios de composição e personalidade
Silêncio de museu, ironia na etiqueta ("A luz desta sala ainda não foi ligada"), segunda pessoa na dica da lanterna. Nenhum card, nenhum rótulo acima de título, nenhuma numeração decorativa.

## Imagens temporárias a substituir
As três cenas foram refeitas a partir das capas reais do Substack, para que toda cor venha das colagens: `codex exec -m gpt-6-luna` com a capa real como imagem de entrada, pedindo cena neutra quase preta e só a luz creme; depois `magick` para recorte e webp. A colagem dentro de cada cena foi re-renderizada pelo modelo (fiel em composição e cor, não pixel a pixel). Proveniência completa (thread, prompt, capa) no `.webp.txt` de cada arquivo.
- `p01-galeria/assets/instalacao-relato-de-campo.webp` — vista de instalação de Artefatos Bidimensionais, com a capa *Relato de Campo* (substitui `assets/gen/galeria-sala.webp`).
- `p01-galeria/assets/lambe-samarcanda.webp` — lambe-lambe do Livro expandido em circuito, com a capa *Samarcanda*; o QR é decorativo (substitui `assets/gen/circuito-lambe.webp`).
- `p01-galeria/assets/projecao-deja-vu.webp` — cartaz da Sala de projeção, com a capa *Déjà-Vu* projetada numa empena (substitui `assets/gen/projecao-fachada.webp`).
Os arquivos antigos de `assets/gen/` continuam lá (são compartilhados), mas este protótipo não os usa mais.
Capas do Substack e avatar são material real do cliente. Textos marcados como [texto de protótipo] em `shared/content.md` (resumo de Samarcanda, frentes, manifesto, contato) precisam de validação.

## Levar para o Design System final
Tokens de cor e luz; escala tipográfica acima; etiqueta de parede; lâmpada de estado; padrão "apagado → aceso" para coleções; foco em luz; formulário com erros que nomeiam problema e saída; o rodapé que acende.

## Riscos honestos
- A lanterna esconde ~90% da obra de quem não move o ponteiro; mitigado pelo interruptor, pelo ponto de descanso sobre o cavalo e pela mesma colagem inteira na Leitura. Testar com o cliente.
- Painéis da vidraça apagados em repouso podem ler como "conteúdo desativado" em tela pequena; no toque, acendem quando passam pela faixa central da tela.
- `mask-image` com custom properties repinta a imagem a cada quadro: leve em desktop, a medir em Android de entrada.
- A planta fixa cobre parte do conteúdo durante a rolagem (placa sólida); em 1024 px a faixa horizontal ocupa ~60% da largura.
- `impeccable detect` em modo arquivo (sem render) acusa 9 avisos de leading/padding que não existem no render (o modo arquivo não resolve `clamp()`); em modo URL (1440, 1024, 768, 390) retorna 0.
- As cenas temporárias mostram as colagens redesenhadas por IA: servem para decidir a direção, não para publicar. Trocar por fotos reais (instalação, lambe na rua, projeção) antes de ir ao ar.
