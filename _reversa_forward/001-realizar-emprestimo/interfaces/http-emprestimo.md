# Interface: API HTTP do balcão de empréstimo

> Feature: `001-realizar-emprestimo`. Direção: frontend React → backend Express. JSON. Sessão por cookie (`express-session`).

## Autenticação

| Método e rota | Corpo | Resposta |
|---------------|-------|----------|
| `POST /api/login` | `{ login, senha }` | `200 { login, papel }` ou `401` |
| `POST /api/logout` | - | `204` |
| `GET /api/me` | - | `200 { login, papel }` ou `401` |

## Empréstimo (papel `BIBLIOTECARIO`)

| Método e rota | Corpo | Serviço | Resposta de sucesso |
|---------------|-------|---------|---------------------|
| `POST /api/emprestimos/usuario` | `{ matricula }` | `identificarUsuario` | `200 { matricula, nome, categoria, ativos, limite }` |
| `POST /api/emprestimos/exemplar` | `{ matricula, tombos: [...], tombo }` | `adicionarExemplar` | `200 { tombo, titulo, dataPrevista }` |
| `POST /api/emprestimos` | `{ matricula, tombos: [...] }` | `confirmar` | `201 { id, dataEmprestimo, itens: [{ tombo, titulo, dataPrevista }] }` |

A remoção de exemplar (FA02) e o cancelamento acontecem só no estado do React, sem chamada à API.

## Erros (formato único)

`{ "codigo": "FE03", "mensagem": "Limite de 3 empréstimos da categoria Aluno atingido" }`

| HTTP | Códigos |
|------|---------|
| 422 | `FE01` sem vínculo, `FE02` pendências (com `pendencias: [...]`), `FE03` limite, `FE04` consulta local, `FA01` reservado, `TOMBO_INEXISTENTE`, `TOMBO_DUPLICADO`, `INDISPONIVEL` |
| 409 | `CONFLITO` (exemplar emprestado em outro balcão durante a confirmação) |
| 503 | `FE05` SIGAA indisponível |
| 401, 403 | Sem login, sem papel |

## Idempotência

`POST /api/emprestimos` não é idempotente. O frontend desabilita o botão "Confirmar" enquanto a requisição está em andamento.
