# Interface: comprovante de empréstimo por e-mail

> Feature: `001-realizar-emprestimo`. Direção: SIBI → SMTP. Confidência: 🟡.

## Porta no SIBI (`backend/src/integration/notificacaoGateway.js`)

```js
export async function enviarComprovante(emprestimo) { ... } // { id, usuario, dataEmprestimo, itens: [{ tombo, titulo, dataPrevista }] }
```

As features 002 e 003 acrescentam funções a este mesmo módulo (comprovante de devolução, aviso de reserva disponível).

## Implementação

- `nodemailer` com `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `EMAIL_FROM` do `.env`.
- `EMAIL_FAKE=1`: só faz `console.log` do e-mail.
- Chamado pelo serviço depois do commit da transação (D-12).

## Conteúdo

- **Assunto:** `SIBI-IFAL: comprovante de empréstimo nº {id}`
- **Corpo (texto):** nome do usuário, data do empréstimo, lista de tombo, título e data prevista, e o aviso da multa por dia de atraso (RN04).

## Erros

Falha de SMTP: `console.error` com o id do empréstimo; o empréstimo continua válido (P-02).
