# Adendo: Postgres + Docker

> Identificador: `002-postgres-docker`
> Data: `2026-12-03`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-03.

## Resumo da entrega

Troca do banco de SQLite por **PostgreSQL 17**, com driver `pg`, pool de conexões e transações `BEGIN/COMMIT`, e empacotamento do sistema em **Docker Compose** com três serviços: `db` (imagem oficial `postgres:17-alpine`, com volume `pgdata`), `backend` (`node:22-alpine`) e `frontend` (build Vite servido por `nginx:alpine`, com proxy de `/api`). A mudança é só de infraestrutura e não altera nenhuma regra de negócio: os 23 testes passam contra o Postgres, o fluxo do UC01 foi verificado em `http://localhost:8080` e os dados persistem entre reinícios. A especificação v1.1 foi publicada em `docs/`. **14 de 14 ações concluídas.**

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | Stack | componente-novo | Ler "SQLite" como **PostgreSQL 17**; o sistema completo sobe com `docker compose up --build` |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Componentes | componente-novo | "Tabelas SQLite" passa a ser "tabelas PostgreSQL"; repositórios assíncronos criados por `repositories/index.js#criarRepos`; transação em `db/transacao.js` via `container.emTransacao` |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Regras | componente-novo | Regras inalteradas; a proteção contra empréstimo duplo agora conta com o bloqueio de linha do Postgres em acesso concorrente real |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Contratos | componente-novo | Contrato HTTP inalterado (datas `YYYY-MM-DD`, ids numéricos); portas novas: frontend 8080, API 3000, Postgres 5432 |
| `_reversa_sdd/addenda/001-realizar-emprestimo.md` | Resumo da entrega | componente-novo | A persistência descrita como SQLite naquela entrega foi substituída por esta; o schema vigente é `backend/src/db/migrations/001_schema_inicial.sql` no dialeto Postgres |
| `_reversa_sdd/fontes/Especificacao_Projeto_SIBI_IFAL.md` | 5.4, 5.5 | componente-novo | A v1.0 sugeria PostgreSQL (agora adotado). A versão vigente da especificação é `docs/Especificacao_Projeto_SIBI_IFAL.md` (v1.1: seções 5.6 e 5.7, ADR-04 e ADR-05) |

## Regras sob vigilância

W001, W002, W003, W004, W005 (seção Observações, sem peso de regressão), em `_reversa_forward/002-postgres-docker/regression-watch.md`.

## Fontes

- `_reversa_forward/002-postgres-docker/legacy-impact.md`
- `_reversa_forward/002-postgres-docker/regression-watch.md`
- `_reversa_forward/002-postgres-docker/requirements.md`
- `_reversa_forward/002-postgres-docker/progress.jsonl`
