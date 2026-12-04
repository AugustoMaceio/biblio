# Adendo: UC01 Realizar Empréstimo

> Identificador: `001-realizar-emprestimo`
> Data: `2026-12-03`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-03.

## Resumo da entrega

MVP do SIBI-IFAL com o **UC01 Realizar Empréstimo**. No balcão, o bibliotecário identifica o usuário pela matrícula ou pelo SIAPE, com vínculo e categoria consultados no SIGAA. Em seguida informa os tombos, e o sistema aplica limite, prazo, pendências, consulta local e reserva. Ao confirmar, o empréstimo é gravado numa única transação e o comprovante é enviado por e-mail. A entrega também criou a base do sistema: API Node.js + Express, tela React, schema completo da circulação (incluindo reserva, multa e parâmetros para os próximos UCs), SIGAA e e-mail atrás de interfaces com versões falsas, e login do operador. **24 de 24 ações concluídas.**

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | Escopo do MVP | componente-novo | O UC01 está implementado e verificado (testes + fluxo no navegador); UC02 a UC04 continuam fora |
| `_reversa_sdd/prd.md` | Stack | componente-novo | A stack Node + Express + React está em uso. O banco desta entrega (SQLite) foi substituído depois por PostgreSQL: ler junto com `addenda/002-postgres-docker.md` |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Componentes | componente-novo | Todos os componentes listados existem nos caminhos indicados; acrescentam-se `backend/src/container.js`, `model/categorias.js`, `repositories/operadorRepository.js` e `integration/sigaaFake.js` |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Requisitos funcionais | componente-novo | RF-01 a RF-13 implementados; remoção de exemplar (RF-08) e cancelamento (RF-12) ficam no estado do React, sem rota |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Regras | componente-novo | RN01, RN02, RN03, RN05, RN08 e FA01 aplicadas nos serviços indicados; RN02 conta dias corridos com fim de semana adiado para a segunda (premissa P-03) |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Contratos | componente-novo | API HTTP, SIGAA e e-mail conforme `_reversa_forward/001-realizar-emprestimo/interfaces/`; o contrato do SIGAA é assumido (🟡) |
| `_reversa_sdd/fontes/Especificacao_Projeto_SIBI_IFAL.md` | 4.1.1 VCP, 5 Arquitetura | componente-novo | O código diverge da v1.0 (classe `Obra`, datas em `ItemEmprestimo`, stack Node): a versão vigente da especificação é `docs/Especificacao_Projeto_SIBI_IFAL.md` (v1.1) |

## Regras sob vigilância

W001, W002, W003, W004, W005, W006, W007, W008, W009 (seção Observações, sem peso de regressão), em `_reversa_forward/001-realizar-emprestimo/regression-watch.md`.

## Fontes

- `_reversa_forward/001-realizar-emprestimo/legacy-impact.md`
- `_reversa_forward/001-realizar-emprestimo/regression-watch.md`
- `_reversa_forward/001-realizar-emprestimo/requirements.md`
- `_reversa_forward/001-realizar-emprestimo/progress.jsonl`
- `_reversa_forward/001-realizar-emprestimo/questions.md`
