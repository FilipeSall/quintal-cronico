(() => {
  const PLANO = { largura: 4800, altura: 3400 };
  const ESCALA_MIN = 0.22;
  const ESCALA_MAX = 1.6;
  const ELSH_BASE = 7;
  const ELSH_VIVA = 2;
  const RAIO_FORMA = 170;
  const FONTES = ['500 1em Handjet', '600 1em Handjet', '1em Alegreya', 'italic 1em Alegreya'];
  const NOMES_REGIOES = { inicio: 'o título', projetos: 'Projetos', historias: 'Histórias', sobre: 'Sobre', contato: 'Contato' };
  const TEMAS = {
    sonho: { rotulo: 'do sonho', ordem: ['samarcanda', 'pais-dos-sonhos', 'deja-vu', 'presente'], curva: 1 },
    morte: { rotulo: 'da morte', ordem: ['samarcanda', 'o-translucido-processo-de-morrer', 'presente', 'fantasmagorica'], curva: -1 },
    arte: { rotulo: 'da arte e autoria', ordem: ['artefato-bidimensional', 'transgressao', 'autocritica'], curva: 1 },
    politica: { rotulo: 'da política', ordem: ['punicao-pisciana', 'operacao-boquinha-de-siri', 'autocritica'], curva: -1 },
  };
  const NOMES_TEMAS = { sonho: 'sonho', morte: 'morte', arte: 'arte e autoria', politica: 'política' };

  const raiz = document.documentElement;
  const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ponteiroFino = window.matchMedia('(pointer: fine)');
  const telaCompacta = window.matchMedia('(max-width: 1024px)');

  const janela = document.querySelector('[data-janela]');
  const plano = document.querySelector('[data-plano]');
  if (!janela || !plano) {
    raiz.classList.add('mesa-pronta');
    return;
  }

  const cabecalho = document.querySelector('.cabecalho');
  const fiosSvg = document.querySelector('[data-fios]');
  const reguaX = document.querySelector('[data-regua-x]');
  const reguaY = document.querySelector('[data-regua-y]');
  const painel = document.querySelector('[data-painel]');
  const gaveta = document.querySelector('[data-gaveta]');
  const alternarMapa = document.querySelector('[data-alternar-mapa]');
  const minimapaPlano = document.querySelector('[data-minimapa-plano]');
  const minimapaJanela = document.querySelector('[data-minimapa-janela]');
  const leitura = document.querySelector('[data-leitura]');
  const anuncio = document.querySelector('[data-anuncio]');
  const regiaoHistorias = document.querySelector('[data-historias]');
  const estadoFios = document.querySelector('[data-fios-estado]');

  const camera = { x: PLANO.largura / 2, y: PLANO.altura / 2, s: 1 };
  const movimento = { vx: 0, vy: 0, voo: null };
  const tela = { w: window.innerWidth, h: window.innerHeight, topo: 60 };
  const ponteiro = { x: 0, y: 0, ativo: false };
  const arraste = { ponteiros: new Map(), ativo: false, moveu: false, ultimoX: 0, ultimoY: 0, amostras: [], pinca: null };
  const letrasVivas = [];
  const regioes = {};
  let quadroPedido = false;
  let ultimoTempo = 0;
  let ultimoGiro = 0;
  let escalaEscrita = '';
  let cameraAplicada = '';
  let fimDoGesto = 0;
  let ignorarClique = false;
  let focoProgramatico = false;
  let cameraAntesDoIndice = null;
  let regiaoAtual = null;
  let reguaPool = { x: [], y: [] };

  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
  const mesaAtiva = () => raiz.classList.contains('mesa-ativa');
  const modoIndice = () => raiz.classList.contains('modo-indice');
  const compacto = () => telaCompacta.matches;

  function anunciar(texto) {
    anuncio.textContent = '';
    window.setTimeout(() => { anuncio.textContent = texto; }, 40);
  }

  function medirTela() {
    tela.w = window.innerWidth;
    tela.h = window.innerHeight;
    tela.topo = cabecalho ? cabecalho.getBoundingClientRect().height : 60;
    raiz.style.setProperty('--topo-cabecalho', `${tela.topo.toFixed(1)}px`);
  }

  function centroTela() {
    return { cx: tela.w / 2, cy: tela.topo + (tela.h - tela.topo) / 2 };
  }

  function deslocamento() {
    const { cx, cy } = centroTela();
    return { tx: cx - camera.x * camera.s, ty: cy - camera.y * camera.s };
  }

  function telaParaPlano(px, py) {
    const { tx, ty } = deslocamento();
    return { x: (px - tx) / camera.s, y: (py - ty) / camera.s };
  }

  function retanguloNoPlano(el) {
    const r = el.getBoundingClientRect();
    const p = plano.getBoundingClientRect();
    return { x: (r.left - p.left) / camera.s, y: (r.top - p.top) / camera.s, w: r.width / camera.s, h: r.height / camera.s };
  }

  function uniao(retangulos) {
    const x1 = Math.min(...retangulos.map((r) => r.x));
    const y1 = Math.min(...retangulos.map((r) => r.y));
    const x2 = Math.max(...retangulos.map((r) => r.x + r.w));
    const y2 = Math.max(...retangulos.map((r) => r.y + r.h));
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  function larguraDoPainel() {
    if (!painel || painel.hidden || compacto()) return 0;
    return painel.getBoundingClientRect().width + 24;
  }

  function enquadramento(ret, { sMax = 1, sMin = 0.3, margem = 40 } = {}) {
    const painelL = larguraDoPainel();
    const larguraUtil = tela.w - margem * 2 - 44 - painelL;
    const alturaUtil = tela.h - tela.topo - margem * 2;
    const s = limitar(Math.min(larguraUtil / ret.w, alturaUtil / ret.h), sMin, sMax);
    return { x: ret.x + ret.w / 2 + (painelL / 2 - 22) / s, y: ret.y + ret.h / 2, s };
  }

  function limites(s = camera.s) {
    const meiaL = tela.w / 2 / s;
    const meiaA = (tela.h - tela.topo) / 2 / s;
    const folga = 140;
    let minX = meiaL - folga;
    let maxX = PLANO.largura - meiaL + folga;
    let minY = meiaA - folga;
    let maxY = PLANO.altura - meiaA + folga;
    if (minX > maxX) { minX = PLANO.largura / 2; maxX = minX; }
    if (minY > maxY) { minY = PLANO.altura / 2; maxY = minY; }
    return { minX, maxX, minY, maxY };
  }

  function excesso(valor, min, max) {
    if (valor < min) return valor - min;
    if (valor > max) return valor - max;
    return 0;
  }

  function pedirQuadro() {
    if (quadroPedido) return;
    quadroPedido = true;
    window.requestAnimationFrame(quadro);
  }

  function quadro(t) {
    quadroPedido = false;
    const dt = ultimoTempo ? Math.min(48, t - ultimoTempo) : 16;
    ultimoTempo = t;
    let continuar = false;
    if (movimento.voo) continuar = passoVoo(t) || continuar;
    else if (!arraste.ativo) continuar = passoInercia(dt) || continuar;
    continuar = passoFormaViva(dt) || continuar;
    if (mesaAtiva()) aplicarCamera();
    if (continuar) pedirQuadro();
    else ultimoTempo = 0;
  }

  function marcarGesto() {
    if (!raiz.classList.contains('em-gesto')) raiz.classList.add('em-gesto');
    window.clearTimeout(fimDoGesto);
    fimDoGesto = window.setTimeout(() => raiz.classList.remove('em-gesto'), 260);
  }

  function aplicarCamera() {
    const chave = `${camera.x.toFixed(2)}|${camera.y.toFixed(2)}|${camera.s.toFixed(4)}|${tela.w}|${tela.h}|${tela.topo}`;
    if (chave === cameraAplicada) return;
    const mudouEscala = cameraAplicada && cameraAplicada.split('|')[2] !== camera.s.toFixed(4);
    cameraAplicada = chave;
    if (mudouEscala) marcarGesto();
    const { tx, ty } = deslocamento();
    plano.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${camera.s.toFixed(4)})`;
    const escala = compacto() ? camera.s.toFixed(3) : '1';
    if (escala !== escalaEscrita) {
      escalaEscrita = escala;
      plano.style.setProperty('--escala-camera', escala);
    }
    atualizarReguas(tx, ty);
    atualizarMinimapa();
    atualizarRegiaoAtual();
  }

  function passoInercia(dt) {
    let ativo = false;
    if (Math.abs(movimento.vx) > 0.004 || Math.abs(movimento.vy) > 0.004) {
      camera.x += movimento.vx * dt;
      camera.y += movimento.vy * dt;
      const atrito = Math.exp(-dt / 325);
      movimento.vx *= atrito;
      movimento.vy *= atrito;
      ativo = true;
    } else {
      movimento.vx = 0;
      movimento.vy = 0;
    }
    const { minX, maxX, minY, maxY } = limites();
    const mola = reduzirMovimento.matches ? 1 : 1 - Math.exp(-dt / 120);
    const ex = excesso(camera.x, minX, maxX);
    const ey = excesso(camera.y, minY, maxY);
    if (ex !== 0) {
      camera.x -= Math.abs(ex) < 0.4 ? ex : ex * mola;
      movimento.vx *= 0.6;
      ativo = true;
    }
    if (ey !== 0) {
      camera.y -= Math.abs(ey) < 0.4 ? ey : ey * mola;
      movimento.vy *= 0.6;
      ativo = true;
    }
    return ativo;
  }

  function voarPara(alvo, opcoes = {}) {
    const destino = { x: alvo.x, y: alvo.y, s: limitar(alvo.s ?? camera.s, ESCALA_MIN, ESCALA_MAX) };
    const borda = limites(destino.s);
    destino.x = limitar(destino.x, borda.minX, borda.maxX);
    destino.y = limitar(destino.y, borda.minY, borda.maxY);
    movimento.vx = 0;
    movimento.vy = 0;
    if (reduzirMovimento.matches || opcoes.instantaneo) {
      movimento.voo = null;
      Object.assign(camera, destino);
      raiz.classList.remove('voando');
      aplicarCamera();
      pedirQuadro();
      return;
    }
    const distancia = Math.hypot((destino.x - camera.x) * camera.s, (destino.y - camera.y) * camera.s);
    const duracao = opcoes.duracao ?? limitar(560 + distancia * 0.32, 560, 1500);
    movimento.voo = {
      de: { ...camera },
      para: destino,
      inicio: performance.now(),
      duracao,
      mergulho: distancia > 900 ? 0.2 : 0,
    };
    raiz.classList.add('voando');
    pedirQuadro();
  }

  function passoVoo(t) {
    const voo = movimento.voo;
    const p = limitar((t - voo.inicio) / voo.duracao, 0, 1);
    const e = p >= 1 ? 1 : 1 - Math.pow(2, -9 * p);
    camera.x = voo.de.x + (voo.para.x - voo.de.x) * e;
    camera.y = voo.de.y + (voo.para.y - voo.de.y) * e;
    const escala = voo.de.s + (voo.para.s - voo.de.s) * e;
    camera.s = escala * (1 - voo.mergulho * Math.sin(Math.PI * Math.min(1, p * 1.15)));
    if (p >= 1) {
      Object.assign(camera, voo.para);
      movimento.voo = null;
      raiz.classList.remove('voando');
      return false;
    }
    return true;
  }

  function cancelarVoo() {
    if (!movimento.voo) return;
    movimento.voo = null;
    raiz.classList.remove('voando');
  }

  function zoomEm(px, py, novaEscala) {
    const { cx, cy } = centroTela();
    const s = limitar(novaEscala, ESCALA_MIN, ESCALA_MAX);
    const fixoX = camera.x + (px - cx) / camera.s;
    const fixoY = camera.y + (py - cy) / camera.s;
    camera.s = s;
    camera.x = fixoX - (px - cx) / s;
    camera.y = fixoY - (py - cy) / s;
  }

  function calcularRegioes() {
    document.querySelectorAll('.regiao').forEach((secao) => {
      const id = secao.id;
      const nos = [...secao.querySelectorAll('[data-no]')];
      if (!nos.length) return;
      const quadroEntrada = [...secao.querySelectorAll('[data-enquadrar]')];
      regioes[id] = {
        caixa: uniao(nos.map(retanguloNoPlano)),
        entrada: uniao((quadroEntrada.length ? quadroEntrada : nos).map(retanguloNoPlano)),
        cabeca: quadroEntrada.length ? retanguloNoPlano(quadroEntrada[0]) : null,
      };
    });
  }

  function alvoDaRegiao(id) {
    const regiao = regioes[id];
    if (!regiao) return null;
    if (tela.w < 700 && id !== 'inicio' && regiao.cabeca) {
      const c = regiao.cabeca;
      const s = limitar((tela.w - 64) / c.w, 0.6, 1);
      const { cx, cy } = centroTela();
      return { x: c.x - 48 / s + cx / s, y: c.y - 20 / s + (cy - tela.topo) / s, s };
    }
    return enquadramento(regiao.entrada, { sMax: 1, sMin: id === 'inicio' ? 0.3 : 0.42, margem: tela.w < 700 ? 16 : 40 });
  }

  function cabecaDaRegiao(id) {
    if (id === 'inicio') return document.getElementById('titulo');
    return document.getElementById(`${id}-titulo`);
  }

  function voarParaRegiao(id, opcoes = {}) {
    const alvo = alvoDaRegiao(id);
    if (!alvo) return;
    voarPara(alvo, opcoes);
    if (opcoes.semFoco) return;
    const cabeca = cabecaDaRegiao(id);
    if (cabeca) {
      if (!cabeca.hasAttribute('tabindex')) cabeca.setAttribute('tabindex', '-1');
      focoProgramatico = true;
      cabeca.focus({ preventScroll: true });
      focoProgramatico = false;
    }
    anunciar(`Câmera em ${NOMES_REGIOES[id] || id}.`);
    if (window.history.replaceState) window.history.replaceState(null, '', `#${id}`);
  }

  function atualizarRegiaoAtual() {
    let encontrada = null;
    for (const [id, regiao] of Object.entries(regioes)) {
      const c = regiao.caixa;
      if (camera.x >= c.x - 120 && camera.x <= c.x + c.w + 120 && camera.y >= c.y - 120 && camera.y <= c.y + c.h + 120) {
        if (id !== 'inicio' || !encontrada) encontrada = id;
      }
    }
    if (encontrada === regiaoAtual) return;
    regiaoAtual = encontrada;
    document.querySelectorAll('.cabecalho-nav a[data-voar], [data-regiao-mini]').forEach((el) => {
      const id = el.dataset.voar || el.dataset.regiaoMini;
      if (id === regiaoAtual) el.setAttribute('aria-current', 'location');
      else el.removeAttribute('aria-current');
    });
  }

  function formatarAscensao(x) {
    const minutos = Math.round(260 + (x - 2400) / 10);
    const h = Math.floor(minutos / 60);
    const m = ((minutos % 60) + 60) % 60;
    return `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}`;
  }

  function formatarDeclinacao(y) {
    const graus = Math.round((1700 - y) / 40);
    const sinal = graus > 0 ? '+' : graus < 0 ? '−' : '+';
    return `${sinal}${String(Math.abs(graus)).padStart(2, '0')}°`;
  }

  function construirReguas() {
    const criar = (alvo, n) => Array.from({ length: n }, () => {
      const span = document.createElement('span');
      span.dataset.valor = '';
      alvo.append(span);
      return span;
    });
    reguaPool = { x: criar(reguaX, 44), y: criar(reguaY, 36) };
  }

  function atualizarReguas(tx, ty) {
    const passo = camera.s < 0.42 ? 400 : 200;
    const inicioX = Math.max(0, Math.ceil((60 - tx) / camera.s / passo) * passo);
    reguaPool.x.forEach((span, i) => {
      const v = inicioX + i * passo;
      const px = tx + v * camera.s;
      if (v > PLANO.largura || px > tela.w - 30) {
        span.style.display = 'none';
        return;
      }
      span.style.display = '';
      span.style.transform = `translate3d(${px.toFixed(1)}px, 0, 0)`;
      if (span.dataset.valor !== String(v)) {
        span.dataset.valor = String(v);
        span.textContent = formatarAscensao(v);
      }
    });
    const inicioY = Math.max(0, Math.ceil((tela.topo + 30 - ty) / camera.s / passo) * passo);
    reguaPool.y.forEach((span, i) => {
      const v = inicioY + i * passo;
      const py = ty + v * camera.s;
      if (v > PLANO.altura || py > tela.h - 20) {
        span.style.display = 'none';
        return;
      }
      span.style.display = '';
      span.style.transform = `translate3d(0, ${py.toFixed(1)}px, 0)`;
      if (span.dataset.valor !== String(v)) {
        span.dataset.valor = String(v);
        span.textContent = formatarDeclinacao(v);
      }
    });
    leitura.textContent = `${formatarAscensao(camera.x)} · ${formatarDeclinacao(camera.y)}`;
  }

  function escalaMinimapa() {
    return minimapaPlano.clientWidth / PLANO.largura;
  }

  function posicionarMinimapa() {
    const k = escalaMinimapa();
    document.querySelectorAll('[data-regiao-mini]').forEach((botao) => {
      const regiao = regioes[botao.dataset.regiaoMini];
      if (!regiao) return;
      const c = regiao.caixa;
      botao.style.left = `${(c.x * k).toFixed(1)}px`;
      botao.style.top = `${(c.y * k).toFixed(1)}px`;
      botao.style.width = `${(c.w * k).toFixed(1)}px`;
      botao.style.height = `${(c.h * k).toFixed(1)}px`;
    });
  }

  function atualizarMinimapa() {
    const k = escalaMinimapa();
    const { cx, cy } = centroTela();
    const esquerda = camera.x - cx / camera.s;
    const topo = camera.y - (cy - tela.topo) / camera.s;
    const largura = tela.w / camera.s;
    const altura = (tela.h - tela.topo) / camera.s;
    minimapaJanela.style.transform = `translate3d(${(esquerda * k).toFixed(1)}px, ${(topo * k).toFixed(1)}px, 0)`;
    minimapaJanela.style.width = `${(largura * k).toFixed(1)}px`;
    minimapaJanela.style.height = `${(altura * k).toFixed(1)}px`;
  }

  function prepararFormaViva() {
    document.querySelectorAll('[data-forma-viva]').forEach((titulo) => {
      [...titulo.childNodes].forEach((no) => {
        if (no.nodeType !== Node.TEXT_NODE || !no.textContent.trim()) return;
        const leitor = document.createElement('span');
        leitor.className = 'so-leitor';
        leitor.textContent = no.textContent;
        const visivel = document.createElement('span');
        visivel.setAttribute('aria-hidden', 'true');
        no.textContent.split(/(\s+)/).forEach((pedaco) => {
          if (!pedaco) return;
          if (!pedaco.trim()) {
            visivel.append(document.createTextNode(pedaco));
            return;
          }
          const palavra = document.createElement('span');
          palavra.className = 'palavra';
          for (const caractere of pedaco) {
            const letra = document.createElement('span');
            letra.className = 'letra';
            letra.textContent = caractere;
            palavra.append(letra);
            letrasVivas.push({ el: letra, cx: 0, cy: 0, atual: ELSH_BASE, escrito: ELSH_BASE });
          }
          visivel.append(palavra);
        });
        titulo.replaceChild(visivel, no);
        titulo.insertBefore(leitor, visivel);
      });
    });
  }

  function medirLetras() {
    letrasVivas.forEach((letra) => {
      const r = retanguloNoPlano(letra.el);
      letra.cx = r.x + r.w / 2;
      letra.cy = r.y + r.h / 2;
    });
  }

  function passoFormaViva(dt) {
    if (reduzirMovimento.matches || !mesaAtiva() || !letrasVivas.length) return false;
    let ativo = false;
    const { x: px, y: py } = telaParaPlano(ponteiro.x, ponteiro.y);
    const cameraParada = !arraste.moveu && !movimento.voo && movimento.vx === 0 && movimento.vy === 0 && performance.now() - ultimoGiro > 200;
    const vivo = ponteiro.ativo && cameraParada;
    const suavizar = 1 - Math.exp(-dt / 150);
    const raio2 = RAIO_FORMA * RAIO_FORMA;
    for (const letra of letrasVivas) {
      let alvo = ELSH_BASE;
      if (vivo) {
        const dx = (letra.cx - px) * camera.s;
        const dy = (letra.cy - py) * camera.s;
        const d2 = dx * dx + dy * dy;
        if (d2 < raio2 * 6) alvo = ELSH_BASE + (ELSH_VIVA - ELSH_BASE) * Math.exp(-d2 / raio2);
      }
      let novo = letra.atual + (alvo - letra.atual) * suavizar;
      if (Math.abs(alvo - novo) < 0.03) novo = alvo;
      else ativo = true;
      letra.atual = novo;
      const degrau = Math.round(novo);
      if (degrau !== letra.escrito) {
        if (degrau === ELSH_BASE) {
          letra.el.classList.remove('viva');
          letra.el.style.removeProperty('--elsh');
        } else {
          letra.el.style.setProperty('--elsh', String(degrau));
          letra.el.classList.add('viva');
        }
        letra.escrito = degrau;
      }
    }
    return ativo;
  }

  function desenharFios() {
    if (!fiosSvg) return;
    const centros = {};
    document.querySelectorAll('[data-historia]').forEach((item) => {
      const img = item.querySelector('img');
      if (!img) return;
      const r = retanguloNoPlano(img);
      centros[item.dataset.historia] = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    });
    const ns = 'http://www.w3.org/2000/svg';
    fiosSvg.replaceChildren();
    for (const [tema, dados] of Object.entries(TEMAS)) {
      const grupo = document.createElementNS(ns, 'g');
      grupo.setAttribute('class', 'fio');
      grupo.dataset.tema = tema;
      dados.ordem.slice(0, -1).forEach((origem, i) => {
        const a = centros[origem];
        const b = centros[dados.ordem[i + 1]];
        if (!a || !b) return;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const comprimento = Math.hypot(dx, dy) || 1;
        const curva = comprimento * 0.16 * dados.curva;
        const cx = mx + (-dy / comprimento) * curva;
        const cy = my + (dx / comprimento) * curva + comprimento * 0.12;
        const caminho = document.createElementNS(ns, 'path');
        caminho.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
        grupo.append(caminho);
        if (i === 0) {
          const texto = document.createElementNS(ns, 'text');
          texto.setAttribute('x', (0.25 * a.x + 0.5 * cx + 0.25 * b.x).toFixed(1));
          texto.setAttribute('y', (0.25 * a.y + 0.5 * cy + 0.25 * b.y - 10).toFixed(1));
          texto.setAttribute('text-anchor', 'middle');
          texto.textContent = NOMES_TEMAS[tema];
          grupo.append(texto);
        }
      });
      fiosSvg.append(grupo);
    }
  }

  function acenderFio(tema) {
    const atual = plano.dataset.fioAtivo || null;
    const ativo = tema && tema !== atual ? tema : null;
    if (ativo) {
      plano.dataset.fioAtivo = ativo;
      regiaoHistorias.dataset.fioAtivo = ativo;
    } else {
      delete plano.dataset.fioAtivo;
      delete regiaoHistorias.dataset.fioAtivo;
    }
    document.querySelectorAll('.fio-botao').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.tema === ativo));
    });
    const membros = [];
    document.querySelectorAll('[data-historia]').forEach((item) => {
      const temas = (item.dataset.temas || '').split(' ').filter(Boolean);
      const dentro = Boolean(ativo) && temas.includes(ativo);
      item.classList.toggle('em-fio-aceso', dentro);
      if (dentro) membros.push(item);
    });
    document.querySelectorAll('[data-fios-lista] span').forEach((span) => {
      span.classList.toggle('tema-aceso', span.dataset.tema === ativo);
    });
    if (!ativo) {
      estadoFios.textContent = 'Nenhum fio aceso: todos aparecem a meia-luz.';
      return;
    }
    const ordem = TEMAS[ativo].ordem;
    const titulos = ordem.map((slug) => {
      const item = document.querySelector(`[data-historia="${slug}"]`);
      const titulo = item && item.querySelector('.historia-titulo, .titulo-tira a');
      return titulo ? titulo.textContent.trim() : slug;
    });
    estadoFios.textContent = `Fio ${TEMAS[ativo].rotulo} aceso: ${titulos.length} histórias, ${titulos.join(', ')}.`;
    if (mesaAtiva() && membros.length) {
      const controle = document.querySelector('[data-fios-controle]');
      const caixa = uniao([...membros.map((item) => retanguloNoPlano(item.querySelector('img'))), retanguloNoPlano(controle)]);
      const visivel = estaVisivel(controle.getBoundingClientRect()) && membros.every((item) => estaVisivel(item.querySelector('img').getBoundingClientRect()));
      if (!visivel) voarPara(enquadramento(caixa, { sMax: camera.s, sMin: 0.3, margem: 60 }));
    }
  }

  function areaVisivel() {
    return { esquerda: 48, topo: tela.topo + 26, direita: tela.w - 16, base: tela.h - 16 };
  }

  function retanguloMinimapa() {
    return painel && !painel.hidden ? painel.getBoundingClientRect() : null;
  }

  function estaVisivel(r) {
    const a = areaVisivel();
    if (r.left < a.esquerda || r.top < a.topo || r.right > a.direita || r.bottom > a.base) return false;
    const m = retanguloMinimapa();
    if (m && r.right > m.left && r.bottom > m.top) return false;
    return true;
  }

  function garantirVisivel(el) {
    const r = el.getBoundingClientRect();
    if (estaVisivel(r)) return;
    const no = el.closest('[data-no]') || el;
    const retNo = retanguloNoPlano(no);
    const larguraUtil = tela.w - 120;
    const alturaUtil = tela.h - tela.topo - 80;
    let s = camera.s;
    if (s < 0.7) s = Math.min(1, Math.max(s, Math.min(larguraUtil / retNo.w, alturaUtil / retNo.h)));
    const cabe = retNo.w * s <= larguraUtil && retNo.h * s <= alturaUtil;
    const foco = cabe ? retNo : retanguloNoPlano(el);
    voarPara({ x: foco.x + foco.w / 2, y: foco.y + foco.h / 2, s }, { duracao: 620 });
  }

  function definirRotulosIndice(aberto) {
    document.querySelectorAll('.botao-indice, .titulo-acoes [data-alternar-indice]').forEach((el) => {
      el.textContent = aberto ? 'Voltar à mesa' : 'Índice';
    });
  }

  function abrirIndice() {
    cameraAntesDoIndice = { ...camera };
    cancelarVoo();
    movimento.vx = 0;
    movimento.vy = 0;
    raiz.classList.remove('mesa-ativa');
    raiz.classList.add('modo-indice');
    plano.style.transform = '';
    regiaoAtual = null;
    document.querySelectorAll('[aria-current="location"]').forEach((el) => el.removeAttribute('aria-current'));
    painel.hidden = true;
    definirRotulosIndice(true);
    window.scrollTo(0, 0);
    const titulo = document.getElementById('sumario-titulo');
    focoProgramatico = true;
    titulo.focus({ preventScroll: true });
    focoProgramatico = false;
    anunciar('Índice aberto: a mesa inteira em fila. Para voltar, use “Voltar à mesa” ou Esc.');
    if (window.history.replaceState) window.history.replaceState(null, '', '#indice');
  }

  function fecharIndice(focarBotao = true) {
    raiz.classList.remove('modo-indice');
    raiz.classList.add('mesa-ativa');
    painel.hidden = false;
    definirRotulosIndice(false);
    window.scrollTo(0, 0);
    medirTela();
    if (cameraAntesDoIndice) Object.assign(camera, cameraAntesDoIndice);
    aplicarCamera();
    if (focarBotao) {
      focoProgramatico = true;
      document.querySelector('.botao-indice').focus({ preventScroll: true });
      focoProgramatico = false;
    }
    anunciar('De volta à mesa.');
    if (window.history.replaceState) window.history.replaceState(null, '', window.location.pathname);
  }

  function ligarNavegacao() {
    document.addEventListener('click', (e) => {
      const alternar = e.target.closest('[data-alternar-indice]');
      if (alternar) {
        e.preventDefault();
        if (modoIndice()) fecharIndice();
        else abrirIndice();
        return;
      }
      const pular = e.target.closest('.pular');
      if (pular && mesaAtiva()) {
        e.preventDefault();
        abrirIndice();
        return;
      }
      const voar = e.target.closest('[data-voar]');
      if (voar && mesaAtiva()) {
        e.preventDefault();
        const motivo = voar.dataset.motivo;
        if (motivo) {
          const radio = document.querySelector(`input[name="motivo"][value="${motivo}"]`);
          if (radio) radio.checked = true;
        }
        voarParaRegiao(voar.dataset.voar);
        return;
      }
      const ancora = e.target.closest('a[href^="#"]');
      if (ancora && modoIndice()) {
        const id = ancora.getAttribute('href').slice(1);
        const alvo = document.getElementById(id);
        if (alvo && !alvo.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|TEXTAREA)$/.test(alvo.tagName)) alvo.setAttribute('tabindex', '-1');
        if (alvo) window.setTimeout(() => alvo.focus({ preventScroll: true }), 0);
      }
    });
  }

  function ligarArraste() {
    const ehCampo = (alvo) => alvo.closest('input, textarea, select, label, .motivo, [contenteditable]');

    janela.addEventListener('pointerdown', (e) => {
      if (!mesaAtiva()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (ehCampo(e.target)) return;
      arraste.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
      cancelarVoo();
      movimento.vx = 0;
      movimento.vy = 0;
      if (arraste.ponteiros.size === 2) {
        const [p1, p2] = [...arraste.ponteiros.values()];
        arraste.pinca = {
          distancia: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1,
          escala: camera.s,
          meioX: (p1.x + p2.x) / 2,
          meioY: (p1.y + p2.y) / 2,
        };
        arraste.moveu = true;
        raiz.classList.add('arrastando');
        [...arraste.ponteiros.keys()].forEach((id) => { try { janela.setPointerCapture(id); } catch (erro) { void erro; } });
        return;
      }
      arraste.ativo = true;
      arraste.moveu = false;
      arraste.inicioX = e.clientX;
      arraste.inicioY = e.clientY;
      arraste.ultimoX = e.clientX;
      arraste.ultimoY = e.clientY;
      arraste.amostras = [{ t: performance.now(), x: camera.x, y: camera.y }];
    });

    janela.addEventListener('pointermove', (e) => {
      ponteiro.x = e.clientX;
      ponteiro.y = e.clientY;
      ponteiro.ativo = e.pointerType === 'mouse' || e.pointerType === 'pen';
      if (arraste.ponteiros.has(e.pointerId)) arraste.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (arraste.pinca && arraste.ponteiros.size >= 2) {
        const [p1, p2] = [...arraste.ponteiros.values()];
        const distancia = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
        const meioX = (p1.x + p2.x) / 2;
        const meioY = (p1.y + p2.y) / 2;
        camera.x -= (meioX - arraste.pinca.meioX) / camera.s;
        camera.y -= (meioY - arraste.pinca.meioY) / camera.s;
        zoomEm(meioX, meioY, arraste.pinca.escala * (distancia / arraste.pinca.distancia));
        arraste.pinca.meioX = meioX;
        arraste.pinca.meioY = meioY;
        pedirQuadro();
        return;
      }

      if (!arraste.ativo) {
        pedirQuadro();
        return;
      }
      if (!arraste.moveu) {
        if (Math.hypot(e.clientX - arraste.inicioX, e.clientY - arraste.inicioY) < 5) return;
        arraste.moveu = true;
        raiz.classList.add('arrastando');
        try { janela.setPointerCapture(e.pointerId); } catch (erro) { void erro; }
      }
      const dx = e.clientX - arraste.ultimoX;
      const dy = e.clientY - arraste.ultimoY;
      arraste.ultimoX = e.clientX;
      arraste.ultimoY = e.clientY;
      const { minX, maxX, minY, maxY } = limites();
      const resistenciaX = excesso(camera.x, minX, maxX) !== 0 ? 0.35 : 1;
      const resistenciaY = excesso(camera.y, minY, maxY) !== 0 ? 0.35 : 1;
      camera.x -= (dx / camera.s) * resistenciaX;
      camera.y -= (dy / camera.s) * resistenciaY;
      const agora = performance.now();
      arraste.amostras.push({ t: agora, x: camera.x, y: camera.y });
      while (arraste.amostras.length > 2 && agora - arraste.amostras[0].t > 90) arraste.amostras.shift();
      pedirQuadro();
    });

    const soltar = (e) => {
      if (!arraste.ponteiros.has(e.pointerId)) return;
      arraste.ponteiros.delete(e.pointerId);
      if (arraste.pinca) {
        if (arraste.ponteiros.size < 2) arraste.pinca = null;
        if (arraste.ponteiros.size === 0) {
          arraste.ativo = false;
          raiz.classList.remove('arrastando');
          ignorarClique = true;
          window.setTimeout(() => { ignorarClique = false; }, 0);
          pedirQuadro();
        } else {
          const [restante] = [...arraste.ponteiros.values()];
          arraste.ativo = true;
          arraste.ultimoX = restante.x;
          arraste.ultimoY = restante.y;
          arraste.amostras = [{ t: performance.now(), x: camera.x, y: camera.y }];
        }
        return;
      }
      if (!arraste.ativo) return;
      arraste.ativo = false;
      if (arraste.moveu) {
        const agora = performance.now();
        const primeira = arraste.amostras[0];
        const ultima = arraste.amostras[arraste.amostras.length - 1];
        const intervalo = Math.max(16, ultima.t - primeira.t);
        if (!reduzirMovimento.matches && agora - ultima.t < 60) {
          movimento.vx = limitar((ultima.x - primeira.x) / intervalo, -6 / camera.s, 6 / camera.s);
          movimento.vy = limitar((ultima.y - primeira.y) / intervalo, -6 / camera.s, 6 / camera.s);
        }
        raiz.classList.remove('arrastando');
        ignorarClique = true;
        window.setTimeout(() => { ignorarClique = false; arraste.moveu = false; }, 0);
      }
      pedirQuadro();
    };

    janela.addEventListener('pointerup', soltar);
    janela.addEventListener('pointercancel', soltar);
    janela.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') ponteiro.ativo = false;
      pedirQuadro();
    });

    janela.addEventListener('click', (e) => {
      if (!ignorarClique) return;
      e.preventDefault();
      e.stopPropagation();
      ignorarClique = false;
    }, true);

    janela.addEventListener('dragstart', (e) => { if (mesaAtiva()) e.preventDefault(); });

    janela.addEventListener('wheel', (e) => {
      if (!mesaAtiva()) return;
      e.preventDefault();
      cancelarVoo();
      movimento.vx = 0;
      movimento.vy = 0;
      ultimoGiro = performance.now();
      const fator = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? tela.h : 1;
      if (e.ctrlKey || e.metaKey) {
        zoomEm(e.clientX, e.clientY, camera.s * Math.exp(-e.deltaY * fator * 0.0025));
      } else {
        const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
        const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
        camera.x += (dx * fator) / camera.s;
        camera.y += (dy * fator) / camera.s;
      }
      pedirQuadro();
    }, { passive: false });

    janela.addEventListener('dblclick', (e) => {
      if (!mesaAtiva() || e.target.closest('input, textarea, button, label')) return;
      const no = e.target.closest('[data-no]');
      if (!no) return;
      const ret = retanguloNoPlano(no);
      voarPara(enquadramento(ret, { sMax: 1, sMin: 0.3, margem: 40 }));
    });

    janela.addEventListener('scroll', () => {
      janela.scrollLeft = 0;
      janela.scrollTop = 0;
    });

    window.addEventListener('scroll', () => {
      if (mesaAtiva() && (window.scrollX || window.scrollY)) window.scrollTo(0, 0);
    });
  }

  function ligarFoco() {
    document.addEventListener('focusin', (e) => {
      if (focoProgramatico || !mesaAtiva()) return;
      if (!plano.contains(e.target)) return;
      janela.scrollLeft = 0;
      janela.scrollTop = 0;
      garantirVisivel(e.target);
    });
  }

  function ligarTeclado() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modoIndice()) {
        e.preventDefault();
        fecharIndice();
        return;
      }
      if (e.key === 'Escape' && compacto() && gaveta && !gaveta.hidden && mesaAtiva()) {
        e.preventDefault();
        const voltarFoco = painel.contains(document.activeElement);
        definirGaveta(false);
        if (voltarFoco) alternarMapa.focus({ preventScroll: true });
        return;
      }
      if (!mesaAtiva()) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      const base = movimento.voo ? movimento.voo.para : camera;
      const passo = (e.shiftKey ? 440 : 150) / camera.s;
      let alvo = null;
      switch (e.key) {
        case 'ArrowLeft': alvo = { x: base.x - passo, y: base.y }; break;
        case 'ArrowRight': alvo = { x: base.x + passo, y: base.y }; break;
        case 'ArrowUp': alvo = { x: base.x, y: base.y - passo }; break;
        case 'ArrowDown': alvo = { x: base.x, y: base.y + passo }; break;
        case '+':
        case '=': alvo = { x: base.x, y: base.y, s: (base.s ?? camera.s) * 1.25 }; break;
        case '-':
        case '_': alvo = { x: base.x, y: base.y, s: (base.s ?? camera.s) / 1.25 }; break;
        case 'Home': e.preventDefault(); voarParaRegiao('inicio'); return;
        default: return;
      }
      e.preventDefault();
      const { minX, maxX, minY, maxY } = limites();
      alvo.x = limitar(alvo.x, minX, maxX);
      alvo.y = limitar(alvo.y, minY, maxY);
      voarPara(alvo, { duracao: 280 });
    });
  }

  function ligarMinimapa() {
    const estado = { ativo: false, moveu: false, id: null, x0: 0, y0: 0 };
    const centrarNoPonto = (clientX, clientY, voando) => {
      const r = minimapaPlano.getBoundingClientRect();
      const k = escalaMinimapa();
      const x = limitar((clientX - r.left) / k, 0, PLANO.largura);
      const y = limitar((clientY - r.top) / k, 0, PLANO.altura);
      if (voando) voarPara({ x, y });
      else {
        cancelarVoo();
        camera.x = x;
        camera.y = y;
        aplicarCamera();
      }
    };
    minimapaPlano.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      estado.ativo = true;
      estado.moveu = false;
      estado.x0 = e.clientX;
      estado.y0 = e.clientY;
      estado.id = e.pointerId;
    });
    minimapaPlano.addEventListener('pointermove', (e) => {
      if (!estado.ativo || e.pointerId !== estado.id) return;
      if (!estado.moveu && Math.hypot(e.clientX - estado.x0, e.clientY - estado.y0) < 3) return;
      if (!estado.moveu) {
        estado.moveu = true;
        try { minimapaPlano.setPointerCapture(e.pointerId); } catch (erro) { void erro; }
      }
      centrarNoPonto(e.clientX, e.clientY, false);
    });
    const terminar = (e) => {
      if (!estado.ativo || e.pointerId !== estado.id) return;
      estado.ativo = false;
      if (!estado.moveu && !e.target.closest('[data-regiao-mini]')) centrarNoPonto(e.clientX, e.clientY, true);
      if (estado.moveu) {
        ignorarCliqueMinimapa = true;
        window.setTimeout(() => { ignorarCliqueMinimapa = false; }, 0);
      }
    };
    let ignorarCliqueMinimapa = false;
    minimapaPlano.addEventListener('pointerup', terminar);
    minimapaPlano.addEventListener('pointercancel', terminar);
    minimapaPlano.addEventListener('click', (e) => {
      if (!ignorarCliqueMinimapa) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  function ligarZoom() {
    document.querySelectorAll('[data-zoom]').forEach((botao) => {
      botao.addEventListener('click', () => {
        const fator = Number(botao.dataset.zoom) > 0 ? 1.3 : 1 / 1.3;
        const base = movimento.voo ? movimento.voo.para : camera;
        voarPara({ x: base.x, y: base.y, s: (base.s ?? camera.s) * fator }, { duracao: 320 });
      });
    });
  }

  function repousarFormaViva() {
    if (!reduzirMovimento.matches) return;
    letrasVivas.forEach((letra) => {
      letra.atual = ELSH_BASE;
      letra.escrito = ELSH_BASE;
      letra.el.style.removeProperty('--elsh');
      letra.el.classList.remove('viva');
    });
  }

  function definirGaveta(aberta) {
    if (!gaveta || !alternarMapa) return;
    gaveta.hidden = !aberta;
    alternarMapa.setAttribute('aria-expanded', String(aberta));
    if (aberta) {
      posicionarMinimapa();
      atualizarMinimapa();
    }
  }

  function ligarGaveta() {
    if (!gaveta || !alternarMapa) return;
    alternarMapa.addEventListener('click', () => definirGaveta(gaveta.hidden));
    gaveta.addEventListener('click', (e) => {
      if (compacto() && e.target.closest('[data-regiao-mini]')) definirGaveta(false);
    });
    telaCompacta.addEventListener('change', () => {
      definirGaveta(!compacto());
      medirTela();
      if (mesaAtiva()) aplicarCamera();
    });
  }

  function ligarFios() {
    document.querySelectorAll('.fio-botao').forEach((botao) => {
      botao.addEventListener('click', () => acenderFio(botao.dataset.tema));
    });
  }

  function ligarTela() {
    const play = document.querySelector('[data-tela-play]');
    const aviso = document.querySelector('[data-tela-aviso]');
    const fechar = document.querySelector('[data-tela-fechar]');
    if (!play || !aviso || !fechar) return;
    play.hidden = false;
    play.addEventListener('click', () => {
      aviso.hidden = false;
      play.hidden = true;
      fechar.focus({ preventScroll: true });
    });
    fechar.addEventListener('click', () => {
      aviso.hidden = true;
      play.hidden = false;
      play.focus({ preventScroll: true });
    });
  }

  function ligarCarta() {
    const form = document.querySelector('[data-carta-form]');
    const guardada = document.querySelector('[data-carta-guardada]');
    const resumo = document.querySelector('[data-carta-resumo]');
    const outra = document.querySelector('[data-carta-outra]');
    if (!form || !guardada) return;
    let tentou = false;
    const regras = [
      {
        campo: () => form.elements.nome,
        erroId: 'carta-nome-erro',
        foco: () => form.elements.nome,
        nome: 'nome',
        validar: (el) => (el.value.trim() ? '' : 'Falta o seu nome. Pode ser apelido: carta não é cartório.'),
      },
      {
        campo: () => form.elements.email,
        erroId: 'carta-email-erro',
        foco: () => form.elements.email,
        nome: 'e-mail',
        validar: (el) => {
          const valor = el.value.trim();
          if (!valor) return 'Falta o e-mail, senão a resposta não tem para onde ir.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) return 'Esse e-mail parece incompleto. Confira o @ e o que vem depois dele.';
          return '';
        },
      },
      {
        campo: () => form.querySelector('.campo-motivo'),
        erroId: 'carta-motivo-erro',
        foco: () => form.querySelector('input[name="motivo"]'),
        nome: 'motivo',
        validar: () => (form.querySelector('input[name="motivo"]:checked') ? '' : 'Escolha um motivo. Se nenhum serve, “Outra coisa” serve.'),
      },
      {
        campo: () => form.elements.mensagem,
        erroId: 'carta-mensagem-erro',
        foco: () => form.elements.mensagem,
        nome: 'mensagem',
        validar: (el) => (el.value.trim() ? '' : 'A carta está em branco. Uma linha já basta.'),
      },
    ];

    const aplicarRegra = (regra) => {
      const el = regra.campo();
      const mensagem = regra.validar(el);
      const erro = document.getElementById(regra.erroId);
      erro.textContent = mensagem;
      erro.hidden = !mensagem;
      if (regra.nome === 'motivo') {
        form.querySelectorAll('input[name="motivo"]').forEach((radio) => {
          if (mensagem) radio.setAttribute('aria-invalid', 'true');
          else radio.removeAttribute('aria-invalid');
        });
      } else if (mensagem) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
      return mensagem;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      tentou = true;
      const falhas = regras.filter((regra) => aplicarRegra(regra));
      if (falhas.length) {
        const nomes = falhas.map((regra) => regra.nome);
        const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0];
        resumo.textContent = falhas.length > 1 ? `Faltam ${falhas.length} coisas na carta: ${lista}.` : `Falta uma coisa na carta: ${lista}.`;
        resumo.hidden = false;
        falhas[0].foco().focus();
        return;
      }
      resumo.hidden = true;
      form.hidden = true;
      guardada.hidden = false;
      guardada.focus();
      anunciar('Carta guardada. Isto é um protótipo: nada foi enviado ainda.');
    });

    form.addEventListener('input', (e) => {
      if (!tentou) return;
      const regra = regras.find((r) => {
        const el = r.campo();
        return el === e.target || (el && el.contains && el.contains(e.target));
      });
      if (regra) aplicarRegra(regra);
      if (!regras.some((r) => r.validar(r.campo()))) resumo.hidden = true;
    });

    if (outra) {
      outra.addEventListener('click', () => {
        form.reset();
        tentou = false;
        regras.forEach((regra) => {
          const erro = document.getElementById(regra.erroId);
          erro.hidden = true;
          erro.textContent = '';
        });
        form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
        guardada.hidden = true;
        form.hidden = false;
        form.elements.nome.focus();
      });
    }
  }

  function ajustarDica() {
    const dica = document.querySelector('[data-dica]');
    if (!dica) return;
    dica.textContent = ponteiroFino.matches
      ? 'arraste ou gire a roda do mouse para explorar · ou abra o índice'
      : 'arraste com um dedo para explorar · ou abra o índice';
  }

  function caixaDoNo(no) {
    const partes = [no, ...no.children].filter((el) => el.getClientRects().length);
    return uniao(partes.map(retanguloNoPlano));
  }

  function margensIniciais() {
    if (tela.w < 700) return { esquerda: 50, direita: 16, topo: 24, base: 64 };
    return { esquerda: 60, direita: 60, topo: 24, base: compacto() ? 76 : 24 };
  }

  function escalaInicial(noTitulo, margens) {
    const alturaUtil = tela.h - tela.topo;
    let ret = retanguloNoPlano(noTitulo);
    let s = 1;
    for (let passo = 0; passo < 2; passo += 1) {
      s = limitar(Math.min((tela.w - margens.esquerda - margens.direita) / ret.w, (alturaUtil - margens.topo - margens.base) / ret.h), 0.3, 1);
      plano.style.setProperty('--escala-camera', s.toFixed(4));
      ret = retanguloNoPlano(noTitulo);
    }
    return { s, ret };
  }

  function enquadrarInicio() {
    const noTitulo = document.querySelector('.no-titulo');
    const margens = margensIniciais();
    const { s, ret } = escalaInicial(noTitulo, margens);
    const x = ret.x + ret.w / 2 - (margens.esquerda - margens.direita) / 2 / s;
    const meiaL = tela.w / 2 / s;
    const meiaA = (tela.h - tela.topo) / 2 / s;
    let acima = -Infinity;
    let abaixo = Infinity;
    document.querySelectorAll('[data-no]').forEach((no) => {
      if (no === noTitulo) return;
      const r = caixaDoNo(no);
      if (r.x >= x + meiaL || r.x + r.w <= x - meiaL) return;
      if (r.y + r.h <= ret.y) acima = Math.max(acima, r.y + r.h);
      else if (r.y >= ret.y + ret.h) abaixo = Math.min(abaixo, r.y);
    });
    const respiro = 8 / s;
    const centroTitulo = ret.y + ret.h / 2;
    const centroLivre = acima > -Infinity && abaixo < Infinity ? (acima + abaixo) / 2 : centroTitulo;
    let minY = ret.y + ret.h + margens.base / s - meiaA;
    let maxY = ret.y - margens.topo / s + meiaA;
    if (minY > maxY) {
      minY = (minY + maxY) / 2;
      maxY = minY;
    }
    const livreMin = Math.max(minY, acima + respiro + meiaA);
    const livreMax = Math.min(maxY, abaixo - respiro - meiaA);
    const y = livreMin <= livreMax ? limitar(centroTitulo, livreMin, livreMax) : limitar(centroLivre, minY, maxY);
    const alvo = { x, y, s };
    if (!compacto()) {
      const { cx, cy } = centroTela();
      const base = cy + (ret.y + ret.h - alvo.y) * s;
      const direita = cx + (ret.x + ret.w - alvo.x) * s;
      const topoTitulo = cy + (ret.y - alvo.y) * s;
      const caixaPainel = painel.getBoundingClientRect();
      const sobra = base - (caixaPainel.top - 20);
      if (sobra > 0 && direita > caixaPainel.left) alvo.y += Math.min(sobra, Math.max(0, topoTitulo - tela.topo - 24)) / s;
    }
    Object.assign(camera, alvo);
  }

  function iniciar() {
    raiz.classList.add('mesa-ativa');
    painel.hidden = false;
    definirGaveta(!compacto());
    document.querySelectorAll('[data-fios-controle], [data-fios-estado]').forEach((el) => { el.hidden = false; });
    medirTela();
    prepararFormaViva();
    construirReguas();
    ajustarDica();
    plano.style.transform = 'translate3d(0, 0, 0) scale(1)';
    camera.s = 1;
    calcularRegioes();
    enquadrarInicio();
    ligarNavegacao();
    ligarArraste();
    ligarFoco();
    ligarTeclado();
    ligarMinimapa();
    ligarZoom();
    ligarGaveta();
    ligarFios();
    ligarTela();
    ligarCarta();

    const hash = window.location.hash.slice(1);
    if (hash === 'indice') abrirIndice();
    else if (regioes[hash]) Object.assign(camera, alvoDaRegiao(hash));
    const cameraInicial = { ...camera };

    aplicarCamera();
    posicionarMinimapa();
    desenharFios();
    medirLetras();
    const revelar = window.setTimeout(() => raiz.classList.add('mesa-pronta'), 1200);

    Promise.all(FONTES.map((fonte) => document.fonts.load(fonte))).catch(() => null).then(() => document.fonts.ready).then(() => {
      window.clearTimeout(revelar);
      raiz.classList.add('mesa-pronta');
      if (!mesaAtiva()) return;
      medirTela();
      const atual = { ...camera };
      const intocada = !movimento.voo && !regioes[hash] && atual.x === cameraInicial.x && atual.y === cameraInicial.y && atual.s === cameraInicial.s;
      Object.assign(camera, { s: 1, x: PLANO.largura / 2, y: PLANO.altura / 2 });
      aplicarCamera();
      calcularRegioes();
      desenharFios();
      medirLetras();
      posicionarMinimapa();
      if (intocada) enquadrarInicio();
      else Object.assign(camera, atual);
      aplicarCamera();
    });

    window.addEventListener('resize', () => {
      medirTela();
      if (!mesaAtiva()) return;
      aplicarCamera();
      posicionarMinimapa();
    });
    ponteiroFino.addEventListener('change', ajustarDica);
    reduzirMovimento.addEventListener('change', repousarFormaViva);
  }

  iniciar();
})();
