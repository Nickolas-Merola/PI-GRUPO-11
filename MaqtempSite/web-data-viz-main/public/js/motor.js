verificarSessao();

const idUsuario = sessionStorage.ID_USUARIO;
const parametros = new URLSearchParams(window.location.search);
const idMotor = parametros.get("id");

let idEndereco = null;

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

function atualizarTela() {
  buscarMotor();
}

document.getElementById("slct-motor").addEventListener("change", function () {
  window.location =
    "motor.html?id=" + document.getElementById("slct-motor").value;
});

if (idMotor == null) {
  mostrarErro(
    "Nenhum motor foi escolhido. Volte à visão geral e clique em um motor.",
  );
} else {
  atualizarTela();
  setInterval(atualizarTela, INTERVALO_ATUALIZACAO);
}
