verificarSessao()

const idUsuario = sessionStorage.ID_USUARIO

let idUnidade = 1

function buscarKpis() {
    fetch('/dashboard/kpis/' + idUsuario + '/' + idUnidade, { cache: 'no-store' })
        .then(function (resposta) {
            if (resposta.ok) {
                resposta.json().then(function (dados) {
                    mostrarErro('')
                    mostrarKpis(dados[0])
                    mostrarHoraAtualizacao()
                })
            } else if (resposta.status == 404) {
                mostrarErro('Esta unidade não está liberada para o seu usuário.')
            } else {
                mostrarErro('Não foi possível buscar os indicadores. Tentando de novo em instantes...')
            }
        })
        .catch(function (erro) {
            console.error('Erro ao buscar os KPIs:', erro)
            mostrarErro('Sem conexão com o servidor. Tentando de novo em instantes...')
        })
}

function mostrarKpis(kpi) {
    let total = kpi.totalMotores
    let emergencia = kpi.motoresEmergencia
    let aviso = kpi.motoresAviso
    let emRisco = aviso + emergencia

    document.getElementById('total-motores').textContent = total

    let kpiEmergencia = document.getElementById('kpi-emergencia')
    kpiEmergencia.textContent = emergencia
    if (emergencia > META_EMERGENCIAS) {
        kpiEmergencia.className = 'texto-emergencia'
    } else {
        kpiEmergencia.className = 'texto-normal'
    }
    document.getElementById('kpi-emergencia-total').textContent = 'de ' + total
    document.getElementById('kpi-emergencia-detalhe').textContent = 'Meta: ' + META_EMERGENCIAS

    let porcentagem = 0
    if (total > 0) {
        porcentagem = Math.round(emRisco / total * 100)
    }
    let kpiRisco = document.getElementById('kpi-risco')
    kpiRisco.textContent = porcentagem + '%'
    if (emRisco == 0) {
        kpiRisco.className = 'texto-normal'
    } else if (porcentagem <= META_RISCO) {
        kpiRisco.className = 'texto-aviso'
    } else {
        kpiRisco.className = 'texto-emergencia'
    }
    document.getElementById('kpi-risco-total').textContent = emRisco + ' de ' + total
    document.getElementById('kpi-risco-barra').style.width = porcentagem + '%'

    document.getElementById('kpi-alertas').textContent = emRisco
    document.getElementById('kpi-alertas-detalhe').textContent = emergencia + ' emergência · ' + aviso + ' aviso'

    let kpiMaxima = document.getElementById('kpi-maxima')
    let detalheMaxima = document.getElementById('kpi-maxima-detalhe')

    if (kpi.maiorTemperatura == null) {
        kpiMaxima.textContent = '--'
        kpiMaxima.className = 'texto-sem-leitura'
        detalheMaxima.textContent = 'Nenhuma leitura nas últimas 24h'
        moverMarcador('kpi-maxima-marcador', null)
    } else {
        let maxima = Number(kpi.maiorTemperatura)

        kpiMaxima.textContent = formatarTemp(maxima)
        kpiMaxima.className = 'texto-' + classificar(maxima)

        let texto = 'Motor ' + kpi.motorMaisQuente + ' · '
        if (maxima > LIMITE_EMERGENCIA) {
            texto += formatarTemp(maxima - LIMITE_EMERGENCIA) + ' acima do limite (' + LIMITE_EMERGENCIA + ' °C)'
        } else if (maxima >= LIMITE_AVISO) {
            texto += 'em faixa de aviso, ' + formatarTemp(LIMITE_EMERGENCIA - maxima) + ' abaixo do limite'
        } else {
            texto += 'dentro da faixa normal (< ' + LIMITE_AVISO + ' °C)'
        }
        detalheMaxima.textContent = texto
        moverMarcador('kpi-maxima-marcador', maxima)
    }
}

buscarKpis()
setInterval(buscarKpis, INTERVALO_ATUALIZACAO)