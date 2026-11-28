verificarSessao();

const idUsuario = sessionStorage.ID_USUARIO;

const QUANTIDADE_CRITICOS = 5;

let idUnidade = null;
let unidades = [];
let motores = [];
let filtroAtual = "todos";
let mostrarTodosCriticos = false;

function buscarUnidades() {
  fetch("/dashboard/unidades/" + idUsuario, { cache: "no-store" })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          unidades = dados;
          montarSeletorUnidades();
          atualizarTela();
        });
      } else if (resposta.status == 404) {
        mostrarErro(
          "Nenhuma unidade foi liberada para o seu usuário. Fale com o responsável pela conta.",
        );
      } else {
        mostrarErro(
          "Não foi possível buscar as unidades. Recarregue a página.",
        );
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar as unidades:", erro);
      mostrarErro("Sem conexão com o servidor. Recarregue a página.");
    });
}

function montarSeletorUnidades() {
  let unidadeSalva = sessionStorage.UNIDADE_SELECIONADA;
  idUnidade = unidades[0].idEndereco;

  let opcoes = "";
  for (let i = 0; i < unidades.length; i++) {
    opcoes +=
      '<option value="' +
      unidades[i].idEndereco +
      '">' +
      textoSeguro(unidades[i].unidade) +
      "</option>";
    if (String(unidades[i].idEndereco) == unidadeSalva) {
      idUnidade = unidades[i].idEndereco;
    }
  }

  let seletor = document.getElementById("slct-unidade");
  seletor.innerHTML = opcoes;
  seletor.value = idUnidade;
  mostrarUnidadeEscolhida();
}

function mostrarUnidadeEscolhida() {
  for (let i = 0; i < unidades.length; i++) {
    if (unidades[i].idEndereco == idUnidade) {
      mostrarEmpresa(unidades[i]);
    }
  }
}

function atualizarTela() {
  if (idUnidade == null) return;
  buscarKpis();
  buscarMotores();
}

function buscarKpis() {
  fetch("/dashboard/kpis/" + idUsuario + "/" + idUnidade, { cache: "no-store" })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          mostrarErro("");
          mostrarKpis(dados[0]);
          mostrarHoraAtualizacao();
        });
      } else if (resposta.status == 404) {
        mostrarErro("Esta unidade não está liberada para o seu usuário.");
      } else {
        mostrarErro(
          "Não foi possível buscar os indicadores. Tentando de novo em instantes...",
        );
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar os KPIs:", erro);
      mostrarErro(
        "Sem conexão com o servidor. Tentando de novo em instantes...",
      );
    });
}

function mostrarKpis(kpi) {
  let total = kpi.totalMotores;
  let emergencia = kpi.motoresEmergencia;
  let aviso = kpi.motoresAviso;
  let emRisco = aviso + emergencia;

  document.getElementById("total-motores").textContent = total;

  let kpiEmergencia = document.getElementById("kpi-emergencia");
  kpiEmergencia.textContent = emergencia;
  if (emergencia > META_EMERGENCIAS) {
    kpiEmergencia.className = "texto-emergencia";
  } else {
    kpiEmergencia.className = "texto-normal";
  }
  document.getElementById("kpi-emergencia-total").textContent = "de " + total;
  document.getElementById("kpi-emergencia-detalhe").textContent =
    "Meta: " + META_EMERGENCIAS;

  let porcentagem = 0;
  if (total > 0) {
    porcentagem = Math.round((emRisco / total) * 100);
  }
  let kpiRisco = document.getElementById("kpi-risco");
  kpiRisco.textContent = porcentagem + "%";
  if (emRisco == 0) {
    kpiRisco.className = "texto-normal";
  } else if (porcentagem <= META_RISCO) {
    kpiRisco.className = "texto-aviso";
  } else {
    kpiRisco.className = "texto-emergencia";
  }
  document.getElementById("kpi-risco-total").textContent =
    emRisco + " de " + total;
  document.getElementById("kpi-risco-barra").style.width = porcentagem + "%";

  document.getElementById("kpi-alertas").textContent = emRisco;
  document.getElementById("kpi-alertas-detalhe").textContent =
    emergencia + " emergência · " + aviso + " aviso";

  let kpiMaxima = document.getElementById("kpi-maxima");
  let detalheMaxima = document.getElementById("kpi-maxima-detalhe");

  if (kpi.maiorTemperatura == null) {
    kpiMaxima.textContent = "--";
    kpiMaxima.className = "texto-sem-leitura";
    detalheMaxima.textContent = "Nenhuma leitura nas últimas 24h";
    moverMarcador("kpi-maxima-marcador", null);
  } else {
    let maxima = Number(kpi.maiorTemperatura);

    kpiMaxima.textContent = formatarTemp(maxima);
    kpiMaxima.className = "texto-" + classificar(maxima);

    let texto = "Motor " + kpi.motorMaisQuente + " · ";
    if (maxima > LIMITE_EMERGENCIA) {
      texto +=
        formatarTemp(maxima - LIMITE_EMERGENCIA) +
        " acima do limite (" +
        LIMITE_EMERGENCIA +
        " °C)";
    } else if (maxima >= LIMITE_AVISO) {
      texto +=
        "em faixa de aviso, " +
        formatarTemp(LIMITE_EMERGENCIA - maxima) +
        " abaixo do limite";
    } else {
      texto += "dentro da faixa normal (< " + LIMITE_AVISO + " °C)";
    }
    detalheMaxima.textContent = texto;
    moverMarcador("kpi-maxima-marcador", maxima);
  }
}

function buscarMotores() {
  fetch("/dashboard/motores/" + idUsuario + "/" + idUnidade, {
    cache: "no-store",
  })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          mostrarMotores(dados);
        });
      } else {
        mostrarErro(
          "Não foi possível buscar os motores. Tentando de novo em instantes...",
        );
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar os motores:", erro);
      mostrarErro(
        "Sem conexão com o servidor. Tentando de novo em instantes...",
      );
    });
}

function converterSituacao(situacaoBanco) {
  if (situacaoBanco == "Normal") return "normal";
  if (situacaoBanco == "Atenção") return "aviso";
  if (situacaoBanco == "Alerta") return "emergencia";
  return "sem-leitura";
}

function mostrarMotores(dados) {
  motores = [];
  for (let i = 0; i < dados.length; i++) {
    let linha = dados[i];
    if (linha.status == "Inativo") continue;

    let temperatura = null;
    if (linha.temperaturaAtual != null) {
      temperatura = Number(linha.temperaturaAtual);
    }

    motores.push({
      idMotor: linha.idMotor,
      nome: "Motor " + linha.idMotor,
      modelo: linha.modelo,
      local: linha.local,
      situacao: converterSituacao(linha.situacao),
      temperaturaAtual: temperatura,
      ultimaLeitura: linha.horaLeitura,
    });
  }

  let contagem = contarSituacoes(motores, "situacao");
  document.getElementById("conta-todos").textContent = motores.length;
  document.getElementById("conta-normal").textContent = contagem.normal;
  document.getElementById("conta-aviso").textContent = contagem.aviso;
  document.getElementById("conta-emergencia").textContent = contagem.emergencia;
  document.getElementById("conta-sem-leitura").textContent =
    contagem["sem-leitura"];

  document.getElementById("nota-mapa").textContent =
    "Cada quadrado é um motor (" +
    motores.length +
    " no total). Passe o mouse para ver nome e temperatura; " +
    "clique para abrir o detalhe. Contorno laranja = motor selecionado.";

  desenharGrade();
  desenharCriticos();
}

function contarSituacoes(lista, campo) {
  let contagem = { normal: 0, aviso: 0, emergencia: 0, "sem-leitura": 0 };
  for (let i = 0; i < lista.length; i++) {
    let situacao = lista[i][campo];
    if (situacao != null) {
      contagem[situacao]++;
    }
  }
  return contagem;
}

function textoDica(motor) {
  if (motor.situacao == "sem-leitura") {
    if (motor.ultimaLeitura == null) return motor.nome + " · sem leitura";
    return motor.nome + " · sem leitura desde " + motor.ultimaLeitura;
  }
  return (
    motor.nome +
    " · " +
    formatarTemp(motor.temperaturaAtual) +
    " · " +
    nomeFaixa[motor.situacao]
  );
}

function passaNaBusca(motor, termo) {
  if (termo == "") return true;
  let texto = (
    motor.nome +
    " " +
    motor.modelo +
    " " +
    motor.local
  ).toLowerCase();
  return texto.includes(termo);
}

function desenharGrade() {
  let termo = document.getElementById("busca").value.trim().toLowerCase();
  let selecionado = sessionStorage.MOTOR_SELECIONADO;
  let html = "";

  for (let i = 0; i < motores.length; i++) {
    let motor = motores[i];
    if (filtroAtual != "todos" && motor.situacao != filtroAtual) continue;
    if (!passaNaBusca(motor, termo)) continue;

    let classes = "quadrado " + motor.situacao;
    if (String(motor.idMotor) == selecionado) {
      classes += " selecionado";
    }
    let dica = textoSeguro(textoDica(motor));
    html += `<a class="${classes}" href="motor.html?id=${motor.idMotor}" data-dica="${dica}" aria-label="${dica}"></a>`;
  }

  if (html == "") {
    html = '<p class="vazio">Nenhum motor encontrado com esse filtro.</p>';
  }
  document.getElementById("grade-motores").innerHTML = html;
}

function desenharCriticos() {
  let criticos = [];
  for (let i = 0; i < motores.length; i++) {
    if (motores[i].situacao == "aviso" || motores[i].situacao == "emergencia") {
      criticos.push(motores[i]);
    }
  }
  criticos.sort(function (a, b) {
    return b.temperaturaAtual - a.temperaturaAtual;
  });

  let lista = document.getElementById("lista-criticos");
  let botao = document.getElementById("ver-todos");

  if (criticos.length == 0) {
    lista.innerHTML =
      '<li><p class="vazio">Nenhum motor em zona de risco agora.</p></li>';
    botao.style.display = "none";
    return;
  }

  let quantidade = criticos.length;
  if (!mostrarTodosCriticos && quantidade > QUANTIDADE_CRITICOS) {
    quantidade = QUANTIDADE_CRITICOS;
  }

  let html = "";
  for (let i = 0; i < quantidade; i++) {
    let motor = criticos[i];
    html += `<li><a class="item" href="motor.html?id=${motor.idMotor}">
                    <span class="etiqueta ${motor.situacao}">${nomeFaixa[motor.situacao]}</span>
                    <span class="item-nome">${textoSeguro(motor.nome)}</span>
                    <span class="item-temp texto-${motor.situacao}">${formatarTemp(motor.temperaturaAtual)}</span>
                 </a></li>`;
  }
  lista.innerHTML = html;

  if (criticos.length > QUANTIDADE_CRITICOS) {
    botao.style.display = "block";
    if (mostrarTodosCriticos) {
      botao.textContent =
        "Mostrar só os " + QUANTIDADE_CRITICOS + " mais críticos ‹";
    } else {
      botao.textContent =
        "Ver todos os " + criticos.length + " motores em risco ›";
    }
  } else {
    botao.style.display = "none";
  }
}

document.querySelectorAll(".chip").forEach(function (chip) {
  chip.addEventListener("click", function () {
    filtroAtual = chip.dataset.filtro;
    document.querySelectorAll(".chip").forEach(function (outro) {
      outro.classList.remove("ativo");
    });
    chip.classList.add("ativo");
    desenharGrade();
  });
});

document.getElementById("busca").addEventListener("input", desenharGrade);

document.getElementById("ver-todos").addEventListener("click", function () {
  mostrarTodosCriticos = !mostrarTodosCriticos;
  desenharCriticos();
});

document.getElementById("slct-unidade").addEventListener("change", function () {
  idUnidade = Number(document.getElementById("slct-unidade").value);
  sessionStorage.UNIDADE_SELECIONADA = idUnidade;
  mostrarUnidadeEscolhida();
  atualizarTela();
});

buscarUnidades();
setInterval(atualizarTela, INTERVALO_ATUALIZACAO);
