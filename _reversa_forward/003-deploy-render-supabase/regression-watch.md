# Regression Watch: Deploy no Render + Supabase

> Identificador: `003-deploy-render-supabase`
> Greenfield: o watch principal fica vazio até uma extração `/reversa` confirmar estas regras como 🟢.

## Watch principal

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|----|-------------------------|-----------------------------|---------------------|-------------------|

## Observações (sem peso de regressão)

| ID | Origem | Regra implementada | Onde | Verificação |
|----|--------|--------------------|------|-------------|
| W001 | RF-01 | Com `FRONTEND_DIST`, `/` e as rotas do frontend devolvem `index.html`; `/api/*` nunca devolve a tela | `backend/src/app.js` | `producao.test.js` |
| W002 | RF-04 | Com `COOKIE_SECURE=1`, o cookie só sai com `Secure` atrás de proxy HTTPS | `backend/src/app.js` | `producao.test.js` |
| W003 | RF-05 | `GET /api/saude` público responde `{ok: true}` | `backend/src/app.js` | `producao.test.js` |
| W004 | RF-07 | Sem as variáveis de produção, o comportamento local e o do Docker não mudam | `app.js`, `conexao.js` | `npm test` completo |
| W005 | RF-02, P-02 🟡 | `DATABASE_SSL=1` liga TLS sem validar o certificado | `backend/src/db/conexao.js` | Não verificado automaticamente (depende do Supabase) |

## Histórico de re-extrações

## Arquivadas
