var database = require("../database/config");

function autenticar(email, senha) {
    var instrucaoSql = `
        SELECT u.idUsuario, e.idEmpresa
        FROM usuario u
        JOIN empresas e ON e.idEmpresa = u.fkEmpresa
        WHERE u.email = ?
          AND BINARY u.senha = ?
          AND u.statuss = 'Ativo'
          AND e.ativo = 1
    `;
    return database.executar(instrucaoSql, [email, senha]);
}

function cadastrar(nome, email, senha, telefone, cpf, codigoEmpresa) {
    return database.executarEmTransacao(function (conexao) {
        return conexao.execute(`
            SELECT idEmpresa
            FROM empresas
            WHERE codigo_acesso = ? AND ativo = 1
            FOR SHARE
        `, [codigoEmpresa]).then(function (resultado) {
            var empresas = resultado[0];
            if (empresas.length !== 1) return false;
            var idEmpresa = empresas[0].idEmpresa;

            return conexao.execute(`
                INSERT INTO usuario (NomeCompleto, email, senha, telefone, cpf, fkEmpresa)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [nome, email, senha, telefone, cpf, idEmpresa]).then(function (resultadoCadastro) {
                var idUsuario = resultadoCadastro[0].insertId;

                // Uma conta nova começa com acesso de visualização às unidades da empresa.
                return conexao.execute(`
                    INSERT INTO acesso_unidade (fkUsuario, fkEndereco, nivelAcesso)
                    SELECT ?, idEndereco, 'Visualizar'
                    FROM enderecos
                    WHERE fkEmpresa = ?
                `, [idUsuario, idEmpresa]).then(function () {
                    return true;
                });
            });
        });
    });
}

module.exports = { autenticar, cadastrar };
