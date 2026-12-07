DROP DATABASE IF EXISTS maqtemp;
CREATE DATABASE maqtemp;
USE maqtemp;

-- ---------------------------------------------------------------------------------------------------------------------

CREATE TABLE empresas (
    idEmpresa INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(100) NOT NULL,
    cnpj CHAR(14) UNIQUE NOT NULL,
    codigo_acesso CHAR(8) UNIQUE,
    data_cadastro DATE DEFAULT (CURDATE()),
    ativo TINYINT DEFAULT 1,
    CONSTRAINT chkAtivo CHECK (ativo IN (0, 1))
);

INSERT INTO empresas (nome, cnpj, codigo_acesso) VALUES
('Tintas Exemplo Ltda', '12345678000199', 'BU86H4XA'),
('Metalúrgica Alfa', '98765432000155', 'CSTH9YM3');

-- ---------------------------------------------------------------------------------------------------------------------

CREATE TABLE contrato (
    idContrato INT PRIMARY KEY AUTO_INCREMENT,
    fkEmpresa INT NOT NULL UNIQUE,
    status_contrato TINYINT NOT NULL,
    tipo_contrato VARCHAR(20),
    data_pagamento DATE,
    status_pagamento TINYINT NOT NULL,
    CONSTRAINT chkStatusContrato CHECK (status_contrato IN (0, 1)),
    CONSTRAINT chkTipoContrato CHECK (tipo_contrato IN ('Semestral', 'Anual')),
    CONSTRAINT chkStatusPagamento CHECK (status_pagamento IN (0, 1)),
    FOREIGN KEY (fkEmpresa) REFERENCES empresas(idEmpresa)
);

INSERT INTO contrato (fkEmpresa, status_contrato, tipo_contrato, data_pagamento, status_pagamento) VALUES
(1, 1, 'Anual', CURDATE(), 1),
(2, 1, 'Semestral', NULL, 0);

-- ---------------------------------------------------------------------------------------------------------------------

CREATE TABLE enderecos (
    idEndereco INT AUTO_INCREMENT,
    nomeEndereco VARCHAR(100) NOT NULL,
    cidade VARCHAR(50),
    rua VARCHAR(50),
    bairro VARCHAR(50),
    numero INT,
    cep CHAR(8),
    fkEmpresa INT NOT NULL,
    PRIMARY KEY (idEndereco, fkEmpresa),
    FOREIGN KEY (fkEmpresa) REFERENCES empresas(idEmpresa)
);

INSERT INTO enderecos (nomeEndereco, cidade, rua, bairro, numero, cep, fkEmpresa) VALUES
('Fábrica Matriz', 'São Paulo', 'Rua Haddock Lobo', 'Consolação', 595, '01414001', 1),
('Unidade Osasco', 'Osasco', 'Av. dos Autonomistas', 'Centro', 800, '06020010', 2),
('Unidade Guarulhos', 'Guarulhos', 'Av. Tiradentes', 'Centro', 1200, '07090000', 1);



-- ---------------------------------------------------------------------------------------------------------------------

CREATE TABLE usuario (
    idUsuario INT PRIMARY KEY AUTO_INCREMENT,
    NomeCompleto VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    cpf CHAR(11) NOT NULL UNIQUE,
    telefone VARCHAR(11) NOT NULL UNIQUE,
    dtCadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
    senha VARCHAR(255) NOT NULL,
    statuss VARCHAR(10) DEFAULT 'Ativo',
    fkResponsavel INT,
    fkEmpresa INT,
    CONSTRAINT chkEmail CHECK (email LIKE '%@%'),
    CONSTRAINT chkStatusUsuario CHECK (statuss IN ('Ativo', 'Inativo')),
    FOREIGN KEY (fkEmpresa) REFERENCES empresas(idEmpresa),
    FOREIGN KEY (fkResponsavel) REFERENCES usuario(idUsuario)
);

INSERT INTO usuario (NomeCompleto, email, cpf, telefone, senha, statuss, fkResponsavel, fkEmpresa) VALUES
('Felipe Santos Silva', 'felipe.santos@outlook.com', '12345678901', '11999998888', 'senha123', 'Ativo', NULL, 1),
('Cecilia Fernandes', 'cecilia.fernandes@outlook.com', '12345678902', '11999997777', 'senha123', 'Ativo', 1, 1),
('Rafael Lima', 'rafael.lima@outlook.com', '12345678903', '19999996666', 'senha123', 'Ativo', NULL, 2);

-- ---------------------------------------------------------------------------------------------------------------------

CREATE TABLE sensores (
    idSensor INT PRIMARY KEY AUTO_INCREMENT,
    modeloSensor VARCHAR(50),
    posicao VARCHAR(50),
    dtInstalacao DATE DEFAULT (CURDATE()),
    statuss VARCHAR(10) DEFAULT 'Ativo',
    CONSTRAINT chkStatusSensor CHECK (statuss IN ('Ativo', 'Inativo'))
);

INSERT INTO sensores (modeloSensor, posicao, statuss) VALUES
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo');

-- ---------------------------------------------------------------------------------------------------------------------

CREATE TABLE motores (
    idMotor INT AUTO_INCREMENT,
    fkEndereco INT NOT NULL,
    modeloMotor VARCHAR(100),
    potencia DECIMAL(10,2),
    statuss VARCHAR(10),
    fkSensor INT UNIQUE,
    PRIMARY KEY (idMotor, fkEndereco),
    CONSTRAINT chkStatusMotor CHECK (statuss IN ('Ativo', 'Inativo')),
    FOREIGN KEY (fkEndereco) REFERENCES enderecos(idEndereco),
    FOREIGN KEY (fkSensor) REFERENCES sensores(idSensor)
);

INSERT INTO motores (fkEndereco, fkSensor, modeloMotor, potencia, statuss) VALUES
(1, 1, 'WEG W22', 15.00, 'Ativo'),
(1, 2, 'WEG W22 Plus', 30.00, 'Inativo'),
(1, 3, 'WEG W22', 15.00, 'Ativo'),
(2, 4, 'WEG W22', 22.00, 'Ativo'),
(3, 5, 'WEG W22', 18.50, 'Ativo');

-- ---------------------------------------------------------------------------------------------------------------------

CREATE TABLE metricas (
    idLeitura INT AUTO_INCREMENT,
    fkSensor INT NOT NULL,
    temperatura DECIMAL(5,2),
    dtLeitura DATETIME DEFAULT CURRENT_TIMESTAMP,
    situacao VARCHAR(10),
    PRIMARY KEY (idLeitura, fkSensor),
    FOREIGN KEY (fkSensor) REFERENCES sensores(idSensor)
);

INSERT INTO metricas (fkSensor, temperatura, situacao) VALUES
(4, 58.00, 'Normal');

INSERT INTO metricas (fkSensor, temperatura, situacao, dtLeitura) VALUES
(2, 55.00, 'Normal', NOW() - INTERVAL 3000 MINUTE),
(2, 54.20, 'Normal', NOW() - INTERVAL 2940 MINUTE),
(1, 62.50, 'Normal', NOW() - INTERVAL 1410 MINUTE),
(1, 64.00, 'Normal', NOW() - INTERVAL 1290 MINUTE),
(1, 66.20, 'Normal', NOW() - INTERVAL 1170 MINUTE),
(1, 68.90, 'Normal', NOW() - INTERVAL 1050 MINUTE),
(1, 73.40, 'Normal', NOW() - INTERVAL 930 MINUTE),
(1, 78.10, 'Normal', NOW() - INTERVAL 810 MINUTE),
(1, 84.30, 'Atenção', NOW() - INTERVAL 690 MINUTE),
(1, 81.70, 'Atenção', NOW() - INTERVAL 570 MINUTE),
(1, 76.00, 'Normal', NOW() - INTERVAL 450 MINUTE),
(1, 70.20, 'Normal', NOW() - INTERVAL 330 MINUTE),
(1, 68.50, 'Normal', NOW() - INTERVAL 210 MINUTE),
(1, 69.80, 'Normal', NOW() - INTERVAL 90 MINUTE),
(1, 70.40, 'Normal', NOW() - INTERVAL 50 MINUTE),
(1, 71.00, 'Normal', NOW() - INTERVAL 40 MINUTE),
(1, 70.60, 'Normal', NOW() - INTERVAL 30 MINUTE),
(1, 71.90, 'Normal', NOW() - INTERVAL 20 MINUTE),
(1, 72.30, 'Normal', NOW() - INTERVAL 10 MINUTE),
(1, 71.30, 'Normal', NOW() - INTERVAL 2 MINUTE),
(3, 70.10, 'Normal', NOW() - INTERVAL 1410 MINUTE),
(3, 72.40, 'Normal', NOW() - INTERVAL 1290 MINUTE),
(3, 74.00, 'Normal', NOW() - INTERVAL 1170 MINUTE),
(3, 76.80, 'Normal', NOW() - INTERVAL 1050 MINUTE),
(3, 79.50, 'Normal', NOW() - INTERVAL 930 MINUTE),
(3, 82.00, 'Atenção', NOW() - INTERVAL 810 MINUTE),
(3, 85.40, 'Atenção', NOW() - INTERVAL 690 MINUTE),
(3, 87.90, 'Atenção', NOW() - INTERVAL 570 MINUTE),
(3, 83.20, 'Atenção', NOW() - INTERVAL 450 MINUTE),
(3, 80.60, 'Atenção', NOW() - INTERVAL 330 MINUTE),
(3, 84.70, 'Atenção', NOW() - INTERVAL 210 MINUTE),
(3, 88.30, 'Atenção', NOW() - INTERVAL 90 MINUTE),
(3, 89.60, 'Atenção', NOW() - INTERVAL 50 MINUTE),
(3, 90.80, 'Alerta', NOW() - INTERVAL 40 MINUTE),
(3, 91.50, 'Alerta', NOW() - INTERVAL 30 MINUTE),
(3, 92.10, 'Alerta', NOW() - INTERVAL 20 MINUTE),
(3, 93.40, 'Alerta', NOW() - INTERVAL 10 MINUTE),
(3, 92.80, 'Alerta', NOW() - INTERVAL 2 MINUTE),
(4, 52.30, 'Normal', NOW() - INTERVAL 1410 MINUTE),
(4, 55.10, 'Normal', NOW() - INTERVAL 1050 MINUTE),
(4, 59.80, 'Normal', NOW() - INTERVAL 690 MINUTE),
(4, 61.20, 'Normal', NOW() - INTERVAL 330 MINUTE),
(4, 57.40, 'Normal', NOW() - INTERVAL 90 MINUTE),
(4, 58.60, 'Normal', NOW() - INTERVAL 30 MINUTE),
(4, 57.90, 'Normal', NOW() - INTERVAL 10 MINUTE),
(5, 74.80, 'Normal', NOW() - INTERVAL 690 MINUTE),
(5, 81.20, 'Atenção', NOW() - INTERVAL 330 MINUTE),
(5, 83.50, 'Atenção', NOW() - INTERVAL 30 MINUTE),
(5, 82.10, 'Atenção', NOW() - INTERVAL 2 MINUTE);

CREATE TABLE acesso_unidade (
    fkUsuario INT NOT NULL,
    fkEndereco INT NOT NULL,
    nivelAcesso VARCHAR(15) DEFAULT 'Visualizar',
    dtLiberacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (fkUsuario, fkEndereco),
    CONSTRAINT chkNivelAcesso CHECK (nivelAcesso IN ('Visualizar', 'Gerenciar')),
    FOREIGN KEY (fkUsuario) REFERENCES usuario(idUsuario),
    FOREIGN KEY (fkEndereco) REFERENCES enderecos(idEndereco)
);

INSERT INTO acesso_unidade (fkUsuario, fkEndereco, nivelAcesso) VALUES
(1, 1, 'Gerenciar'),   -- Felipe: Fábrica Matriz
(1, 3, 'Gerenciar'),   -- Felipe: Unidade Guarulhos
(2, 1, 'Visualizar'),  -- Cecilia: Fábrica Matriz
(3, 2, 'Gerenciar');   -- Rafael: Unidade Osasco

-- ---------------------------------------------------------------------------------------------------------------------
-- SIMULAÇÃO: a Fábrica Matriz (endereço 1) da Tintas Exemplo Ltda passa a ter 100 motores ativos.
-- Ela já tem os motores 1 e 3 ativos (e o 2 inativo). Aqui entram mais 98 sensores e 98 motores.

-- 98 sensores novos: recebem os ids 6 a 103
INSERT INTO sensores (modeloSensor, posicao, statuss) VALUES
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo');

-- 98 motores novos na Fábrica Matriz (fkEndereco 1), cada um ligado ao seu sensor (6 a 103)
INSERT INTO motores (fkEndereco, fkSensor, modeloMotor, potencia, statuss) VALUES
(1, 6, 'WEG W21', 22.00, 'Ativo'),
(1, 7, 'WEG W22', 15.00, 'Ativo'),
(1, 8, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 9, 'WEG W21', 22.00, 'Ativo'),
(1, 10, 'WEG W22', 15.00, 'Ativo'),
(1, 11, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 12, 'WEG W21', 22.00, 'Ativo'),
(1, 13, 'WEG W22', 15.00, 'Ativo'),
(1, 14, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 15, 'WEG W21', 22.00, 'Ativo'),
(1, 16, 'WEG W22', 15.00, 'Ativo'),
(1, 17, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 18, 'WEG W21', 22.00, 'Ativo'),
(1, 19, 'WEG W22', 15.00, 'Ativo'),
(1, 20, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 21, 'WEG W21', 22.00, 'Ativo'),
(1, 22, 'WEG W22', 15.00, 'Ativo'),
(1, 23, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 24, 'WEG W21', 22.00, 'Ativo'),
(1, 25, 'WEG W22', 15.00, 'Ativo'),
(1, 26, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 27, 'WEG W21', 22.00, 'Ativo'),
(1, 28, 'WEG W22', 15.00, 'Ativo'),
(1, 29, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 30, 'WEG W21', 22.00, 'Ativo'),
(1, 31, 'WEG W22', 15.00, 'Ativo'),
(1, 32, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 33, 'WEG W21', 22.00, 'Ativo'),
(1, 34, 'WEG W22', 15.00, 'Ativo'),
(1, 35, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 36, 'WEG W21', 22.00, 'Ativo'),
(1, 37, 'WEG W22', 15.00, 'Ativo'),
(1, 38, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 39, 'WEG W21', 22.00, 'Ativo'),
(1, 40, 'WEG W22', 15.00, 'Ativo'),
(1, 41, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 42, 'WEG W21', 22.00, 'Ativo'),
(1, 43, 'WEG W22', 15.00, 'Ativo'),
(1, 44, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 45, 'WEG W21', 22.00, 'Ativo'),
(1, 46, 'WEG W22', 15.00, 'Ativo'),
(1, 47, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 48, 'WEG W21', 22.00, 'Ativo'),
(1, 49, 'WEG W22', 15.00, 'Ativo'),
(1, 50, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 51, 'WEG W21', 22.00, 'Ativo'),
(1, 52, 'WEG W22', 15.00, 'Ativo'),
(1, 53, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 54, 'WEG W21', 22.00, 'Ativo'),
(1, 55, 'WEG W22', 15.00, 'Ativo'),
(1, 56, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 57, 'WEG W21', 22.00, 'Ativo'),
(1, 58, 'WEG W22', 15.00, 'Ativo'),
(1, 59, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 60, 'WEG W21', 22.00, 'Ativo'),
(1, 61, 'WEG W22', 15.00, 'Ativo'),
(1, 62, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 63, 'WEG W21', 22.00, 'Ativo'),
(1, 64, 'WEG W22', 15.00, 'Ativo'),
(1, 65, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 66, 'WEG W21', 22.00, 'Ativo'),
(1, 67, 'WEG W22', 15.00, 'Ativo'),
(1, 68, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 69, 'WEG W21', 22.00, 'Ativo'),
(1, 70, 'WEG W22', 15.00, 'Ativo'),
(1, 71, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 72, 'WEG W21', 22.00, 'Ativo'),
(1, 73, 'WEG W22', 15.00, 'Ativo'),
(1, 74, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 75, 'WEG W21', 22.00, 'Ativo'),
(1, 76, 'WEG W22', 15.00, 'Ativo'),
(1, 77, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 78, 'WEG W21', 22.00, 'Ativo'),
(1, 79, 'WEG W22', 15.00, 'Ativo'),
(1, 80, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 81, 'WEG W21', 22.00, 'Ativo'),
(1, 82, 'WEG W22', 15.00, 'Ativo'),
(1, 83, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 84, 'WEG W21', 22.00, 'Ativo'),
(1, 85, 'WEG W22', 15.00, 'Ativo'),
(1, 86, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 87, 'WEG W21', 22.00, 'Ativo'),
(1, 88, 'WEG W22', 15.00, 'Ativo'),
(1, 89, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 90, 'WEG W21', 22.00, 'Ativo'),
(1, 91, 'WEG W22', 15.00, 'Ativo'),
(1, 92, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 93, 'WEG W21', 22.00, 'Ativo'),
(1, 94, 'WEG W22', 15.00, 'Ativo'),
(1, 95, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 96, 'WEG W21', 22.00, 'Ativo'),
(1, 97, 'WEG W22', 15.00, 'Ativo'),
(1, 98, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 99, 'WEG W21', 22.00, 'Ativo'),
(1, 100, 'WEG W22', 15.00, 'Ativo'),
(1, 101, 'WEG W22 Plus', 30.00, 'Ativo'),
(1, 102, 'WEG W21', 22.00, 'Ativo'),
(1, 103, 'WEG W22', 15.00, 'Ativo');

INSERT INTO sensores (modeloSensor, posicao, statuss) VALUES
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo'),
('LM35', 'Carcaça', 'Ativo');

INSERT INTO motores (fkEndereco, fkSensor, modeloMotor, potencia, statuss) VALUES
(3, 104, 'WEG W22 Plus', 30.00, 'Ativo'),
(3, 105, 'WEG W21', 22.00, 'Ativo'),
(3, 106, 'WEG W22', 15.00, 'Ativo'),
(3, 107, 'WEG W22 Plus', 30.00, 'Ativo'),
(3, 108, 'WEG W21', 22.00, 'Ativo'),
(3, 109, 'WEG W22', 15.00, 'Ativo'),
(3, 110, 'WEG W22 Plus', 30.00, 'Ativo'),
(3, 111, 'WEG W21', 22.00, 'Ativo'),
(3, 112, 'WEG W22', 15.00, 'Ativo'),
(3, 113, 'WEG W22 Plus', 30.00, 'Ativo'),
(3, 114, 'WEG W21', 22.00, 'Ativo'),
(3, 115, 'WEG W22', 15.00, 'Ativo'),
(3, 116, 'WEG W22 Plus', 30.00, 'Ativo'),
(3, 117, 'WEG W21', 22.00, 'Ativo'),
(3, 118, 'WEG W22', 15.00, 'Ativo'),
(3, 119, 'WEG W22 Plus', 30.00, 'Ativo'),
(3, 120, 'WEG W21', 22.00, 'Ativo'),
(3, 121, 'WEG W22', 15.00, 'Ativo'),
(3, 122, 'WEG W22 Plus', 30.00, 'Ativo');


-- ---------------------------------------------------------------------------------------------------------------------

SELECT * FROM empresas;

SELECT * FROM contrato;

SELECT * FROM enderecos;

SELECT * FROM usuario;

SELECT * FROM motores;

SELECT * FROM sensores;

SELECT * FROM metricas;

-- ---------------------------------------------------------------------------------------------------------------------

-- 1) Motores por empresa e endereço
SELECT e.nome AS empresa, en.nomeEndereco, m.modeloMotor, m.potencia, m.statuss
FROM empresas e
JOIN enderecos en ON en.fkEmpresa = e.idEmpresa
JOIN motores m ON m.fkEndereco = en.idEndereco
ORDER BY e.nome, m.idMotor;
 
-- 2) Leituras de temperatura com o motor correspondente
SELECT e.nome AS empresa, m.modeloMotor, me.temperatura, me.situacao, me.dtLeitura
FROM metricas me
JOIN sensores s ON s.idSensor = me.fkSensor
JOIN motores m ON m.fkSensor = s.idSensor
JOIN enderecos en ON en.idEndereco = m.fkEndereco
JOIN empresas e ON e.idEmpresa = en.fkEmpresa
ORDER BY me.dtLeitura DESC;
 
-- 3) Usuários e seus responsáveis (autorrelacionamento)
SELECT u.NomeCompleto AS usuario, r.NomeCompleto AS responsavel
FROM usuario u
LEFT JOIN usuario r ON u.fkResponsavel = r.idUsuario;
 
-- 4) Empresas com contrato ativo e pagamento pendente
SELECT e.nome, c.tipo_contrato
FROM empresas e
JOIN contrato c ON c.fkEmpresa = e.idEmpresa
WHERE c.status_contrato = 1 AND c.status_pagamento = 0;

-- Plantas que um usuário pode ver (vai para o model da dashboard)
SELECT e.idEndereco, e.nomeEndereco, a.nivelAcesso
FROM acesso_unidade a
JOIN enderecos e ON e.idEndereco = a.fkEndereco
WHERE a.fkUsuario = 1;
ALTER TABLE metricas ADD CONSTRAINT chkSituacao CHECK (situacao IN ('Normal', 'Atenção', 'Alerta'));

CREATE OR REPLACE VIEW vw_kpi_total_motores AS
SELECT en.idEndereco AS idEndereco,
       (SELECT COUNT(m.idMotor)
          FROM motores m
         WHERE m.fkEndereco = en.idEndereco
           AND m.statuss = 'Ativo') AS totalMotores
FROM enderecos en;

CREATE OR REPLACE VIEW vw_kpi_motores_emergencia AS
SELECT en.idEndereco AS idEndereco,
       (SELECT COUNT(m.idMotor)
          FROM motores m
          JOIN metricas me ON me.fkSensor = m.fkSensor AND me.idLeitura =
               (SELECT idLeitura FROM metricas
                 WHERE fkSensor = m.fkSensor
                 ORDER BY dtLeitura DESC, idLeitura DESC LIMIT 1)
         WHERE m.fkEndereco = en.idEndereco
           AND m.statuss = 'Ativo'
           AND me.situacao = 'Alerta') AS motoresEmergencia
FROM enderecos en;

CREATE OR REPLACE VIEW vw_kpi_motores_aviso AS
SELECT en.idEndereco AS idEndereco,
       (SELECT COUNT(m.idMotor)
          FROM motores m
          JOIN metricas me ON me.fkSensor = m.fkSensor AND me.idLeitura =
               (SELECT idLeitura FROM metricas
                 WHERE fkSensor = m.fkSensor
                 ORDER BY dtLeitura DESC, idLeitura DESC LIMIT 1)
         WHERE m.fkEndereco = en.idEndereco
           AND m.statuss = 'Ativo'
           AND me.situacao = 'Atenção') AS motoresAviso
FROM enderecos en;

CREATE OR REPLACE VIEW vw_kpi_maior_temperatura AS
SELECT en.idEndereco AS idEndereco,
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
FROM enderecos en;

SELECT * FROM vw_kpi_total_motores;
SELECT * FROM vw_kpi_motores_emergencia;
SELECT * FROM vw_kpi_motores_aviso;
SELECT * FROM vw_kpi_maior_temperatura;