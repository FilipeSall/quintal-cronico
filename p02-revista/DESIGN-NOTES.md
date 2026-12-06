# Protótipo 02: Edição de Quinta (revista experimental)

## Tese
A landing é a edição desta quinta de uma revista cultural impressa: capa, sumário, matéria de capa em página dupla, arquivo, ensaio visual, expediente e cartas à redação. A história é a protagonista; a interface é papel e tinta.

## Paleta (duas tintas + papel)
| Token | Hex | Papel |
|---|---|---|
| `--papel` | #DEDFDA | fundo principal (offset frio, com grão SVG) |
| `--tinta` | #00020B | primária: texto, fios, páginas invertidas |
| `--rosa` | #FF3EA5 | só acento: pull quote sobre tinta, carimbos, capitulares, marca-texto, sublinhados. Nunca preenche caixa de chamada nem título grande. |
| `--rosa-tinta` | #B8005F | rosa legível sobre papel (fólios, erros, "imagem provisória") |
| `--tinta-suave` / `--papel-suave` | #45464E / #A9AAA6 | texto secundário em papel / em tinta |
| `--papel-cupom` | #E8E9E4 | cupom e cartas de leitor |

Contraste medido: tinta/papel 15,46 · rosa/tinta 6,40 (e tinta sobre rosa 6,40) · rosa-tinta/papel 4,89 · rosa-tinta/cupom 5,37 · tinta-suave/papel 7,00 · papel-suave/tinta 8,87. **Rosa puro sobre papel dá 2,42**: nunca é usado como texto no papel, só como fundo (com tinta por cima) ou ornamento.

## Tipografia
- **Anybody** variável (wdth 50–150, wght 100–900). Uma largura por nível hierárquico, em tokens:
  - `--larg-titulo` 70% (peso 800): títulos de seção (h2), título da matéria, títulos de projeto (h3), chamada principal da capa, números do sumário, capitular, "Até quinta.".
  - `--larg-lista` 100% (peso 700–750): chamadas secundárias da capa e títulos de lista (sumário, arquivo, seções do índice).
  - `--larg-rotulo` 112%: rótulos em caixa-alta (cabeça corrente, fólios, botões, carimbos, intertítulos, formulário, navegação).
  - `--larg-legenda` 100%: créditos e legendas.
  - A respiração da largura fica **só no logotipo**: o da capa é encaixado na largura por JS; o da barra respira com a rolagem.
- **Spectral** 300/400/600 + itálico para leitura, subtítulos, citações.
- Escala: corpo `clamp(1.0625rem, .97rem + .42vw, 1.25rem)` (17→20px), entrelinha 1,55; título de seção `clamp(2.75rem, 1.2rem + 5.4vw, 6rem)`; título de projeto `clamp(2.25rem, 1.2rem + 3.6vw, 4.5rem)`; pull quote `clamp(2.375rem, .9rem + 5.8vw, 6rem)`; rótulo .8125rem caixa-alta +0,08em.
- **Logotipo encaixado (JS):** só o logotipo da capa é encaixado na largura do bloco por busca binária no eixo wdth, a partir do corpo `min(11.5vw, 16.5svh, 9.25rem)` (≈93% de largura em 1440). Recalcula no resize. Sem JS, cai em 80% de largura, que cabe em todas as larguras testadas. Os títulos não são mais encaixados: têm largura fixa por nível.
- Medida: corpo 58–68ch; colunas da matéria ≈38ch (convenção de revista, só ≥1200px).

## Grid e espaçamento
Coluna máx. 90rem; margem `clamp(1rem, 4vw, 3.5rem)`; vão `clamp(1rem, 2.4vw, 2.25rem)`; respiro entre páginas `clamp(3.5rem, 7vw, 7.5rem)`. Desktop em 12 colunas assimétricas (7/5 na capa e sumário, 45/55 na página dupla, 6+5 nos projetos). Breakpoints: 720, 840 (navegação da barra aparece), 1024, 1100, 1200, 1280 (capa passa de 6/6 para 7/5). Abaixo de 720 tudo vira coluna única com o mesmo ritmo.

**Primeira dobra:** masthead compacto (respiros de capa, cabeça corrente e linha de data reduzidos, logotipo limitado pela altura da tela). Medido: "Ler a edição" e "Assinar" terminam em y≈802 em 1440×900, 768 em 1280×800 e 722 em 1024×768.

## Imagens
Colagens em cor plena, sem filtro, sem cantos arredondados, sempre com legenda/crédito (Anybody condensada, título em itálico, data). Na matéria a colagem fica em sangria e *sticky* enquanto o texto corre. Imagens geradas recebem o selo "Imagem provisória" na própria legenda. Miniaturas do arquivo em `assets/miniaturas/` (360×450, webp q80).

## Botões e links
- Botão tinta: fundo #00020B, texto papel; hover vira rosa com texto tinta. Botão fio: contorno 2px; hover preenche. Sem raio, sem sombra. `:active` desce 1px.
- Links de texto: sublinhado rosa 0,14em, offset 0,2em; hover vira marca-texto rosa.
- Listas (sumário, arquivo): hover desenha marca-texto rosa sob o título (background-size 0→100%, 0,35–0,4s ease-out expo).
- Foco: contorno 3px tinta (rosa nas páginas invertidas), offset 3px. Inputs ganham véu rosa 12%.

## Elementos gráficos e iconografia
Fios de tinta (1–2px) como estrutura; cabeça corrente "Quintal Crônico · Edição de 3 de dezembro de 2026" + fólio real no canto direito de cada página, inclusive nas quatro páginas do ensaio (p. 12, 14, 16, 18), sempre separado do título pelo fio e pelo respiro (nada de fólio colado acima de título); carimbos rosa girados (Desta quinta, na chamada principal e no arquivo; Em desenvolvimento) e carimbo de fio (Matéria de capa); chamada principal da capa em tinta sobre papel com fio de 2px, sobreposta à colagem; capitular em bloco rosa; cartas de leitor como bilhetes com selo. Ícones em SVG próprio, traço 2px quadrado: menu, fechar, play, tesoura.

## Textura
Grão de papel por `feTurbulence` em data-URI, tile 240px como background (rola com a página, sem camada fixa): escuro no papel (opacidade do retângulo .035), claro nas páginas invertidas (.16). Papel medido em captura 1440×900: #DCDDD9 (alvo #DEDFDA; antes ≈#D0D2D0).

## Movimento
- **Assinatura:** o logotipo da barra respira no eixo wdth com a rolagem (cosseno: 150% no topo → 58% → 150% a cada ≈1,8 altura de tela), com suavização por rAF e peso inverso (mais condensado = mais pesado).
- **Sumário:** abre como folha impressa descendo (clip-path inset 0,55s ease-out expo), fecha recolhendo (0,22s).
- Hovers de 0,2–0,5s. Nada esconde conteúdo: tudo é visível sem JS.
- `prefers-reduced-motion`: logotipo fixo em 100%/850, sem rolagem suave, transições/animações em 0,01ms.

## Composição e personalidade
Ritmo papel/tinta: capa, sumário, dupla (papel) → citação (tinta) → arquivo, artefatos (papel) → livro (tinta) → colagens (papel) → audiovisual (tinta) → expediente, cartas (papel) → contracapa (tinta). O ritmo vem da alternância papel/tinta e da escala, não de trocar a largura da fonte a cada seção; a contracapa fecha com "Até quinta." em papel sobre tinta, com um sublinhado rosa sob "quinta.". Voz: frases curtas, ironia leve, nada de vender.

## Imagens temporárias a substituir
As placas geradas por IA saíram. No lugar, composições temporárias feitas só das capas reais, em risografia de duas tintas (tinta em retícula a 45°, rosa da separação de vermelhos a 15°, fora de registro, sobre papel), com ImageMagick. Proveniência em `assets/<arquivo>.webp.txt`.
- `assets/riso-relogio-transgressao.webp` (sumário): detalhe do relógio de Transgressão.
- `assets/riso-lambe-lambes.webp` (livro expandido): cinco capas coladas como lambe-lambes.
- `assets/riso-mapa-capitulos.webp` (livro expandido): miniaturas de capas como paradas num traçado de ruas desenhado, com uma parada vazia.
- `assets/riso-cartaz-relato.webp` (cartaz do vídeo): Relato de Campo em duas tintas; o bloco de vídeo segue funcional com a legenda "Espaço reservado: vídeo de apresentação dos projetos (em produção)".
Todas levam "Imagem provisória"/"Cartaz provisório" na legenda e devem ser trocadas por material real.
Resumo de Samarcanda, microcopy de seções, manifesto e colofão são texto de protótipo a validar.

## Para o Design System final
Tokens de duas tintas + rosa-tinta acessível; escala tipográfica; componente "título encaixado" (wdth fit); cabeça corrente/fólio; carimbo; capitular; cupom de formulário com validação e resumo de erros; padrão de legenda/crédito; grão SVG.

## Riscos honestos
- O encaixe por wdth depende do JS e das métricas da fonte; sem JS o logotipo fica ≈97% da largura no desktop.
- Rosa puro é inutilizável como texto sobre papel; a variante #B8005F perde um pouco do brilho da riso.
- Anybody a 50–60% em peso 900 fecha os olhos das letras; por isso o piso prático ficou em 62%/800 nos títulos longos.
- `impeccable detect`: restam o aviso de entrelinha do pull quote em display (1,02, intencional a 6rem), padding em `max()/clamp()` que o analisador estático não resolve (valores reais medidos: 56px/100px no livro e no audiovisual, 48px no cupom) e o pautado do textarea (gradiente repetido, decisão consciente: papel de carta). Citações e subtítulo da matéria subiram de 1,2 para 1,3.
- Retícula em webp pesa mais que foto: as quatro composições somam ≈1,35 MB.
- Página longa (~16 000px no desktop): é uma edição inteira; o sumário fixo compensa.
