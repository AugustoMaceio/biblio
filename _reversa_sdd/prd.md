# PRD: SIBI-IFAL, MVP

> Data: 2026-12-03. Fonte: `_reversa_sdd/fontes/Especificacao_Projeto_SIBI_IFAL.md` (`ESP`).

## Problema

Hoje a circulação do acervo das bibliotecas do IFAL não aplica de forma automática os limites, os prazos e o bloqueio por pendência previstos no regulamento (`ESP#1`).

## Escopo do MVP

Apenas o **UC01 Realizar Empréstimo** (ator: Bibliotecário), com as regras RN01, RN02, RN03, RN05 e RN08 (`ESP#1.2`), a integração com o SIGAA (vínculo) e o comprovante por e-mail.

Fora do MVP: UC02 Realizar Devolução, UC03 Reservar Exemplar, UC04 Renovar Empréstimo, Consultar Acervo, Manter Parâmetros e Calcular Multa. O schema já prevê `reserva`, `multa` e `parametro`, para que esses casos de uso entrem depois sem migração destrutiva.

## Usuários

- Bibliotecário no balcão (usuário do sistema).
- Aluno, Técnico e Professor (beneficiários; recebem o comprovante).

## Stack

Node.js + Express + SQLite no backend; React + Vite no frontend. Decisão do usuário em 2026-12-03, substituindo `ESP#5.4`.

## Métrica de sucesso

Um empréstimo com até 3 exemplares registrado em menos de 1 minuto, sem violar RN01, RN02, RN03, RN05 ou RN08.

## Specs

- `sdd/uc01-realizar-emprestimo.md`
