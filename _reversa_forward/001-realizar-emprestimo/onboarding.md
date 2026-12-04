# Onboarding: testar o UC01 Realizar Empréstimo

Pré-requisito: Node.js 20 ou superior.

1. `cd backend`, `npm install`, copie `.env.example` para `.env` e rode `npm run seed` (cria `data/sibi.db` com as obras, os exemplares e o operador `balcao`/`balcao`).
2. `npm run dev` (API em `http://localhost:3000`).
3. Em outro terminal: `cd frontend`, `npm install`, `npm run dev` e abra `http://localhost:5173`.
4. Entre com `balcao` / `balcao`.
5. Roteiro (cenários de `requirements.md` §7):

| Passo | Entrada | Esperado |
|-------|---------|----------|
| Caminho feliz | matrícula `A001`, tombos `T-0001` e `T-0002`, Confirmar | Comprovante com 2 itens, prazo de 7 dias; e-mail impresso no console do backend |
| FE01 | matrícula `X001` | "Usuário sem vínculo ativo" |
| FE05 | matrícula `ERRO` | Mensagem de falha do SIGAA e botão "Tentar de novo" |
| FE04 | `A001`, tombo `T-0010` | Exemplar recusado (consulta local) |
| FE03 | `A001`, quatro tombos disponíveis | O quarto é recusado (limite 3) |
| FA02 | Adicione dois tombos e remova um | A lista fica com um tombo |
| Indisponível | Repita o caminho feliz com `T-0001` | Exemplar recusado (já emprestado) |
| Prazos por categoria | `P001` e `T001` | 14 e 10 dias |

6. Testes automáticos: `cd backend && npm test`.
