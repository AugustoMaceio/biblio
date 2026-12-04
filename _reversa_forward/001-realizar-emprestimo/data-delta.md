# Data Delta: UC01 Realizar Empréstimo

> Identificador: `001-realizar-emprestimo`
> Data: `2026-12-03`
> Base: nenhum schema anterior (greenfield). O modelo de referência é a VCP de `ESP#4.1.1`.
> Banco: SQLite (D-03). Datas em texto ISO (`YYYY-MM-DD`) e data e hora em ISO 8601.

## 1. Diferenças em relação à VCP

| Item da VCP | Neste schema | Motivo |
|-------------|--------------|--------|
| `Emprestimo.dataPrevistaDevolucao` e `dataDevolucao` | `item_emprestimo.data_prevista` e `data_devolucao` | Devolução e renovação por exemplar (D-05) 🟡 |
| `Reserva → Exemplar` | `reserva.obra_id` obrigatório e `reserva.exemplar_id` opcional | Reserva "para a obra" (D-04) 🟡 |
| (não existe) | Tabela `obra` | D-04 🟡 |
| (não existe) | Tabela `multa` | RN03 já no UC01; populada pelo UC02 🟢 |
| (não existe) | Tabela `parametro` | D-06 🟡 |
| (não existe) | Tabela `operador` | Login do bibliotecário (D-13) 🟡 |

## 2. Migração `backend/src/db/migrations/001_schema_inicial.sql`

```sql
CREATE TABLE usuario (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  matricula TEXT NOT NULL UNIQUE,            -- matrícula ou SIAPE
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('ALUNO','TECNICO','PROFESSOR')),
  atualizado_em TEXT NOT NULL
);

CREATE TABLE obra (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  autor TEXT,
  isbn TEXT
);

CREATE TABLE exemplar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tombo TEXT NOT NULL UNIQUE,
  obra_id INTEGER NOT NULL REFERENCES obra(id),
  situacao TEXT NOT NULL DEFAULT 'DISPONIVEL'
    CHECK (situacao IN ('DISPONIVEL','EMPRESTADO','RESERVADO')),
  consulta_local INTEGER NOT NULL DEFAULT 0   -- RN05
);

CREATE TABLE emprestimo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuario(id),
  data_emprestimo TEXT NOT NULL,
  registrado_por TEXT NOT NULL,
  registrado_em TEXT NOT NULL
);

CREATE TABLE item_emprestimo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  emprestimo_id INTEGER NOT NULL REFERENCES emprestimo(id),
  exemplar_id INTEGER NOT NULL REFERENCES exemplar(id),
  data_prevista TEXT NOT NULL,                -- RN02
  data_devolucao TEXT                         -- UC02
);
CREATE UNIQUE INDEX ux_item_ativo ON item_emprestimo(exemplar_id) WHERE data_devolucao IS NULL;

CREATE TABLE reserva (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuario(id),
  obra_id INTEGER NOT NULL REFERENCES obra(id),
  exemplar_id INTEGER REFERENCES exemplar(id),
  data_reserva TEXT NOT NULL,
  disponivel_ate TEXT,                        -- RN07
  situacao TEXT NOT NULL
    CHECK (situacao IN ('AGUARDANDO','DISPONIVEL','ATENDIDA','EXPIRADA','CANCELADA'))
);

CREATE TABLE multa (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuario(id),
  item_emprestimo_id INTEGER NOT NULL UNIQUE REFERENCES item_emprestimo(id),
  dias_atraso INTEGER NOT NULL CHECK (dias_atraso > 0),
  valor REAL NOT NULL,
  situacao TEXT NOT NULL CHECK (situacao IN ('PENDENTE','PAGA')),
  gerada_em TEXT NOT NULL
);

CREATE TABLE parametro (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
INSERT INTO parametro VALUES
 ('limite.ALUNO','3'),('limite.TECNICO','4'),('limite.PROFESSOR','5'),
 ('prazo.ALUNO','7'),('prazo.TECNICO','10'),('prazo.PROFESSOR','14'),
 ('multa.valorDia','1.00'),('renovacao.maximo','2'),('reserva.horasDisponivel','48');

CREATE TABLE operador (
  login TEXT PRIMARY KEY,
  senha_hash TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('BIBLIOTECARIO','ADMINISTRADOR'))
);

CREATE TABLE schema_migracao (versao TEXT PRIMARY KEY, aplicada_em TEXT NOT NULL);
```

## 3. Dados de desenvolvimento (`backend/src/db/seed-dev.sql`)

Aplicado por `npm run seed`: 5 obras, 10 exemplares (`T-0001` a `T-0010`, sendo `T-0010` de consulta local) e o operador `balcao` com a senha `balcao` (hash gerado pelo próprio script de seed). Os usuários surgem na primeira identificação via SIGAA falso.

## 4. Consultas necessárias

| Consulta | Uso |
|----------|-----|
| Itens ativos do usuário (`data_devolucao IS NULL`) | RN01 |
| Itens ativos do usuário com `data_prevista < hoje` | RN03 (atraso) |
| Multas `PENDENTE` do usuário | RN03 (multa) |
| Reserva `DISPONIVEL` com `exemplar_id = ?` | FA01 |
