var database = require("../database/config");

// A unidade precisa pertencer à empresa da sessão e estar liberada para o usuário.
var unidadesAutorizadas = `
    FROM acesso_unidade a
    JOIN usuario u ON u.idUsuario = a.fkUsuario
    JOIN enderecos en ON en.idEndereco = a.fkEndereco AND en.fkEmpresa = u.fkEmpresa
    JOIN empresas e ON e.idEmpresa = u.fkEmpresa AND e.ativo = 1
`;
var filtroUsuarioDaSessao = "WHERE u.idUsuario = ? AND u.fkEmpresa = ? AND u.statuss = 'Ativo'";

// Unidades que o usuário pode ver (alimenta o seletor de unidade e o cabeçalho)
function buscarUnidades(idUsuario, idEmpresa) {
    var instrucaoSql = `
        SELECT en.idEndereco AS idEndereco,
               e.nome AS empresa,
               en.nomeEndereco AS unidade,
               en.cidade AS cidade,
               a.nivelAcesso AS nivelAcesso
        ${unidadesAutorizadas}
        ${filtroUsuarioDaSessao}
        ORDER BY en.idEndereco;
    `;
    return database.executar(instrucaoSql, [idUsuario, idEmpresa]);
}

// Os 4 KPIs da visão geral de UMA unidade.
// Se o usuário não tem acesso à unidade, o FROM/WHERE não acha linha e a consulta volta vazia (404).
function buscarKpisGerais(idUsuario, idEmpresa, idEndereco) {
    var instrucaoSql = `
        SELECT
            (SELECT COUNT(m.idMotor)
               FROM motores m
              WHERE m.fkEndereco = en.idEndereco
                AND m.statuss = 'Ativo') AS totalMotores,

            (SELECT COUNT(m.idMotor)
               FROM motores m
               JOIN metricas me ON me.fkSensor = m.fkSensor AND me.idLeitura =
                    (SELECT idLeitura FROM metricas
                      WHERE fkSensor = m.fkSensor
                      ORDER BY dtLeitura DESC, idLeitura DESC LIMIT 1)
              WHERE m.fkEndereco = en.idEndereco
                AND m.statuss = 'Ativo'
                AND me.situacao = 'Alerta') AS motoresEmergencia,

            (SELECT COUNT(m.idMotor)
               FROM motores m
               JOIN metricas me ON me.fkSensor = m.fkSensor AND me.idLeitura =
                    (SELECT idLeitura FROM metricas
                      WHERE fkSensor = m.fkSensor
                      ORDER BY dtLeitura DESC, idLeitura DESC LIMIT 1)
              WHERE m.fkEndereco = en.idEndereco
                AND m.statuss = 'Ativo'
                AND me.situacao = 'Atenção') AS motoresAviso,

            (SELECT me.temperatura
               FROM motores m
               JOIN metricas me ON me.fkSensor = m.fkSensor
              WHERE m.fkEndereco = en.idEndereco
                AND m.statuss = 'Ativo'
                AND me.dtLeitura >= NOW() - INTERVAL 24 HOUR
              ORDER BY me.temperatura DESC LIMIT 1) AS maiorTemperatura,

            (SELECT m.idMotor
               FROM motores m
               JOIN metricas me ON me.fkSensor = m.fkSensor
              WHERE m.fkEndereco = en.idEndereco
                AND m.statuss = 'Ativo'
                AND me.dtLeitura >= NOW() - INTERVAL 24 HOUR
              ORDER BY me.temperatura DESC LIMIT 1) AS motorMaisQuente
        ${unidadesAutorizadas}
        ${filtroUsuarioDaSessao}
          AND en.idEndereco = ?;
    `;
    return database.executar(instrucaoSql, [idUsuario, idEmpresa, idEndereco]);
}

// Motores de UMA unidade com a última leitura de cada um (inclusive os inativos)
function buscarMotores(idUsuario, idEmpresa, idEndereco) {
    var instrucaoSql = `
        SELECT m.idMotor AS idMotor,
               m.modeloMotor AS modelo,
               m.statuss AS status,
               en.nomeEndereco AS local,
               me.temperatura AS temperaturaAtual,
               me.situacao AS situacao,
               DATE_FORMAT(me.dtLeitura, '%d/%m %H:%i') AS horaLeitura
        ${unidadesAutorizadas}
        JOIN motores m ON m.fkEndereco = en.idEndereco
        LEFT JOIN metricas me ON me.fkSensor = m.fkSensor AND me.idLeitura =
             (SELECT idLeitura FROM metricas
               WHERE fkSensor = m.fkSensor
               ORDER BY dtLeitura DESC, idLeitura DESC LIMIT 1)
        ${filtroUsuarioDaSessao}
          AND en.idEndereco = ?
        ORDER BY m.idMotor;
    `;
    return database.executar(instrucaoSql, [idUsuario, idEmpresa, idEndereco]);
}

// Dados do motor e a última leitura dele (título, etiqueta, "Agora: xx °C").
// idEndereco vai junto para o motor.js saber de qual unidade montar o seletor de motores.
function buscarMotor(idUsuario, idEmpresa, idMotor) {
    var instrucaoSql = `
        SELECT m.idMotor AS idMotor,
               m.modeloMotor AS modelo,
               m.potencia AS potencia,
               m.statuss AS status,
               en.idEndereco AS idEndereco,
               en.nomeEndereco AS local,
               en.cidade AS cidade,
               me.temperatura AS temperaturaAtual,
               me.situacao AS situacao,
               DATE_FORMAT(me.dtLeitura, '%d/%m %H:%i') AS horaLeitura
        ${unidadesAutorizadas}
        JOIN motores m ON m.fkEndereco = en.idEndereco
        LEFT JOIN metricas me ON me.fkSensor = m.fkSensor AND me.idLeitura =
             (SELECT idLeitura FROM metricas
               WHERE fkSensor = m.fkSensor
               ORDER BY dtLeitura DESC, idLeitura DESC LIMIT 1)
        ${filtroUsuarioDaSessao}
          AND m.idMotor = ?;
    `;
    return database.executar(instrucaoSql, [idUsuario, idEmpresa, idMotor]);
}

// Os 4 KPIs do motor no período escolhido (horas), numa linha só
function buscarKpisMotor(idUsuario, idEmpresa, idMotor, horas) {
    var instrucaoSql = `
        SELECT
            (SELECT MAX(me.temperatura) FROM metricas me
              WHERE me.fkSensor = m.fkSensor
                AND me.dtLeitura >= NOW() - INTERVAL ? HOUR) AS maxima,

            (SELECT ROUND(AVG(me.temperatura), 1) FROM metricas me
              WHERE me.fkSensor = m.fkSensor
                AND me.dtLeitura >= NOW() - INTERVAL ? HOUR) AS media,

            (SELECT COUNT(me.idLeitura) FROM metricas me
              WHERE me.fkSensor = m.fkSensor
                AND me.dtLeitura >= NOW() - INTERVAL ? HOUR) AS totalLeituras,

            (SELECT COUNT(me.idLeitura) FROM metricas me
              WHERE me.fkSensor = m.fkSensor
                AND me.dtLeitura >= NOW() - INTERVAL ? HOUR
                AND me.situacao = 'Atenção') AS avisos,

            (SELECT COUNT(me.idLeitura) FROM metricas me
              WHERE me.fkSensor = m.fkSensor
                AND me.dtLeitura >= NOW() - INTERVAL ? HOUR
                AND me.situacao = 'Alerta') AS emergencias
        ${unidadesAutorizadas}
        JOIN motores m ON m.fkEndereco = en.idEndereco
        ${filtroUsuarioDaSessao}
          AND m.idMotor = ?;
    `;
    return database.executar(instrucaoSql, [horas, horas, horas, horas, horas, idUsuario, idEmpresa, idMotor]);
}

// Pontos do gráfico de linha: as leituras são agrupadas pelo horário formatado
function buscarGrafico(idUsuario, idEmpresa, idMotor, horas, formato) {
    var instrucaoSql = `
        SELECT DATE_FORMAT(me.dtLeitura, ?) AS horario,
               MAX(me.temperatura) AS temperatura
        ${unidadesAutorizadas}
        JOIN motores m ON m.fkEndereco = en.idEndereco
        JOIN metricas me ON me.fkSensor = m.fkSensor
        ${filtroUsuarioDaSessao}
          AND m.idMotor = ?
          AND me.dtLeitura >= NOW() - INTERVAL ? HOUR
        GROUP BY horario
        ORDER BY MIN(me.dtLeitura);
    `;
    return database.executar(instrucaoSql, [formato, idUsuario, idEmpresa, idMotor, horas]);
}

// Lista "Alertas do período": as 10 leituras mais recentes fora da faixa normal
function buscarAlertas(idUsuario, idEmpresa, idMotor, horas) {
    var instrucaoSql = `
        SELECT DATE_FORMAT(me.dtLeitura, '%d/%m %H:%i') AS horario,
               me.temperatura AS temperatura,
               me.situacao AS situacao
        ${unidadesAutorizadas}
        JOIN motores m ON m.fkEndereco = en.idEndereco
        JOIN metricas me ON me.fkSensor = m.fkSensor
        ${filtroUsuarioDaSessao}
          AND m.idMotor = ?
          AND me.dtLeitura >= NOW() - INTERVAL ? HOUR
          AND me.situacao <> 'Normal'
        ORDER BY me.dtLeitura DESC
        LIMIT 10;
    `;
    return database.executar(instrucaoSql, [idUsuario, idEmpresa, idMotor, horas]);
}

module.exports = {
    buscarUnidades,
    buscarKpisGerais,
    buscarMotores,
    buscarMotor,
    buscarKpisMotor,
    buscarGrafico,
    buscarAlertas
};