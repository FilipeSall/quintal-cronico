(() => {
  const raiz = document.documentElement;
  const reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const telaPequena = window.matchMedia("(max-width: 719px), (pointer: coarse)").matches;
  const qs = (seletor, base = document) => base.querySelector(seletor);
  const qsa = (seletor, base = document) => Array.from(base.querySelectorAll(seletor));
  const limitar = (valor, minimo, maximo) => (valor < minimo ? minimo : valor > maximo ? maximo : valor);
  const NS_SVG = "http://www.w3.org/2000/svg";

  if (!reduzMovimento) raiz.classList.add("movimento");

  const VERTICE = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

  const FRAGMENTO = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform float u_progress;
uniform float u_depth;

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

vec3 tomDoVeio(float fase) {
  vec3 bruma = vec3(0.180, 0.200, 0.420);
  vec3 magenta = vec3(0.831, 0.247, 0.553);
  return mix(bruma, magenta, 0.55 * smoothstep(0.55, 0.95, fase));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  float d = u_depth;
  float t = u_time * (0.02 + 0.07 * d);
  float respiro = 0.5 + 0.5 * sin(u_time * 0.35);
  vec2 p = uv * (1.25 + 0.35 * d);
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t * 0.8));
  float w = 0.9 + 3.2 * d;
  vec2 r = vec2(fbm(p + w * q + vec2(1.7, 9.2) + 0.6 * t), fbm(p + w * q + vec2(8.3, 2.8) - 0.5 * t));
  float f = fbm(p + w * r);
  vec3 noite = vec3(0.0, 0.008, 0.043);
  vec3 indigo = vec3(0.047, 0.071, 0.251);
  float nevoa = smoothstep(0.25, 0.95, f);
  vec3 cor = mix(noite, indigo, nevoa * (0.3 + 0.45 * d) * (0.85 + 0.15 * respiro));
  float faixa = f * 9.0 + length(r) * 3.0 + u_progress * 2.0;
  float veio = pow(1.0 - abs(sin(faixa)), 6.0) * smoothstep(0.35, 0.8, f);
  float fase = fract(r.x * 1.3 + q.y * 0.7 + u_progress * 0.6);
  float brilho = 0.02 + 0.24 * d * d + 0.03 * respiro * d;
  cor += tomDoVeio(fase) * veio * brilho;
  cor += indigo * 0.12 * d * smoothstep(0.6, 1.0, f);
  float vinheta = smoothstep(1.25, 0.2, length(uv));
  cor *= mix(0.55, 1.0, vinheta);
  float leitura = smoothstep(0.05, 0.85, length(uv * vec2(0.7, 1.0)));
  cor *= mix(0.5, 1.0, leitura);
  float grao = (hash(gl_FragCoord.xy) - 0.5) * 0.012;
  cor = max(cor + grao, 0.0);
  float pico = max(max(cor.r, cor.g), cor.b);
  cor *= min(1.0, 0.22 / max(pico, 0.0001));
  gl_FragColor = vec4(cor, 1.0);
}`;

  function criarShader() {
    const canvas = qs(".sonho-shader");
    if (!canvas) return null;
    let gl = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
        preserveDrawingBuffer: false,
      });
    } catch (erro) {
      gl = null;
    }
    if (!gl) return null;

    const compilar = (tipo, fonte) => {
      const sombreador = gl.createShader(tipo);
      gl.shaderSource(sombreador, fonte);
      gl.compileShader(sombreador);
      if (!gl.getShaderParameter(sombreador, gl.COMPILE_STATUS)) {
        gl.deleteShader(sombreador);
        return null;
      }
      return sombreador;
    };

    const vertice = compilar(gl.VERTEX_SHADER, VERTICE);
    const fragmento = compilar(gl.FRAGMENT_SHADER, FRAGMENTO);
    if (!vertice || !fragmento) return null;

    const programa = gl.createProgram();
    gl.attachShader(programa, vertice);
    gl.attachShader(programa, fragmento);
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
    gl.useProgram(programa);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const posicao = gl.getAttribLocation(programa, "a_pos");
    gl.enableVertexAttribArray(posicao);
    gl.vertexAttribPointer(posicao, 2, gl.FLOAT, false, 0, 0);

    const uniformes = {
      resolucao: gl.getUniformLocation(programa, "u_res"),
      tempo: gl.getUniformLocation(programa, "u_time"),
      progresso: gl.getUniformLocation(programa, "u_progress"),
      profundidade: gl.getUniformLocation(programa, "u_depth"),
    };

    const escalaDeRender = telaPequena ? 0.5 : 0.6;
    let perdido = false;

    const ajustarTamanho = () => {
      const densidade = Math.min(window.devicePixelRatio || 1, telaPequena ? 1 : 1.5);
      const largura = Math.max(1, Math.round(window.innerWidth * densidade * escalaDeRender));
      const altura = Math.max(1, Math.round(window.innerHeight * densidade * escalaDeRender));
      if (canvas.width !== largura || canvas.height !== altura) {
        canvas.width = largura;
        canvas.height = altura;
        gl.viewport(0, 0, largura, altura);
      }
      gl.uniform2f(uniformes.resolucao, largura, altura);
    };

    const desenhar = (tempo, progresso, profundidade) => {
      if (perdido) return;
      gl.uniform1f(uniformes.tempo, tempo);
      gl.uniform1f(uniformes.progresso, progresso);
      gl.uniform1f(uniformes.profundidade, profundidade);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    canvas.addEventListener("webglcontextlost", (evento) => {
      evento.preventDefault();
      perdido = true;
      raiz.classList.remove("shader-ativo");
    });

    ajustarTamanho();
    raiz.classList.add("shader-ativo");
    return { ajustarTamanho, desenhar };
  }

  function iniciarMenu() {
    const botao = qs("[data-menu-botao]");
    const navegacao = qs("[data-navegacao]");
    const rotulo = qs("[data-menu-rotulo]");
    const icone = botao ? qs("use", botao) : null;
    if (!botao || !navegacao) return;
    const telaDeMenu = window.matchMedia("(max-width: 719px)");

    const definir = (aberto, devolverFoco) => {
      botao.setAttribute("aria-expanded", String(aberto));
      navegacao.classList.toggle("is-aberta", aberto);
      rotulo.textContent = aberto ? "Fechar" : "Menu";
      icone.setAttribute("href", aberto ? "#icone-fechar" : "#icone-menu");
      document.body.style.overflow = aberto ? "hidden" : "";
      if (aberto) {
        const primeiro = qs("a", navegacao);
        window.setTimeout(() => primeiro && primeiro.focus(), 60);
      } else if (devolverFoco) {
        botao.focus();
      }
    };

    botao.addEventListener("click", () => definir(botao.getAttribute("aria-expanded") !== "true", false));
    navegacao.addEventListener("click", (evento) => {
      if (evento.target.closest("a") && telaDeMenu.matches) definir(false, false);
    });
    document.addEventListener("keydown", (evento) => {
      if (botao.getAttribute("aria-expanded") !== "true") return;
      if (evento.key === "Escape") {
        definir(false, true);
        return;
      }
      if (evento.key !== "Tab") return;
      const focaveis = [botao, ...qsa("a", navegacao)];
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
    telaDeMenu.addEventListener("change", () => definir(false, false));
  }

  function iniciarDigitacao() {
    const alvo = qs("[data-digitacao]");
    if (!alvo) return;
    const texto = alvo.textContent.trim();
    if (reduzMovimento) {
      alvo.classList.add("is-pronta");
      return;
    }
    const leitura = document.createElement("span");
    leitura.className = "visualmente-oculto";
    leitura.textContent = texto;
    const visivel = document.createElement("span");
    visivel.setAttribute("aria-hidden", "true");
    const letras = Array.from(texto).map((caractere) => {
      const letra = document.createElement("span");
      letra.className = "letra";
      letra.textContent = caractere;
      visivel.append(letra);
      return letra;
    });
    const cursor = document.createElement("span");
    cursor.className = "cursor";
    visivel.append(cursor);
    alvo.replaceChildren(leitura, visivel);
    alvo.classList.add("is-pronta");

    let indice = 0;
    const escrever = () => {
      const letra = letras[indice];
      if (!letra) {
        window.setTimeout(() => cursor.classList.add("is-dormindo"), 2400);
        return;
      }
      letra.classList.add("is-escrita");
      indice += 1;
      const pausa = letra.textContent === "," ? 320 : letra.textContent === " " ? 70 : 44;
      window.setTimeout(escrever, pausa);
    };
    window.setTimeout(escrever, 900);
  }

  function iniciarFilme() {
    const tela = qs(".filme__tela");
    const play = qs("[data-filme-play]");
    const aviso = qs("[data-filme-aviso]");
    const avisoTexto = qs("[data-filme-aviso-texto]");
    const voltar = qs("[data-filme-voltar]");
    if (!tela || !play || !aviso) return;
    play.addEventListener("click", () => {
      tela.classList.add("is-aviso");
      aviso.hidden = false;
      play.hidden = true;
      avisoTexto.focus();
    });
    voltar.addEventListener("click", () => {
      tela.classList.remove("is-aviso");
      aviso.hidden = true;
      play.hidden = false;
      play.focus();
    });
  }

  function iniciarCarta() {
    const formulario = qs("[data-carta]");
    const guardada = qs("[data-carta-guardada]");
    const resumo = qs("[data-carta-resumo]");
    const outra = qs("[data-carta-outra]");
    if (!formulario) return;
    let tentou = false;

    const PADRAO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const regras = {
      nome: () => (formulario.nome.value.trim() ? "" : "Escreva seu nome: a carta precisa de remetente."),
      email: () => {
        const valor = formulario.email.value.trim();
        if (!valor) return "Falta o e-mail, para a resposta saber onde encontrar você.";
        return PADRAO_EMAIL.test(valor) ? "" : "Esse e-mail parece incompleto. Confira o @ e o domínio, como em nome@exemplo.com.";
      },
      motivo: () => (qs("input[name='motivo']:checked", formulario) ? "" : "Escolha um motivo para a carta."),
      mensagem: () => {
        const valor = formulario.mensagem.value.trim();
        if (!valor) return "A carta está em branco. Conte o que você sonhou, ou o que quer encomendar.";
        return valor.length < 10 ? "A carta ficou curta demais: escreva pelo menos dez caracteres." : "";
      },
    };

    const alvoDoCampo = (nome) => (nome === "motivo" ? qs(".campo--motivo", formulario) : formulario[nome]);

    const mostrarErro = (nome, mensagem) => {
      const caixa = qs(`[data-erro-de="${nome}"]`, formulario);
      const alvo = alvoDoCampo(nome);
      if (mensagem) {
        const icone = document.createElementNS(NS_SVG, "svg");
        icone.setAttribute("class", "icone");
        icone.setAttribute("aria-hidden", "true");
        const uso = document.createElementNS(NS_SVG, "use");
        uso.setAttribute("href", "#icone-alerta");
        icone.append(uso);
        const texto = document.createElement("span");
        texto.textContent = mensagem;
        caixa.replaceChildren(icone, texto);
        caixa.hidden = false;
        alvo.setAttribute("aria-invalid", "true");
      } else {
        caixa.replaceChildren();
        caixa.hidden = true;
        alvo.removeAttribute("aria-invalid");
      }
    };

    const validar = () => {
      const invalidos = [];
      Object.keys(regras).forEach((nome) => {
        const mensagem = regras[nome]();
        mostrarErro(nome, mensagem);
        if (mensagem) invalidos.push(nome);
      });
      return invalidos;
    };

    formulario.addEventListener("input", (evento) => {
      if (!tentou) return;
      const nome = evento.target.name;
      if (regras[nome]) mostrarErro(nome, regras[nome]());
      const restantes = Object.keys(regras).filter((chave) => regras[chave]());
      if (!restantes.length) resumo.hidden = true;
    });

    formulario.addEventListener("submit", (evento) => {
      evento.preventDefault();
      tentou = true;
      const invalidos = validar();
      if (invalidos.length) {
        resumo.textContent = invalidos.length === 1
          ? "Falta uma coisa na carta. Revise o campo marcado."
          : `Faltam ${invalidos.length} coisas na carta. Revise os campos marcados.`;
        resumo.hidden = false;
        const primeiro = invalidos[0] === "motivo" ? qs("input[name='motivo']", formulario) : formulario[invalidos[0]];
        primeiro.focus();
        return;
      }
      resumo.hidden = true;
      formulario.hidden = true;
      guardada.hidden = false;
      guardada.focus();
    });

    outra.addEventListener("click", () => {
      formulario.reset();
      tentou = false;
      Object.keys(regras).forEach((nome) => mostrarErro(nome, ""));
      guardada.hidden = true;
      formulario.hidden = false;
      formulario.nome.focus();
    });

    qsa("[data-motivo]").forEach((gatilho) => {
      gatilho.addEventListener("click", () => {
        const opcao = qs(`input[name='motivo'][value='${gatilho.dataset.motivo}']`, formulario);
        if (opcao) opcao.checked = true;
      });
    });
  }

  function iniciarPalpebras() {
    const palpebras = qsa(".palpebra");
    if (reduzMovimento || !("IntersectionObserver" in window)) return;
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("is-aberta");
          observador.unobserve(entrada.target);
        }
      });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    palpebras.forEach((palpebra) => observador.observe(palpebra));
  }

  function iniciarRelogioDespertar(estado, pedirQuadro) {
    const relogio = qs("[data-relogio-despertar]");
    const minuto = relogio ? qs("[data-minuto]", relogio) : null;
    const secao = qs("#despertar");
    if (!relogio || !minuto) return;
    const marcar = (acordado) => {
      minuto.setAttribute("data-digito", acordado ? "1" : "0");
      relogio.setAttribute("aria-label", acordado ? "Relógio marcando 04:21" : "Relógio marcando 04:20");
    };
    if (!("IntersectionObserver" in window)) return;
    marcar(false);
    new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) marcar(true);
        else if (entrada.boundingClientRect.top > 0) marcar(false);
      });
    }, { threshold: 0.9 }).observe(relogio);
    new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        estado.acordado = entrada.isIntersecting;
        pedirQuadro();
      });
    }, { threshold: 0.45 }).observe(secao);
  }

  function iniciar() {
    const shader = criarShader();
    const cenasAtivas = !reduzMovimento;
    if (cenasAtivas) raiz.classList.add("cenas");

    const topo = qs("[data-topo]");
    const vigilia = qs("#vigilia");
    const limbo = qs("#limbo");
    const sonho = qs("#sonho");
    const diario = qs("#diario");
    const despertar = qs("#despertar");
    const quadrosLimbo = qsa(".limbo__quadro");
    const colagens = qs("[data-colagens]");
    const faixa = qs("[data-colagens-faixa]");
    const janela = qs("[data-colagens-janela]");
    const profundidade = qs("[data-profundidade]");
    const camadas = qsa(".camada", profundidade || document);
    const linksNav = qsa(".navegacao a");
    const destinos = linksNav.map((link) => qs(link.getAttribute("href")));

    if (limbo) limbo.style.setProperty("--quadros", String(quadrosLimbo.length));
    if (cenasAtivas && janela) {
      janela.removeAttribute("tabindex");
      janela.removeAttribute("role");
      janela.removeAttribute("aria-label");
    }

    const estado = {
      y: window.scrollY,
      vh: window.innerHeight,
      vw: window.innerWidth,
      medidas: new Map(),
      ancoras: [],
      maxRolagem: 1,
      deslocamentoFaixa: 0,
      limboAtivo: -1,
      acordado: false,
      sujo: true,
      tempo: 37,
      profundidade: 0.03,
      ultimoQuadro: 0,
      ultimoDesenho: 0,
      precisaDesenhar: true,
      navAtual: -1,
    };

    const topoDocumento = (elemento) => elemento.getBoundingClientRect().top + window.scrollY;

    const medir = () => {
      estado.vh = window.innerHeight;
      estado.vw = window.innerWidth;
      if (cenasAtivas && colagens && faixa) {
        estado.deslocamentoFaixa = Math.max(0, faixa.scrollWidth - estado.vw);
        colagens.style.height = `${Math.round(estado.deslocamentoFaixa + estado.vh)}px`;
      }
      [vigilia, limbo, sonho, diario, despertar, colagens, profundidade].forEach((elemento) => {
        if (elemento) estado.medidas.set(elemento, { topo: topoDocumento(elemento), altura: elemento.offsetHeight });
      });
      estado.maxRolagem = Math.max(1, document.documentElement.scrollHeight - estado.vh);
      const m = (elemento) => estado.medidas.get(elemento);
      const vh = estado.vh;
      estado.ancoras = [
        [0, 0.07],
        [m(vigilia).altura * 0.6, 0.12],
        [m(limbo).topo, 0.3],
        [m(limbo).topo + m(limbo).altura - vh, 0.6],
        [m(sonho).topo, 0.82],
        [m(sonho).topo + m(sonho).altura * 0.45, 1],
        [m(diario).topo, 0.75],
        [m(diario).topo + m(diario).altura - vh, 0.42],
        [m(despertar).topo - vh * 0.6, 0.12],
        [m(despertar).topo, 0.03],
      ].sort((a, b) => a[0] - b[0]);
      if (shader) shader.ajustarTamanho();
      estado.sujo = true;
      estado.precisaDesenhar = true;
    };

    const profundidadeAlvo = (y) => {
      const ancoras = estado.ancoras;
      if (!ancoras.length) return 0.03;
      if (y <= ancoras[0][0]) return ancoras[0][1];
      for (let i = 1; i < ancoras.length; i += 1) {
        const [y1, d1] = ancoras[i];
        const [y0, d0] = ancoras[i - 1];
        if (y <= y1) {
          const t = y1 === y0 ? 1 : (y - y0) / (y1 - y0);
          return d0 + (d1 - d0) * t;
        }
      }
      return ancoras[ancoras.length - 1][1];
    };

    const progressoDe = (elemento) => {
      const medida = estado.medidas.get(elemento);
      if (!medida) return 0;
      return limitar((estado.y - medida.topo) / Math.max(1, medida.altura - estado.vh), 0, 1);
    };

    const atualizarCenas = () => {
      const y = estado.y;
      topo.classList.toggle("is-rolado", y > 24);

      const meio = y + estado.vh * 0.45;
      let atual = -1;
      destinos.forEach((destino, indice) => {
        const medida = destino && estado.medidas.get(destino);
        if (medida && meio >= medida.topo && meio < medida.topo + medida.altura) atual = indice;
      });
      if (atual !== estado.navAtual) {
        linksNav.forEach((link, indice) => {
          if (indice === atual) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
        estado.navAtual = atual;
      }

      if (!cenasAtivas) return;

      const medidaVigilia = estado.medidas.get(vigilia);
      vigilia.style.setProperty("--sono", limitar(y / (medidaVigilia.altura * 0.75), 0, 1).toFixed(3));

      const progressoLimbo = progressoDe(limbo);
      const indiceLimbo = Math.min(quadrosLimbo.length - 1, Math.floor(progressoLimbo * quadrosLimbo.length));
      if (indiceLimbo !== estado.limboAtivo) {
        quadrosLimbo.forEach((quadro, indice) => quadro.classList.toggle("is-ativo", indice === indiceLimbo));
        estado.limboAtivo = indiceLimbo;
      }

      const medidaPalco = estado.medidas.get(profundidade);
      if (medidaPalco) {
        const distancia = medidaPalco.topo - y + medidaPalco.altura / 2 - estado.vh / 2;
        if (Math.abs(distancia) < estado.vh * 1.5) {
          const centro = limitar(distancia, -estado.vh * 0.12, estado.vh * 0.5);
          camadas.forEach((camada) => {
            const velocidade = (parseFloat(camada.dataset.velocidade) || 0) * (telaPequena ? 0.45 : 1);
            camada.style.setProperty("--desloca", `${(-centro * velocidade).toFixed(1)}px`);
          });
        }
      }

      if (faixa) {
        const x = -progressoDe(colagens) * estado.deslocamentoFaixa;
        faixa.style.setProperty("--faixa-x", `${x.toFixed(1)}px`);
      }
    };

    let quadroPendente = 0;
    const pedirQuadro = () => {
      if (!quadroPendente) quadroPendente = window.requestAnimationFrame(quadro);
    };

    const quadro = (agora) => {
      quadroPendente = 0;
      if (estado.sujo) {
        atualizarCenas();
        estado.sujo = false;
      }
      if (!shader) return;
      const visivel = document.visibilityState === "visible";
      if (reduzMovimento) {
        if (estado.precisaDesenhar) {
          shader.desenhar(41.5, 0.42, 0.82);
          estado.precisaDesenhar = false;
        }
        return;
      }
      const passo = estado.ultimoQuadro ? Math.min(agora - estado.ultimoQuadro, 50) : 16;
      estado.ultimoQuadro = agora;
      const alvo = profundidadeAlvo(estado.y);
      const animando = visivel && !estado.acordado;
      if (animando) {
        estado.tempo += passo / 1000;
        estado.profundidade += (alvo - estado.profundidade) * Math.min(1, passo / 420);
      } else {
        estado.profundidade = alvo;
      }
      if (estado.precisaDesenhar || (animando && agora - estado.ultimoDesenho >= 33)) {
        shader.desenhar(estado.tempo, estado.y / estado.maxRolagem, estado.profundidade);
        estado.ultimoDesenho = agora;
        estado.precisaDesenhar = false;
      }
      if (animando) pedirQuadro();
      else estado.ultimoQuadro = 0;
    };

    window.addEventListener("scroll", () => {
      estado.y = window.scrollY;
      estado.sujo = true;
      estado.precisaDesenhar = true;
      pedirQuadro();
    }, { passive: true });

    let aguardandoMedida = 0;
    const agendarMedida = () => {
      if (aguardandoMedida) return;
      aguardandoMedida = window.requestAnimationFrame(() => {
        aguardandoMedida = 0;
        medir();
        estado.y = window.scrollY;
        pedirQuadro();
      });
    };
    window.addEventListener("resize", agendarMedida);
    window.addEventListener("load", agendarMedida);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(agendarMedida);
    if ("ResizeObserver" in window) {
      let alturaAnterior = 0;
      new ResizeObserver(() => {
        const altura = document.documentElement.scrollHeight;
        if (Math.abs(altura - alturaAnterior) > 2) {
          alturaAnterior = altura;
          agendarMedida();
        }
      }).observe(qs("main"));
    }

    document.addEventListener("visibilitychange", () => {
      estado.ultimoQuadro = 0;
      estado.precisaDesenhar = true;
      pedirQuadro();
    });

    if (cenasAtivas && faixa) {
      faixa.addEventListener("focusin", (evento) => {
        const item = evento.target.closest(".colagem");
        const medida = estado.medidas.get(colagens);
        if (!item || !medida || !estado.deslocamentoFaixa) return;
        const alvoX = limitar(item.offsetLeft + item.offsetWidth / 2 - estado.vw / 2, 0, estado.deslocamentoFaixa);
        const destino = medida.topo + (alvoX / estado.deslocamentoFaixa) * (medida.altura - estado.vh);
        window.scrollTo({ top: Math.round(destino), behavior: "instant" });
      });
    }

    medir();
    iniciarRelogioDespertar(estado, pedirQuadro);
    pedirQuadro();
  }

  iniciarMenu();
  iniciarDigitacao();
  iniciarFilme();
  iniciarCarta();
  iniciarPalpebras();
  iniciar();
})();
