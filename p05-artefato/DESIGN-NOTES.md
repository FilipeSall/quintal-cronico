# P05 — Mesa de Colagem (Artefato Digital)

## Tese
O site é uma obra: um plano de 4800×3400 px (a mesa do colagista vista de cima fundida ao mural de lambe-lambe) maior que a tela, explorado em qualquer ordem por arrasto, roda, teclado, minimapa ou pelos links do topo. A rolagem de página é recusada; o **Índice** devolve tudo em fila, e é a mesma página que aparece sem JavaScript.

## Paleta (contraste medido, WCAG 2.1)
| token | hex | papel | contraste |
|---|---|---|---|
| noite | #00020B | fundo do plano, tinta | papel/noite 16,7:1 |
| papel | #ECE6DA | tiras de leitura, títulos no escuro | tinta/papel 16,7:1 |
| ouro | #E8B54A | o fio único: fios temáticos, foco, ação primária | ouro/noite 11,0:1 · tinta/ouro 11,0:1 |
| névoa | #B8B2A7 | texto secundário no escuro | 9,8:1 |
| tinta-suave | #3A3A46 | secundário no papel | 9,0:1 |
| erro | #9B1C14 | erros de formulário, carimbo "em desenvolvimento", frase final | 6,6:1 no papel |
| envelope | #D6CCB8 / #C4B89F | bolso e aba do envelope | tinta/envelope 13,0:1 |
Réguas a 80% de papel em Handjet 600 (10,5:1), leitura da câmera a 82% em Handjet 600 (11,1:1). Dica "arraste…", estado dos fios e legenda da tela saíram do Handjet fino e passaram para Alegreya itálico: névoa sobre noite 9,8:1, ouro sobre noite 11,0:1. Rótulos pequenos que continuam em Handjet (datas, fios, bilhetes, carimbo) usam peso 500–600. Malha: linhas de papel a 5,5% (200 px) e 2,8% (40 px).

## Tipografia e escala
- **Handjet** (variável): título 14rem/0.8 (no plano; 5.5–11rem no linear), regiões 9rem/0.82, títulos de tira 2.75rem/600, botões e rótulos 1.375rem, coordenadas 0.9375rem. Tracking ≤ 0.04em.
- **Alegreya**: leitura 21px no plano (19px no linear), manifesto 23px, trechos em itálico 20px. Medida das tiras 46–62ch.
- Eixo **ELSH** em repouso = 7 (elementos alongados que se fundem em hastes contínuas de ponta arredondada), aplicado a todo Handjet da página via `font-variation-settings` no `html`. Testados 0–16 a 110–200 px: 2 é o pixel quadrado (lia como arcade), 4/5/9/10/14 viram contorno fino ou pontilhado, 8/11–13 são contas redondas, 16 são corações; 7 em peso 500 é o mais contínuo (pesos 600–800 não ganham continuidade). O esqueleto da letra continua em grade: é a natureza do Handjet.
- Desempenho: o texto parado usa `Handjet Repouso` (`shared/fonts/handjet/handjet-repouso-*.woff2`), instância da Handjet com ELSH 7 e ELGR 1 fixos (wght segue variável), gerada com fontTools. Só a letra em morfose troca para a Handjet variável (classe `.viva`). A morfose anda em degraus inteiros de ELSH, congela enquanto a câmera se move, e o plano ganha `will-change: transform` apenas durante o zoom. Medido no Chromium headless: custo do arraste −89%, do zoom de afastar −85%, do zoom de aproximar −91%.
- Sob o ponteiro, cada letra interpola até ELSH 2 (o pixel duro) por distância gaussiana (raio 170 px de tela, τ 150 ms), passando pelas formas intermediárias do eixo. Em `prefers-reduced-motion` a morfose fica desligada: nem contínua nem em passo único.

## Plano e coordenadas
- Título no centro (≈2400, 1700), lido como **04h20 · +00°** (carta celeste: 200 px = 20 min de ascensão reta, 40 px = 1° de declinação). Réguas em Handjet nas bordas superior e esquerda acompanham a câmera.
- Norte = Projetos (y 110–1300) · Leste = Histórias (x 3600–4760) · Oeste = Sobre (x 150–1460) · Sul = Contato e assinatura (y 2200–3260).
- Cada nó tem `--x --y --w --r` inline; o CSS só posiciona quando `html.mesa-ativa`. Sem essa classe, os mesmos nós viram coluna linear.
- Ajustes para a primeira dobra: tela de projeção em x 2740 (antes 2560), Artefatos em x 1170 (antes 1250), envelope em y 2300 (antes 2200). Assim existe uma faixa livre vertical em volta do título larga o bastante para 390×844.
- **Câmera inicial** (`enquadrarInicio`): escala pela largura/altura do nó-título com margens (mobile 50/16 px por causa da régua esquerda; base de 64–76 px reservada ao botão Mapa nas telas compactas), depois procura os nós vizinhos que caem na faixa horizontal visível e posiciona a câmera para que nenhum entre cortado nem encoste no título (respiro de 8 px). Recalcula quando Handjet e Alegreya terminam de carregar (`document.fonts.load`), se o visitante ainda não mexeu.

## Espaçamentos
Tiras: 28–44 px de respiro interno. Entre nós no plano: ≥ 60 px de mesa vazia. No linear: 48 px entre nós, 88 px entre regiões.

## Imagens
- Capas reais (900×1125) inteiras nas Histórias e no Artefato; sombra de papel (offset + blur, nunca halo).
- **Recortes**: 12 fragmentos das capas (cavalo de Samarcanda, bustos e peixe de Artefato, boca de ouro, olho de Déjà-Vu, relógio, caveira e corações de Transgressão, escada de País dos Sonhos, rosas, bolhas de Presente, mão do Translúcido), com borda rasgada feita por máscara de ruído aplicada à borda do retângulo, mais uma margem de papel. Gerados por `assets/gerar-recortes.sh` (ImageMagick).
- **Acordes de cor**: recortes sobrepostos vivem num grupo `isolation: isolate`; o de cima usa `screen`, `multiply` ou `difference`. No hover, o de baixo sobe de camada e troca de modo (`--blend-ergue`): o acorde muda.
- Sobreposição visível sem interação: no desktop, relógio + corações em `difference` no canto superior direito e caveira + bolhas em `screen` no inferior esquerdo; no mobile, bustos + peixe (`multiply`) + olho (`difference`) acima do título (grupo de recortes de Projetos reposicionado para 2140–2620 × 1010–1300, carregamento imediato).

## Painel da câmera (minimapa e zoom)
- Desktop (> 1024 px): minimapa 216×153 e zoom sempre abertos no canto inferior direito.
- Compacto (≤ 1024 px, tablet e mobile): recolhidos atrás do botão **Mapa** (48 px de altura, ícone de mapa dobrado desenhado em SVG, `aria-expanded` + `aria-controls`). Aberto, o botão fica ouro; a gaveta mostra minimapa 240×170 (regiões de 47×50 a 108×61 px) e, no tablet, o zoom de 48 px. Fecha com o próprio botão, com Esc ou ao escolher uma região (a câmera voa e o foco vai para o título da região).
- O painel vem logo depois do cabeçalho no DOM: o Tab chega a ele antes do conteúdo da mesa.

## Cabeçalho
Linha única em todas as larguras. Até 760 px a navegação de quatro regiões sai do cabeçalho (fica marca + Índice); as regiões continuam no botão Mapa, no Explorar e no Índice. Marca, links e Índice têm alvo de 44 px. A régua horizontal acompanha a altura real do cabeçalho (`--topo-cabecalho`).

## Botões e links
Ouro cheio (ação primária) · contorno papel · tinta cheia (em papel). Hover inverte fundo; `:active` desce 1 px. Links sublinhados com offset 0.22em; hover engrossa o traço. Foco: tracejado de 2 px (linha de recorte) em ouro no escuro e em tinta no papel, offset 5 px.

## Elementos gráficos e iconografia
Fios ouro em SVG (curvas que cedem como linha pendurada; tracejado distinto por tema: sólido, longo, pontilhado, traço-ponto) com rótulo no meio. Carimbo postal circular "04h20 · QUINTA". Fita "em destaque". Ícones desenhados à mão em SVG (play, +, −, amostras de fio), traço único. Nenhum emoji nem glifo Unicode como ícone.

## Texturas
Grão de papel (`grao-papel.webp`, 256 px, soft-light), linhas pautadas na mensagem da carta, envelope em dois tons com `clip-path` (aba e bolso).

## Movimento
- Arrasto 1:1 com inércia (atrito exponencial τ 325 ms) e borda elástica (resistência 0.35, mola τ 120 ms).
- Voo da câmera: ease-out exponencial (2^-9t), 560–1500 ms conforme a distância, com leve recuo de zoom no meio de voos longos.
- `prefers-reduced-motion`: salto direto, sem inércia, mola instantânea, sem morfose contínua (o título troca de forma num passo só no hover).
- Um único `requestAnimationFrame`; `will-change` só durante arrasto/voo; `translate3d` + `scale` no plano.

## Composição
Assimetria de mesa real: tiras levemente giradas (−3° a +2°), imagens coladas, nada alinhado à força. Cada região tem uma cabeça Handjet enorme e um quadro de entrada para o voo (só o essencial em escala ≈ 0.85–1).

## Personalidade
Segunda pessoa, ironia leve: "carta não é cartório", "sem fio: é preciso se perder", "Protótipo: nada sai daqui".

## Imagens temporárias a substituir
`../assets/gen/circuito-lambe.webp`, `livro-mapa.webp`, `projecao-fachada.webp` (Codex gpt-6-luna, temporárias). O avatar `logo-substack.png` virou `selo-substack.webp` (cópia reduzida). Os recortes derivam das capas reais do cliente.

## Para o Design System
Tokens de cor acima; Handjet + Alegreya; tira de papel (`.tira`) como superfície de leitura; foco tracejado; carimbo; padrão "mesma DOM, duas leituras" (plano/linear); fios temáticos como sistema de relação entre textos.

## Riscos honestos
- **Descoberta**: quem não arrasta pode não ver Contato. Mitigação: quatro links no topo, botão Explorar, minimapa, índice; ainda assim é a proposta menos óbvia.
- **SEO**: todo o conteúdo está no HTML em ordem lógica (bom), mas o layout absoluto não ajuda leitura de snippet; o índice linear é indexável.
- **Acessibilidade**: Tab percorre os nós e a câmera voa até o foco; leitor de tela lê a página como documento comum. A escala reduzida em regiões grandes diminui o texto (aproximar com +, duplo clique ou índice). Recortes são decorativos (`aria-hidden`).
- **Mobile**: o arrasto funciona, mas a leitura longa é melhor pelo Índice. A navegação de regiões no topo some até 760 px; quem não abre o Mapa depende do Explorar e do Índice.
- A faixa livre em volta do título no mobile é justa (cerca de 8 px de sobra em 390×844): mudar a altura do nó-título ou mover Livro/envelope pede rechecagem.
- Pinça e o botão Mapa só foram verificados em emulação (Playwright), não em aparelho real; leitor de tela não foi testado.
- Advertências do detector mantidas de propósito: malha de coordenadas (é a superfície navegável pedida no brief) e linhas pautadas da carta.
