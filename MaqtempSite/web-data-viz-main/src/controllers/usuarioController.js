var usuarioModel = require("../models/usuarioModel");
var { iniciarSessao, encerrarSessao } = require("../sessao");

function texto(valor) {
    return typeof valor === "string" ? valor.trim() : "";
}

function temCaracteresValidos(valor, tamanho, caracteresPermitidos) {
    if (valor.length != tamanho) return false;

    for (let i = 0; i < valor.length; i++) {
        if (!caracteresPermitidos.includes(valor[i])) return false;
    }
    return true;
}

function codigoEmpresa(valor) {
    var codigo = texto(valor);
    var caracteresPermitidos = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    if (!temCaracteresValidos(codigo, 8, caracteresPermitidos)) return "";
    return codigo.toUpperCase();
}

function autenticar(req, res) {
    var email = texto(req.body.emailServer);
    var senha = req.body.senhaServer;

    if (!req.is("application/json") || !email || typeof senha !== "string" || !senha) {
        return res.status(400).send("Informe o e-mail e a senha.");
    }

    return usuarioModel.autenticar(email, senha)
        .then(function (usuarios) {
            if (usuarios.length !== 1) {
                return res.status(403).send("E-mail ou senha inválidos, ou conta sem acesso.");
            }

            iniciarSessao(req, res, usuarios[0]);
            return res.status(204).end();
        })
        .catch(function (erro) {
            console.error("Falha ao autenticar usuário.", erro.code || "ERRO_INTERNO");
            return res.status(500).send("Não foi possível entrar. Tente novamente.");
        });
}

function cadastrar(req, res) {
    var nome = texto(req.body.nomeServer);
    var email = texto(req.body.emailServer);
    var senha = req.body.senhaServer;
    var cpf = texto(req.body.cpfServer);
    var telefone = texto(req.body.telefoneServer);
    var codigo = codigoEmpresa(req.body.codigoEmpresaServer);

    if (!req.is("application/json") || !nome || nome.length > 100 || !email.includes("@") ||
        email.length > 100 || typeof senha !== "string" || senha.length < 8 || senha.length > 255 ||
        !temCaracteresValidos(cpf, 11, "0123456789") ||
        !temCaracteresValidos(telefone, 11, "0123456789") || !codigo) {
        return res.status(400).send("Confira os dados e informe um código de empresa com 8 caracteres.");
    }

    return usuarioModel.cadastrar(nome, email, senha, telefone, cpf, codigo)
        .then(function (cadastrado) {
            if (!cadastrado) return res.status(403).send("Código da empresa inválido.");
            return res.status(201).end();
        })
        .catch(function (erro) {
            if (erro.code === "ER_DUP_ENTRY") {
                return res.status(409).send("E-mail, CPF ou telefone já cadastrado.");
            }
            console.error("Falha ao cadastrar usuário.", erro.code || "ERRO_INTERNO");
            return res.status(500).send("Não foi possível concluir o cadastro. Tente novamente.");
        });
}

function sair(req, res) {
    encerrarSessao(req, res);
    return res.status(204).end();
}

module.exports = { autenticar, cadastrar, sair };
