# Regression Watch: UC01 Realizar Empréstimo

> Identificador: `001-realizar-emprestimo`
> Greenfield: o watch principal fica vazio até uma extração `/reversa` confirmar estas regras como 🟢 no código novo.

## Watch principal

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|----|-------------------------|-----------------------------|---------------------|-------------------|

## Observações (sem peso de regressão)

| ID | Origem | Regra implementada | Onde | Teste |
|----|--------|--------------------|------|-------|
| W001 | `ESP#1.2 RN01`, RF-06 | Limite por categoria conta ativos + lista (3/4/5) | `emprestimoService.validarExemplar` | `FE03 / RN01` |
| W002 | `ESP#1.2 RN02`, RF-07 | Prazo 7/10/14 dias corridos; fim de semana vai para a segunda (P-03 🟡) | `model/calendario.js` | `calendario.test.js`, `RN02` |
| W003 | `ESP#1.2 RN03`, RF-03 | Multa pendente ou item em atraso bloqueia, com a lista das pendências | `situacaoUsuarioService.verificar` | `FE02` (2 testes) |
| W004 | `ESP#1.2 RN05`, RF-05 | Exemplar de consulta local é recusado | `emprestimoService.validarExemplar` | `FE04 / RN05` |
| W005 | `ESP#1.2 RN08`, RF-02 | Vínculo inativo ou desconhecido no SIGAA encerra o UC | `situacaoUsuarioService.verificar` | `FE01 / RN08` |
| W006 | `ESP#UC01 FA01` | Exemplar reservado para outro usuário é recusado; para o próprio, a reserva vira ATENDIDA | `emprestimoService` | `FA01` |
| W007 | `ESP#UC01 FE05`, RF-04 | SIGAA indisponível → HTTP 503 `FE05`, com nova tentativa | `vinculoGateway.js`, `app.js` | `FE05`, `api.test.js` |
| W008 | Pós-condição de falha de `ESP#UC01` | Conflito na confirmação desfaz tudo (409) | `emprestimoService.confirmar` | `conflito de concorrência` |
| W009 | P-02 🟡 | Falha no e-mail não desfaz o empréstimo | `emprestimoService.confirmar` | `P-02` |

## Histórico de re-extrações

## Arquivadas
