# Investigation: UC01 Realizar Empréstimo

## Fontes

- `_reversa_sdd/fontes/Especificacao_Projeto_SIBI_IFAL.md`: única fonte de requisitos (projeto greenfield).
- Instruções do usuário em 2026-12-03: "Node.js + Express e frontend simples React", "keep it simple" e "MVP com apenas um caso de uso".

## Alternativas avaliadas

| Tema | Escolhida | Descartadas | Motivo |
|------|-----------|-------------|--------|
| Backend | Express | NestJS, Fastify | Mínimo de conceitos para a equipe |
| Banco | SQLite (`better-sqlite3`) | PostgreSQL, ORM | Zero instalação; transações síncronas simples |
| Estado da lista | No React | Sessão no servidor | API sem estado, mais fácil de testar |
| Autenticação | `express-session` + bcrypt | JWT, OAuth | Aplicação de balcão, mesma origem via proxy |
| Testes | `node --test` | Jest, Vitest | Nativo, sem configuração |
| Concorrência | `UPDATE ... WHERE situacao='DISPONIVEL'` + índice único parcial | Coluna de versão, trava | Simples e suficiente com SQLite |

## Padrões aplicados

- Gateway/Adapter para sistemas externos (`ESP#5.5 ADR-01`).
- Camadas MVC da `ESP#5.1` mapeadas para pastas Node.
- Post-commit side effect: o e-mail sai só depois da transação.
