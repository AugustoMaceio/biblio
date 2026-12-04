# Roadmap: Testes e2e com Playwright + Jest

> Identificador: `004-testes-e2e-playwright`
> Data: `2026-12-03`
> Requirements: `_reversa_forward/004-testes-e2e-playwright/requirements.md`
> Registro retroativo: as decisões abaixo descrevem o código entregue.

> ⚠️ O `requirements.md` tem 2 marcadores `[DÚVIDA]` que não passaram pelo `/reversa-clarify`. Eles viraram premissas (seção 4).

## 1. Resumo da abordagem

O Jest roda em modo ESM (`--experimental-vm-modules`) com a config `frontend/jest.e2e.config.js`. Os testes usam a biblioteca `playwright` diretamente, sem preset, abrindo um navegador por arquivo e um contexto novo por teste, para isolar os cookies. O `globalSetup` recria o banco `sibi_e2e` (driver `pg`), roda `backend/src/db/seed.js`, faz `vite build` e sobe `backend/src/server.js` com `FRONTEND_DIST` e `PORT=3100`, esperando `/api/saude`. O `globalTeardown` encerra esse backend.

## 2. Princípios aplicados

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Dependências só "descem" (`ESP#5.1`) | Os testes só usam a tela; não importam código do backend | respeita |
| Simplicidade | Playwright puro com Jest, sem preset nem servidor extra além do backend | respeita |
| Ambiente local inalterado | Banco e porta próprios | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Jest como runner + biblioteca `playwright` | Pedido do usuário (Playwright e Jest) | `@playwright/test` (outro runner); `jest-playwright-preset` (sem manutenção ativa) | 🟢 |
| D-02 | `headless: false` por padrão, `slowMo` 150 ms | Pedido do usuário; a execução fica acompanhável em aula | Headless por padrão | 🟢 |
| D-03 | Banco `sibi_e2e` recriado com `DROP DATABASE ... WITH (FORCE)` | Execução repetível, sem sobra de empréstimos | Limpar tabelas; reusar o banco do Docker | 🟢 |
| D-04 | Backend próprio servindo o build (`FRONTEND_DIST`, porta 3100) | Reusa o modo de serviço único da feature 003; mesma origem para o cookie | Vite dev + backend separados; containers do compose | 🟢 |
| D-05 | `pg` como devDependency do frontend | O setup precisa recriar o banco | Chamar `psql` via `docker compose exec` | 🟢 |
| D-06 | `maxWorkers: 1` e testes em ordem dentro do arquivo | Um navegador por vez sobre o mesmo banco | Paralelismo com um banco por worker | 🟢 |

## 4. Premissas

| Premissa | Origem (`requirements.md` seção) | Risco se errada |
|----------|----------------------------------|-----------------|
| P-01: a dependência do teste RN01 em relação ao fluxo principal é aceitável | §10, 1ª dúvida | Baixo: o teste RN01 falha se rodado sozinho |
| P-02: não há CI por enquanto; quando houver, ele define `E2E_HEADLESS=1` | §10, 2ª dúvida | Baixo: o CI falharia sem display |

## 5. Delta arquitetural

| Componente | Origem | Tipo de mudança | Resumo |
|------------|--------|-----------------|--------|
| `frontend/e2e/` | — | componente-novo | `config.js`, `setup.js`, `teardown.js`, `emprestimo.e2e.test.js` |
| `frontend/jest.e2e.config.js` | — | componente-novo | Config do Jest para os e2e |
| `frontend/package.json` | feature 001 | regra-alterada | Script `test:e2e`; devDependencies `jest`, `playwright`, `pg` |
| `README.md` | feature 003 | regra-alterada | Seção "Testes e2e (Playwright + Jest)" |

## 6. Delta no modelo de dados

n/a: o schema não muda. O banco `sibi_e2e` usa as mesmas migrações.

## 7. Delta de contratos externos

n/a: os testes consomem a tela e os contratos HTTP existentes.

## 8. Plano de migração

n/a.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Postgres do compose parado | baixo | médio | O setup falha com a mensagem "Suba o banco com docker compose up -d db" |
| Mudança de texto ou rótulo na tela quebra os seletores | baixo | médio | Seletores por papel e rótulo acessível, não por classe CSS |
| Porta 3100 ocupada | baixo | baixo | `E2E_PORT` |

## 10. Critério de pronto

- [X] Todas as ações do `actions.md` marcadas `[X]`
- [X] 8 testes e2e passando em duas execuções seguidas
- [X] README atualizado

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Registro retroativo gerado por `/reversa-plan` | reversa |
