-- Aplicar uma vez em um banco existente que ainda não tenha codigo_acesso.
USE maqtemp;

ALTER TABLE empresas
    ADD COLUMN codigo_acesso CHAR(8) UNIQUE;

UPDATE empresas
SET codigo_acesso = CASE cnpj
    WHEN '12345678000199' THEN 'BU86H4XA'
    WHEN '98765432000155' THEN 'CSTH9YM3'
END
WHERE cnpj IN ('12345678000199', '98765432000155');

SELECT nome, cnpj, codigo_acesso
FROM empresas
WHERE cnpj IN ('12345678000199', '98765432000155');
