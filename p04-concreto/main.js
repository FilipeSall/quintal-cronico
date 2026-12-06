(() => {
  const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");

  const LETRAS_DESPERTAS = [..."QUINTAL", ..."CRÔNICO"];
  const LETRAS_SONHADAS = [..."sonhei", " ", ..."ou", " ", ..."vivi"];
  const INTERVALO_ENTRE_CELULAS = 65;
  const DURACAO_DA_VIRADA = 120;
  const ESPERA_ACORDADO = 6200;
  const ESPERA_SONHANDO = 3600;

  function iniciarPoema() {
    const abertura = document.querySelector("[data-abertura]");
    const grade = document.querySelector("[data-poema-grade]");
    const botaoPausa = document.querySelector("[data-poema-pausa]");
    const rotuloPausa = document.querySelector("[data-poema-pausa-rotulo]");
    if (!abertura || !grade || !botaoPausa) return;

    const celulas = [...grade.querySelectorAll(".celula")];
    let sonhando = false;
    let pausadoPeloLeitor = false;
    let visivel = true;
    let relogio = 0;
    let viradas = [];

    const podeMover = () => !movimentoReduzido.matches && !pausadoPeloLeitor && visivel && !document.hidden;

    function cancelarViradas() {
      viradas.forEach(clearTimeout);
      viradas = [];
      celulas.forEach((celula) => celula.classList.remove("virando"));
    }

    function aplicarEstadoImediato(paraSonho) {
      cancelarViradas();
      const letras = paraSonho ? LETRAS_SONHADAS : LETRAS_DESPERTAS;
      celulas.forEach((celula, indice) => {
        celula.textContent = letras[indice];
        celula.classList.toggle("sonho", paraSonho);
      });
      sonhando = paraSonho;
    }

    function ordemEmbaralhada() {
      const ordem = celulas.map((_, indice) => indice);
      for (let i = ordem.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
      }
      return ordem;
    }

    function permutar() {
      cancelarViradas();
      const paraSonho = !sonhando;
      const letras = paraSonho ? LETRAS_SONHADAS : LETRAS_DESPERTAS;
      sonhando = paraSonho;
      ordemEmbaralhada().forEach((indice, passo) => {
        const celula = celulas[indice];
        const inicio = setTimeout(() => {
          celula.classList.add("virando");
          const fim = setTimeout(() => {
            celula.textContent = letras[indice];
            celula.classList.toggle("sonho", paraSonho);
            celula.classList.remove("virando");
          }, DURACAO_DA_VIRADA);
          viradas.push(fim);
        }, passo * INTERVALO_ENTRE_CELULAS);
        viradas.push(inicio);
      });
      return celulas.length * INTERVALO_ENTRE_CELULAS + DURACAO_DA_VIRADA;
    }

    function agendarCiclo(espera) {
      clearTimeout(relogio);
      if (!podeMover()) return;
      relogio = setTimeout(() => {
        if (!podeMover()) return;
        const duracao = permutar();
        agendarCiclo(duracao + (sonhando ? ESPERA_SONHANDO : ESPERA_ACORDADO));
      }, espera);
    }

    function retomarOuParar() {
      clearTimeout(relogio);
      if (movimentoReduzido.matches) {
        aplicarEstadoImediato(false);
        botaoPausa.hidden = true;
        return;
      }
      botaoPausa.hidden = false;
      if (podeMover()) agendarCiclo(sonhando ? ESPERA_SONHANDO : ESPERA_ACORDADO * 0.5);
    }

    botaoPausa.addEventListener("click", () => {
      pausadoPeloLeitor = !pausadoPeloLeitor;
      botaoPausa.setAttribute("aria-pressed", String(pausadoPeloLeitor));
      rotuloPausa.textContent = pausadoPeloLeitor ? "Soltar o poema" : "Pausar o poema";
      if (pausadoPeloLeitor) {
        clearTimeout(relogio);
        aplicarEstadoImediato(sonhando);
      } else {
        retomarOuParar();
      }
    });

    grade.addEventListener("click", () => {
      if (movimentoReduzido.matches || pausadoPeloLeitor) return;
      clearTimeout(relogio);
      const duracao = permutar();
      agendarCiclo(duracao + (sonhando ? ESPERA_SONHANDO : ESPERA_ACORDADO));
    });

    new IntersectionObserver(([registro]) => {
      visivel = registro.isIntersecting;
      retomarOuParar();
    }, { threshold: 0.05 }).observe(abertura);

    document.addEventListener("visibilitychange", retomarOuParar);
    movimentoReduzido.addEventListener("change", retomarOuParar);
    retomarOuParar();
  }

  function iniciarAgua() {
    const abertura = document.querySelector("[data-abertura]");
    const grade = document.querySelector("[data-poema-grade]");
    const luz = document.getElementById("agua-luz");
    const ruido = document.getElementById("agua-ruido");
    const deslocamento = document.getElementById("agua-deslocamento");
    if (!abertura || !grade || !luz || !ruido || !deslocamento) return;

    const ESCALA_MAXIMA = 34;
    let alvo = 0;
    let escala = 0;
    let quadro = 0;
    let visivel = true;

    const desligar = () => {
      cancelAnimationFrame(quadro);
      quadro = 0;
      alvo = 0;
      escala = 0;
      deslocamento.setAttribute("scale", "0");
      grade.classList.remove("em-agua");
    };

    function passo(instante) {
      alvo *= 0.9;
      escala += (alvo - escala) * 0.16;
      deslocamento.setAttribute("scale", escala.toFixed(2));
      const fx = 0.010 + Math.sin(instante / 820) * 0.002;
      const fy = 0.028 + Math.cos(instante / 640) * 0.005;
      ruido.setAttribute("baseFrequency", `${fx.toFixed(4)} ${fy.toFixed(4)}`);
      if (alvo < 0.15 && escala < 0.15) {
        desligar();
        return;
      }
      quadro = requestAnimationFrame(passo);
    }

    function perturbar(evento, intensidade) {
      if (movimentoReduzido.matches || !visivel) return;
      const caixa = grade.getBoundingClientRect();
      luz.setAttribute("x", String(evento.clientX - caixa.left));
      luz.setAttribute("y", String(evento.clientY - caixa.top));
      alvo = Math.min(ESCALA_MAXIMA, alvo + intensidade);
      grade.classList.add("em-agua");
      if (!quadro) quadro = requestAnimationFrame(passo);
    }

    grade.addEventListener("pointermove", (evento) => {
      const velocidade = Math.hypot(evento.movementX || 0, evento.movementY || 0);
      perturbar(evento, velocidade * 0.8);
    });

    grade.addEventListener("pointerdown", (evento) => perturbar(evento, 26));

    new IntersectionObserver(([registro]) => {
      visivel = registro.isIntersecting;
      if (!visivel) desligar();
    }, { threshold: 0.05 }).observe(abertura);

    movimentoReduzido.addEventListener("change", () => {
      if (movimentoReduzido.matches) desligar();
    });
  }

  function iniciarVideo() {
    const tocar = document.querySelector("[data-video-tocar]");
    const aviso = document.querySelector("[data-video-aviso]");
    const fechar = document.querySelector("[data-video-fechar]");
    if (!tocar || !aviso || !fechar) return;

    const abrir = () => {
      aviso.hidden = false;
      tocar.hidden = true;
      tocar.setAttribute("aria-expanded", "true");
      aviso.focus();
    };

    const fecharAviso = () => {
      aviso.hidden = true;
      tocar.hidden = false;
      tocar.setAttribute("aria-expanded", "false");
      tocar.focus();
    };

    tocar.addEventListener("click", abrir);
    fechar.addEventListener("click", fecharAviso);
    aviso.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape") fecharAviso();
    });
  }

  function iniciarAtalhoDeMotivo() {
    document.querySelectorAll("[data-motivo]").forEach((atalho) => {
      atalho.addEventListener("click", () => {
        const opcao = document.querySelector(`input[name="motivo"][value="${atalho.dataset.motivo}"]`);
        if (opcao) opcao.checked = true;
      });
    });
  }

  const PADRAO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const validadores = {
    nome: (formulario) => (formulario.nome.value.trim() ? "" : "Falta o seu nome. Pode ser só o primeiro."),
    email: (formulario) => {
      const valor = formulario.email.value.trim();
      if (!valor) return "Falta o e-mail, para a resposta ter onde chegar.";
      if (!PADRAO_EMAIL.test(valor)) return "Esse e-mail parece incompleto. Confira o @ e o domínio, como em nome@exemplo.com.";
      return "";
    },
    motivo: (formulario) => (formulario.querySelector('input[name="motivo"]:checked') ? "" : "Escolha um motivo, mesmo que seja “Outra coisa”."),
    mensagem: (formulario) => {
      const valor = formulario.mensagem.value.trim();
      if (!valor) return "A carta está em branco. Escreva pelo menos uma frase.";
      if (valor.length < 12) return "A carta está curta demais. Escreva pelo menos uma frase inteira.";
      return "";
    },
  };

  function iniciarCarta() {
    const formulario = document.querySelector("[data-carta]");
    const guardada = document.querySelector("[data-carta-guardada]");
    const outra = document.querySelector("[data-carta-outra]");
    const resumo = document.querySelector("[data-carta-resumo]");
    if (!formulario || !guardada || !outra || !resumo) return;

    const alvoDoErro = (campo) => (campo === "motivo" ? formulario.querySelector(".campo-motivo") : formulario.elements[campo]);
    const focoDoErro = (campo) => (campo === "motivo" ? formulario.querySelector('input[name="motivo"]') : formulario.elements[campo]);

    function marcar(campo, mensagem) {
      const saida = formulario.querySelector(`[data-erro-para="${campo}"]`);
      const alvo = alvoDoErro(campo);
      saida.textContent = mensagem;
      if (mensagem) alvo.setAttribute("aria-invalid", "true");
      else alvo.removeAttribute("aria-invalid");
    }

    function validarTudo() {
      return Object.keys(validadores).filter((campo) => {
        const mensagem = validadores[campo](formulario);
        marcar(campo, mensagem);
        return Boolean(mensagem);
      });
    }

    formulario.addEventListener("submit", (evento) => {
      evento.preventDefault();
      const invalidos = validarTudo();
      if (invalidos.length) {
        resumo.textContent = invalidos.length === 1
          ? "A carta não seguiu: um campo pede atenção."
          : `A carta não seguiu: ${invalidos.length} campos pedem atenção.`;
        focoDoErro(invalidos[0]).focus();
        return;
      }
      resumo.textContent = "";
      formulario.hidden = true;
      guardada.hidden = false;
      guardada.focus();
    });

    ["nome", "email", "mensagem"].forEach((campo) => {
      formulario.elements[campo].addEventListener("input", () => {
        if (formulario.elements[campo].getAttribute("aria-invalid") === "true") {
          marcar(campo, validadores[campo](formulario));
        }
      });
    });

    formulario.querySelectorAll('input[name="motivo"]').forEach((opcao) => {
      opcao.addEventListener("change", () => marcar("motivo", ""));
    });

    outra.addEventListener("click", () => {
      formulario.reset();
      Object.keys(validadores).forEach((campo) => marcar(campo, ""));
      guardada.hidden = true;
      formulario.hidden = false;
      formulario.elements.nome.focus();
    });
  }

  iniciarPoema();
  iniciarAgua();
  iniciarVideo();
  iniciarAtalhoDeMotivo();
  iniciarCarta();
})();
