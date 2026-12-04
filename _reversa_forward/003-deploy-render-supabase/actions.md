# Actions: Deploy no Render + Supabase

> Identificador: `003-deploy-render-supabase`
> Data: `2026-12-03`
> Roadmap: `_reversa_forward/003-deploy-render-supabase/roadmap.md`
> Registro retroativo: T001 a T007 já estavam implementadas no código quando a feature foi registrada.

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 9 |
| Paralelizáveis (`[//]`) | 5 |
| Maior cadeia de dependência | 3 (T001 → T008 → T009) |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | `DATABASE_SSL` (TLS) e `DATABASE_POOL_MAX` em `abrirBanco` | - | `[//]` | `backend/src/db/conexao.js` | 🟡 | `[X]` |
| T002 | Documentar `DATABASE_SSL`, `FRONTEND_DIST` e `COOKIE_SECURE` no `.env.example` | - | `[//]` | `backend/.env.example` | 🟢 | `[X]` |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T003 | `FRONTEND_DIST`: `express.static` + fallback de rotas fora de `/api/` para `index.html` | - | - | `backend/src/app.js` | 🟢 | `[X]` |
| T004 | `COOKIE_SECURE`: `cookie.secure` + `trust proxy 1` | T003 | - | `backend/src/app.js` | 🟢 | `[X]` |
| T005 | `GET /api/saude` público | T003 | - | `backend/src/app.js` | 🟢 | `[X]` |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T006 | Roteiro de aula `docs/deploy-render-supabase.md` | - | `[//]` | `docs/deploy-render-supabase.md` | 🟢 | `[X]` |
| T007 | Seção "Publicar na internet" no README | T006 | `[//]` | `README.md` | 🟢 | `[X]` |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T008 | Testes do modo produção: `/api/saude`, SPA com fallback, `/api/*` não devolve HTML, cookie `Secure` atrás do proxy | T003, T004, T005 | `[//]` | `backend/test/producao.test.js` | 🟢 | `[X]` |
| T009 | Verificação: `npm test` completo (Postgres) e build do frontend | T008 | - | - | 🟢 | `[X]` |

## Notas de execução

- T001 a T007 já estavam implementadas fora do pipeline e foram registradas retroativamente em 2026-12-03.
- A conexão TLS real com o Supabase e o deploy no Render não podem ser verificados pelo agente: dependem das contas do usuário.
- 2026-12-03: T008 com 5 testes novos em `backend/test/producao.test.js`. T009: `npm test` com 28/28 passando no Postgres do compose; build do frontend ok.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Versão inicial (registro retroativo) gerada por `/reversa-to-do` | reversa |
| 2026-12-03 | T008 e T009 concluídas por `/reversa-coding` | reversa |
