# Roadmap: Postgres + Docker

> Identificador: `002-postgres-docker`
> Data: `2026-12-03`
> Requirements: `_reversa_forward/002-postgres-docker/requirements.md`

## 1. Resumo da abordagem

O driver `better-sqlite3` (síncrono) dá lugar ao `pg` (assíncrono, com pool de conexões). Repositórios e serviços passam a usar `async/await`. As transações deixam de ser `db.transaction()` e passam a ser `BEGIN/COMMIT` num cliente exclusivo, entregue ao serviço por `emTransacao(fn)`. A migração `001` é reescrita no dialeto Postgres (o projeto ainda não tem dados em produção). Três contêineres sobem pelo `docker-compose.yml`: `db` (Postgres oficial, com volume e healthcheck), `backend` (Node) e `frontend` (build do Vite servido por nginx, com proxy de `/api`). Os testes de serviço e de API passam a rodar num Postgres real, cada ambiente de teste num schema próprio e descartável.

## 2. Princípios aplicados

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Dependências só "descem" (`ESP#5.1`) | Só `db/` e `repositories/` conhecem o `pg` | respeita |
| Simplicidade (pedido do usuário) | SQL puro, sem ORM; um único compose | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Driver `pg` com `Pool`; `DATABASE_URL` no ambiente | Padrão de mercado, puro JS (sem compilação nativa) | `postgres.js`, Knex, Prisma | 🟢 |
| D-02 | Parsers de tipo: `date` como texto `YYYY-MM-DD`, `numeric` como número; contagens com `::int` | Mantém o contrato JSON da API idêntico ao da feature 001 | Converter em cada repositório | 🟢 |
| D-03 | Repositórios criados por `criarRepos(q)`, em que `q` é o pool ou o cliente da transação; `container.emTransacao(fn)` abre `BEGIN`, entrega repositórios ligados ao cliente e faz `COMMIT` ou `ROLLBACK` | Transação explícita sem mudar a camada de serviço de lugar | Passar o cliente em cada chamada | 🟢 |
| D-04 | Migração `001_schema_inicial.sql` reescrita para Postgres (identity, `DATE`, `TIMESTAMPTZ`, `BOOLEAN`, `NUMERIC(10,2)`, índice único parcial) | Não há banco SQLite em uso a preservar | Criar uma `002` de conversão | 🟢 |
| D-05 | Imagem `postgres:17-alpine`; volume `pgdata`; script de init cria também o banco `sibi_test` | Testes locais no mesmo contêiner | Testcontainers, pg-mem | 🟡 |
| D-06 | `backend/Dockerfile` (`node:22-alpine`, `npm ci --omit=dev`) e `frontend/Dockerfile` multi-stage (build Vite → `nginx:alpine` com proxy `/api` → `backend:3000`) | Imagens pequenas; o frontend roda na mesma origem da API, então o cookie de sessão funciona | Servir o frontend pelo Express | 🟢 |
| D-07 | Testes: cada `montarAmbiente()` cria um schema `t_<aleatório>` no `TEST_DATABASE_URL`, migra e o descarta no fim | Isolamento entre testes sem recriar o banco | Truncar tabelas | 🟢 |
| D-08 | O teste de conflito vira um teste de concorrência real: duas confirmações simultâneas do mesmo tombo, e só uma é gravada | O Postgres serializa o `UPDATE ... WHERE situacao=...`; mais fiel que o stub | Stub do repositório | 🟢 |
| D-09 | A API aplica as migrações na partida; o compose espera o `db` ficar saudável (`depends_on: condition: service_healthy`) | Subida em um comando | Contêiner de migração separado | 🟢 |

## 4. Premissas

Nenhuma.

## 5. Delta arquitetural

| Componente | Origem | Tipo de mudança | Resumo |
|------------|--------|-----------------|--------|
| `backend/src/db/*` | feature 001 | regra-alterada | `pg` Pool, migrações assíncronas, `transacao()` |
| `backend/src/repositories/*` | feature 001 | regra-alterada | SQL Postgres (`$1`), funções `async` |
| `backend/src/services/*` | feature 001 | regra-alterada | `await` nas chamadas; confirmação via `emTransacao` |
| `backend/src/container.js` | feature 001 | regra-alterada | `criarRepos` + `emTransacao` |
| `backend/test/*` | feature 001 | regra-alterada | Postgres real por schema |
| `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf` | — | componente-novo | Imagens |
| `docker-compose.yml`, `backend/docker/initdb/` | — | componente-novo | Orquestração e init do banco |

## 6. Delta no modelo de dados

Mesmas tabelas e colunas da feature 001, agora no dialeto Postgres: chaves `BIGINT GENERATED ALWAYS AS IDENTITY`, datas `DATE`, instantes `TIMESTAMPTZ`, `consulta_local BOOLEAN`, `valor NUMERIC(10,2)`. Índice único parcial `ux_item_ativo` mantido.

## 7. Delta de contratos externos

Nenhum: a API HTTP (`001/interfaces/http-emprestimo.md`) não muda. Portas novas: frontend em `8080`, API em `3000` e Postgres em `5432`.

## 8. Plano de migração

n/a: não há dados em SQLite a preservar. Quem tiver um `backend/data/sibi.db` local pode apagá-lo.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Testes exigem o Postgres de pé | médio | alto | README e mensagem de erro clara; o banco de teste já vem no compose |
| Fuso horário muda datas | médio | baixo | Datas como texto `YYYY-MM-DD`, calculadas no Node; `TZ=America/Maceio` no contêiner da API |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `npm test` passando contra o Postgres do compose
- [ ] `docker compose up --build` + seed: fluxo do UC01 ok em `http://localhost:8080`
- [ ] W001 a W009 de `001/regression-watch.md` continuam verdes

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Versão inicial gerada por `/reversa-plan` | reversa |
