# Legacy Impact: Postgres + Docker

> Identificador: `002-postgres-docker`
> Data: `2026-12-03`
> Feature greenfield sobre o código da feature `001-realizar-emprestimo`. Âncora: `_reversa_sdd/prd.md` + `_reversa_sdd/sdd/uc01-realizar-emprestimo.md`.
> Política de edição no momento da execução: `allowLegacyEdits: true`, `allowedPaths: ["backend/**", "frontend/**", ".gitignore", "README.md", "docker-compose.yml", "docs/**"]`.

## Arquivos afetados

| Arquivo afetado | Componente | Tipo | Severidade | Justificativa |
|-----------------|------------|------|------------|---------------|
| `backend/package.json`, `backend/.env.example` | Projeto backend | delta-de-dados | MEDIUM | `better-sqlite3` → `pg`; `DATABASE_URL` e `TEST_DATABASE_URL` |
| `backend/src/db/conexao.js`, `migrar.js`, `transacao.js` (novo) | Persistência | regra-alterada | HIGH | Pool Postgres, parsers de tipo e transações `BEGIN/COMMIT` |
| `backend/src/db/migrations/001_schema_inicial.sql` | Entidades «entity» | delta-de-dados | HIGH | Schema reescrito no dialeto Postgres (mesmas tabelas e colunas) |
| `backend/src/db/seed-dev.sql`, `seed.js` | Dados de desenvolvimento | regra-alterada | LOW | Seed aplicado só com o acervo vazio |
| `backend/src/repositories/*.js` (+ `index.js` novo) | Entidades «entity» | regra-alterada | MEDIUM | SQL `$n` e funções assíncronas |
| `backend/src/services/*.js`, `container.js` | ControladorRealizarEmprestimo, Verificar Situação | regra-alterada | HIGH | `await` em toda a camada; confirmação via `emTransacao` (sem mudança de regra) |
| `backend/src/routes/auth.js`, `server.js` | EmprestimoController | regra-alterada | LOW | Repositório assíncrono; partida e encerramento assíncronos |
| `backend/test/*.js` | Testes | regra-alterada | MEDIUM | Postgres real; conflito vira teste de concorrência real |
| `backend/Dockerfile`, `backend/.dockerignore`, `backend/docker/initdb/01-banco-de-teste.sql` | Implantação | componente-novo | LOW | Imagem da API e banco de testes |
| `frontend/Dockerfile`, `frontend/nginx.conf`, `frontend/.dockerignore` | Implantação | componente-novo | LOW | Build Vite + nginx com proxy `/api` |
| `docker-compose.yml` | Implantação | componente-novo | MEDIUM | `db` (`postgres:17-alpine`), `backend` e `frontend` |
| `README.md`, `.gitignore` | Raiz | regra-alterada | LOW | Instruções Docker; remove `backend/data/` |
| `docs/Especificacao_Projeto_SIBI_IFAL.md` | Especificação | componente-novo | LOW | v1.1 com a arquitetura atual |

## Diff conceitual

- **Persistência:** SQLite em arquivo → PostgreSQL 17 via pool. A transação da confirmação usa um cliente exclusivo, e o `UPDATE` condicional passa a contar com o bloqueio de linha do Postgres em acesso concorrente real.
- **Contrato HTTP:** inalterado. Os parsers de tipo mantêm datas como `YYYY-MM-DD` e ids numéricos.
- **Implantação:** sistema completo com `docker compose up --build`.

## Preservadas

Todas as regras implementadas na feature 001 (W001 a W009) continuam valendo: 23/23 testes passando no Postgres.

## Modificadas

Nenhuma regra de negócio modificada.
