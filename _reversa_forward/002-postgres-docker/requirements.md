# Requirements: Postgres + Docker

> Identificador: `002-postgres-docker`
> Data: `2026-12-03`
> Pasta da extração reversa: `_reversa_sdd/` (âncora greenfield: `prd.md` + `sdd/uc01-realizar-emprestimo.md`)
> Feature anterior: `001-realizar-emprestimo` (concluída)
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Trocar o banco do MVP de SQLite para PostgreSQL e empacotar o sistema em contêineres Docker (Postgres, API e frontend), subindo tudo com um único `docker compose up`. A mudança é de infraestrutura: o comportamento do UC01 não muda. Pedido do usuário em 2026-12-03.

## 2. Contexto

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/fontes/Especificacao_Projeto_SIBI_IFAL.md#5.4` | A v1.0 já sugeria PostgreSQL como banco | 🟢 |
| `_reversa_forward/001-realizar-emprestimo/roadmap.md#D-03` | SQLite foi escolhido só pela simplicidade no MVP | 🟢 |
| `_reversa_forward/001-realizar-emprestimo/regression-watch.md` | W001 a W009 precisam continuar valendo | 🟢 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Equipe de desenvolvimento | Subir o sistema completo sem instalar banco | `docker compose up` e abrir o navegador |
| Professor ou avaliador | Executar o projeto entregue | Clona o repositório e roda um único comando |

## 4. Regras de negócio novas ou alteradas

Nenhuma. RN01, RN02, RN03, RN05 e RN08 permanecem como em `001-realizar-emprestimo`.

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | A API persiste os dados em PostgreSQL | Must | Os empréstimos registrados aparecem nas tabelas do Postgres | 🟢 |
| RF-02 | O schema é criado e versionado por migrações aplicadas na partida da API | Must | Uma API nova contra um banco vazio cria as tabelas e os parâmetros padrão | 🟢 |
| RF-03 | `docker compose up` sobe o Postgres (imagem oficial), a API e o frontend | Must | Com os 3 contêineres rodando, o fluxo do UC01 funciona em `http://localhost:8080` | 🟢 |
| RF-04 | Os dados do Postgres sobrevivem a `docker compose down` / `up` | Must | Um empréstimo registrado continua lá depois de reiniciar os contêineres | 🟢 |
| RF-05 | Há um comando para carregar os dados de exemplo no ambiente Docker | Should | `docker compose exec backend npm run seed` cria as obras, os exemplares e o operador | 🟢 |
| RF-06 | Os testes automatizados rodam contra um Postgres real | Must | `npm test` com o Postgres do compose de pé: todos passam | 🟡 |
| RF-07 | O modo de desenvolvimento sem contêiner para a API e o frontend continua possível | Should | Com só o Postgres no Docker, `npm run dev` no backend e no frontend funcionam | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Consistência | A confirmação do empréstimo segue numa única transação, com proteção contra empréstimo duplo | W008 | 🟢 |
| Segurança | Credenciais do banco só em variáveis de ambiente; as de exemplo valem apenas para desenvolvimento | Boa prática | 🟢 |
| Portabilidade | Imagens baseadas em `node:22-alpine`, `postgres:17-alpine` e `nginx:alpine` | Tamanho e disponibilidade | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Sistema completo via Docker
  Dado o Docker em execução e o repositório clonado
  Quando rodo "docker compose up --build" e depois o seed
  Então consigo entrar em http://localhost:8080 e registrar um empréstimo

Cenário: Persistência entre reinícios
  Dado um empréstimo registrado
  Quando rodo "docker compose down" e "docker compose up"
  Então o exemplar continua com a situação "Emprestado"

Cenário: Empréstimo concorrente do mesmo exemplar
  Dado dois balcões confirmando o mesmo exemplar ao mesmo tempo
  Quando as duas confirmações chegam ao Postgres
  Então só uma é registrada e a outra recebe recusa
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 a RF-04, RF-06 | Must | Núcleo do pedido |
| RF-05, RF-07 | Should | Conforto da equipe |

## 9. Esclarecimentos

> Nenhuma sessão de dúvidas registrada ainda.

## 10. Lacunas

Nenhuma.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Versão inicial gerada por `/reversa-requirements` | reversa |
