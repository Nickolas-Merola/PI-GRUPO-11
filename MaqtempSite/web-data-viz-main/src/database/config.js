var mysql = require("mysql2/promise");

// CONEXÃO DO BANCO MYSQL SERVER
var mySqlConfig = {
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT || 3306)
};

function executarComConexao(operacao) {
    if (process.env.AMBIENTE_PROCESSO !== "producao" && process.env.AMBIENTE_PROCESSO !== "desenvolvimento") {
        return Promise.reject(new Error("Ambiente do banco não configurado."));
    }

    return mysql.createConnection(mySqlConfig).then(function (conexao) {
        return Promise.resolve()
            .then(function () {
                return operacao(conexao);
            })
            .then(function (resultado) {
                return conexao.end().then(function () {
                    return resultado;
                });
            }, function (erro) {
                return conexao.end().then(function () {
                    throw erro;
                });
            });
    });
}

function executar(instrucao, parametros) {
    return executarComConexao(function (conexao) {
        var consulta = parametros
            ? conexao.execute(instrucao, parametros)
            : conexao.query(instrucao);

        return consulta.then(function (resultado) {
            return resultado[0];
        });
    });
}

function executarEmTransacao(operacao) {
    return executarComConexao(function (conexao) {
        return conexao.beginTransaction()
            .then(function () {
                return operacao(conexao);
            })
            .then(function (resultado) {
                return conexao.commit().then(function () {
                    return resultado;
                });
            })
            .catch(function (erro) {
                return conexao.rollback().then(function () {
                    throw erro;
                });
            });
    });
}

module.exports = { executar, executarEmTransacao };
