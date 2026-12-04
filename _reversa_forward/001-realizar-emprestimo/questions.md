# Questions: UC01 Realizar Empréstimo

> Dúvidas não resolvidas pelo `/reversa-clarify` (execução autônoma, modo "não parar"). Cada uma virou premissa no `roadmap.md` §4. Revise e, se discordar, rode `/reversa-clarify`.

| # | Dúvida | Premissa adotada | Onde impacta |
|---|--------|------------------|--------------|
| 1 | Como o bibliotecário se autentica (login próprio, SIGAA, LDAP)? | P-01: login e senha próprios do SIBI (tabela `operador`) | `routes/auth.js` |
| 2 | Se o e-mail do comprovante falhar, o empréstimo vale? | P-02: vale; o erro vai para o log | `emprestimoService.confirmar` |
| 3 | Prazo em dias corridos ou úteis? E quando a data cai no fim de semana? | P-03: dias corridos, adiado para segunda-feira; sem feriados | `model/calendario.js` |

## Ajustes sugeridos na especificação (`ESP`)

Para manter a consistência cobrada em `ESP#4.5`:

1. **ESP#4.1.1 VCP:** acrescentar a classe `Obra` (Exemplar *→1 Obra; Reserva *→1 Obra) e mover `dataPrevista` e `dataDevolucao` para `ItemEmprestimo`.
2. **ESP#5.1, 5.2 e 5.4:** trocar a stack Spring/Thymeleaf por Node + Express + React. Pacotes: `routes` (controller), `services`, `repositories`, `integration`, `model`; view em `frontend/`.
3. **ESP#5.5 ADR-02:** preencher "Escolha do framework" com Node + Express + React (simplicidade e familiaridade da equipe).
4. **ESP#5.2.1:** a assinatura passa a ser `adicionarExemplar(matricula, tombos, tombo)` e `confirmar(matricula, tombos)`, porque a API não guarda estado.
