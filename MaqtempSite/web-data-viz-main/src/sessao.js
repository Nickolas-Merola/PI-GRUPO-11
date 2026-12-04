var { randomBytes } = require("node:crypto");

var nomeCookie = "maqtemp_sessao";
var duracao = 8 * 60 * 60 * 1000;
var sessoes = new Map();

setInterval(function () {
    var agora = Date.now();
    for (var [token, sessao] of sessoes) {
        if (sessao.expiraEm <= agora) sessoes.delete(token);
    }
}, 60 * 1000).unref();

function tokenDaRequisicao(req) {
    var cookie = (req.headers.cookie || "").match(/(?:^|;\s*)maqtemp_sessao=([a-f0-9]{64})(?:;|$)/);
    return cookie ? cookie[1] : undefined;
}

function opcoesCookie(req) {
    return {
        httpOnly: true,
        sameSite: "lax",
        secure: req.secure || process.env.AMBIENTE_PROCESSO === "producao",
        path: "/"
    };
}

function iniciarSessao(req, res, usuario) {
    sessoes.delete(tokenDaRequisicao(req));

    var token = randomBytes(32).toString("hex");
    sessoes.set(token, {
        idUsuario: usuario.idUsuario,
        idEmpresa: usuario.idEmpresa,
        expiraEm: Date.now() + duracao
    });

    res.cookie(nomeCookie, token, { ...opcoesCookie(req), maxAge: duracao });
}

function encerrarSessao(req, res) {
    sessoes.delete(tokenDaRequisicao(req));
    res.clearCookie(nomeCookie, opcoesCookie(req));
}

function exigirSessao(req, res, next) {
    res.set("Cache-Control", "no-store");
    var token = tokenDaRequisicao(req);
    var sessao = sessoes.get(token);

    if (!sessao || sessao.expiraEm <= Date.now()) {
        sessoes.delete(token);
        return res.status(401).send("Entre novamente para acessar o painel.");
    }

    req.usuario = sessao;
    next();
}

module.exports = { iniciarSessao, encerrarSessao, exigirSessao };
