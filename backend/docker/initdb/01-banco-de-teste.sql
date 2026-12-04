-- Executado só na primeira criação do volume do Postgres (docker-entrypoint-initdb.d).
-- Cria o banco usado por "npm test" (TEST_DATABASE_URL).
CREATE DATABASE sibi_test OWNER sibi;
