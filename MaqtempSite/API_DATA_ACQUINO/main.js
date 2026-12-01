// importa as bibliotecas necessárias
const serialport = require('serialport');
const express = require('express');
const mysql = require('mysql2');
require('dotenv').config();

// constantes para configurações
const SERIAL_BAUD_RATE = 9600;
const SERVIDOR_PORTA = 3300;

const senha = process.env.DB_PASSWORD;
const user = process.env.DB_USER;

// habilita ou desabilita a inserção de dados no banco de dados
const HABILITAR_OPERACAO_INSERIR = true;

// true: gera dados falsos, sem precisar do Arduino (modo treino)
// false: lê os dados reais do Arduino pela porta serial
const HABILITAR_SENSORES_SIMULADOS = false;

// sensor do motor que tem o Arduino de verdade (motor 1 = sensor 1).
// Os outros motores ativos recebem temperaturas simuladas.
const SENSOR_DO_ARDUINO = 1;

// faixas usadas nos KPIs (as mesmas do dashboard)
const LIMITE_AVISO = 80;
const LIMITE_EMERGENCIA = 90.01;

// pool único, compartilhado pela leitura serial E pelo servidor (KPIs)
// host e porta vêm do .env; se não estiverem lá, usa o servidor de antes
const poolBancoDados = mysql.createPool({
    host: process.env.DB_HOST,
    user: user,
    password: senha,
    database: 'maqtemp',
    port: Number(process.env.DB_PORT),
    connectTimeout: 5000
}).promise();

const classificarTemperatura = (t) => {
    if (t < 80) return 'Normal';
    if (t <= 90) return 'Atenção';
    return 'Alerta';
};

// cada sensor simulado tem uma temperatura "base" fixa, para o mesmo motor ficar parecido entre as leituras
const temperaturaBase = (idSensor) => {
    if (idSensor % 20 == 0) return 91;     // 1 em cada 20 motores fica perto de 91 °C (emergência)
    return 60 + (idSensor * 37) % 25;      // os outros ficam entre 60 e 84 °C (normal ou aviso)
};

// função para comunicação serial
const serial = async (valoresLm35, ValoresLm35Espelhados) => {

    // trata uma linha no formato "digital;analogico", vinda do Arduino ou do simulador
    const tratarLinha = async (data) => {
        try {
            console.log(data);
            const valores = data.split(';');
            // pega o último valor da linha: funciona com "24.53" (Arduino) e "0;24.53" (simulador)
            const lm35 = parseFloat(valores[valores.length - 1]);

            if (isNaN(lm35)) return; // ignora linha quebrada

            const lm35Espelhado = lm35 + 20;

            valoresLm35.push(lm35);
            ValoresLm35Espelhados.push(lm35Espelhado);

            if (HABILITAR_OPERACAO_INSERIR) {
                // sensores de todos os motores ativos
                const [sensores] = await poolBancoDados.execute(
                    `SELECT fkSensor FROM motores WHERE statuss = 'Ativo' AND fkSensor IS NOT NULL ORDER BY fkSensor`
                );

                const linhas = [];
                for (let i = 0; i < sensores.length; i++) {
                    const idSensor = sensores[i].fkSensor;
                    let temperatura;
                    if (idSensor == SENSOR_DO_ARDUINO) {
                        temperatura = lm35; // leitura que chegou (Arduino real ou simulador)
                    } else {
                        const variacao = Math.random() * 4 - 2; // entre -2 e +2 °C
                        temperatura = Number((temperaturaBase(idSensor) + variacao).toFixed(2));
                    }
                    linhas.push([idSensor, temperatura, classificarTemperatura(temperatura)]);
                }

                // query (e não execute) aceita o vetor de linhas inteiro: um INSERT só para todos os motores
                await poolBancoDados.query(
                    'INSERT INTO metricas (fkSensor, temperatura, situacao) VALUES ?',
                    [linhas]
                );
                console.log(`Sensor ${SENSOR_DO_ARDUINO}: ${lm35} ºC | ${linhas.length} leituras gravadas`);
            }
        } catch (erro) {
            // sem isso, um erro de banco derruba o Node inteiro
            console.error('Erro ao tratar linha:', erro.message);
        }
    };

    // modo simulado: gera uma linha por segundo, no mesmo formato que o Arduino envia
    if (HABILITAR_SENSORES_SIMULADOS) {
        console.log('*** MODO SIMULADO: os dados são falsos, o Arduino NÃO está sendo lido ***');
        setInterval(() => {
            const tcrt5000 = Math.round(Math.random());
            const lm35 = (55 + Math.random() * 4).toFixed(2);
            tratarLinha(`${tcrt5000};${lm35}`);
        }, 1000);
        return;
    }

    // lista as portas seriais disponíveis e procura pelo Arduino
    const portas = await serialport.SerialPort.list();
    const portaArduino = portas.find((p) => p.vendorId == 2341 && p.productId == 43);
    if (!portaArduino) {
        throw new Error('O arduino não foi encontrado em nenhuma porta serial');
    }

    const arduino = new serialport.SerialPort({
        path: portaArduino.path,
        baudRate: SERIAL_BAUD_RATE
    });

    arduino.on('open', () => {
        console.log(`A leitura do arduino foi iniciada na porta ${portaArduino.path} utilizando Baud Rate de ${SERIAL_BAUD_RATE}`);
    });

    arduino.pipe(new serialport.ReadlineParser({ delimiter: '\r\n' })).on('data', tratarLinha);

    arduino.on('error', (mensagem) => {
        console.error(`Erro no arduino (Mensagem: ${mensagem})`);
    });
};

// função para criar e configurar o servidor web
const servidor = (valoresLm35, ValoresLm35Espelhados) => {
    const app = express();

    app.use((request, response, next) => {
        response.header('Access-Control-Allow-Origin', '*');
        response.header('Access-Control-Allow-Headers', 'Origin, Content-Type, Accept');
        next();
    });

    app.listen(SERVIDOR_PORTA, () => {
        console.log(`API executada com sucesso na porta ${SERVIDOR_PORTA}`);
    });

    // leituras em tempo real (vem da memória, alimenta o gráfico)
    app.get('/sensores/lm35', (_, response) => {
        return response.json(valoresLm35);
    });

    app.get('/sensores/lm35Espelhados', (_, response) => {
        return response.json(ValoresLm35Espelhados);
    });

    // KPIs de um motor (vêm do banco, alimentam os cards)
    app.get('/kpis/:motor', async (request, response) => {
        const motor = parseInt(request.params.motor);
        try {
            const [linhas] = await poolBancoDados.execute(
                `SELECT
                    MAX(temperatura)                         AS maxima,
                    AVG(temperatura)                         AS media,
                    COALESCE(SUM(temperatura > ?), 0)        AS alertas,
                    COALESCE(ROUND(100 * SUM(temperatura >= ?) / COUNT(*)), 0) AS risco,
                    COUNT(*)                                 AS total
                 FROM metricas
                 WHERE fkSensor = ?`,
                [LIMITE_EMERGENCIA, LIMITE_AVISO, motor]
            );

            const k = linhas[0];
            return response.json({
                maxima: k.maxima === null ? null : Number(k.maxima),
                media: k.media === null ? null : Number(k.media),
                alertas: Number(k.alertas),
                risco: Number(k.risco),
                total: Number(k.total)
            });
        } catch (erro) {
            console.error('Erro ao buscar KPIs:', erro.message);
            return response.status(500).json({ erro: 'falha ao consultar o banco' });
        }
    });
};

(async () => {
    const valoresLm35 = [];
    const valoresLm35Espelhados = [];
    await serial(valoresLm35, valoresLm35Espelhados);
    servidor(valoresLm35, valoresLm35Espelhados);
})();