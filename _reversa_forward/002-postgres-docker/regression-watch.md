# Regression Watch: Postgres + Docker

> Identificador: `002-postgres-docker`
> Greenfield: o watch principal fica vazio até uma extração `/reversa` confirmar estas regras como 🟢.

## Watch principal

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|----|-------------------------|-----------------------------|---------------------|-------------------|

## Observações (sem peso de regressão)

| ID | Origem | Regra implementada | Onde | Verificação |
|----|--------|--------------------|------|-------------|
| W001 | `001/regression-watch.md` W001 a W009 | As regras do UC01 continuam idênticas sobre o Postgres | `backend/src/services/*` | `npm test` (23 testes) |
| W002 | RF-02 | Migrações aplicadas na partida da API e registradas em `schema_migracao` | `db/migrar.js` | API nova contra banco vazio cria o schema |
| W003 | RF-04 | Dados persistem no volume `pgdata` entre `down` e `up` | `docker-compose.yml` | Verificado em 2026-12-03 |
| W004 | NRF consistência | Confirmações concorrentes do mesmo exemplar: só uma grava, e a outra é desfeita por inteiro | `emprestimoService.confirmar` + `UPDATE` condicional | Teste `concorrência` |
| W005 | D-02 | A API devolve datas `YYYY-MM-DD` e ids numéricos | `db/conexao.js` | `api.test.js` |

## Histórico de re-extrações

## Arquivadas
