# Actions: Testes e2e com Playwright + Jest

> Identificador: `004-testes-e2e-playwright`
> Data: `2026-12-03`
> Roadmap: `_reversa_forward/004-testes-e2e-playwright/roadmap.md`
> Registro retroativo: todas as ações já estavam implementadas quando a feature foi registrada.

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 8 |
| Paralelizáveis (`[//]`) | 2 |
| Maior cadeia de dependência | 4 (T001 → T003 → T005 → T007) |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Instalar `jest`, `playwright` e `pg` como devDependencies e baixar o Chromium | - | - | `frontend/package.json` | 🟢 | `[X]` |
| T002 | Config compartilhada: URLs, porta, banco `sibi_e2e`, `headless: false` e `slowMo` | T001 | - | `frontend/e2e/config.js` | 🟢 | `[X]` |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T003 | `globalSetup`: recriar o banco, seed, `vite build`, subir o backend em 3100 e esperar `/api/saude` | T002 | - | `frontend/e2e/setup.js` | 🟢 | `[X]` |
| T004 | `globalTeardown`: encerrar o backend | T003 | `[//]` | `frontend/e2e/teardown.js` | 🟢 | `[X]` |
| T005 | Config do Jest (ESM, roots `e2e/`, 1 worker, timeout 60 s) e script `test:e2e` | T003 | `[//]` | `frontend/jest.e2e.config.js`, `frontend/package.json` | 🟢 | `[X]` |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T006 | 8 cenários: login inválido, login/logout, fluxo principal, FE04, RN05, FE01, FA02, RN01 | T005 | - | `frontend/e2e/emprestimo.e2e.test.js` | 🟢 | `[X]` |
| T007 | Verificação: `npm run test:e2e` duas vezes seguidas | T006 | - | - | 🟢 | `[X]` |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T008 | Seção "Testes e2e (Playwright + Jest)" no README | T007 | - | `README.md` | 🟢 | `[X]` |

## Fase 6, Modo remoto (Render + Supabase)

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T009 | Modo remoto: `E2E_BASE_URL`, `E2E_LOGIN`/`E2E_SENHA`, espera de até 2 min pelo `/api/saude` | T003 | - | `frontend/e2e/config.js`, `frontend/e2e/setup.js`, `frontend/e2e/render.env` | 🟢 | `[X]` |
| T010 | Marcar como `soLocal` os cenários que gravam no banco; novos cenários do serviço único (saúde, link direto, cookie `Secure`), identificação e FE03 | T009 | - | `frontend/e2e/emprestimo.e2e.test.js` | 🟢 | `[X]` |
| T011 | Script `test:e2e:render` e seção do README | T010 | - | `frontend/package.json`, `README.md` | 🟢 | `[X]` |
| T012 | Verificação: modo local 13/13; modo remoto contra o Docker em `:8080` 10 passando e 3 pulados; `/api/saude` do Render respondendo | T011 | - | - | 🟢 | `[X]` |

## Notas de execução

- Todas as ações foram implementadas antes do registro, em 2026-12-03, e registradas retroativamente.
- T007: 8/8 passando nas duas execuções, cerca de 20 s cada, com o Chromium visível.
- 2026-12-04: o `config.js` tinha a URL do Render fixa em `BASE_URL`, o que faria o modo local gravar empréstimos no Supabase. Ela passou para `e2e/render.env` (`E2E_BASE_URL`).
- T012: a imagem do backend no Docker era anterior à feature 003 (sem `/api/saude`) e foi reconstruída com `docker compose up -d --build backend`, mantendo o volume do banco.
- T012: o agente não fez login no Render, porque é um host de produção. Só conferiu `GET /api/saude` (200). A suíte remota completa fica para o usuário rodar com `npm run test:e2e:render`.
- 2026-12-04: a pedido do usuário, `npm run test:e2e:render` contra `https://biblio-cwdt.onrender.com`: 10 passando, 3 pulados, em 43 s.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Versão inicial (registro retroativo) gerada por `/reversa-to-do` | reversa |
| 2026-12-04 | T009 a T012: modo remoto para o Render + Supabase | reversa |
