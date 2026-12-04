var dashboardModel = require("../models/dashboardModel");

// Unidades liberadas para o usuário (seletor de unidade + cabeçalho)
function buscarUnidades(req, res) {
    var { idUsuario, idEmpresa } = req.usuario;

    dashboardModel.buscarUnidades(idUsuario, idEmpresa).then(function (resultado) {
        if (resultado.length > 0) {
            res.status(200).json(resultado);
        } else {
            res.status(404).send("Usuário sem unidade liberada!");
        }
    }).catch(function (erro) {
        console.error("Houve um erro ao buscar as unidades.", erro.code);
        res.status(500).send("Não foi possível carregar os dados da dashboard.");
    });
}

function buscarKpisGerais(req, res) {
    var { idUsuario, idEmpresa } = req.usuario;
    var idEndereco = req.params.idEndereco;

    dashboardModel.buscarKpisGerais(idUsuario, idEmpresa, idEndereco).then(function (resultado) {
        if (resultado.length > 0) {
            res.status(200).json(resultado);
        } else {
            res.status(404).send("Unidade não liberada para este usuário!");
        }
    }).catch(function (erro) {
        console.error("Houve um erro ao buscar os KPIs da visão geral.", erro.code);
        res.status(500).send("Não foi possível carregar os dados da dashboard.");
    });
}

function buscarMotores(req, res) {
    var { idUsuario, idEmpresa } = req.usuario;
    var idEndereco = req.params.idEndereco;

    dashboardModel.buscarMotores(idUsuario, idEmpresa, idEndereco).then(function (resultado) {
        res.status(200).json(resultado);
    }).catch(function (erro) {
        console.error("Houve um erro ao buscar os motores.", erro.code);
        res.status(500).send("Não foi possível carregar os dados da dashboard.");
    });
}

function periodoValido(horas) {
    return horas === 1 || horas === 6 || horas === 24 || horas === 168;
}

function buscarMotor(req, res) {
    var { idUsuario, idEmpresa } = req.usuario;
    var idMotor = req.params.idMotor;

    dashboardModel.buscarMotor(idUsuario, idEmpresa, idMotor).then(function (resultado) {
        if (resultado.length > 0) {
            res.status(200).json(resultado);
        } else {
            res.status(404).send("Motor não encontrado para este usuário!");
        }
    }).catch(function (erro) {
        console.error("Houve um erro ao buscar o motor.", erro.code);
        res.status(500).send("Não foi possível carregar os dados da dashboard.");
    });
}

function buscarKpisMotor(req, res) {
    var { idUsuario, idEmpresa } = req.usuario;
    var idMotor = req.params.idMotor;
    var horas = Number(req.params.horas);

    if (!periodoValido(horas)) {
        res.status(400).send("Período inválido! Use 1, 6, 24 ou 168 horas.");
    } else {
        dashboardModel.buscarKpisMotor(idUsuario, idEmpresa, idMotor, horas).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(404).send("Motor não encontrado para este usuário!");
            }
        }).catch(function (erro) {
            console.error("Houve um erro ao buscar os KPIs do motor.", erro.code);
            res.status(500).send("Não foi possível carregar os dados da dashboard.");
        });
    }
}

function buscarGrafico(req, res) {
    var { idUsuario, idEmpresa } = req.usuario;
    var idMotor = req.params.idMotor;
    var horas = Number(req.params.horas);

    if (!periodoValido(horas)) {
        res.status(400).send("Período inválido! Use 1, 6, 24 ou 168 horas.");
    } else {
        var formato = "%H:%i";
        if (horas === 1) {
            formato = "%H:%i:%s";
        } else if (horas === 24) {
            formato = "%d/%m %H:%i";
        } else if (horas === 168) {
            formato = "%d/%m %Hh";
        }

        dashboardModel.buscarGrafico(idUsuario, idEmpresa, idMotor, horas, formato).then(function (resultado) {
            res.status(200).json(resultado);
        }).catch(function (erro) {
            console.error("Houve um erro ao buscar os dados do gráfico.", erro.code);
            res.status(500).send("Não foi possível carregar os dados da dashboard.");
        });
    }
}

function buscarAlertas(req, res) {
    var { idUsuario, idEmpresa } = req.usuario;
    var idMotor = req.params.idMotor;
    var horas = Number(req.params.horas);

    if (!periodoValido(horas)) {
        res.status(400).send("Período inválido! Use 1, 6, 24 ou 168 horas.");
    } else {
        dashboardModel.buscarAlertas(idUsuario, idEmpresa, idMotor, horas).then(function (resultado) {
            res.status(200).json(resultado);
        }).catch(function (erro) {
            console.error("Houve um erro ao buscar os alertas.", erro.code);
            res.status(500).send("Não foi possível carregar os dados da dashboard.");
        });
    }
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