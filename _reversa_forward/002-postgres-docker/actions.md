# Actions: Postgres + Docker

> Identificador: `002-postgres-docker`
> Data: `2026-12-03`
> Roadmap: `_reversa_forward/002-postgres-docker/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 14 |
| Paralelizáveis (`[//]`) | 5 |
| Maior cadeia de dependência | 6 (T001 → T002 → T004 → T005 → T007 → T013) |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Trocar `better-sqlite3` por `pg` no `backend/package.json`; `.env.example` com `DATABASE_URL` e `TEST_DATABASE_URL` | - | - | `backend/package.json` | 🟢 | `[X]` |
| T002 | `db/conexao.js` (Pool + parsers de tipo), `db/transacao.js`, `db/migrar.js` assíncrono | T001 | - | `backend/src/db/conexao.js` | 🟢 | `[X]` |
| T003 | Reescrever `001_schema_inicial.sql`, `seed-dev.sql` e `seed.js` para Postgres | T002 | - | `backend/src/db/migrations/001_schema_inicial.sql` | 🟢 | `[X]` |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T004 | `test/helpers.js`: schema descartável por ambiente no `TEST_DATABASE_URL` | T003 | - | `backend/test/helpers.js` | 🟢 | `[X]` |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T005 | Repositórios assíncronos em SQL Postgres + `criarRepos(q)` | T003 | - | `backend/src/repositories/index.js` | 🟢 | `[X]` |
| T006 | Serviços com `await` e `emTransacao`; `container.js` | T005 | - | `backend/src/services/emprestimoService.js` | 🟢 | `[X]` |
| T007 | Testes de serviço e de API adaptados (async; conflito vira concorrência real) | T004, T006 | - | `backend/test/emprestimoService.test.js` | 🟢 | `[X]` |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T008 | `server.js` assíncrono (migra e depois escuta); `auth.js` com repositório assíncrono | T006 | - | `backend/src/server.js` | 🟢 | `[X]` |
| T009 | `backend/Dockerfile` + `.dockerignore` | T008 | `[//]` | `backend/Dockerfile` | 🟢 | `[X]` |
| T010 | `frontend/Dockerfile` multi-stage + `nginx.conf` + `.dockerignore` | - | `[//]` | `frontend/Dockerfile` | 🟢 | `[X]` |
| T011 | `backend/docker/initdb/01-banco-de-teste.sql` | - | `[//]` | `backend/docker/initdb/01-banco-de-teste.sql` | 🟢 | `[X]` |
| T012 | `docker-compose.yml` na raiz (`db`, `backend`, `frontend`, volume `pgdata`) | T009, T010, T011 | - | `docker-compose.yml` | 🟢 | `[X]` |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T013 | Verificar: `npm test` contra o Postgres e o fluxo do UC01 via `docker compose up` | T007, T012 | - | - | 🟢 | `[X]` |
| T014 | README e especificação atualizados (Postgres + Docker) | T012 | `[//]` | `README.md` | 🟢 | `[X]` |

## Notas de execução

- 2026-12-03: T001-T011 implementadas. Sintaxe verificada e testes de calendário passando. A verificação contra o Postgres (T013) aguarda o Docker Desktop em execução.
- T012 bloqueada pela política: `docker-compose.yml` (raiz) fora de `allowedPaths`. Rascunho pronto em `docker-compose.yml.rascunho` nesta pasta.
- T014: README atualizado; a especificação atualizada está em `_reversa_docs/` e aguarda `docs/**` em `allowedPaths`.
- 2026-12-03 (retomada): config liberou `docker-compose.yml` e `docs/**`. T012: compose publicado na raiz. T013: `npm test` com 23/23 passando contra o Postgres 17 do compose; teste de concorrência estável em 5 repetições; `docker compose up --build` + seed: fluxo do UC01 ok em http://localhost:8080; dados persistem após `down`/`up`. T014: especificação publicada em `docs/Especificacao_Projeto_SIBI_IFAL.md`.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Versão inicial gerada por `/reversa-to-do` | reversa |
| 2026-12-03 | Todas as ações concluídas por `/reversa-coding` | reversa |
