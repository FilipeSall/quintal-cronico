const raiz = document.documentElement;
raiz.classList.add("js");

const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
const semPonteiroFino = window.matchMedia("(hover: none), (pointer: coarse)");
const temObservador = "IntersectionObserver" in window;

function iniciarLanterna() {
  const sala = document.querySelector("[data-lanterna-sala]");
  const lanterna = sala && sala.querySelector("[data-lanterna]");
  if (!sala || !lanterna) return;

  const luzNaParede = sala.querySelector(".entrada__luz-na-parede");
  const interruptor = sala.querySelector("[data-interruptor]");
  const imagem = lanterna.querySelector(".lanterna__escuro");

  const [descansoX, descansoY] = (lanterna.dataset.descanso || "0.4,0.56").split(",").map(parseFloat);
  const POSICAO_DE_DESCANSO = { x: descansoX, y: descansoY };
  const RAIO = parseFloat(lanterna.dataset.raio || "0.36");
  const INERCIA_MS = 260;
  const PAUSA_APOS_TOQUE_MS = 2800;

  const luz = {
    x: 0,
    y: 0,
    alvoX: 0,
    alvoY: 0,
    ultimoToque: -Infinity,
    ultimoQuadro: 0,
    visivel: true,
    ponteiroDentro: false,
    quadro: 0,
    ativa: false,
  };

  let geometria = { esquerda: 0, topo: 0, largura: 1, altura: 1 };

  function medir() {
    const caixaSala = sala.getBoundingClientRect();
    const caixaObra = lanterna.getBoundingClientRect();
    geometria = {
      esquerda: caixaObra.left - caixaSala.left,
      topo: caixaObra.top - caixaSala.top,
      largura: caixaObra.width || 1,
      altura: caixaObra.height || 1,
    };
  }

  function pontoDeDescanso() {
    return {
      x: geometria.esquerda + geometria.largura * POSICAO_DE_DESCANSO.x,
      y: geometria.topo + geometria.altura * POSICAO_DE_DESCANSO.y,
    };
  }

  function pontoDeDeriva(tempo) {
    const centroX = geometria.esquerda + geometria.largura * POSICAO_DE_DESCANSO.x;
    const centroY = geometria.topo + geometria.altura * POSICAO_DE_DESCANSO.y;
    return {
      x: centroX + geometria.largura * 0.22 * Math.sin(tempo * 0.00021),
      y: centroY + geometria.altura * 0.18 * Math.sin(tempo * 0.00029 + 1.3),
    };
  }

  function apontarPara(x, y) {
    luz.alvoX = x;
    luz.alvoY = y;
  }

  function desenhar(tempo) {
    const { largura, altura, esquerda, topo } = geometria;
    const raioBase = Math.min(largura, altura * 0.8) * (semPonteiroFino.matches ? RAIO * 1.1 : RAIO);
    const respiro = 1 + Math.sin(tempo * 0.0017) * 0.025 + Math.sin(tempo * 0.0041) * 0.012;
    const xNaObra = luz.x - esquerda;
    const yNaObra = luz.y - topo;
    const desvioX = Math.sin(tempo * 0.0011) * largura * 0.045;
    const desvioY = Math.cos(tempo * 0.0013) * altura * 0.04;

    lanterna.style.setProperty("--lx", `${xNaObra.toFixed(1)}px`);
    lanterna.style.setProperty("--ly", `${yNaObra.toFixed(1)}px`);
    lanterna.style.setProperty("--l2x", `${(xNaObra + desvioX + raioBase * 0.12).toFixed(1)}px`);
    lanterna.style.setProperty("--l2y", `${(yNaObra + desvioY - raioBase * 0.08).toFixed(1)}px`);
    lanterna.style.setProperty("--rx", `${(raioBase * respiro).toFixed(1)}px`);
    lanterna.style.setProperty("--ry", `${(raioBase * 0.92 * (2 - respiro)).toFixed(1)}px`);

    if (luzNaParede) {
      luzNaParede.style.setProperty("--hx", `${luz.x.toFixed(1)}px`);
      luzNaParede.style.setProperty("--hy", `${luz.y.toFixed(1)}px`);
    }
  }

  function passo(tempo) {
    const intervalo = Math.min(64, tempo - (luz.ultimoQuadro || tempo));
    luz.ultimoQuadro = tempo;

    if (semPonteiroFino.matches && tempo - luz.ultimoToque > PAUSA_APOS_TOQUE_MS) {
      const deriva = pontoDeDeriva(tempo);
      apontarPara(deriva.x, deriva.y);
    }

    const fator = 1 - Math.exp(-intervalo / INERCIA_MS);
    luz.x += (luz.alvoX - luz.x) * fator;
    luz.y += (luz.alvoY - luz.y) * fator;
    desenhar(tempo);

    if (luz.ativa && luz.visivel && !document.hidden) {
      luz.quadro = requestAnimationFrame(passo);
    } else {
      luz.quadro = 0;
    }
  }

  function retomar() {
    if (luz.quadro || !luz.ativa || !luz.visivel || document.hidden) return;
    luz.ultimoQuadro = 0;
    luz.quadro = requestAnimationFrame(passo);
  }

  function pausar() {
    if (luz.quadro) cancelAnimationFrame(luz.quadro);
    luz.quadro = 0;
  }

  function posicaoDoEvento(evento) {
    const caixaSala = sala.getBoundingClientRect();
    return { x: evento.clientX - caixaSala.left, y: evento.clientY - caixaSala.top };
  }

  sala.addEventListener("pointermove", (evento) => {
    if (!luz.ativa) return;
    const ponto = posicaoDoEvento(evento);
    if (evento.pointerType === "touch") luz.ultimoToque = performance.now();
    luz.ponteiroDentro = true;
    apontarPara(ponto.x, ponto.y);
  });

  sala.addEventListener("pointerdown", (evento) => {
    if (!luz.ativa || evento.pointerType === "mouse") return;
    const ponto = posicaoDoEvento(evento);
    luz.ultimoToque = performance.now();
    apontarPara(ponto.x, ponto.y);
  });

  sala.addEventListener("pointerleave", (evento) => {
    luz.ponteiroDentro = false;
    if (evento.pointerType !== "mouse") return;
    const descanso = pontoDeDescanso();
    apontarPara(descanso.x, descanso.y);
  });

  function ligar() {
    medir();
    const descanso = pontoDeDescanso();
    luz.x = descanso.x;
    luz.y = descanso.y;
    apontarPara(descanso.x, descanso.y);
    desenhar(performance.now());
    luz.ativa = true;
    raiz.classList.add("tem-lanterna");
    retomar();
  }

  function desligar() {
    luz.ativa = false;
    pausar();
    raiz.classList.remove("tem-lanterna", "sala-acesa");
    if (interruptor) interruptor.setAttribute("aria-pressed", "false");
  }

  if (interruptor) {
    interruptor.addEventListener("click", () => {
      const acesa = interruptor.getAttribute("aria-pressed") !== "true";
      interruptor.setAttribute("aria-pressed", String(acesa));
      raiz.classList.toggle("sala-acesa", acesa);
      luz.ativa = !acesa;
      if (acesa) {
        pausar();
      } else {
        retomar();
      }
    });
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      const antes = pontoDeDescanso();
      medir();
      if (!luz.ponteiroDentro) {
        const depois = pontoDeDescanso();
        luz.x += depois.x - antes.x;
        luz.y += depois.y - antes.y;
        apontarPara(depois.x, depois.y);
      }
    }).observe(sala);
  } else {
    window.addEventListener("resize", medir);
  }

  if (temObservador) {
    new IntersectionObserver((entradas) => {
      luz.visivel = entradas[0].isIntersecting;
      if (luz.visivel) {
        retomar();
      } else {
        pausar();
      }
    }).observe(sala);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pausar();
    } else {
      retomar();
    }
  });

  function aplicarPreferencia() {
    if (movimentoReduzido.matches) {
      desligar();
      return;
    }
    const acender = () => {
      if (!movimentoReduzido.matches && !raiz.classList.contains("tem-lanterna")) ligar();
    };
    if (imagem.complete && imagem.naturalWidth) {
      acender();
    } else if (typeof imagem.decode === "function") {
      imagem.decode().then(acender, acender);
    } else {
      imagem.addEventListener("load", acender, { once: true });
    }
  }

  movimentoReduzido.addEventListener("change", aplicarPreferencia);
  aplicarPreferencia();
}

function iniciarEmergencia() {
  if (movimentoReduzido.matches || !temObservador) return;
  const obras = document.querySelectorAll("[data-emerge]");
  if (!obras.length) return;

  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        entrada.target.classList.add("acesa");
        observador.unobserve(entrada.target);
      }
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
  );

  for (const obra of obras) {
    const caixa = obra.getBoundingClientRect();
    if (caixa.bottom < 0) {
      obra.classList.add("acesa");
    } else {
      observador.observe(obra);
    }
  }
  raiz.classList.add("emerge-ativo");

  movimentoReduzido.addEventListener("change", () => {
    if (!movimentoReduzido.matches) return;
    raiz.classList.remove("emerge-ativo");
  });
}

function iniciarPlanta() {
  const planta = document.querySelector(".planta");
  if (!planta) return;
  const botao = planta.querySelector(".planta__botao");
  const lista = planta.querySelector(".planta__lista");

  function estaAberta() {
    return planta.classList.contains("planta--aberta");
  }

  function alternar(abrir, devolverFoco) {
    planta.classList.toggle("planta--aberta", abrir);
    botao.setAttribute("aria-expanded", String(abrir));
    if (!abrir && devolverFoco) botao.focus();
  }

  botao.addEventListener("click", () => alternar(!estaAberta(), false));

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && estaAberta()) alternar(false, true);
  });

  lista.addEventListener("click", (evento) => {
    if (evento.target.closest("a")) alternar(false, false);
  });

  document.addEventListener("click", (evento) => {
    if (estaAberta() && !planta.contains(evento.target)) alternar(false, false);
  });

  planta.addEventListener("focusout", (evento) => {
    if (estaAberta() && evento.relatedTarget && !planta.contains(evento.relatedTarget)) {
      alternar(false, false);
    }
  });

  if (!temObservador) return;
  const links = new Map(
    Array.from(lista.querySelectorAll("a[data-sala]"), (link) => [link.dataset.sala, link])
  );
  const visiveis = new Set();

  function marcarSalaAtual() {
    let atual = null;
    for (const secao of document.querySelectorAll("[data-sala-planta]")) {
      if (visiveis.has(secao)) atual = secao.dataset.salaPlanta;
    }
    for (const [sala, link] of links) {
      if (sala === atual) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }

  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) {
          visiveis.add(entrada.target);
        } else {
          visiveis.delete(entrada.target);
        }
      }
      marcarSalaAtual();
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  document.querySelectorAll("[data-sala-planta]").forEach((secao) => observador.observe(secao));
}


const POSTS = [
  {
    slug: "transgressao",
    titulo: "Transgressão",
    subtitulo: "para quem já se sentiu com defeito de fábrica",
    data: "2026-12-03",
    dataTexto: "03 dez 2026",
    alt: "Colagem Transgressão: caveira com brinco de pérola e lábios vermelhos, relógio, corações-pirulito e ondas à maneira de Van Gogh sob céu estrelado.",
    trechos: ["Não preciso mais ser cruel com os personagens que residem nos meus galpões."],
  },
  {
    slug: "samarcanda",
    titulo: "Samarcanda",
    subtitulo: "um sonho tão vívido que não sei se sonhei ou vivi",
    data: "2026-11-26",
    dataTexto: "26 nov 2026",
    alt: "Colagem Samarcanda: cavalo azul alado diante de uma varanda com rosas, homem de costas e ladrilhos.",
    resumo: "O narrador acorda às 4h20 e grava um áudio para não esquecer o sonho: era jardineiro de um palácio, viu a Morte no roseiral, fugiu para o sultão e ganhou um cavalo para ir a Samarcanda. Mas a Morte tinha um encontro marcado com ele lá, naquela noite.",
    trechos: [
      "São quatro e vinte da manhã e, mais uma vez, me aconteceu de novo",
      "Tenho um encontro marcado com ele em Samarcanda esta noite.",
    ],
  },
  {
    slug: "artefato-bidimensional",
    titulo: "Artefato Bidimensional",
    subtitulo: "porque a oportunidade vem na hora certa",
    data: "2026-11-19",
    dataTexto: "19 nov 2026",
    alt: "Colagem Artefato Bidimensional: silhueta verde diante de moldura dourada com bustos clássicos em série, olhos e um peixe.",
    resumo: "Narrado em segunda pessoa: um guarda de museu observa uma visitante numa galeria de colagens.",
    trechos: ["Você olha no relógio, ela é pontual."],
  },
  {
    slug: "presente",
    titulo: "Presente",
    subtitulo: "porquanto não há outro momento senão este",
    data: "2026-11-12",
    dataTexto: "12 nov 2026",
    alt: "Colagem Presente: corpo dentro de um elevador, neurônios azuis e bolhas, uma delas com um peixe dourado.",
    trechos: [
      "Segure a minha mão. Prazer, eu sou a voz da sua cabeça enquanto tudo isso se sucede.",
      "Trinta e quatro. Trinta e três. Trinta e dois.",
    ],
  },
  {
    slug: "fantasmagorica",
    titulo: "Fantasmagórica",
    subtitulo: "só mais esta história",
    data: "2026-11-05",
    dataTexto: "05 nov 2026",
    alt: "Colagem Fantasmagórica: figuras cobertas com lençol de fantasma e óculos escuros, onda japonesa e um livro.",
  },
  {
    slug: "pais-dos-sonhos",
    titulo: "País dos Sonhos",
    subtitulo: "frustrei-me que já haviam inventado o conceito que eu gostaria de criar",
    data: "2026-10-29",
    dataTexto: "29 out 2026",
    alt: "Colagem País dos Sonhos: escada com coelhos subindo ao céu, um planeta, um olho enorme e um cacto.",
  },
  {
    slug: "deja-vu",
    titulo: "Déjà-Vu",
    subtitulo: "você já leu este texto antes",
    data: "2026-10-22",
    dataTexto: "22 out 2026",
    alt: "Colagem Déjà-Vu: televisão antiga, olho chorando, peixe dourado e tabuleiro colorido.",
  },
  {
    slug: "punicao-pisciana",
    titulo: "Punição Pisciana",
    subtitulo: "pra não dizer que não alertei do problema político das big techs",
    data: "2026-10-15",
    dataTexto: "15 out 2026",
    alt: "Colagem Punição Pisciana: robôs em volta de um peixe dourado de terno e gravata sobre uma placa-mãe.",
  },
  {
    slug: "autocritica",
    titulo: "Autocrítica",
    subtitulo: "a atividade que sempre demandaram da Gauche",
    data: "2026-10-08",
    dataTexto: "08 out 2026",
    alt: "Colagem Autocrítica: ondas revoltas, um submarino amarelo e a cauda de uma baleia.",
  },
  {
    slug: "relato-de-campo",
    titulo: "Relato de Campo",
    subtitulo: "porque é preciso se perder para se encontrar",
    data: "2026-10-01",
    dataTexto: "01 out 2026",
    alt: "Colagem Relato de Campo: mulher feita de galáxia num deserto, rosa dos ventos e redemoinho dourado.",
  },
  {
    slug: "operacao-boquinha-de-siri",
    titulo: "Operação Boquinha de Siri",
    subtitulo: "a poucos dias da eleição, mais uma delação de abrir a boca",
    data: "2026-09-24",
    dataTexto: "24 set 2026",
    alt: "Colagem Operação Boquinha de Siri: boca enorme com dentes de ouro em volta da Terra, um trem e um astronauta.",
  },
  {
    slug: "o-translucido-processo-de-morrer",
    titulo: "O translúcido processo de morrer",
    subtitulo: "uma ode a Brás Cubas",
    data: "2026-09-17",
    dataTexto: "17 set 2026",
    alt: "Colagem O translúcido processo de morrer: moldura dourada, mão que desce do alto, figura translúcida roxa e coluna clássica.",
  },
];

const ENDERECO_SUBSTACK = "https://quintalcronico.substack.com/p/";
const PASTA_CAPAS = "../../assets/substack/";

function iniciarCarrossel() {
  const carrossel = document.querySelector("[data-carrossel]");
  if (!carrossel) return;
  const trilho = carrossel.querySelector(".carrossel__trilho");
  const itens = Array.from(trilho.querySelectorAll(".carrossel__item"));
  const anterior = carrossel.querySelector("[data-carrossel-anterior]");
  const proximo = carrossel.querySelector("[data-carrossel-proximo]");
  const contador = carrossel.querySelector("[data-carrossel-contador]");
  const total = String(itens.length).padStart(2, "0");

  function indiceAtual() {
    const inicio = trilho.getBoundingClientRect().left + parseFloat(getComputedStyle(trilho).scrollPaddingLeft || 0);
    let melhor = 0;
    let menorDistancia = Infinity;
    itens.forEach((item, indice) => {
      const distancia = Math.abs(item.getBoundingClientRect().left - inicio);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        melhor = indice;
      }
    });
    return melhor;
  }

  function atualizar() {
    const indice = indiceAtual();
    const noFim = trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4;
    contador.textContent = `${String(indice + 1).padStart(2, "0")} / ${total}`;
    anterior.disabled = trilho.scrollLeft <= 4;
    proximo.disabled = noFim;
  }

  function irPara(indice) {
    const alvo = itens[Math.max(0, Math.min(itens.length - 1, indice))];
    const deslocamento = alvo.offsetLeft - trilho.offsetLeft - parseFloat(getComputedStyle(trilho).scrollPaddingLeft || 0);
    trilho.scrollTo({ left: deslocamento, behavior: movimentoReduzido.matches ? "auto" : "smooth" });
  }

  anterior.addEventListener("click", () => irPara(indiceAtual() - 1));
  proximo.addEventListener("click", () => irPara(indiceAtual() + 1));

  let agendado = 0;
  trilho.addEventListener("scroll", () => {
    if (agendado) return;
    agendado = requestAnimationFrame(() => {
      agendado = 0;
      atualizar();
    });
  }, { passive: true });
  window.addEventListener("resize", atualizar);
  atualizar();

  if (!temObservador || !semPonteiroFino.matches) return;
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        entrada.target.classList.toggle("carrossel__item--aceso", entrada.intersectionRatio > 0.85);
      }
    },
    { root: trilho, threshold: [0, 0.85, 1] }
  );
  itens.forEach((item) => observador.observe(item));
}

function iniciarLeitor() {
  const leitor = document.querySelector("[data-leitor]");
  if (!leitor || typeof leitor.showModal !== "function") return;

  const imagem = leitor.querySelector("[data-leitor-imagem]");
  const data = leitor.querySelector("[data-leitor-data]");
  const titulo = leitor.querySelector("[data-leitor-titulo]");
  const subtitulo = leitor.querySelector("[data-leitor-subtitulo]");
  const resumo = leitor.querySelector("[data-leitor-resumo]");
  const trechos = leitor.querySelector("[data-leitor-trechos]");
  const nota = leitor.querySelector("[data-leitor-nota]");
  const link = leitor.querySelector("[data-leitor-link]");
  const fechar = leitor.querySelector("[data-leitor-fechar]");
  const anterior = leitor.querySelector("[data-leitor-anterior]");
  const proximo = leitor.querySelector("[data-leitor-proximo]");
  let indice = 0;
  let origem = null;

  function preencher(novoIndice) {
    indice = (novoIndice + POSTS.length) % POSTS.length;
    const post = POSTS[indice];
    imagem.src = `${PASTA_CAPAS}${post.slug}.webp`;
    imagem.alt = post.alt;
    data.textContent = post.dataTexto;
    data.dateTime = post.data;
    titulo.textContent = post.titulo;
    subtitulo.textContent = post.subtitulo;
    resumo.textContent = post.resumo || "";
    resumo.hidden = !post.resumo;
    trechos.replaceChildren(
      ...(post.trechos || []).map((trecho) => {
        const item = document.createElement("li");
        const citacao = document.createElement("blockquote");
        const paragrafo = document.createElement("p");
        paragrafo.textContent = trecho;
        citacao.append(paragrafo);
        item.append(citacao);
        return item;
      })
    );
    trechos.hidden = !post.trechos;
    nota.textContent = post.trechos
      ? "Trechos literais. O texto inteiro está no Substack."
      : "O texto inteiro desta colagem está no Substack.";
    link.href = `${ENDERECO_SUBSTACK}${post.slug}`;
    link.textContent = `Ler ${post.titulo} no Substack`;
    anterior.textContent = `← ${POSTS[(indice - 1 + POSTS.length) % POSTS.length].titulo}`;
    proximo.textContent = `${POSTS[(indice + 1) % POSTS.length].titulo} →`;
  }

  function abrir(slug, gatilho) {
    const encontrado = POSTS.findIndex((post) => post.slug === slug);
    if (encontrado < 0) return false;
    origem = gatilho;
    preencher(encontrado);
    leitor.showModal();
    titulo.focus();
    return true;
  }

  document.querySelectorAll("[data-post]").forEach((gatilho) => {
    gatilho.addEventListener("click", (evento) => {
      if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.button === 1) return;
      if (abrir(gatilho.dataset.post, gatilho)) evento.preventDefault();
    });
  });

  fechar.addEventListener("click", () => leitor.close());
  anterior.addEventListener("click", () => {
    preencher(indice - 1);
    titulo.focus();
  });
  proximo.addEventListener("click", () => {
    preencher(indice + 1);
    titulo.focus();
  });

  leitor.addEventListener("click", (evento) => {
    if (evento.target === leitor) leitor.close();
  });

  leitor.addEventListener("keydown", (evento) => {
    if (evento.target.closest("a, button")) return;
    if (evento.key === "ArrowLeft") {
      preencher(indice - 1);
    } else if (evento.key === "ArrowRight") {
      preencher(indice + 1);
    }
  });

  leitor.addEventListener("close", () => {
    if (origem) origem.focus();
  });
}

function iniciarProjecaoReal() {
  const video = document.querySelector("[data-projecao-real]");
  if (!video || !temObservador) return;
  let visivel = false;

  function sincronizar() {
    if (visivel && !movimentoReduzido.matches && !document.hidden) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  new IntersectionObserver(
    (entradas) => {
      visivel = entradas[0].isIntersecting;
      sincronizar();
    },
    { threshold: 0.4 }
  ).observe(video);

  movimentoReduzido.addEventListener("change", sincronizar);
  document.addEventListener("visibilitychange", sincronizar);
}

function iniciarTelas() {
  document.querySelectorAll("[data-projecao]").forEach((quadro) => {
    const play = quadro.querySelector("[data-projecao-play]");
    const aviso = quadro.querySelector(".tela__aviso");
    const fechar = quadro.querySelector("[data-projecao-fechar]");
    const status = quadro.parentElement.querySelector("[data-projecao-status]");
    const mensagem = aviso.querySelector(".tela__aviso-titulo").textContent;

    play.addEventListener("click", () => {
      quadro.classList.add("tela--aviso");
      play.hidden = true;
      aviso.hidden = false;
      if (status) status.textContent = mensagem;
      fechar.focus();
    });

    fechar.addEventListener("click", () => {
      quadro.classList.remove("tela--aviso");
      aviso.hidden = true;
      play.hidden = false;
      if (status) status.textContent = "";
      play.focus();
    });
  });
}

function iniciarApagador() {
  const gatilhos = document.querySelectorAll("[data-apagar]");
  if (!gatilhos.length) return;
  const apagador = document.createElement("div");
  apagador.className = "apagador";
  apagador.setAttribute("aria-hidden", "true");
  document.body.append(apagador);
  const ESCURECER_MS = 750;

  gatilhos.forEach((gatilho) => {
    gatilho.addEventListener("click", (evento) => {
      const alvo = document.querySelector(gatilho.getAttribute("href"));
      if (!alvo || movimentoReduzido.matches) return;
      evento.preventDefault();
      raiz.classList.remove("acendendo");
      raiz.classList.add("apagando");
      window.setTimeout(() => {
        alvo.scrollIntoView({ behavior: "auto", block: "start" });
        history.replaceState(null, "", gatilho.getAttribute("href"));
        const titulo = alvo.querySelector("h2");
        if (titulo) {
          titulo.setAttribute("tabindex", "-1");
          titulo.focus({ preventScroll: true });
        }
        raiz.classList.add("acendendo");
        raiz.classList.remove("apagando");
      }, ESCURECER_MS);
    });
  });
}
function iniciarLivroDeVisitas() {
  const formulario = document.querySelector("[data-carta]");
  const guardada = document.querySelector("[data-carta-guardada]");
  if (!formulario || !guardada) return;

  formulario.setAttribute("novalidate", "");
  const resumo = formulario.querySelector("[data-carta-resumo]");
  const nome = formulario.elements.namedItem("nome");
  const email = formulario.elements.namedItem("email");
  const mensagem = formulario.elements.namedItem("mensagem");
  const motivos = Array.from(formulario.querySelectorAll('input[name="motivo"]'));
  const tituloGuardada = guardada.querySelector(".carta-guardada__titulo");
  const novaCarta = guardada.querySelector("[data-carta-nova]");
  const FORMATO_DE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let tentouEnviar = false;

  const regras = [
    {
      chave: "carta-nome",
      campos: [nome],
      validar: () => (nome.value.trim() ? "" : "Escreva seu nome. Pode ser um apelido."),
    },
    {
      chave: "carta-email",
      campos: [email],
      validar: () => {
        const valor = email.value.trim();
        if (!valor) return "Falta o e-mail. É por ele que a resposta chega.";
        if (!FORMATO_DE_EMAIL.test(valor)) {
          return "Esse e-mail parece incompleto. Confira o @ e o domínio, como em nome@exemplo.com.";
        }
        return "";
      },
    },
    {
      chave: "motivo",
      campos: motivos,
      validar: () =>
        motivos.some((opcao) => opcao.checked)
          ? ""
          : "Escolha um motivo. Se nenhum servir, marque “Outra coisa”.",
    },
    {
      chave: "carta-mensagem",
      campos: [mensagem],
      validar: () => {
        const valor = mensagem.value.trim();
        if (!valor) return "A carta está em branco. Duas linhas já bastam.";
        if (valor.length < 10) return "A carta está curta demais. Escreva pelo menos uma frase inteira.";
        return "";
      },
    },
  ];

  function mostrarErro(regra, texto) {
    const destino = formulario.querySelector(`[data-erro-para="${regra.chave}"]`);
    destino.textContent = texto;
    destino.hidden = !texto;
    for (const campo of regra.campos) {
      if (texto) {
        campo.setAttribute("aria-invalid", "true");
      } else {
        campo.removeAttribute("aria-invalid");
      }
    }
  }

  function validarRegra(regra) {
    const texto = regra.validar();
    mostrarErro(regra, texto);
    return !texto;
  }

  for (const regra of regras) {
    for (const campo of regra.campos) {
      const evento = campo.type === "radio" ? "change" : "input";
      campo.addEventListener(evento, () => {
        if (tentouEnviar || campo.getAttribute("aria-invalid") === "true") validarRegra(regra);
      });
      if (campo.type !== "radio") {
        campo.addEventListener("blur", () => {
          if (tentouEnviar) validarRegra(regra);
        });
      }
    }
  }

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    tentouEnviar = true;
    const invalidas = regras.filter((regra) => !validarRegra(regra));

    if (invalidas.length) {
      resumo.textContent =
        invalidas.length === 1
          ? "Falta acertar 1 campo antes de enviar a carta."
          : `Faltam acertar ${invalidas.length} campos antes de enviar a carta.`;
      resumo.hidden = false;
      invalidas[0].campos[0].focus();
      return;
    }

    resumo.hidden = true;
    resumo.textContent = "";
    formulario.reset();
    tentouEnviar = false;
    formulario.hidden = true;
    guardada.hidden = false;
    tituloGuardada.focus();
  });

  novaCarta.addEventListener("click", () => {
    regras.forEach((regra) => mostrarErro(regra, ""));
    guardada.hidden = true;
    formulario.hidden = false;
    nome.focus();
  });

  document.querySelectorAll("[data-motivo]").forEach((link) => {
    link.addEventListener("click", () => {
      const opcao = motivos.find((item) => item.value === link.dataset.motivo);
      if (!opcao) return;
      if (!formulario.hidden) {
        opcao.checked = true;
        opcao.dispatchEvent(new Event("change"));
      }
    });
  });
}

function iniciarSaida() {
  const saida = document.querySelector(".saida");
  if (!saida || movimentoReduzido.matches || !temObservador) return;
  if (saida.getBoundingClientRect().top < window.innerHeight) return;

  saida.classList.add("saida--apagada");
  const observador = new IntersectionObserver(
    (entradas) => {
      if (!entradas[0].isIntersecting) return;
      saida.classList.remove("saida--apagada");
      observador.disconnect();
    },
    { threshold: 0.3 }
  );
  observador.observe(saida);
}


iniciarLanterna();
iniciarEmergencia();
iniciarPlanta();
iniciarCarrossel();
iniciarLeitor();
iniciarProjecaoReal();
iniciarTelas();
iniciarApagador();
iniciarLivroDeVisitas();
iniciarSaida();
