# Requirements: UC01 Realizar Empréstimo

> Identificador: `001-realizar-emprestimo`
> Data: `2026-12-03`
> Pasta da extração reversa: `_reversa_sdd/` (projeto greenfield, sem extração de legado)
> Fonte única: `_reversa_sdd/fontes/Especificacao_Projeto_SIBI_IFAL.md`, citada abaixo como **`ESP`**
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Registrar no balcão a saída de um ou mais exemplares do acervo para um usuário com vínculo ativo no IFAL (aluno, técnico ou professor). O bibliotecário identifica o usuário, informa os tombos e confirma. O sistema aplica automaticamente o vínculo no SIGAA, as pendências, o limite por categoria, a restrição de consulta local e o prazo de devolução. Ao final, envia o comprovante por e-mail. Esta é a primeira feature do SIBI-IFAL e também cria a base comum do sistema (projeto, modelo de dados, integrações) que as features 002 a 004 reutilizam.

## 2. Contexto a partir da especificação

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `ESP#1. Visão Geral do Sistema` | Circulação do acervo, integração com SIGAA e e-mail | 🟢 |
| `ESP#1.1 Atores` | Bibliotecário (primário), Usuário, SIGAA e Serviço de E-mail (secundários) | 🟢 |
| `ESP#1.2 Regras de Negócio` | RN01, RN02, RN03, RN05, RN08 se aplicam a este UC | 🟢 |
| `ESP#1.3 Diagrama de Use Cases` | UC01 «include» Verificar Situação do Usuário | 🟢 |
| `ESP#UC01 — Realizar Empréstimo` | Fluxo principal (passos 1 a 10), FA01, FA02, FE01 a FE05 | 🟢 |
| `ESP#4.1.1 VCP` | Classes TelaEmprestimo, ControladorRealizarEmprestimo, SigaaGateway, EmailGateway, Usuario, Emprestimo, ItemEmprestimo, Exemplar, Reserva | 🟢 |
| `ESP#4.1.2 Diagrama de Sequência` | Ordem das mensagens e fragmentos `alt`, `opt` e `loop` | 🟢 |
| `ESP#5.1 a 5.5` | Pacotes MVC, classes de projeto, framework sugerido e ADR-01 | 🟢 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Bibliotecário | Registrar empréstimos rapidamente no balcão | Atende o usuário na fila, lê os tombos dos livros e confirma em menos de um minuto |
| Usuário (Aluno, Técnico, Professor) | Levar exemplares para casa | Apresenta a matrícula ou o SIAPE no balcão e recebe o comprovante por e-mail |
| SIGAA (sistema) | Confirmar o vínculo e a categoria | Responde à consulta por matrícula ou SIAPE |
| Serviço de E-mail (sistema) | Entregar o comprovante | Recebe o pedido de envio após o registro do empréstimo |

## 4. Regras de negócio aplicadas

1. **RN01, limite de empréstimos simultâneos:** Aluno 3, Técnico 4, Professor 5. A contagem soma os itens ativos (não devolvidos) e os exemplares já adicionados à lista em construção. 🟢
   - Origem: `ESP#1.2 RN01`. Tipo: nova
2. **RN02, prazo de devolução:** Aluno 7 dias, Técnico 10 dias, Professor 14 dias, contados da data do empréstimo. 🟢
   - Origem: `ESP#1.2 RN02`. Tipo: nova. Forma de contar os dias: ver Lacunas
3. **RN03, bloqueio por pendência:** usuário com multa pendente ou com item em atraso não pode emprestar. 🟢
   - Origem: `ESP#1.2 RN03`. Tipo: nova
4. **RN05, consulta local:** exemplar marcado como "Consulta local" não pode ser emprestado. 🟢
   - Origem: `ESP#1.2 RN05`. Tipo: nova
5. **RN08, vínculo ativo:** o usuário precisa ter vínculo ativo no SIGAA. 🟢
   - Origem: `ESP#1.2 RN08`. Tipo: nova
6. **RN-UC01-01, exemplar reservado:** exemplar separado para a reserva de outro usuário não pode ser emprestado (FA01). Se estiver separado para o próprio usuário identificado, o empréstimo é permitido e a reserva passa a "Atendida". 🟡
   - Origem: `ESP#UC01 FA01` (o caso do próprio usuário é inferido de `ESP#1.2 RN07`). Tipo: nova
7. **RN-UC01-02, parâmetros configuráveis:** os limites (RN01) e os prazos (RN02) são parâmetros mantidos pelo Administrador, com os valores de `ESP#1.2` como padrão. 🟡
   - Origem: `ESP#1.1 Atores` (Administrador "mantém os parâmetros"). Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Permitir que o bibliotecário autenticado inicie um novo empréstimo | Must | A tela de empréstimo abre vazia e pede a identificação do usuário | 🟢 |
| RF-02 | Identificar o usuário pela matrícula ou pelo SIAPE, consultando o vínculo no SIGAA (RN08) | Must | Vínculo ativo exibe nome, categoria e quantidade de empréstimos ativos; vínculo inativo exibe "Usuário sem vínculo ativo" e encerra (FE01) | 🟢 |
| RF-03 | Verificar a situação do usuário (RN03) e listar as pendências encontradas | Must | Com multa pendente ou item em atraso, o sistema mostra cada pendência e encerra o UC (FE02) | 🟢 |
| RF-04 | Tratar indisponibilidade do SIGAA | Must | Com erro ou tempo esgotado, aparece mensagem de falha e o bibliotecário pode tentar de novo sem perder a tela (FE05) | 🟢 |
| RF-05 | Adicionar exemplar à lista pelo código de tombo, validando existência, consulta local (RN05), disponibilidade e reserva (FA01) | Must | Exemplar válido entra na lista com sua data prevista; inválido é recusado com o motivo e o fluxo volta ao passo 5 | 🟢 |
| RF-06 | Bloquear a adição quando o limite da categoria for atingido (RN01) | Must | Com ativos + lista = limite, nova adição é recusada com a mensagem do limite e o bibliotecário só pode confirmar (FE03) | 🟢 |
| RF-07 | Calcular e exibir a data prevista de devolução de cada exemplar (RN02) | Must | A data exibida é a data do empréstimo + prazo da categoria | 🟢 |
| RF-08 | Remover exemplar da lista antes da confirmação | Should | O exemplar sai da lista e o limite disponível é recalculado (FA02) | 🟢 |
| RF-09 | Impedir o mesmo tombo duas vezes na lista | Must | A segunda leitura do mesmo tombo é ignorada com aviso | 🟡 |
| RF-10 | Confirmar o empréstimo, registrando-o com seus itens e mudando a situação dos exemplares para "Emprestado" numa única operação | Must | Após a confirmação, o empréstimo existe com N itens e os N exemplares estão "Emprestado"; se algo falhar, nada é gravado | 🟢 |
| RF-11 | Enviar o comprovante por e-mail ao usuário | Must | O usuário recebe um e-mail com os tombos, os títulos e as datas previstas | 🟢 |
| RF-12 | Cancelar o empréstimo em construção sem alterar nenhum registro | Should | Após o cancelamento, nenhum exemplar muda de situação | 🟡 |
| RF-13 | Exibir o comprovante na tela após a confirmação | Should | O bibliotecário vê o resumo do empréstimo registrado | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Desempenho | A validação de cada tombo responde em até 2 s no balcão | Atendimento com fila presencial | 🟡 |
| Disponibilidade | A consulta ao SIGAA tem tempo-limite (padrão 5 s) e não trava a tela | `ESP#UC01 FE05`, `ESP#5.5 ADR-01` | 🟡 |
| Consistência | Dois balcões não podem emprestar o mesmo exemplar ao mesmo tempo | Integridade do acervo | 🟢 |
| Segurança | Só usuários com papel de bibliotecário acessam o empréstimo | Pré-condição em `ESP#UC01` | 🟢 |
| Testabilidade | SIGAA e e-mail são acessados por interfaces substituíveis em teste | `ESP#5.5 ADR-01` | 🟢 |
| Rastreabilidade | Cada empréstimo registra o bibliotecário que o realizou e a data e hora | Auditoria de circulação | 🟡 |
| Manutenibilidade | O código segue os pacotes `view`, `controller`, `service`, `model`, `repository` e `integration`, com dependências só "para baixo" | `ESP#5.1` | 🟢 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Empréstimo de dois exemplares para aluno sem pendências
  Dado um aluno com vínculo ativo, sem multas e com 1 empréstimo ativo
  E os exemplares "T-0001" e "T-0002" disponíveis e não marcados como consulta local
  Quando o bibliotecário identifica o aluno, informa os dois tombos e confirma
  Então o empréstimo é registrado com 2 itens e data prevista de hoje + 7 dias
  E os dois exemplares ficam com situação "Emprestado"
  E o comprovante é enviado ao e-mail do aluno

Cenário: Usuário sem vínculo ativo (FE01)
  Dado um usuário cujo vínculo está inativo no SIGAA
  Quando o bibliotecário informa a matrícula
  Então o sistema exibe "Usuário sem vínculo ativo"
  E nenhum registro é alterado

Cenário: Usuário com multa pendente (FE02)
  Dado um professor com vínculo ativo e uma multa pendente
  Quando o bibliotecário informa o SIAPE
  Então o sistema lista a multa pendente e encerra o empréstimo

Cenário: Limite da categoria atingido (FE03)
  Dado um aluno com 2 empréstimos ativos
  E um exemplar já adicionado à lista
  Quando o bibliotecário informa mais um tombo
  Então o sistema informa "Limite de 3 empréstimos da categoria Aluno atingido"
  E permite apenas confirmar o empréstimo com a lista atual

Cenário: Exemplar de consulta local (FE04)
  Dado o exemplar "T-0099" marcado como consulta local
  Quando o bibliotecário informa o tombo "T-0099"
  Então o sistema recusa o exemplar e aguarda outro tombo

Cenário: Exemplar reservado para outro usuário (FA01)
  Dado o exemplar "T-0003" separado para a reserva de outro usuário
  Quando o bibliotecário informa o tombo "T-0003"
  Então o sistema informa que o exemplar está reservado e não o adiciona

Cenário: SIGAA indisponível (FE05)
  Dado que o SIGAA não responde dentro do tempo-limite
  Quando o bibliotecário informa a matrícula
  Então o sistema informa a falha de comunicação e permite tentar de novo

Cenário: Remoção de exemplar da lista (FA02)
  Dado uma lista com os exemplares "T-0001" e "T-0002"
  Quando o bibliotecário remove "T-0002"
  Então a lista passa a conter apenas "T-0001"
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 a RF-07, RF-09 a RF-11 | Must | Fluxo principal e exceções exigidas pela especificação |
| RF-08, RF-12, RF-13 | Should | Melhoram a operação do balcão, mas o UC funciona sem eles |
| RNF de consistência e segurança | Must | Integridade do acervo e acesso restrito |
| RNF de desempenho e rastreabilidade | Should | Qualidade de operação |

## 9. Esclarecimentos

> Nenhuma sessão de dúvidas registrada ainda. Rode `/reversa-clarify` quando houver `[DÚVIDA]` pendente.
> Execução autônoma: as dúvidas abaixo viraram premissas no `roadmap.md` e estão listadas em `questions.md`.

## 10. Lacunas

- 🔴 [DÚVIDA] Como o bibliotecário se autentica no sistema (login próprio do SIBI, SIGAA, LDAP institucional)? A especificação só diz "Bibliotecário autenticado".
- 🔴 [DÚVIDA] Se o envio do comprovante por e-mail falhar, o empréstimo continua válido (com reenvio posterior) ou deve ser desfeito? A pós-condição de sucesso em `ESP#UC01` inclui "comprovante enviado".
- 🔴 [DÚVIDA] Os prazos de RN02 são em dias corridos? Se a data prevista cair em sábado, domingo ou feriado, ela passa para o próximo dia útil?

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Versão inicial gerada por `/reversa-requirements` (modo autônomo, a partir de `ESP`) | reversa |
