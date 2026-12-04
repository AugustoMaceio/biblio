# Regression Watch: Testes e2e com Playwright + Jest

> Identificador: `004-testes-e2e-playwright`
> Greenfield: o watch principal fica vazio até uma extração `/reversa` confirmar estas regras como 🟢.

## Watch principal

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|----|-------------------------|-----------------------------|---------------------|-------------------|

## Observações (sem peso de regressão)

| ID | Origem | Regra implementada | Onde | Verificação |
|----|--------|--------------------|------|-------------|
| W001 | RF-03 | Cada execução recria `sibi_e2e` e usa a porta 3100; os bancos `sibi` e `sibi_test` não são tocados | `frontend/e2e/setup.js` | Duas execuções seguidas passando |
| W002 | RF-02 | O navegador abre visível, a menos que `E2E_HEADLESS=1` | `frontend/e2e/config.js` | Inspeção da config |
| W003 | RF-04 | Os 8 cenários do UC01 passam pela tela | `frontend/e2e/emprestimo.e2e.test.js` | `npm run test:e2e` |
| W005 | RF-07 | Com `E2E_BASE_URL`, nenhum cenário que grava no banco é executado | `frontend/e2e/emprestimo.e2e.test.js` (`soLocal`) | 3 `skipped` no modo remoto |
| W004 | P-01 🟡 | O teste RN01 depende do fluxo principal no mesmo arquivo | `frontend/e2e/emprestimo.e2e.test.js` | Reordenar ou isolar os testes quebra o RN01 |

## Histórico de re-extrações

## Arquivadas
