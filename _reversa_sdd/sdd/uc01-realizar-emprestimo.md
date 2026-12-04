# Spec SDD: UC01 Realizar Empréstimo

> Feature forward: `_reversa_forward/001-realizar-emprestimo/`
> Fonte: `ESP#UC01 — Realizar Empréstimo`, `ESP#4.1`

## Componentes

| Componente (análise, `ESP#4.1.1`) | Implementação (MVP) |
|-----------------------------------|---------------------|
| TelaEmprestimo «boundary» | `frontend/src/pages/Emprestimo.jsx` |
| ControladorRealizarEmprestimo «control» | `backend/src/routes/emprestimos.js` + `backend/src/services/emprestimoService.js` |
| Verificar Situação do Usuário («include») | `backend/src/services/situacaoUsuarioService.js` |
| SigaaGateway «boundary» | `backend/src/integration/vinculoGateway.js` |
| EmailGateway «boundary» | `backend/src/integration/notificacaoGateway.js` |
| Usuario, Obra, Exemplar, Emprestimo, ItemEmprestimo, Reserva, Multa «entity» | Tabelas SQLite + `backend/src/repositories/*` |

## Requisitos funcionais

RF-01 a RF-13 de `_reversa_forward/001-realizar-emprestimo/requirements.md` §5.

## Regras

| Regra | Onde é aplicada |
|-------|-----------------|
| RN01 limite por categoria | `emprestimoService.adicionarExemplar` e `confirmar` |
| RN02 prazo por categoria | `model/calendario.js` + `parametroService.prazo` |
| RN03 pendências | `situacaoUsuarioService.verificar` |
| RN05 consulta local | `emprestimoService.adicionarExemplar` |
| RN08 vínculo ativo | `situacaoUsuarioService.verificar` |
| FA01 reserva de outro usuário | `emprestimoService.adicionarExemplar` |

## Contratos

`_reversa_forward/001-realizar-emprestimo/interfaces/` (`http-emprestimo.md`, `sigaa-vinculo.md`, `email-comprovante.md`).
