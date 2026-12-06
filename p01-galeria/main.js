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

  const POSICAO_DE_DESCANSO = { x: 0.4, y: 0.56 };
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
    const centroX = geometria.esquerda + geometria.largura * 0.5;
    const centroY = geometria.topo + geometria.altura * 0.52;
    return {
      x: centroX + geometria.largura * 0.3 * Math.sin(tempo * 0.00021),
      y: centroY + geometria.altura * 0.3 * Math.sin(tempo * 0.00029 + 1.3),
    };
  }

  function apontarPara(x, y) {
    luz.alvoX = x;
    luz.alvoY = y;
  }

  function desenhar(tempo) {
    const { largura, altura, esquerda, topo } = geometria;
    const raioBase = largura * (semPonteiroFino.matches ? 0.4 : 0.36);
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

function iniciarVitral() {
  if (!temObservador || !semPonteiroFino.matches || movimentoReduzido.matches) return;
  const paineis = document.querySelectorAll(".vitral__painel");
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        entrada.target.classList.toggle("vitral__painel--aceso", entrada.isIntersecting);
      }
    },
    { rootMargin: "-44% 0px -44% 0px" }
  );
  paineis.forEach((painel) => observador.observe(painel));
}

function iniciarProjecao() {
  const quadro = document.querySelector("[data-projecao]");
  if (!quadro) return;
  const play = quadro.querySelector("[data-projecao-play]");
  const aviso = quadro.querySelector(".tela__aviso");
  const fechar = quadro.querySelector("[data-projecao-fechar]");
  const status = document.querySelector("[data-projecao-status]");

  play.addEventListener("click", () => {
    quadro.classList.add("tela--aviso");
    play.hidden = true;
    aviso.hidden = false;
    if (status) {
      status.textContent = "Vídeo em produção. Quando existir, ele entra neste quadro.";
    }
    fechar.focus();
  });

  fechar.addEventListener("click", () => {
    quadro.classList.remove("tela--aviso");
    aviso.hidden = true;
    play.hidden = false;
    if (status) status.textContent = "";
    play.focus();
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
iniciarVitral();
iniciarProjecao();
iniciarLivroDeVisitas();
iniciarSaida();
