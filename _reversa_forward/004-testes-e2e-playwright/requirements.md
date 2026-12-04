# Requirements: Testes e2e com Playwright + Jest

> Identificador: `004-testes-e2e-playwright`
> Data: `2026-12-03`
> Pasta da extração reversa: `_reversa_sdd/` (âncora greenfield: `prd.md` + `sdd/uc01-realizar-emprestimo.md`; adendos 001, 002 e 003 vigentes)
> Origem: **registro retroativo**. O código foi escrito fora do pipeline em 2026-12-03, a pedido do usuário ("adicione ao frontend teste e2e com playwright e jest e headless false"). Este documento descreve o que foi entregue.
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Cobrir o UC01 com testes de ponta a ponta pela tela React. O Playwright controla o Chromium com a janela visível (`headless: false`), e o Jest é o runner. Cada execução prepara um ambiente próprio: recria o banco `sibi_e2e`, faz o build do React e sobe um backend em outra porta que serve a tela e a API (modo de serviço único da feature 003). O Docker de desenvolvimento não é tocado. Nenhuma regra de negócio muda.

## 2. Contexto

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Fluxo principal, FA02, FE01, FE04, RN01 e RN05 cobertos pelos cenários | 🟢 |
| `_reversa_sdd/addenda/003-deploy-render-supabase.md` | `FRONTEND_DIST` e `/api/saude` permitem subir tela + API num processo e esperar o health check | 🟢 |
| `backend/src/db/seed.js`, `seed-dev.sql` | Acervo T-0001 a T-0010 (T-0010 de consulta local) e operador `balcao` | 🟢 |
| `backend/src/integration/sigaaFake.js` | Matrículas A001, T001, P001 e X001 (inativa) | 🟢 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Desenvolvedor | Conferir que a tela continua funcionando depois de uma mudança | Roda `npm run test:e2e` e acompanha o navegador |
| Professor | Mostrar em aula o teste automatizado de interface | Executa os testes com a janela visível e a pausa entre as ações |

## 4. Regras de negócio novas ou alteradas

Nenhuma. Os testes verificam regras já existentes do UC01.

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Testes e2e no frontend com Jest como runner e Playwright (Chromium) | Must | `npm run test:e2e` na pasta `frontend/` | 🟢 |
| RF-02 | Navegador visível por padrão (`headless: false`), com pausa configurável entre ações | Must | A janela do Chromium aparece; `E2E_SLOWMO` ajusta a pausa | 🟢 |
| RF-03 | Ambiente isolado: banco `sibi_e2e` recriado, build do React e backend próprio em `localhost:3100` | Must | Os dados do Docker (3000/8080) não mudam; duas execuções seguidas passam | 🟢 |
| RF-04 | Cenários: login inválido, login/logout, fluxo principal com comprovante, FE04, RN05, FE01, FA02 e RN01 | Must | 8 testes passando | 🟢 |
| RF-05 | `E2E_HEADLESS=1` esconde o navegador (CI) e `E2E_PORT` troca a porta | Should | Variáveis lidas em `e2e/config.js` | 🟢 |
| RF-06 | Instruções no README | Must | Seção "Testes e2e (Playwright + Jest)" | 🟢 |
| RF-07 | Modo remoto contra o deploy no Render + Supabase (`npm run test:e2e:render`), executando só os cenários que não gravam no banco | Must | Com `E2E_BASE_URL`, o fluxo principal, o FE04 e o RN01 ficam `skipped`; nenhum empréstimo é registrado | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Isolamento | Banco e porta próprios; nada de `sibi` ou `sibi_test` é alterado | `e2e/setup.js` | 🟢 |
| Tempo | Execução completa em cerca de 20 s com `slowMo` de 150 ms | Duas execuções medidas | 🟢 |
| Dependência | Precisa do Postgres do compose em `localhost:5432` e do Chromium do Playwright instalado | README | 🟢 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Fluxo principal pela tela
  Dado o operador "balcao" autenticado
  Quando identifico a matrícula "A001" e adiciono "T-0001" e "T-0003"
  E confirmo o empréstimo
  Então vejo "Empréstimo nº N registrado" com o e-mail da aluna e os dois tombos

Cenário: Execução repetível
  Dado que os testes e2e já rodaram uma vez
  Quando rodo "npm run test:e2e" de novo
  Então o banco sibi_e2e é recriado e os 8 testes passam
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 a RF-04, RF-06 | Must | Pedido explícito do usuário |
| RF-05 | Should | Conveniência para CI e para mudar a porta |

## 9. Esclarecimentos

> Nenhuma sessão de dúvidas registrada. As dúvidas abaixo estão em `questions.md`.

## 10. Lacunas

- 🔴 [DÚVIDA] O teste do RN01 depende dos 2 empréstimos da A001 criados pelo fluxo principal no mesmo arquivo. Isso é aceitável, ou cada teste deve preparar os próprios dados?
- 🔴 [DÚVIDA] Com `headless: false` por padrão, um pipeline de CI precisa definir `E2E_HEADLESS=1`. Há CI planejado para o projeto?

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Registro retroativo da feature (código já entregue) | reversa |
| 2026-12-04 | RF-07: modo remoto (Render + Supabase) | reversa |
