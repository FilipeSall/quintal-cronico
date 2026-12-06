(() => {
  const raiz = document.documentElement;
  raiz.classList.add("js");

  const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
  const telaEstreita = window.matchMedia("(max-width: 719px)");

  const ESTICAMENTO_MINIMO = 50;
  const ESTICAMENTO_MAXIMO = 150;

  function larguraDe(elemento) {
    return elemento.getBoundingClientRect().width;
  }

  function larguraUtil(elemento) {
    const estilo = getComputedStyle(elemento);
    return Math.floor(elemento.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight)) - 1;
  }

  function encaixarLinha(linha, alvo, fatorCrescimento) {
    linha.style.fontSize = "";
    linha.style.fontStretch = "";
    const tamanhoBase = parseFloat(getComputedStyle(linha).fontSize);
    linha.style.fontSize = `${tamanhoBase}px`;

    linha.style.fontStretch = `${ESTICAMENTO_MINIMO}%`;
    const larguraComprimida = larguraDe(linha);
    if (larguraComprimida > alvo) {
      linha.style.fontSize = `${tamanhoBase * (alvo / larguraComprimida)}px`;
      return;
    }

    linha.style.fontStretch = `${ESTICAMENTO_MAXIMO}%`;
    const larguraEsticada = larguraDe(linha);
    if (larguraEsticada <= alvo) {
      const tamanhoCrescido = Math.min(tamanhoBase * (alvo / larguraEsticada) * 0.995, tamanhoBase * fatorCrescimento);
      linha.style.fontSize = `${tamanhoCrescido}px`;
      return;
    }

    let baixo = ESTICAMENTO_MINIMO;
    let alto = ESTICAMENTO_MAXIMO;
    for (let passo = 0; passo < 14; passo += 1) {
      const meio = (baixo + alto) / 2;
      linha.style.fontStretch = `${meio}%`;
      if (larguraDe(linha) > alvo) {
        alto = meio;
      } else {
        baixo = meio;
      }
    }
    linha.style.fontStretch = `${baixo}%`;
    const sobra = alvo / larguraDe(linha);
    if (sobra > 1 && sobra < 1.02) {
      linha.style.fontSize = `${tamanhoBase * sobra}px`;
    }
  }

  function encaixarLogotipo() {
    const logotipo = document.querySelector("[data-logotipo]");
    if (!logotipo) return;
    const corpo = logotipo.querySelector(".logotipo__corpo");
    const linhas = logotipo.querySelectorAll(".logotipo__linha");
    const alvo = larguraUtil(logotipo);
    if (telaEstreita.matches) {
      corpo.style.fontSize = "";
      corpo.style.fontStretch = "";
      linhas.forEach((linha) => encaixarLinha(linha, alvo, 1.4));
      const menorTamanho = Math.min(...Array.from(linhas, (linha) => parseFloat(linha.style.fontSize)));
      linhas.forEach((linha) => {
        const proporcao = menorTamanho / parseFloat(linha.style.fontSize);
        if (proporcao < 1) {
          linha.style.fontSize = `${menorTamanho}px`;
          encaixarLinha(linha, alvo, 1);
        }
      });
      return;
    }
    linhas.forEach((linha) => {
      linha.style.fontSize = "";
      linha.style.fontStretch = "";
    });
    encaixarLinha(corpo, alvo, 3);
  }

  let quadroPendente = 0;
  function agendarEncaixe() {
    cancelAnimationFrame(quadroPendente);
    quadroPendente = requestAnimationFrame(encaixarLogotipo);
  }

  const fontesProntas = document.fonts ? document.fonts.ready : Promise.resolve();
  fontesProntas.then(() => {
    encaixarLogotipo();
    let larguraAnterior = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === larguraAnterior) return;
      larguraAnterior = window.innerWidth;
      agendarEncaixe();
    });
  });

  const logoRespira = document.querySelector("[data-respira]");
  let larguraAtual = ESTICAMENTO_MAXIMO;
  let larguraDesejada = ESTICAMENTO_MAXIMO;
  let respiracaoAtiva = false;

  function larguraPelaRolagem() {
    const periodo = Math.max(window.innerHeight * 1.8, 900);
    const fase = (window.scrollY / periodo) * Math.PI * 2;
    const amplitude = (ESTICAMENTO_MAXIMO - 58) / 2;
    return 58 + amplitude + amplitude * Math.cos(fase);
  }

  function aplicarLargura(valor) {
    const peso = 800 + (ESTICAMENTO_MAXIMO - valor) * 1.08;
    logoRespira.style.fontStretch = `${valor.toFixed(2)}%`;
    logoRespira.style.fontWeight = `${Math.round(peso)}`;
  }

  function quadroDeRespiro() {
    const diferenca = larguraDesejada - larguraAtual;
    if (Math.abs(diferenca) < 0.05) {
      larguraAtual = larguraDesejada;
      aplicarLargura(larguraAtual);
      respiracaoAtiva = false;
      return;
    }
    larguraAtual += diferenca * 0.12;
    aplicarLargura(larguraAtual);
    requestAnimationFrame(quadroDeRespiro);
  }

  function aoRolar() {
    if (movimentoReduzido.matches) return;
    larguraDesejada = larguraPelaRolagem();
    if (!respiracaoAtiva) {
      respiracaoAtiva = true;
      requestAnimationFrame(quadroDeRespiro);
    }
  }

  function configurarRespiro() {
    if (!logoRespira) return;
    if (movimentoReduzido.matches) {
      logoRespira.style.fontStretch = "100%";
      logoRespira.style.fontWeight = "850";
      return;
    }
    larguraAtual = larguraPelaRolagem();
    larguraDesejada = larguraAtual;
    aplicarLargura(larguraAtual);
  }

  configurarRespiro();
  window.addEventListener("scroll", aoRolar, { passive: true });
  movimentoReduzido.addEventListener("change", configurarRespiro);

  const indice = document.getElementById("indice");
  const gatilhoOriginal = document.querySelector("[data-abre-indice]");
  let gatilho = gatilhoOriginal;

  function elementosFocaveis(container) {
    return Array.from(
      container.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), textarea, [tabindex]:not([tabindex='-1'])")
    ).filter((elemento) => elemento.offsetParent !== null || elemento === document.activeElement);
  }

  function abrirIndice() {
    if (indice.open) return;
    indice.classList.remove("fechando");
    indice.showModal();
    raiz.classList.add("travado");
    gatilho.setAttribute("aria-expanded", "true");
    const fechar = indice.querySelector("[data-fecha-indice]");
    fechar.focus();
  }

  function finalizarFechamento() {
    indice.classList.remove("fechando");
    if (indice.open) indice.close();
    raiz.classList.remove("travado");
    gatilho.setAttribute("aria-expanded", "false");
  }

  function fecharIndice({ imediato = false } = {}) {
    if (!indice.open) return;
    if (imediato || movimentoReduzido.matches) {
      finalizarFechamento();
      gatilho.focus();
      return;
    }
    indice.classList.add("fechando");
    window.setTimeout(() => {
      finalizarFechamento();
      gatilho.focus();
    }, 220);
  }

  if (indice && gatilhoOriginal && typeof indice.showModal === "function") {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = gatilhoOriginal.className;
    botao.innerHTML = gatilhoOriginal.innerHTML;
    botao.setAttribute("aria-haspopup", "dialog");
    botao.setAttribute("aria-expanded", "false");
    botao.setAttribute("aria-controls", "indice");
    gatilhoOriginal.replaceWith(botao);
    gatilho = botao;

    gatilho.addEventListener("click", abrirIndice);

    indice.addEventListener("cancel", (evento) => {
      evento.preventDefault();
      fecharIndice();
    });

    indice.addEventListener("click", (evento) => {
      if (evento.target === indice) fecharIndice();
    });

    indice.querySelector("[data-fecha-indice]").addEventListener("click", () => fecharIndice());

    indice.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (evento) => {
        evento.preventDefault();
        const destino = document.querySelector(link.getAttribute("href"));
        finalizarFechamento();
        if (!destino) return;
        destino.scrollIntoView({ behavior: movimentoReduzido.matches ? "auto" : "smooth", block: "start" });
        if (!destino.hasAttribute("tabindex")) destino.setAttribute("tabindex", "-1");
        destino.focus({ preventScroll: true });
        history.replaceState(null, "", link.getAttribute("href"));
      });
    });

    indice.addEventListener("keydown", (evento) => {
      if (evento.key !== "Tab") return;
      const focaveis = elementosFocaveis(indice);
      if (focaveis.length === 0) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    });
  }

  document.querySelectorAll("[data-video]").forEach((video) => {
    const tocar = video.querySelector("[data-video-play]");
    const aviso = video.querySelector("[data-video-aviso]");
    const voltar = video.querySelector("[data-video-fecha]");
    tocar.addEventListener("click", () => {
      aviso.hidden = false;
      tocar.hidden = true;
      voltar.focus();
    });
    voltar.addEventListener("click", () => {
      aviso.hidden = true;
      tocar.hidden = false;
      tocar.focus();
    });
  });

  const formulario = document.querySelector("[data-formulario-carta]");
  if (formulario) {
    const resumo = formulario.querySelector("[data-resumo-erros]");
    const listaResumo = formulario.querySelector("[data-lista-erros]");
    const sucesso = document.querySelector("[data-sucesso]");
    const novaCarta = document.querySelector("[data-nova-carta]");
    const grupoMotivo = formulario.querySelector(".campo--motivo");
    const padraoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    let tentouEnviar = false;

    const regras = [
      {
        nome: "nome",
        alvo: () => formulario.elements.nome,
        erro: document.getElementById("carta-nome-erro"),
        validar: () => (formulario.elements.nome.value.trim() ? "" : "Escreva seu nome, nem que seja um apelido."),
      },
      {
        nome: "email",
        alvo: () => formulario.elements.email,
        erro: document.getElementById("carta-email-erro"),
        validar: () => {
          const valor = formulario.elements.email.value.trim();
          if (!valor) return "Falta o e-mail para a resposta.";
          if (!padraoEmail.test(valor)) return "Este e-mail parece incompleto. Confira o @ e o domínio, como em nome@exemplo.com.";
          return "";
        },
      },
      {
        nome: "motivo",
        alvo: () => formulario.querySelector('input[name="motivo"]'),
        erro: document.getElementById("carta-motivo-erro"),
        validar: () => (formulario.querySelector('input[name="motivo"]:checked') ? "" : "Escolha um motivo, mesmo que seja “Outra coisa”."),
      },
      {
        nome: "mensagem",
        alvo: () => formulario.elements.mensagem,
        erro: document.getElementById("carta-mensagem-erro"),
        validar: () => {
          const valor = formulario.elements.mensagem.value.trim();
          if (!valor) return "A carta está em branco. Escreva pelo menos uma frase.";
          if (valor.length < 10) return "Ficou curta demais: escreva pelo menos 10 caracteres.";
          return "";
        },
      },
    ];

    function marcarCampo(regra, mensagem) {
      const invalido = Boolean(mensagem);
      regra.erro.textContent = mensagem;
      regra.erro.hidden = !invalido;
      if (regra.nome === "motivo") {
        grupoMotivo.setAttribute("aria-invalid", String(invalido));
        formulario.querySelectorAll('input[name="motivo"]').forEach((opcao) => {
          if (invalido) opcao.setAttribute("aria-describedby", regra.erro.id);
          else opcao.removeAttribute("aria-describedby");
        });
        return;
      }
      regra.alvo().setAttribute("aria-invalid", String(invalido));
    }

    function validarTudo() {
      return regras
        .map((regra) => {
          const mensagem = regra.validar();
          marcarCampo(regra, mensagem);
          return mensagem ? { regra, mensagem } : null;
        })
        .filter(Boolean);
    }

    function mostrarResumo(erros) {
      listaResumo.replaceChildren(
        ...erros.map(({ regra, mensagem }) => {
          const item = document.createElement("li");
          const link = document.createElement("a");
          const campo = regra.alvo();
          link.href = `#${campo.id || "carta"}`;
          link.textContent = mensagem;
          link.addEventListener("click", (evento) => {
            evento.preventDefault();
            campo.focus();
          });
          item.append(link);
          return item;
        })
      );
      resumo.hidden = false;
      resumo.focus();
    }

    formulario.addEventListener("submit", (evento) => {
      evento.preventDefault();
      tentouEnviar = true;
      const erros = validarTudo();
      if (erros.length > 0) {
        mostrarResumo(erros);
        return;
      }
      resumo.hidden = true;
      formulario.hidden = true;
      sucesso.hidden = false;
      sucesso.focus();
    });

    formulario.addEventListener("input", (evento) => {
      if (!tentouEnviar) return;
      const regra = regras.find((item) => item.nome === evento.target.name);
      if (regra) marcarCampo(regra, regra.validar());
      if (regras.every((item) => !item.validar())) resumo.hidden = true;
    });

    novaCarta.addEventListener("click", () => {
      formulario.reset();
      tentouEnviar = false;
      regras.forEach((regra) => marcarCampo(regra, ""));
      sucesso.hidden = true;
      formulario.hidden = false;
      formulario.elements.nome.focus();
    });

    document.querySelectorAll("[data-motivo]").forEach((link) => {
      link.addEventListener("click", () => {
        const opcao = formulario.querySelector(`input[name="motivo"][value="${link.dataset.motivo}"]`);
        if (opcao) opcao.checked = true;
      });
    });
  }
})();
