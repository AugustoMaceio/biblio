-- SIBI-IFAL, schema inicial em PostgreSQL
-- (features 001-realizar-emprestimo e 002-postgres-docker, data-delta.md)

CREATE TABLE usuario (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  matricula TEXT NOT NULL UNIQUE,              -- matrícula ou SIAPE
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('ALUNO','TECNICO','PROFESSOR')),
  atualizado_em TIMESTAMPTZ NOT NULL           -- última sincronização com o SIGAA
);

CREATE TABLE obra (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titulo TEXT NOT NULL,
  autor TEXT,
  isbn TEXT
);

CREATE TABLE exemplar (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tombo TEXT NOT NULL UNIQUE,
  obra_id BIGINT NOT NULL REFERENCES obra(id),
  situacao TEXT NOT NULL DEFAULT 'DISPONIVEL'
    CHECK (situacao IN ('DISPONIVEL','EMPRESTADO','RESERVADO')),
  consulta_local BOOLEAN NOT NULL DEFAULT FALSE  -- RN05
);

CREATE TABLE emprestimo (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id BIGINT NOT NULL REFERENCES usuario(id),
  data_emprestimo DATE NOT NULL,
  registrado_por TEXT NOT NULL,
  registrado_em TIMESTAMPTZ NOT NULL
);

CREATE TABLE item_emprestimo (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  emprestimo_id BIGINT NOT NULL REFERENCES emprestimo(id),
  exemplar_id BIGINT NOT NULL REFERENCES exemplar(id),
  data_prevista DATE NOT NULL,                  -- RN02
  data_devolucao DATE                           -- preenchida pelo UC02
);
-- Um exemplar só pode estar em um empréstimo ativo.
CREATE UNIQUE INDEX ux_item_ativo ON item_emprestimo(exemplar_id) WHERE data_devolucao IS NULL;

CREATE TABLE reserva (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id BIGINT NOT NULL REFERENCES usuario(id),
  obra_id BIGINT NOT NULL REFERENCES obra(id),
  exemplar_id BIGINT REFERENCES exemplar(id),   -- separado na devolução
  data_reserva TIMESTAMPTZ NOT NULL,
  disponivel_ate TIMESTAMPTZ,                   -- RN07
  situacao TEXT NOT NULL
    CHECK (situacao IN ('AGUARDANDO','DISPONIVEL','ATENDIDA','EXPIRADA','CANCELADA'))
);

CREATE TABLE multa (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id BIGINT NOT NULL REFERENCES usuario(id),
  item_emprestimo_id BIGINT NOT NULL UNIQUE REFERENCES item_emprestimo(id),
  dias_atraso INTEGER NOT NULL CHECK (dias_atraso > 0),
  valor NUMERIC(10,2) NOT NULL,
  situacao TEXT NOT NULL CHECK (situacao IN ('PENDENTE','PAGA')),
  gerada_em TIMESTAMPTZ NOT NULL
);

CREATE TABLE parametro (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
INSERT INTO parametro (chave, valor) VALUES
  ('limite.ALUNO', '3'), ('limite.TECNICO', '4'), ('limite.PROFESSOR', '5'),
  ('prazo.ALUNO', '7'), ('prazo.TECNICO', '10'), ('prazo.PROFESSOR', '14'),
  ('multa.valorDia', '1.00'), ('renovacao.maximo', '2'), ('reserva.horasDisponivel', '48');

CREATE TABLE operador (
  login TEXT PRIMARY KEY,
  senha_hash TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('BIBLIOTECARIO','ADMINISTRADOR'))
);
