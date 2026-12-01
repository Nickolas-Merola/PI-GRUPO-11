verificarSessao();

const idUsuario = sessionStorage.ID_USUARIO;
const parametros = new URLSearchParams(window.location.search);
const idMotor = parametros.get("id");

let idEndereco = null;
let horas = Number(document.getElementById("slct-periodo").value);

let grafico = null;
const MAXIMO_PONTOS = 10;

const rotuloCurto = { 1: "1h", 6: "6h", 24: "24h", 168: "7 dias" };
const rotuloLongo = {
  1: "última 1h",
  6: "últimas 6h",
  24: "últimas 24h",
  168: "últimos 7 dias",
};

function buscarMotor() {
  fetch("/dashboard/motor/" + idUsuario + "/" + idMotor, { cache: "no-store" })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          mostrarErro("");
          mostrarMotor(dados[0]);
          mostrarHoraAtualizacao();

          if (idEndereco == null) {
            idEndereco = dados[0].idEndereco;
            sessionStorage.UNIDADE_SELECIONADA = idEndereco;
            buscarUnidade();
            buscarMotoresDaUnidade();
          }
        });
      } else if (resposta.status == 404) {
        mostrarErro(
          "Motor não encontrado ou de uma unidade que não foi liberada para você.",
        );
      } else {
        mostrarErro(
          "Não foi possível buscar os dados do motor. Tentando de novo em instantes...",
        );
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar o motor:", erro);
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

function mostrarMotor(motor) {
  let nome = "Motor " + motor.idMotor;
  document.title = "MaqTemp · " + nome;
  document.getElementById("titulo-motor").textContent =
    nome + " · " + motor.modelo;
  document.getElementById("trilha-motor").textContent = nome;

  let situacao = converterSituacao(motor.situacao);
  let etiqueta = document.getElementById("etiqueta-situacao");
  etiqueta.className = "etiqueta " + situacao;
  etiqueta.textContent = nomeFaixa[situacao];

  let etiquetaInativo = document.getElementById("etiqueta-inativo");
  if (motor.status == "Inativo") {
    etiquetaInativo.style.display = "inline-block";
  } else {
    etiquetaInativo.style.display = "none";
  }

  let tempAgora = document.getElementById("temp-agora");
  if (motor.temperaturaAtual == null) {
    tempAgora.textContent = "--";
    tempAgora.className = "texto-sem-leitura";
  } else {
    let temperatura = Number(motor.temperaturaAtual);
    tempAgora.textContent = formatarTemp(temperatura);
    tempAgora.className = "texto-" + situacao;
  }

  let info =
    motor.local +
    " · " +
    motor.cidade +
    " · Potência " +
    formatar(Number(motor.potencia)) +
    " kW";
  if (motor.horaLeitura != null) {
    info += " · Última leitura em " + motor.horaLeitura;
  }
  document.getElementById("info-motor").textContent = info;

  sessionStorage.MOTOR_SELECIONADO = motor.idMotor;
}

function buscarUnidade() {
  fetch("/dashboard/unidades/" + idUsuario, { cache: "no-store" })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          for (let i = 0; i < dados.length; i++) {
            if (dados[i].idEndereco == idEndereco) {
              mostrarEmpresa(dados[i]);
            }
          }
        });
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar a unidade:", erro);
    });
}

function buscarMotoresDaUnidade() {
  fetch("/dashboard/motores/" + idUsuario + "/" + idEndereco, {
    cache: "no-store",
  })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          let opcoes = "";
          for (let i = 0; i < dados.length; i++) {
            let texto = "Motor " + dados[i].idMotor + " · " + dados[i].modelo;
            if (dados[i].status == "Inativo") {
              texto += " (inativo)";
            }
            opcoes +=
              '<option value="' +
              dados[i].idMotor +
              '">' +
              textoSeguro(texto) +
              "</option>";
          }
          let seletor = document.getElementById("slct-motor");
          seletor.innerHTML = opcoes;
          seletor.value = idMotor;
        });
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar os motores da unidade:", erro);
    });
}

function mostrarRotulosPeriodo() {
  let rotulos = document.querySelectorAll(".rotulo-periodo");
  for (let i = 0; i < rotulos.length; i++) {
    rotulos[i].textContent = rotuloCurto[horas];
  }
  document.getElementById("titulo-grafico").textContent =
    "Temperatura · " + rotuloLongo[horas];
}

function buscarKpisMotor() {
  fetch("/dashboard/kpis-motor/" + idUsuario + "/" + idMotor + "/" + horas, {
    cache: "no-store",
  })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          mostrarKpisMotor(dados[0]);
        });
      } else {
        mostrarErro(
          "Não foi possível buscar os indicadores do motor. Tentando de novo em instantes...",
        );
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar os KPIs do motor:", erro);
    });
}

function textoFaixa(temperatura) {
  if (temperatura > LIMITE_EMERGENCIA) {
    return (
      formatarTemp(temperatura - LIMITE_EMERGENCIA) +
      " acima do limite (" +
      LIMITE_EMERGENCIA +
      " °C)"
    );
  }
  if (temperatura >= LIMITE_AVISO) {
    return (
      "em faixa de aviso, " +
      formatarTemp(LIMITE_EMERGENCIA - temperatura) +
      " abaixo do limite"
    );
  }
  return "dentro da faixa normal (< " + LIMITE_AVISO + " °C)";
}

function mostrarKpisMotor(kpi) {
  let totalLeituras = kpi.totalLeituras;
  let avisos = kpi.avisos;
  let emergencias = kpi.emergencias;
  let alertas = avisos + emergencias;

  let kpiMax = document.getElementById("kpi-max");
  let kpiMedia = document.getElementById("kpi-media");

  if (kpi.maxima == null) {
    kpiMax.textContent = "--";
    kpiMax.className = "texto-sem-leitura";
    document.getElementById("kpi-max-detalhe").textContent =
      "Nenhuma leitura no período";
    moverMarcador("kpi-max-marcador", null);

    kpiMedia.textContent = "--";
    kpiMedia.className = "texto-sem-leitura";
    document.getElementById("kpi-media-detalhe").textContent =
      "Nenhuma leitura no período";
    moverMarcador("kpi-media-marcador", null);
  } else {
    let maxima = Number(kpi.maxima);
    kpiMax.textContent = formatarTemp(maxima);
    kpiMax.className = "texto-" + classificar(maxima);
    document.getElementById("kpi-max-detalhe").textContent = textoFaixa(maxima);
    moverMarcador("kpi-max-marcador", maxima);

    let media = Number(kpi.media);
    kpiMedia.textContent = formatarTemp(media);
    kpiMedia.className = "texto-" + classificar(media);
    document.getElementById("kpi-media-detalhe").textContent =
      "Calculada em " + totalLeituras + " leituras";
    moverMarcador("kpi-media-marcador", media);
  }

  document.getElementById("kpi-alertas").textContent = alertas;
  document.getElementById("kpi-alertas-detalhe").textContent =
    emergencias + " emergência · " + avisos + " aviso";
  document.getElementById("kpi-alertas-comparacao").textContent = "";

  let porcentagem = 0;
  if (totalLeituras > 0) {
    porcentagem = Math.round((alertas / totalLeituras) * 100);
  }
  let kpiRisco = document.getElementById("kpi-risco");
  kpiRisco.textContent = porcentagem + "%";
  if (alertas == 0) {
    kpiRisco.className = "texto-normal";
  } else if (porcentagem <= META_RISCO) {
    kpiRisco.className = "texto-aviso";
  } else {
    kpiRisco.className = "texto-emergencia";
  }
  document.getElementById("kpi-risco-detalhe").textContent =
    alertas + " de " + totalLeituras + " leituras ≥ 80 °C";
  document.getElementById("kpi-risco-barra").style.width = porcentagem + "%";
}

function corDaVariavel(nome) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(nome)
    .trim();
}

function buscarGrafico() {
  fetch("/dashboard/grafico/" + idUsuario + "/" + idMotor + "/" + horas, {
    cache: "no-store",
  })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          desenharGrafico(dados);
        });
      } else {
        mostrarErro(
          "Não foi possível buscar os dados do gráfico. Tentando de novo em instantes...",
        );
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar o gráfico:", erro);
    });
}

function corDoPonto(temperatura) {
  if (classificar(temperatura) == "normal") {
    return "#34507a";
  }
  return corDaVariavel("--forte-" + classificar(temperatura));
}

function raioDoPonto(temperatura) {
  if (classificar(temperatura) == "normal") {
    return 2;
  }
  return 6;
}

function criarGrafico() {
  let cores = [];
  let raios = [];

  grafico = new Chart(document.getElementById("grafico-temperatura"), {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: "Temperatura (°C)",
          data: [],
          borderColor: "#34507a",
          borderWidth: 2,
          tension: 0.3,
          pointBackgroundColor: cores,
          pointBorderColor: cores,
          pointRadius: raios,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      animation: false,
      scales: {
        y: {
          beginAtZero: false,
          min: ESCALA_MIN,
          max: ESCALA_MAX,
          title: { display: true, text: "°C" },
        },
      },
      plugins: {
        legend: { display: false },
        annotation: {
          annotations: {
            faixaNormal: {
              type: "box",
              yMin: ESCALA_MIN,
              yMax: LIMITE_AVISO,
              backgroundColor: corDaVariavel("--claro-normal"),
              borderWidth: 0,
              drawTime: "beforeDatasetsDraw",
            },
            faixaAviso: {
              type: "box",
              yMin: LIMITE_AVISO,
              yMax: LIMITE_EMERGENCIA,
              backgroundColor: corDaVariavel("--claro-aviso"),
              borderWidth: 0,
              drawTime: "beforeDatasetsDraw",
            },
            faixaEmergencia: {
              type: "box",
              yMin: LIMITE_EMERGENCIA,
              yMax: ESCALA_MAX,
              backgroundColor: corDaVariavel("--claro-emergencia"),
              borderWidth: 0,
              drawTime: "beforeDatasetsDraw",
            },
            linhaAviso: {
              type: "line",
              yMin: LIMITE_AVISO,
              yMax: LIMITE_AVISO,
              borderColor: corDaVariavel("--forte-aviso"),
              borderWidth: 1,
              borderDash: [6, 4],
            },
            linhaEmergencia: {
              type: "line",
              yMin: LIMITE_EMERGENCIA,
              yMax: LIMITE_EMERGENCIA,
              borderColor: corDaVariavel("--forte-emergencia"),
              borderWidth: 1,
              borderDash: [6, 4],
            },
          },
        },
      },
    },
  });
}

function limparGrafico() {
  if (grafico != null) {
    grafico.destroy();
    grafico = null;
  }
}

function desenharGrafico(dados) {
  let vazio = document.getElementById("grafico-vazio");
  if (dados.length == 0) {
    vazio.style.display = "flex";
  } else {
    vazio.style.display = "none";
  }

  if (grafico == null) {
    criarGrafico();
  }

  let labels = grafico.data.labels;
  let temperaturas = grafico.data.datasets[0].data;
  let cores = grafico.data.datasets[0].pointBackgroundColor;
  let raios = grafico.data.datasets[0].pointRadius;

  let posicaoUltimo = -1;
  if (labels.length > 0) {
    for (let i = 0; i < dados.length; i++) {
      if (dados[i].horario == labels[labels.length - 1]) {
        posicaoUltimo = i;
      }
    }
  }

  let inicio = 0;
  if (posicaoUltimo == -1) {
    labels.length = 0;
    temperaturas.length = 0;
    cores.length = 0;
    raios.length = 0;
    if (dados.length > MAXIMO_PONTOS) {
      inicio = dados.length - MAXIMO_PONTOS;
    }
  } else {
    let temperatura = Number(dados[posicaoUltimo].temperatura);
    temperaturas[temperaturas.length - 1] = temperatura;
    cores[cores.length - 1] = corDoPonto(temperatura);
    raios[raios.length - 1] = raioDoPonto(temperatura);
    inicio = posicaoUltimo + 1;
  }

  for (let i = inicio; i < dados.length; i++) {
    if (labels.length == MAXIMO_PONTOS) {
      labels.shift();
      temperaturas.shift();
      cores.shift();
      raios.shift();
    }

    let temperatura = Number(dados[i].temperatura);
    labels.push(dados[i].horario);
    temperaturas.push(temperatura);
    cores.push(corDoPonto(temperatura));
    raios.push(raioDoPonto(temperatura));
  }

  grafico.update();
}

function buscarAlertas() {
  fetch("/dashboard/alertas/" + idUsuario + "/" + idMotor + "/" + horas, {
    cache: "no-store",
  })
    .then(function (resposta) {
      if (resposta.ok) {
        resposta.json().then(function (dados) {
          mostrarAlertas(dados);
        });
      } else {
        mostrarErro(
          "Não foi possível buscar os alertas. Tentando de novo em instantes...",
        );
      }
    })
    .catch(function (erro) {
      console.error("Erro ao buscar os alertas:", erro);
    });
}

function mostrarAlertas(dados) {
  let lista = document.getElementById("lista-alertas");

  if (dados.length == 0) {
    lista.innerHTML =
      '<li><p class="vazio">Nenhum alerta neste período.</p></li>';
    return;
  }

  let html = "";
  for (let i = 0; i < dados.length; i++) {
    let situacao = converterSituacao(dados[i].situacao);
    let temperatura = Number(dados[i].temperatura);
    html += `<li><div class="item">
                <span class="etiqueta ${situacao}">${nomeFaixa[situacao]}</span>
                <span class="item-temp texto-${situacao}">${formatarTemp(temperatura)}</span>
                <span class="item-hora">${dados[i].horario}</span>
             </div></li>`;
  }
  lista.innerHTML = html;
}

function atualizarTela() {
  buscarMotor();
  buscarKpisMotor();
  buscarGrafico();
  buscarAlertas();
}

document.getElementById("slct-motor").addEventListener("change", function () {
  window.location =
    "motor.html?id=" + document.getElementById("slct-motor").value;
});

document.getElementById("slct-periodo").addEventListener("change", function () {
  horas = Number(document.getElementById("slct-periodo").value);
  limparGrafico();
  mostrarRotulosPeriodo();
  atualizarTela();
});

mostrarRotulosPeriodo();

if (idMotor == null) {
  mostrarErro(
    "Nenhum motor foi escolhido. Volte à visão geral e clique em um motor.",
  );
} else {
  atualizarTela();
  setInterval(atualizarTela, INTERVALO_ATUALIZACAO);
}
