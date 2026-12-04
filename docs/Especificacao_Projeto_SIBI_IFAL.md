# Especificação do Projeto
## Sistema de Biblioteca do IFAL (SIBI-IFAL)

| Campo | Preenchimento |
|-------|---------------|
| Disciplina | Análise e Projeto de Sistemas de Informação |
| Campus | [Maceió] |
| Equipe | [Augusto], [Claude] |
| Data | 04/12/2026 |
| Versão | 1.1 |

### Histórico de versões

| Versão | Data | Alteração |
|--------|------|-----------|
| 1.0 | [dd/mm/aaaa] | Versão inicial: visão, UCs, modelagem e arquitetura sugerida (Spring Boot) |
| 1.1 | 03/12/2026 a 04/12/2026 | Arquitetura atualizada para Node.js + Express + React + PostgreSQL, empacotada com Docker Compose (MVP do UC01 implementado); VCP com a classe `Obra` e as datas em `ItemEmprestimo`; modelo de dados, implantação, ADR-02 a ADR-05 e premissas P-01 a P-04. **UC02, UC03 e UC04 especificados em detalhe**, sem implementação: fluxos, VCP, diagramas de sequência e de comunicação, classes de projeto, contratos de API propostos, migração prevista e premissas P-05 a P-10. Deploy em produção no Render + Supabase (ADR-06, seção 5.8, variáveis de ambiente e rota `/api/saude`) e testes e2e com Jest + Playwright. **UC02 implementado** (feature `005-realizar-devolucao`). **UC03 implementado** (feature `006-reservar-exemplar`): login do usuário pelo SIGAA, acervo, reservas, cancelamento, rotina de expiração, migração 002 e premissa P-11. **UC04 implementado** (feature `007-renovar-emprestimo`): meus empréstimos, renovação parcial e migração 003 |

### Responsabilidade por Use Case

| UC Principal | Responsável | Ator primário | Situação |
|--------------|-------------|---------------|----------|
| UC01 Realizar Empréstimo | [Augusto] | Bibliotecário | **Implementado (MVP)** |
| UC02 Realizar Devolução | [Claude] | Bibliotecário | **Implementado (v1.1)** |
| UC03 Reservar Exemplar | [Claude] | Usuário | **Implementado (v1.1)** |
| UC04 Renovar Empréstimo | [Claude] | Usuário | **Implementado (v1.1)** |

### Sumário

- [1. Visão Geral do Sistema](#1-visão-geral-do-sistema)
- [1.1 Atores](#11-atores)
- [1.2 Regras de Negócio](#12-regras-de-negócio)
- [1.3 Diagrama de Use Cases](#13-diagrama-de-use-cases)
- [2. Use Cases Principais Detalhados](#2-use-cases-principais-detalhados)
- [2 · UC01 — Realizar Empréstimo](#uc01--realizar-empréstimo)
- [2 · UC02 — Realizar Devolução](#uc02--realizar-devolução)
- [2 · UC03 — Reservar Exemplar](#uc03--reservar-exemplar)
- [2 · UC04 — Renovar Empréstimo](#uc04--renovar-empréstimo)
- [3. Diagrama de Atividade — Circulação de um Exemplar](#3-diagrama-de-atividade--circulação-de-um-exemplar)
- [4. Modelagem por Use Case](#4-modelagem-por-use-case)
- [4.1 UC01 — Realizar Empréstimo](#41-uc01--realizar-empréstimo) (VCP, sequência e comunicação)
- [4.2 UC02 — Realizar Devolução](#42-uc02--realizar-devolução-claude) (VCP, sequência e comunicação)
- [4.3 UC03 — Reservar Exemplar](#43-uc03--reservar-exemplar-claude) (VCP, sequência e comunicação)
- [4.4 UC04 — Renovar Empréstimo](#44-uc04--renovar-empréstimo-claude) (VCP, sequência e comunicação)
- [4.5 Consistência entre os Modelos](#45-consistência-entre-os-modelos)
- [5. Arquitetura do Projeto](#5-arquitetura-do-projeto)
- [5.1 Diagrama de Pacotes](#51-diagrama-de-pacotes)
- [5.2 Diagrama de Classes e Interfaces](#52-diagrama-de-classes-e-interfaces) (UC01 a UC04)
- [5.3 Padrão MVC](#53-padrão-mvc) (inclui os contratos da API)
- [5.4 Framework Utilizado](#54-framework-utilizado)
- [5.5 Registro de Decisões Arquiteturais (ADR)](#55-registro-de-decisões-arquiteturais-adr) (ADR-01 a ADR-06)
- [5.6 Modelo de Dados](#56-modelo-de-dados)
- [5.7 Implantação (Docker)](#57-implantação-docker)
- [5.8 Implantação em produção (Render + Supabase)](#58-implantação-em-produção-render--supabase)
- [6. Matriz de Rastreabilidade](#6-matriz-de-rastreabilidade)
- [7. Premissas Adotadas](#7-premissas-adotadas)

---

## 1. Visão Geral do Sistema

O SIBI-IFAL informatiza a circulação do acervo das bibliotecas dos campi do IFAL. Alunos, professores e técnicos podem consultar o acervo e reservar ou renovar empréstimos pela internet. O bibliotecário registra empréstimos e devoluções no balcão, e o sistema aplica automaticamente os prazos e as multas do regulamento da biblioteca. O sistema se integra ao SIGAA para validar o vínculo ativo do usuário e envia notificações por e-mail.

> **Escopo (v1.1):** estão implementados os quatro UCs principais: **UC01 Realizar Empréstimo** (MVP), **UC02 Realizar Devolução**, **UC03 Reservar Exemplar** e **UC04 Renovar Empréstimo**, com análise (seções 2 e 4) e projeto (seção 5). O modelo de dados já previa reservas, multas e parâmetros; as mudanças de schema são só acréscimos (seção 5.6).

### 1.1 Atores

| Ator | Tipo | Descrição |
|------|------|-----------|
| Usuário (Aluno, Professor, Técnico) | Primário | Pessoa com vínculo ativo no IFAL que usa o acervo. |
| Bibliotecário | Primário | Servidor que opera o balcão de circulação. |
| Administrador | Primário | Mantém os parâmetros do sistema (prazos, limites, multas). |
| SIGAA | Secundário (sistema) | Confirma o vínculo ativo e a categoria do usuário. |
| Serviço de E-mail | Secundário (sistema) | Envia comprovantes e avisos. |

### 1.2 Regras de Negócio

| ID | Regra | Implementação (MVP) |
|----|-------|---------------------|
| RN01 | Limite de empréstimos simultâneos: Aluno 3, Técnico 4, Professor 5. | Parâmetro `limite.<CATEGORIA>`; conta os empréstimos ativos mais os exemplares da lista em construção |
| RN02 | Prazo de devolução: Aluno 7 dias, Técnico 10 dias, Professor 14 dias. | Parâmetro `prazo.<CATEGORIA>`; dias corridos, com sábado e domingo adiados para segunda-feira (premissa P-03) |
| RN03 | Usuário com multa pendente ou empréstimo em atraso não pode emprestar, reservar nem renovar. | `situacaoUsuarioService` |
| RN04 | Multa de R$ 1,00 por dia de atraso por exemplar [ajustar ao regulamento]. | Parâmetro `multa.valorDia`; `model/multa.js` (UC02, FA01) |
| RN05 | Exemplar marcado como "Consulta local" não pode ser emprestado. | Campo `exemplar.consulta_local` |
| RN06 | Renovação permitida até 2 vezes, desde que não haja reserva para a obra. | Parâmetro `renovacao.maximo` e coluna `item_emprestimo.renovacoes` (UC04) |
| RN07 | A reserva fica disponível por 48 horas após a devolução do exemplar. | Parâmetro `reserva.horasDisponivel` (UC02, FA02); expiração pela rotina `jobs/expirarReservas.js` (UC03, P-07) |
| RN08 | O usuário precisa ter vínculo ativo no SIGAA. | `vinculoGateway.consultarVinculo` |

> Os valores das regras ficam na tabela `parametro`, mantida pelo Administrador (caso de uso Manter Parâmetros, fora do MVP).

### 1.3 Diagrama de Use Cases

```mermaid
flowchart LR
  U([Usuário<br/>Aluno · Professor · Técnico])
  B([Bibliotecário])
  ADM([Administrador])
  S([SIGAA<br/>«sistema»])
  M([Serviço de E-mail<br/>«sistema»])
  subgraph SIS["SIBI-IFAL"]
    C0(Consultar Acervo)
    UC01(UC01 Realizar Empréstimo)
    UC02(UC02 Realizar Devolução)
    UC03(UC03 Reservar Exemplar)
    UC04(UC04 Renovar Empréstimo)
    UCV(Verificar Situação do Usuário)
    UCM(Calcular Multa)
    UCP(Manter Parâmetros)
  end
  U --- C0
  U --- UC03
  U --- UC04
  B --- UC01
  B --- UC02
  ADM --- UCP
  UC01 -.->|«include»| UCV
  UC03 -.->|«include»| UCV
  UC04 -.->|«include»| UCV
  UCM -.->|«extend»<br/>devolução em atraso| UC02
  UCV --- S
  UC01 --- M
  UC02 --- M
  UC03 --- M
  UC04 --- M
  classDef actor fill:#fff7e6,stroke:#b36b00,color:#000
  classDef sys fill:#eef2f7,stroke:#555,color:#000
  classDef mvp fill:#e3f2e1,stroke:#2f7d32,color:#000
  classDef spec fill:#e8f0fb,stroke:#2b5fa8,color:#000
  class U,B,ADM actor
  class S,M sys
  class UC01,UC02,UC03,UC04,C0,UCV,UCM mvp
  class UCP spec
```

> Em verde, os casos de uso implementados (UC01 no MVP; UC02, UC03, UC04 e Consultar Acervo na v1.1); em azul, Manter Parâmetros, fora do escopo desta versão.

---

## 2. Use Cases Principais Detalhados

> Cada membro da equipe é responsável por um UC Principal. Os quatro UCs seguem o mesmo modelo. Os quatro estão implementados (UC01 no MVP; UC02 a UC04 na v1.1).

### UC01 — Realizar Empréstimo

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Augusto] |
| **Objetivo** | Registrar a saída de um ou mais exemplares para um usuário, respeitando limites e prazos. |
| **Ator primário** | Bibliotecário |
| **Atores secundários** | Usuário (presente no balcão), SIGAA, Serviço de E-mail |
| **Pré-condições** | Bibliotecário autenticado com login e senha do SIBI (premissa P-01); exemplares fisicamente presentes no balcão. |
| **Pós-condições (sucesso)** | Empréstimo registrado, com data prevista de devolução por exemplar; exemplares com situação "Emprestado"; comprovante enviado por e-mail (uma falha no envio não desfaz o empréstimo, premissa P-02). |
| **Pós-condições (falha)** | Nenhum registro é alterado. |
| **Regras de negócio** | RN01, RN02, RN03, RN05, RN08 |

**Fluxo principal**

| Passo | Responsável | Ação |
|:----:|-------------|------|
| 1 | Bibliotecário | Inicia um novo empréstimo. |
| 2 | Sistema | Solicita a identificação do usuário. |
| 3 | Bibliotecário | Informa a matrícula ou o SIAPE do usuário. |
| 4 | Sistema | Consulta o vínculo no SIGAA, verifica a situação do usuário («include» Verificar Situação do Usuário; RN03, RN08) e exibe nome, categoria e quantidade de empréstimos ativos. |
| 5 | Bibliotecário | Informa o código de tombo do exemplar. |
| 6 | Sistema | Valida o exemplar (RN05) e o limite do usuário (RN01), adiciona o exemplar à lista e exibe a data prevista de devolução (RN02). |
| 7 | — | Os passos 5 e 6 se repetem para cada exemplar. |
| 8 | Bibliotecário | Confirma o empréstimo. |
| 9 | Sistema | Revalida o usuário e os exemplares, registra o empréstimo, altera a situação dos exemplares para "Emprestado" e envia o comprovante por e-mail. |
| 10 | — | O UC termina. |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | 6 | Exemplar reservado para outro usuário: o Sistema informa e não o adiciona à lista. Se a reserva for do próprio usuário, o exemplar é aceito e a reserva passa a "Atendida". | Passo 5 |
| FA02 | 8 | Bibliotecário remove um exemplar da lista: o Sistema o retira e recalcula o limite disponível. | Passo 8 |
| FE01 | 4 | Vínculo inativo no SIGAA (RN08): o Sistema exibe "Usuário sem vínculo ativo". | Encerra o UC |
| FE02 | 4 | Usuário com multa ou atraso pendente (RN03): o Sistema exibe as pendências. | Encerra o UC |
| FE03 | 6 | Limite de empréstimos atingido (RN01): o Sistema informa o limite da categoria. | Passo 8 |
| FE04 | 6 | Exemplar de consulta local (RN05): o Sistema recusa o exemplar. | Passo 5 |
| FE05 | 4 | SIGAA indisponível: o Sistema informa a falha e permite nova tentativa. | Passo 3 |
| FE06 | 6 | Tombo inexistente, repetido na lista ou exemplar já emprestado: o Sistema recusa e informa o motivo. | Passo 5 |
| FE07 | 9 | Exemplar emprestado em outro balcão entre a validação e a confirmação: o Sistema desfaz todo o registro e informa o conflito. | Passo 8 |

### UC02 — Realizar Devolução

> **Implementado na v1.1** (feature `005-realizar-devolucao`), sem mudança no schema: usa `item_emprestimo.data_devolucao`, a tabela `multa` e a tabela `reserva`.

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Claude] |
| **Objetivo** | Registrar o retorno de um ou mais exemplares, gerar multa quando houver atraso e liberar cada exemplar para o próximo usuário da fila de reservas. |
| **Ator primário** | Bibliotecário |
| **Atores secundários** | Usuário (quem entrega o exemplar pode ser qualquer pessoa), Serviço de E-mail |
| **Pré-condições** | Bibliotecário autenticado (P-01); exemplares fisicamente presentes no balcão. |
| **Pós-condições (sucesso)** | Cada item devolvido tem `data_devolucao` igual à data de hoje. Cada item em atraso gera uma multa "Pendente" (RN04). Cada exemplar fica "Disponível" ou, se houver fila para a obra, "Reservado" para a reserva mais antiga, que passa a "Disponível" por 48 horas (RN07). O comprovante de devolução e o aviso de reserva são enviados por e-mail; uma falha no envio não desfaz a devolução (P-02). |
| **Pós-condições (falha)** | Nenhum registro é alterado. |
| **Regras de negócio** | RN04, RN07. A devolução **não** exige vínculo ativo nem ausência de pendências: um exemplar é sempre aceito de volta. |

**Fluxo principal**

| Passo | Responsável | Ação |
|:----:|-------------|------|
| 1 | Bibliotecário | Inicia uma nova devolução. |
| 2 | Sistema | Solicita o código de tombo. |
| 3 | Bibliotecário | Informa o código de tombo do exemplar. |
| 4 | Sistema | Localiza o empréstimo ativo do exemplar e exibe o usuário, o título, a data prevista e, se houver atraso, os dias de atraso e o valor da multa (RN04). |
| 5 | — | Os passos 3 e 4 se repetem para cada exemplar. A lista pode ter exemplares de empréstimos e usuários diferentes. |
| 6 | Bibliotecário | Confirma a devolução. |
| 7 | Sistema | Revalida cada exemplar e, numa única transação, registra a data de devolução de cada item, gera as multas (FA01) e libera cada exemplar: sem reserva para a obra, ele passa a "Disponível" (com reserva, FA02). |
| 8 | Sistema | Exibe o resumo (devolvidos, multas e exemplares a separar) e envia o comprovante de devolução por e-mail a cada usuário. |
| 9 | — | O UC termina. |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | 7 | Devolução em atraso (hoje é posterior à data prevista): «extend» Calcular Multa. Os dias de atraso são contados em dias corridos (P-06) e multiplicados por `multa.valorDia` (RN04). A multa é registrada como "Pendente" e ligada ao item. | Passo 7 |
| FA02 | 7 | Há reserva "Aguardando" para a obra: o exemplar passa a "Reservado" e é separado para a reserva mais antiga (P-10), que fica "Disponível" até agora + 48 horas (RN07). O usuário da reserva recebe um aviso por e-mail, e o resumo mostra "Separar para <nome>". | Passo 8 |
| FA03 | 6 | O Bibliotecário remove um exemplar da lista antes de confirmar: o Sistema o retira. | Passo 6 |
| FE01 | 4 | Tombo inexistente: o Sistema recusa e informa o motivo. | Passo 3 |
| FE02 | 4 | Exemplar sem empréstimo ativo (já devolvido ou nunca emprestado) ou repetido na lista: o Sistema recusa e informa o motivo. | Passo 3 |
| FE03 | 7 | Exemplar devolvido em outro balcão entre a consulta e a confirmação: o Sistema desfaz todo o registro e informa o conflito. | Passo 6 |
| FE04 | 8 | Serviço de e-mail indisponível: a devolução é mantida e a falha é registrada no log (P-02). | Passo 9 |

### UC03 — Reservar Exemplar

> **Implementado na v1.1** (feature `006-reservar-exemplar`). A reserva é feita para a **obra** (ver VCP, seção 4.1.1), e não para um exemplar específico.

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Claude] |
| **Objetivo** | Garantir a vez do usuário numa obra cujos exemplares estão todos emprestados, numa fila por ordem de pedido. |
| **Ator primário** | Usuário |
| **Atores secundários** | SIGAA, Serviço de E-mail |
| **Pré-condições** | Usuário autenticado no SIBI com as credenciais do SIGAA (P-05); obra localizada pela consulta ao acervo. |
| **Pós-condições (sucesso)** | Reserva "Aguardando" registrada para a obra, com a posição do usuário na fila, e e-mail de confirmação enviado. Depois, quando um exemplar for devolvido, a reserva passa a "Disponível" por 48 horas (UC02, FA02). Se o usuário retirar o exemplar no balcão, ela passa a "Atendida" (UC01, FA01). Se ele não retirar no prazo, passa a "Expirada" (P-07). |
| **Pós-condições (falha)** | Nenhum registro é alterado. |
| **Regras de negócio** | RN03, RN05, RN07, RN08 |

**Fluxo principal**

| Passo | Responsável | Ação |
|:----:|-------------|------|
| 1 | Usuário | Consulta o acervo e seleciona uma obra. |
| 2 | Sistema | Exibe a obra, com a quantidade de exemplares disponíveis e emprestados e o tamanho da fila de reservas. |
| 3 | Usuário | Solicita a reserva. |
| 4 | Sistema | Verifica a situação do usuário («include» Verificar Situação do Usuário; RN03, RN08). |
| 5 | Sistema | Verifica que nenhum exemplar emprestável da obra está disponível (RN05) e que o usuário não tem reserva ativa nem exemplar emprestado dessa obra. Em seguida, exibe a posição que ele ocupará na fila. |
| 6 | Usuário | Confirma a reserva. |
| 7 | Sistema | Registra a reserva com situação "Aguardando" e envia por e-mail a confirmação com a posição na fila. |
| 8 | — | O UC termina. |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | 5 | Há exemplar disponível na estante: o Sistema informa que a reserva não é necessária e orienta a retirada no balcão. | Encerra o UC |
| FA02 | 6 | O Usuário desiste: nada é registrado. | Encerra o UC |
| FA03 | 1 | O Usuário abre "Minhas reservas" e cancela uma reserva "Aguardando" ou "Disponível": ela passa a "Cancelada". Se estava "Disponível", o exemplar separado vai para o próximo da fila (RN07) ou volta a "Disponível". | Encerra o UC |
| FE01 | 4 | Vínculo inativo no SIGAA (RN08): o Sistema exibe "Usuário sem vínculo ativo". | Encerra o UC |
| FE02 | 4 | Usuário com multa ou atraso pendente (RN03): o Sistema exibe as pendências. | Encerra o UC |
| FE03 | 4 | SIGAA indisponível: o Sistema informa a falha e permite nova tentativa. | Passo 3 |
| FE04 | 5 | A obra só tem exemplares de consulta local (RN05): o Sistema informa que ela não pode ser reservada. | Encerra o UC |
| FE05 | 5 | O usuário já tem reserva ativa para a obra ou um exemplar dela emprestado: o Sistema recusa e informa o motivo. | Encerra o UC |

### UC04 — Renovar Empréstimo

> **Implementado na v1.1** (feature `007-renovar-emprestimo`). A renovação é por exemplar (`item_emprestimo`) e usa o contador de renovações criado pela migração 003 (seção 5.6).

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Claude] |
| **Objetivo** | Estender pela internet o prazo de devolução de exemplares emprestados, sem ir ao balcão. |
| **Ator primário** | Usuário |
| **Atores secundários** | SIGAA, Serviço de E-mail |
| **Pré-condições** | Usuário autenticado no SIBI com as credenciais do SIGAA (P-05) e com ao menos um empréstimo ativo. |
| **Pós-condições (sucesso)** | Para cada item renovado, a nova data prevista é a maior entre a data atual e hoje + prazo da categoria (RN02, P-08), e o contador de renovações aumenta em 1 (RN06). As novas datas são enviadas por e-mail. |
| **Pós-condições (falha)** | Nenhum item é alterado. Numa renovação parcial (FA01), só os itens aprovados mudam. |
| **Regras de negócio** | RN02, RN03, RN06, RN08 |

**Fluxo principal**

| Passo | Responsável | Ação |
|:----:|-------------|------|
| 1 | Usuário | Abre "Meus empréstimos". |
| 2 | Sistema | Verifica a situação do usuário («include» Verificar Situação do Usuário; RN03, RN08) e lista os itens ativos: título, data prevista, renovações feitas e permitidas, e se o item pode ser renovado. |
| 3 | Usuário | Seleciona um ou mais itens e solicita a renovação. |
| 4 | Sistema | Para cada item, verifica se as renovações feitas ainda não chegaram a `renovacao.maximo` e se não há reserva "Aguardando" para a obra (RN06). |
| 5 | Sistema | Calcula a nova data prevista de cada item (RN02, P-08), registra a renovação e aumenta o contador. |
| 6 | Sistema | Exibe as novas datas e as envia por e-mail. |
| 7 | — | O UC termina. |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | 4 | Só parte dos itens pode ser renovada: o Sistema renova os demais e informa o motivo de cada recusa. | Passo 5 |
| FE01 | 2 | Vínculo inativo no SIGAA (RN08): o Sistema exibe "Usuário sem vínculo ativo". | Encerra o UC |
| FE02 | 2 | Multa pendente ou item em atraso (RN03): o Sistema exibe as pendências e não permite renovar nenhum item. | Encerra o UC |
| FE03 | 2 | SIGAA indisponível: o Sistema informa a falha e permite nova tentativa. | Passo 1 |
| FE04 | 4 | Nenhum item selecionado pode ser renovado, porque o limite de renovações foi atingido (RN06): o Sistema informa o limite. | Passo 3 |
| FE05 | 4 | Nenhum item selecionado pode ser renovado, porque há reserva de outro usuário para a obra (RN06): o Sistema informa a reserva. | Passo 3 |

---

## 3. Diagrama de Atividade — Circulação de um Exemplar

O diagrama descreve o processo de circulação de um exemplar, do empréstimo à devolução. Cada raia (subgrafo) representa um ator, e os losangos são decisões com as regras de negócio aplicadas. O empréstimo (UC01) e a devolução, com multa e fila de reservas (UC02), estão implementados; a reserva (UC03) e a renovação (UC04) alimentam e consultam a mesma fila.

```mermaid
flowchart TD
  classDef bar fill:#000,stroke:#000,color:#000
  classDef ini fill:#000,stroke:#000,color:#000
  I((" ")):::ini
  subgraph LU["Usuário"]
    a1[Solicitar empréstimo no balcão]
    a2[Utilizar o exemplar e devolvê-lo]
  end
  subgraph LB["Bibliotecário"]
    b1[Informar matrícula]
    b2[Informar tombo do exemplar]
  end
  subgraph LS["Sistema"]
    s1[Consultar vínculo no SIGAA]
    d1{Vínculo ativo<br/>e sem pendências?}
    d2{Exemplar disponível<br/>e limite não atingido?}
    f1[" "]:::bar
    s2[Registrar empréstimo]
    s3[Enviar comprovante por e-mail]
    f2[" "]:::bar
    s4[Registrar devolução]
    d3{Devolução<br/>em atraso?}
    s5[Gerar multa - RN04]
    d4{Existe reserva<br/>para a obra?}
    s6[Notificar próximo da fila - RN07]
    s7[Marcar exemplar como Disponível]
    r1[Exibir pendências do usuário]
    r2[Exibir motivo da recusa]
  end
  F(((" "))):::ini
  I --> a1 --> b1 --> s1 --> d1
  d1 -->|"[não]"| r1 --> F
  d1 -->|"[sim]"| b2 --> d2
  d2 -->|"[não]"| r2 --> F
  d2 -->|"[sim]"| f1
  f1 --> s2 --> f2
  f1 --> s3 --> f2
  f2 --> a2 --> s4 --> d3
  d3 -->|"[sim]"| s5 --> d4
  d3 -->|"[não]"| d4
  d4 -->|"[sim]"| s6 --> F
  d4 -->|"[não]"| s7 --> F
```

> Na implementação, o envio do comprovante (s3) acontece logo depois do registro (s2) ser gravado, e não em paralelo, para que um e-mail fora do ar não impeça o empréstimo.

---

## 4. Modelagem por Use Case

### 4.1 UC01 — Realizar Empréstimo

#### 4.1.1 VCP — Visão de Classes Participantes

Alterações da v1.1: nova classe `Obra` (as reservas são por obra, conforme RN06 e RN07); as datas prevista e de devolução passam para `ItemEmprestimo` (a devolução e a renovação são por exemplar); nova classe `Multa`, consultada por `possuiPendencia()` (RN03).

```mermaid
classDiagram
  direction LR
  class TelaEmprestimo {
    <<boundary>>
    +informarUsuario(matricula)
    +informarExemplar(tombo)
    +removerExemplar(tombo)
    +confirmar()
    +exibirMensagem(msg)
  }
  class SigaaGateway {
    <<boundary>>
    +consultarVinculo(matricula) Vinculo
  }
  class EmailGateway {
    <<boundary>>
    +enviarComprovante(Emprestimo e)
  }
  class ControladorRealizarEmprestimo {
    <<control>>
    +identificarUsuario(matricula) Usuario
    +adicionarExemplar(tombo) Date
    +confirmarEmprestimo() Emprestimo
  }
  class Usuario {
    <<entity>>
    -String matricula
    -String nome
    -String email
    -Categoria categoria
    +possuiPendencia() Boolean
    +qtdEmprestimosAtivos() int
    +limite() int
  }
  class Emprestimo {
    <<entity>>
    -Date dataEmprestimo
    -String registradoPor
    +adicionarItem(Exemplar ex)
  }
  class ItemEmprestimo {
    <<entity>>
    -Date dataPrevista
    -Date dataDevolucao
  }
  class Obra {
    <<entity>>
    -String titulo
    -String autor
    -String isbn
  }
  class Exemplar {
    <<entity>>
    -String tombo
    -SituacaoExemplar situacao
    -Boolean consultaLocal
    +estaDisponivel() Boolean
    +emprestar()
  }
  class Reserva {
    <<entity>>
    -Date dataReserva
    -DateTime disponivelAte
    -SituacaoReserva situacao
  }
  class Multa {
    <<entity>>
    -int diasAtraso
    -Decimal valor
    -SituacaoMulta situacao
  }
  TelaEmprestimo --> ControladorRealizarEmprestimo
  ControladorRealizarEmprestimo --> SigaaGateway
  ControladorRealizarEmprestimo --> EmailGateway
  ControladorRealizarEmprestimo --> Usuario
  ControladorRealizarEmprestimo --> Emprestimo
  ControladorRealizarEmprestimo --> Exemplar
  Usuario "1" -- "0..*" Emprestimo : realiza
  Emprestimo "1" *-- "1..*" ItemEmprestimo
  ItemEmprestimo "0..*" --> "1" Exemplar
  Exemplar "1..*" --> "1" Obra : é cópia de
  Usuario "1" -- "0..*" Reserva
  Reserva "0..*" --> "1" Obra : reserva
  Reserva "0..*" --> "0..1" Exemplar : separado
  Usuario "1" -- "0..*" Multa
  Multa "0..1" --> "1" ItemEmprestimo : gerada por
```

Enumerações: `Categoria` {ALUNO, TECNICO, PROFESSOR}; `SituacaoExemplar` {DISPONIVEL, EMPRESTADO, RESERVADO}; `SituacaoReserva` {AGUARDANDO, DISPONIVEL, ATENDIDA, EXPIRADA, CANCELADA}; `SituacaoMulta` {PENDENTE, PAGA}.

#### 4.1.2 Diagrama de Sequência

**Parte 1 — Identificação do usuário (passos 1 a 4)**

```mermaid
sequenceDiagram
  actor Bib as Bibliotecário
  participant Tela as :TelaEmprestimo
  participant Ctrl as :Controlador<br/>RealizarEmprestimo
  participant Sigaa as :SigaaGateway
  participant U as :Usuario
  Bib->>Tela: informarUsuario(matricula)
  Tela->>Ctrl: identificarUsuario(matricula)
  Ctrl->>Sigaa: consultarVinculo(matricula)
  alt SIGAA indisponível (FE05)
    Sigaa-->>Ctrl: falha / tempo esgotado
    Ctrl-->>Tela: erro "SIGAA indisponível" (tentar de novo)
  else resposta recebida
    Sigaa-->>Ctrl: vinculo
    alt vínculo inativo (FE01)
      Ctrl-->>Tela: erro "Sem vínculo ativo"
    else vínculo ativo
      Ctrl->>U: possuiPendencia()
      alt com pendências (FE02)
        U-->>Ctrl: true
        Ctrl-->>Tela: erro com a lista de pendências
      else sem pendências
        U-->>Ctrl: false
        Ctrl-->>Tela: dadosUsuario
      end
    end
  end
```

**Parte 2 — Registro dos exemplares e confirmação (passos 5 a 9)**

```mermaid
sequenceDiagram
  actor Bib as Bibliotecário
  participant Tela as :TelaEmprestimo
  participant Ctrl as :Controlador<br/>RealizarEmprestimo
  participant U as :Usuario
  participant Ex as :Exemplar
  participant Emp as :Emprestimo
  participant Mail as :EmailGateway
  Note over Bib,Tela: Passos 5 a 7
  loop para cada exemplar
    Bib->>Tela: informarExemplar(tombo)
    Tela->>Ctrl: adicionarExemplar(tombo)
    Ctrl->>Ex: estaDisponivel()
    Ex-->>Ctrl: true
    Ctrl->>U: qtdEmprestimosAtivos()
    U-->>Ctrl: qtd
    opt qtd >= limite() (FE03)
      Ctrl-->>Tela: erro "Limite atingido"
    end
    Ctrl-->>Tela: dataPrevista
  end
  Bib->>Tela: confirmar()
  Tela->>Ctrl: confirmarEmprestimo()
  Ctrl->>Emp: create(usuario)
  loop para cada exemplar
    Ctrl->>Emp: adicionarItem(ex)
    Ctrl->>Ex: emprestar()
  end
  Ctrl->>Mail: enviarComprovante(emprestimo)
  Ctrl-->>Tela: emprestimo
  Tela-->>Bib: comprovante
```

#### 4.1.3 Diagrama de Comunicação

As mensagens são numeradas hierarquicamente (1, 1.1, 1.1.1…) e ligam os mesmos objetos do diagrama de sequência.

```mermaid
flowchart LR
  Bib([Bibliotecário])
  Tela[":TelaEmprestimo"]
  Ctrl[":ControladorRealizar<br/>Emprestimo"]
  Sigaa[":SigaaGateway"]
  U[":Usuario"]
  Ex[":Exemplar"]
  Emp[":Emprestimo"]
  Mail[":EmailGateway"]
  Bib -->|"1: informarUsuario(m)<br/>2: informarExemplar(t)<br/>3: confirmar()"| Tela
  Tela -->|"1.1: identificarUsuario(m)<br/>2.1: adicionarExemplar(t)<br/>3.1: confirmarEmprestimo()"| Ctrl
  Ctrl -->|"1.1.1: consultarVinculo(m)"| Sigaa
  Ctrl -->|"1.1.2: possuiPendencia()<br/>2.1.2: qtdEmprestimosAtivos()"| U
  Ctrl -->|"2.1.1: estaDisponivel()<br/>3.1.3: emprestar()"| Ex
  Ctrl -->|"3.1.1: create(usuario)<br/>3.1.2: adicionarItem(ex)"| Emp
  Ctrl -->|"3.1.4: enviarComprovante(e)"| Mail
  classDef obj fill:#eef2f7,stroke:#555,color:#000
  class Tela,Ctrl,Sigaa,U,Ex,Emp,Mail obj
```

### 4.2 UC02 — Realizar Devolução ([Claude])

> Implementado na v1.1.

#### 4.2.1 VCP — Visão de Classes Participantes

O caso de uso estendido Calcular Multa aparece como a classe de controle `CalculadoraMulta`, chamada pelo controlador só quando há atraso.

```mermaid
classDiagram
  direction LR
  class TelaDevolucao {
    <<boundary>>
    +informarExemplar(tombo)
    +removerExemplar(tombo)
    +confirmar()
    +exibirResumo(resumo)
  }
  class EmailGateway {
    <<boundary>>
    +enviarComprovanteDevolucao(usuario, itens, multas)
    +avisarReservaDisponivel(Reserva r)
  }
  class ControladorRealizarDevolucao {
    <<control>>
    +localizarItem(tombo) ItemEmprestimo
    +confirmarDevolucao() Resumo
  }
  class CalculadoraMulta {
    <<control>>
    +calcular(ItemEmprestimo item, Date hoje) Multa
  }
  class ItemEmprestimo {
    <<entity>>
    -Date dataPrevista
    -Date dataDevolucao
    +diasAtraso(Date hoje) int
    +registrarDevolucao(Date hoje)
  }
  class Emprestimo {
    <<entity>>
    -Date dataEmprestimo
  }
  class Usuario {
    <<entity>>
    -String nome
    -String email
  }
  class Exemplar {
    <<entity>>
    -String tombo
    -SituacaoExemplar situacao
    +liberar()
    +separarPara(Reserva r)
  }
  class Obra {
    <<entity>>
    -String titulo
    +proximaReserva() Reserva
  }
  class Reserva {
    <<entity>>
    -DateTime disponivelAte
    -SituacaoReserva situacao
    +disponibilizar(Exemplar ex, DateTime ate)
  }
  class Multa {
    <<entity>>
    -int diasAtraso
    -Decimal valor
    -SituacaoMulta situacao
  }
  TelaDevolucao --> ControladorRealizarDevolucao
  ControladorRealizarDevolucao --> ItemEmprestimo
  ControladorRealizarDevolucao --> Exemplar
  ControladorRealizarDevolucao --> Obra
  ControladorRealizarDevolucao --> Reserva
  ControladorRealizarDevolucao --> CalculadoraMulta
  ControladorRealizarDevolucao --> EmailGateway
  CalculadoraMulta --> Multa
  Usuario "1" -- "0..*" Emprestimo : realiza
  Emprestimo "1" *-- "1..*" ItemEmprestimo
  ItemEmprestimo "0..*" --> "1" Exemplar
  Exemplar "1..*" --> "1" Obra : é cópia de
  Reserva "0..*" --> "1" Obra : reserva
  Reserva "0..*" --> "0..1" Exemplar : separado
  Multa "0..1" --> "1" ItemEmprestimo : gerada por
```

#### 4.2.2 Diagrama de Sequência

```mermaid
sequenceDiagram
  actor Bib as Bibliotecário
  participant Tela as :TelaDevolucao
  participant Ctrl as :Controlador<br/>RealizarDevolucao
  participant It as :ItemEmprestimo
  participant Calc as :CalculadoraMulta
  participant Ob as :Obra
  participant Res as :Reserva
  participant Ex as :Exemplar
  participant Mail as :EmailGateway
  Note over Bib,Tela: Passos 3 a 5
  loop para cada exemplar
    Bib->>Tela: informarExemplar(tombo)
    Tela->>Ctrl: localizarItem(tombo)
    alt sem empréstimo ativo (FE01, FE02)
      Ctrl-->>Tela: erro com o motivo
    else empréstimo ativo
      Ctrl->>It: diasAtraso(hoje)
      It-->>Ctrl: dias
      Ctrl-->>Tela: item (usuário, título, atraso)
    end
  end
  Bib->>Tela: confirmar()
  Tela->>Ctrl: confirmarDevolucao()
  loop para cada item
    Ctrl->>It: registrarDevolucao(hoje)
    opt dias > 0 (FA01, «extend» Calcular Multa)
      Ctrl->>Calc: calcular(item, hoje)
      Calc-->>Ctrl: multa
    end
    Ctrl->>Ob: proximaReserva()
    alt há reserva aguardando (FA02)
      Ob-->>Ctrl: reserva
      Ctrl->>Res: disponibilizar(ex, agora + 48h)
      Ctrl->>Ex: separarPara(reserva)
      Ctrl->>Mail: avisarReservaDisponivel(reserva)
    else fila vazia
      Ob-->>Ctrl: nenhuma
      Ctrl->>Ex: liberar()
    end
  end
  Ctrl->>Mail: enviarComprovanteDevolucao(usuario, itens, multas)
  Ctrl-->>Tela: resumo
  Tela-->>Bib: devolvidos, multas e exemplares a separar
```

#### 4.2.3 Diagrama de Comunicação

```mermaid
flowchart LR
  Bib([Bibliotecário])
  Tela[":TelaDevolucao"]
  Ctrl[":ControladorRealizar<br/>Devolucao"]
  It[":ItemEmprestimo"]
  Calc[":CalculadoraMulta"]
  Ob[":Obra"]
  Res[":Reserva"]
  Ex[":Exemplar"]
  Mail[":EmailGateway"]
  Bib -->|"1: informarExemplar(t)<br/>2: confirmar()"| Tela
  Tela -->|"1.1: localizarItem(t)<br/>2.1: confirmarDevolucao()"| Ctrl
  Ctrl -->|"1.1.1: diasAtraso(hoje)<br/>2.1.1: registrarDevolucao(hoje)"| It
  Ctrl -->|"2.1.2: calcular(item, hoje)"| Calc
  Ctrl -->|"2.1.3: proximaReserva()"| Ob
  Ctrl -->|"2.1.4: disponibilizar(ex, ate)"| Res
  Ctrl -->|"2.1.5: separarPara(r)<br/>2.1.6: liberar()"| Ex
  Ctrl -->|"2.1.7: avisarReservaDisponivel(r)<br/>2.1.8: enviarComprovanteDevolucao(...)"| Mail
  classDef obj fill:#eef2f7,stroke:#555,color:#000
  class Tela,Ctrl,It,Calc,Ob,Res,Ex,Mail obj
```

> As mensagens 2.1.4 e 2.1.5 só ocorrem quando há fila (FA02); a 2.1.6 só quando não há.

### 4.3 UC03 — Reservar Exemplar ([Claude])

> Implementado na v1.1. O controlador é `reservaService` (seção 5.2.3).

#### 4.3.1 VCP — Visão de Classes Participantes

```mermaid
classDiagram
  direction LR
  class TelaReserva {
    <<boundary>>
    +selecionarObra(obraId)
    +solicitarReserva()
    +confirmar()
    +cancelar(reservaId)
  }
  class SigaaGateway {
    <<boundary>>
    +consultarVinculo(matricula) Vinculo
  }
  class EmailGateway {
    <<boundary>>
    +enviarConfirmacaoReserva(Reserva r, int posicao)
  }
  class ControladorReservarExemplar {
    <<control>>
    +consultarObra(obraId) Obra
    +solicitarReserva(obraId) int
    +confirmarReserva() Reserva
    +cancelarReserva(reservaId)
  }
  class Usuario {
    <<entity>>
    -String matricula
    -Categoria categoria
    +possuiPendencia() Boolean
    +temReservaAtiva(Obra o) Boolean
    +temExemplarEmprestado(Obra o) Boolean
  }
  class Obra {
    <<entity>>
    -String titulo
    -String autor
    +exemplaresDisponiveis() int
    +somenteConsultaLocal() Boolean
    +tamanhoDaFila() int
  }
  class Exemplar {
    <<entity>>
    -SituacaoExemplar situacao
    -Boolean consultaLocal
  }
  class Reserva {
    <<entity>>
    -DateTime dataReserva
    -DateTime disponivelAte
    -SituacaoReserva situacao
    +cancelar()
  }
  TelaReserva --> ControladorReservarExemplar
  ControladorReservarExemplar --> SigaaGateway
  ControladorReservarExemplar --> EmailGateway
  ControladorReservarExemplar --> Usuario
  ControladorReservarExemplar --> Obra
  ControladorReservarExemplar --> Reserva
  Obra "1" -- "1..*" Exemplar : possui
  Usuario "1" -- "0..*" Reserva : faz
  Reserva "0..*" --> "1" Obra : reserva
  Reserva "0..*" --> "0..1" Exemplar : separado
```

#### 4.3.2 Diagrama de Sequência

```mermaid
sequenceDiagram
  actor Us as Usuário
  participant Tela as :TelaReserva
  participant Ctrl as :Controlador<br/>ReservarExemplar
  participant Sigaa as :SigaaGateway
  participant U as :Usuario
  participant Ob as :Obra
  participant Res as :Reserva
  participant Mail as :EmailGateway
  Us->>Tela: selecionarObra(obraId)
  Tela->>Ctrl: consultarObra(obraId)
  Ctrl-->>Tela: obra (disponíveis, emprestados, fila)
  Us->>Tela: solicitarReserva()
  Tela->>Ctrl: solicitarReserva(obraId)
  Ctrl->>Sigaa: consultarVinculo(matricula)
  alt SIGAA indisponível ou vínculo inativo (FE03, FE01)
    Sigaa-->>Ctrl: falha / inativo
    Ctrl-->>Tela: erro
  else vínculo ativo
    Sigaa-->>Ctrl: vinculo
    Ctrl->>U: possuiPendencia()
    alt com pendências (FE02)
      U-->>Ctrl: true
      Ctrl-->>Tela: erro com as pendências
    else sem pendências
      U-->>Ctrl: false
      Ctrl->>Ob: somenteConsultaLocal()
      Ctrl->>Ob: exemplaresDisponiveis()
      alt há exemplar na estante (FA01) ou só consulta local (FE04)
        Ctrl-->>Tela: aviso "retire no balcão" / "não reservável"
      else nenhum disponível
        Ctrl->>U: temReservaAtiva(obra)
        Ctrl->>U: temExemplarEmprestado(obra)
        opt já reservada ou emprestada (FE05)
          Ctrl-->>Tela: erro com o motivo
        end
        Ctrl->>Ob: tamanhoDaFila()
        Ob-->>Ctrl: n
        Ctrl-->>Tela: posição n + 1
      end
    end
  end
  Us->>Tela: confirmar()
  Tela->>Ctrl: confirmarReserva()
  Ctrl->>Res: create(usuario, obra, AGUARDANDO)
  Ctrl->>Mail: enviarConfirmacaoReserva(reserva, posicao)
  Ctrl-->>Tela: reserva
  Tela-->>Us: reserva confirmada e posição na fila
```

#### 4.3.3 Diagrama de Comunicação

```mermaid
flowchart LR
  Us([Usuário])
  Tela[":TelaReserva"]
  Ctrl[":ControladorReservar<br/>Exemplar"]
  Sigaa[":SigaaGateway"]
  U[":Usuario"]
  Ob[":Obra"]
  Res[":Reserva"]
  Mail[":EmailGateway"]
  Us -->|"1: selecionarObra(id)<br/>2: solicitarReserva()<br/>3: confirmar()"| Tela
  Tela -->|"1.1: consultarObra(id)<br/>2.1: solicitarReserva(id)<br/>3.1: confirmarReserva()"| Ctrl
  Ctrl -->|"2.1.1: consultarVinculo(m)"| Sigaa
  Ctrl -->|"2.1.2: possuiPendencia()<br/>2.1.5: temReservaAtiva(o)<br/>2.1.6: temExemplarEmprestado(o)"| U
  Ctrl -->|"2.1.3: somenteConsultaLocal()<br/>2.1.4: exemplaresDisponiveis()<br/>2.1.7: tamanhoDaFila()"| Ob
  Ctrl -->|"3.1.1: create(usuario, obra)"| Res
  Ctrl -->|"3.1.2: enviarConfirmacaoReserva(r, pos)"| Mail
  classDef obj fill:#eef2f7,stroke:#555,color:#000
  class Tela,Ctrl,Sigaa,U,Ob,Res,Mail obj
```

### 4.4 UC04 — Renovar Empréstimo ([Claude])

> Implementado na v1.1. O controlador é `renovacaoService` (seção 5.2.4).

#### 4.4.1 VCP — Visão de Classes Participantes

```mermaid
classDiagram
  direction LR
  class TelaRenovacao {
    <<boundary>>
    +listarEmprestimos()
    +selecionarItens(ids)
    +renovar()
  }
  class SigaaGateway {
    <<boundary>>
    +consultarVinculo(matricula) Vinculo
  }
  class EmailGateway {
    <<boundary>>
    +enviarComprovanteRenovacao(usuario, itens)
  }
  class ControladorRenovarEmprestimo {
    <<control>>
    +listarItensAtivos(matricula) ItemEmprestimo[]
    +renovar(ids) ResultadoRenovacao
  }
  class Usuario {
    <<entity>>
    -String matricula
    -Categoria categoria
    +possuiPendencia() Boolean
    +prazo() int
  }
  class ItemEmprestimo {
    <<entity>>
    -Date dataPrevista
    -int renovacoes
    +podeRenovar(int maximo) Boolean
    +renovar(Date novaData)
  }
  class Exemplar {
    <<entity>>
    -String tombo
  }
  class Obra {
    <<entity>>
    -String titulo
    +possuiReservaAguardando() Boolean
  }
  class Reserva {
    <<entity>>
    -SituacaoReserva situacao
  }
  TelaRenovacao --> ControladorRenovarEmprestimo
  ControladorRenovarEmprestimo --> SigaaGateway
  ControladorRenovarEmprestimo --> EmailGateway
  ControladorRenovarEmprestimo --> Usuario
  ControladorRenovarEmprestimo --> ItemEmprestimo
  ControladorRenovarEmprestimo --> Obra
  ItemEmprestimo "0..*" --> "1" Exemplar
  Exemplar "1..*" --> "1" Obra : é cópia de
  Reserva "0..*" --> "1" Obra : reserva
```

#### 4.4.2 Diagrama de Sequência

```mermaid
sequenceDiagram
  actor Us as Usuário
  participant Tela as :TelaRenovacao
  participant Ctrl as :Controlador<br/>RenovarEmprestimo
  participant Sigaa as :SigaaGateway
  participant U as :Usuario
  participant It as :ItemEmprestimo
  participant Ob as :Obra
  participant Mail as :EmailGateway
  Us->>Tela: listarEmprestimos()
  Tela->>Ctrl: listarItensAtivos(matricula)
  Ctrl->>Sigaa: consultarVinculo(matricula)
  alt SIGAA indisponível ou vínculo inativo (FE03, FE01)
    Ctrl-->>Tela: erro
  else vínculo ativo
    Ctrl->>U: possuiPendencia()
    alt com pendências (FE02)
      Ctrl-->>Tela: erro com as pendências
    else sem pendências
      Ctrl-->>Tela: itens ativos
    end
  end
  Us->>Tela: selecionarItens(ids)
  Us->>Tela: renovar()
  Tela->>Ctrl: renovar(ids)
  loop para cada item selecionado
    Ctrl->>It: podeRenovar(maximo)
    Ctrl->>Ob: possuiReservaAguardando()
    alt limite atingido ou obra reservada (FA01, FE04, FE05)
      Ctrl->>Ctrl: registrar recusa com o motivo
    else pode renovar
      Ctrl->>U: prazo()
      Ctrl->>Ctrl: novaData = max(dataPrevista, hoje + prazo)
      Ctrl->>It: renovar(novaData)
    end
  end
  opt algum item renovado
    Ctrl->>Mail: enviarComprovanteRenovacao(usuario, renovados)
  end
  Ctrl-->>Tela: renovados e recusados
  Tela-->>Us: novas datas e motivos das recusas
```

#### 4.4.3 Diagrama de Comunicação

```mermaid
flowchart LR
  Us([Usuário])
  Tela[":TelaRenovacao"]
  Ctrl[":ControladorRenovar<br/>Emprestimo"]
  Sigaa[":SigaaGateway"]
  U[":Usuario"]
  It[":ItemEmprestimo"]
  Ob[":Obra"]
  Mail[":EmailGateway"]
  Us -->|"1: listarEmprestimos()<br/>2: renovar()"| Tela
  Tela -->|"1.1: listarItensAtivos(m)<br/>2.1: renovar(ids)"| Ctrl
  Ctrl -->|"1.1.1: consultarVinculo(m)"| Sigaa
  Ctrl -->|"1.1.2: possuiPendencia()<br/>2.1.3: prazo()"| U
  Ctrl -->|"2.1.1: podeRenovar(max)<br/>2.1.4: renovar(novaData)"| It
  Ctrl -->|"2.1.2: possuiReservaAguardando()"| Ob
  Ctrl -->|"2.1.5: enviarComprovanteRenovacao(...)"| Mail
  classDef obj fill:#eef2f7,stroke:#555,color:#000
  class Tela,Ctrl,Sigaa,U,It,Ob,Mail obj
```

### 4.5 Consistência entre os Modelos

Toda mensagem do diagrama de interação deve existir como operação na classe que a recebe, na VCP. A última coluna mostra onde a operação foi implementada.

| UC | Mensagem (Sequência) | Classe receptora (VCP) | Operação existe? | Implementação (MVP) |
|:--:|----------------------|------------------------|:----------------:|---------------------|
| UC01 | `identificarUsuario(matricula)` | `ControladorRealizarEmprestimo` | Sim | `emprestimoService.identificarUsuario` |
| UC01 | `consultarVinculo(matricula)` | `SigaaGateway` | Sim | `vinculoGateway.consultarVinculo` |
| UC01 | `possuiPendencia()` | `Usuario` | Sim | `situacaoUsuarioService.pendencias` |
| UC01 | `adicionarExemplar(tombo)` | `ControladorRealizarEmprestimo` | Sim | `emprestimoService.adicionarExemplar` |
| UC01 | `estaDisponivel()` | `Exemplar` | Sim | validação de `situacao` e `consulta_local` em `emprestimoService` |
| UC01 | `qtdEmprestimosAtivos()` | `Usuario` | Sim | `emprestimoRepository.contarAtivos` |
| UC01 | `confirmarEmprestimo()` | `ControladorRealizarEmprestimo` | Sim | `emprestimoService.confirmar` |
| UC01 | `adicionarItem(ex)` | `Emprestimo` | Sim | `emprestimoRepository.adicionarItem` |
| UC01 | `emprestar()` | `Exemplar` | Sim | `exemplarRepository.marcarEmprestado` |
| UC01 | `enviarComprovante(e)` | `EmailGateway` | Sim | `notificacaoGateway.enviarComprovante` |
| UC02 | `localizarItem(tombo)` | `ControladorRealizarDevolucao` | Sim | `devolucaoService.consultarItem` |
| UC02 | `diasAtraso(hoje)` | `ItemEmprestimo` | Sim | `model/multa.js#diasAtraso` |
| UC02 | `confirmarDevolucao()` | `ControladorRealizarDevolucao` | Sim | `devolucaoService.confirmar` |
| UC02 | `registrarDevolucao(hoje)` | `ItemEmprestimo` | Sim | `emprestimoRepository.registrarDevolucao` |
| UC02 | `calcular(item, hoje)` | `CalculadoraMulta` | Sim | `model/multa.js#valorMulta` + `multaRepository.criar` |
| UC02 | `proximaReserva()` | `Obra` | Sim | `reservaRepository.proximaAguardando` |
| UC02 | `disponibilizar(ex, ate)` | `Reserva` | Sim | `reservaRepository.disponibilizar` |
| UC02 | `separarPara(r)`, `liberar()` | `Exemplar` | Sim | `exemplarRepository.marcarReservado`, `marcarDisponivel` |
| UC02 | `avisarReservaDisponivel(r)`, `enviarComprovanteDevolucao(...)` | `EmailGateway` | Sim | `notificacaoGateway` |
| UC03 | `consultarObra(obraId)` | `ControladorReservarExemplar` | Sim | `reservaService.listarObras` + `obraRepository.buscar` |
| UC03 | `solicitarReserva(obraId)` | `ControladorReservarExemplar` | Sim | `reservaService.previa` |
| UC03 | `consultarVinculo(m)`, `possuiPendencia()` | `SigaaGateway`, `Usuario` | Sim | existente: `situacaoUsuarioService.verificar` |
| UC03 | `somenteConsultaLocal()`, `exemplaresDisponiveis()`, `tamanhoDaFila()` | `Obra` | Sim | `obraRepository.resumo` |
| UC03 | `temReservaAtiva(o)`, `temExemplarEmprestado(o)` | `Usuario` | Sim | `reservaRepository.ativaDoUsuario`, `emprestimoRepository.ativoDaObra` |
| UC03 | `confirmarReserva()`, `create(usuario, obra)` | `ControladorReservarExemplar`, `Reserva` | Sim | `reservaService.reservar` + `reservaRepository.criar` |
| UC03 | `enviarConfirmacaoReserva(r, pos)` | `EmailGateway` | Sim | `notificacaoGateway.enviarConfirmacaoReserva` |
| UC04 | `listarItensAtivos(m)` | `ControladorRenovarEmprestimo` | Sim | `renovacaoService.listar` |
| UC04 | `renovar(ids)` | `ControladorRenovarEmprestimo` | Sim | `renovacaoService.renovar` |
| UC04 | `podeRenovar(max)`, `renovar(novaData)` | `ItemEmprestimo` | Sim | `emprestimoRepository.renovar` (com `renovacoes < max` no `WHERE`) |
| UC04 | `possuiReservaAguardando()` | `Obra` | Sim | `reservaRepository.existeAguardando` |
| UC04 | `prazo()` | `Usuario` | Sim | existente: `parametroService.prazo` + `model/calendario.js` |
| UC04 | `enviarComprovanteRenovacao(...)` | `EmailGateway` | Sim | `notificacaoGateway.enviarComprovanteRenovacao` |

> **Nota de projeto:** a API não guarda estado entre requisições (ADR-03). Por isso, no projeto, `adicionarExemplar` e `confirmar` recebem também a matrícula e a lista de tombos que estão na tela: `adicionarExemplar(matricula, tombos, tombo)` e `confirmar(matricula, tombos, bibliotecario)`. A VCP, que é um modelo de análise, mantém as assinaturas originais.

---

## 5. Arquitetura do Projeto

A arquitetura segue o padrão MVC, separado em duas aplicações: um **frontend React** (View) e uma **API REST em Node.js + Express** (Controller e Model), com os dados num **PostgreSQL**. As classes de controle da VCP reaparecem como rotas (Controller) e serviços (Model, lógica); as entidades viram tabelas e repositórios (Model, persistência). Os três componentes rodam em contêineres Docker orquestrados pelo `docker-compose.yml` (seção 5.7).

### 5.1 Diagrama de Pacotes

```mermaid
flowchart TB
  subgraph FRONT["frontend (React + Vite)"]
    direction TB
    V["pages<br/>(Login, Emprestimo)"]
    A["api.js<br/>(cliente HTTP)"]
  end
  subgraph BACK["backend/src (Node.js + Express)"]
    direction TB
    C["routes"]
    S["services"]
    R["repositories"]
    I["integration"]
    D["db<br/>(PostgreSQL, migrações)"]
    M["model"]
  end
  V -.-> A
  A -.->|"HTTP JSON /api"| C
  C -.-> S
  S -.-> R
  S -.-> I
  S -.-> M
  R -.-> D
  I -.-> M
  classDef p fill:#eef2f7,stroke:#444,color:#000
  class V,A,C,S,R,I,D,M p
```

| Pacote | Responsabilidade | Camada MVC |
|--------|------------------|------------|
| `frontend/src/pages` | Telas React (login e balcão de empréstimo); a lista de exemplares em construção fica no estado do componente. Propostas na v1.1: `Devolucao`, `Acervo`, `MinhasReservas` e `MeusEmprestimos`. | View |
| `frontend/src/api.js` | Chamadas `fetch` à API, com tratamento do formato de erro `{codigo, mensagem}`. | View (infraestrutura) |
| `backend/src/routes` | Recebe as requisições HTTP, aplica a autorização por papel e chama os serviços. | Controller |
| `backend/src/services` | Regras de negócio (RN01, RN02, RN03, RN05, RN08); orquestra cada UC. | Model (lógica) |
| `backend/src/repositories` | Acesso a dados com SQL parametrizado; cada repositório recebe o pool ou o cliente de uma transação. | Model (persistência) |
| `backend/src/db` | Pool de conexões PostgreSQL (`pg`), transações (`BEGIN/COMMIT`), migrações versionadas e dados de exemplo. | Model (persistência) |
| `backend/src/integration` | Acesso ao SIGAA e ao serviço de e-mail, com implementações reais e falsas. | Infraestrutura |
| `backend/src/model` | Funções de domínio puras (calendário de prazos), categorias e erros de negócio. Proposta na v1.1: `multa.js` (RN04). | Model (domínio) |
| `backend/src/jobs` | Rotinas agendadas dentro da API, como a expiração de reservas (P-07). | Model (lógica) |

> Regra de dependência: as setas só descem. O pacote `model` não depende de nenhum outro, `routes` nunca acessa `repositories` diretamente e o frontend só conhece a API HTTP. O arquivo `backend/src/container.js` liga as camadas na partida e permite trocar o banco, o SIGAA e o e-mail nos testes.

### 5.2 Diagrama de Classes e Interfaces

#### 5.2.1 UC01 — Realizar Empréstimo

Em JavaScript, cada "classe" é um módulo que exporta uma função fábrica (`criarXxx(dependências)`), e as interfaces são contratos de objeto (mesmo conjunto de funções). O estereótipo «module» indica isso.

```mermaid
classDiagram
  direction TB
  namespace frontend {
    class EmprestimoPage {
      <<module>>
      -usuario
      -itens
      +identificar()
      +adicionar()
      +remover(tombo)
      +confirmar()
    }
  }
  namespace routes {
    class rotasEmprestimos {
      <<module>>
      +POST /api/emprestimos/usuario
      +POST /api/emprestimos/exemplar
      +POST /api/emprestimos
    }
    class rotasAuth {
      <<module>>
      +POST /api/login
      +POST /api/logout
      +GET /api/me
    }
  }
  namespace services {
    class emprestimoService {
      <<module>>
      +identificarUsuario(matricula) DadosUsuario
      +adicionarExemplar(matricula, tombos, tombo) Item
      +confirmar(matricula, tombos, bibliotecario) Emprestimo
    }
    class situacaoUsuarioService {
      <<module>>
      +verificar(matricula) Usuario
      +pendencias(usuario) Pendencia[]
    }
    class parametroService {
      <<module>>
      +limite(categoria) int
      +prazo(categoria) int
    }
  }
  namespace repositories {
    class usuarioRepository { <<module>> }
    class exemplarRepository { <<module>> }
    class emprestimoRepository { <<module>> }
    class reservaRepository { <<module>> }
    class multaRepository { <<module>> }
    class parametroRepository { <<module>> }
  }
  namespace integration {
    class VinculoGateway {
      <<interface>>
      +consultarVinculo(matricula) Vinculo
    }
    class NotificacaoGateway {
      <<interface>>
      +enviarComprovante(e)
    }
    class sigaaRest
    class sigaaFake
    class emailNodemailer
    class emailConsole
  }
  namespace model {
    class calendario {
      <<module>>
      +dataPrevista(data, dias) String
    }
    class RegraNegocioError
  }
  EmprestimoPage ..> rotasEmprestimos : HTTP JSON
  rotasEmprestimos --> emprestimoService
  emprestimoService --> situacaoUsuarioService
  emprestimoService --> parametroService
  emprestimoService --> exemplarRepository
  emprestimoService --> emprestimoRepository
  emprestimoService --> reservaRepository
  emprestimoService --> NotificacaoGateway
  situacaoUsuarioService --> VinculoGateway
  situacaoUsuarioService --> usuarioRepository
  situacaoUsuarioService --> multaRepository
  situacaoUsuarioService --> emprestimoRepository
  parametroService --> parametroRepository
  VinculoGateway <|.. sigaaRest
  VinculoGateway <|.. sigaaFake
  NotificacaoGateway <|.. emailNodemailer
  NotificacaoGateway <|.. emailConsole
  emprestimoService ..> calendario
  emprestimoService ..> RegraNegocioError
```

| Elemento do diagrama | Arquivo |
|----------------------|---------|
| `EmprestimoPage` | `frontend/src/pages/Emprestimo.jsx` |
| `rotasEmprestimos`, `rotasAuth` | `backend/src/routes/emprestimos.js`, `auth.js` (+ `seguranca.js`) |
| `emprestimoService`, `situacaoUsuarioService`, `parametroService` | `backend/src/services/*.js` |
| Repositórios | `backend/src/repositories/*.js` |
| `VinculoGateway` (`sigaaRest`, `sigaaFake`) | `backend/src/integration/vinculoGateway.js`, `sigaaFake.js` |
| `NotificacaoGateway` (`emailNodemailer`, `emailConsole`) | `backend/src/integration/notificacaoGateway.js` |
| `calendario`, `RegraNegocioError` | `backend/src/model/calendario.js`, `erros.js` |

#### 5.2.2 UC02 — Realizar Devolução ([Claude])

Implementado na v1.1. Segue o mesmo padrão do UC01: os módulos criados para o UC02 estão marcados com «novo»; os demais já existiam e ganharam funções.

```mermaid
classDiagram
  direction TB
  class DevolucaoPage {
    <<novo>>
    -itens
    +adicionar()
    +remover(tombo)
    +confirmar()
  }
  class rotasDevolucoes {
    <<novo>>
    +POST /api/devolucoes/exemplar
    +POST /api/devolucoes
  }
  class devolucaoService {
    <<novo>>
    +consultarItem(tombos, tombo) ItemDevolucao
    +confirmar(tombos, bibliotecario) Resumo
  }
  class multa {
    <<novo>>
    +diasAtraso(dataPrevista, hoje) int
    +valorMulta(dias, valorDia) Decimal
  }
  class emprestimoRepository {
    <<module>>
    +itemAtivoPorTombo(tombo)
    +registrarDevolucao(itemId, data)
  }
  class multaRepository {
    <<module>>
    +criar(usuarioId, itemId, dias, valor)
  }
  class reservaRepository {
    <<module>>
    +proximaAguardando(obraId)
    +disponibilizar(id, exemplarId, ate)
  }
  class exemplarRepository {
    <<module>>
    +marcarDisponivel(id)
    +marcarReservado(id)
  }
  class parametroService {
    <<module>>
    +valorMultaDia() Decimal
    +horasReserva() int
  }
  class NotificacaoGateway {
    <<interface>>
    +enviarComprovanteDevolucao(usuario, itens, multas)
    +avisarReservaDisponivel(reserva)
  }
  DevolucaoPage ..> rotasDevolucoes : HTTP JSON
  rotasDevolucoes --> devolucaoService
  devolucaoService ..> multa
  devolucaoService --> emprestimoRepository
  devolucaoService --> multaRepository
  devolucaoService --> reservaRepository
  devolucaoService --> exemplarRepository
  devolucaoService --> parametroService
  devolucaoService --> NotificacaoGateway
```

| Elemento | Arquivo |
|----------|---------|
| `DevolucaoPage` | `frontend/src/pages/Devolucao.jsx` |
| `rotasDevolucoes` | `backend/src/routes/devolucoes.js` (papel `BIBLIOTECARIO`) |
| `devolucaoService` | `backend/src/services/devolucaoService.js` |
| `multa` | `backend/src/model/multa.js` (funções puras, como `calendario.js`) |

#### 5.2.3 UC03 — Reservar Exemplar ([Claude])

Implementado na v1.1. Reutiliza `situacaoUsuarioService` (o mesmo «include» do UC01). O login do usuário passa pelo SIGAA (P-05, P-11), e a expiração das reservas é feita por uma rotina na própria API (P-07). A passagem de um exemplar livre para a próxima reserva da fila (RN07) fica em `filaReservas.js` e é usada pela devolução (UC02), pelo cancelamento e pela expiração. Para que uma reserva e uma devolução simultâneas da mesma obra não se cruzem, as transações de reserva, devolução, cancelamento, expiração e empréstimo de exemplar reservado travam a linha da obra (`obraRepository.travar`, `SELECT ... FOR UPDATE`), sempre em ordem de id.

```mermaid
classDiagram
  direction TB
  class AcervoPage {
    <<novo>>
    +buscar(texto)
    +reservar(obraId)
  }
  class MinhasReservasPage {
    <<novo>>
    +cancelar(reservaId)
  }
  class rotasReservas {
    <<novo>>
    +GET /api/obras
    +GET /api/reservas/previa
    +POST /api/reservas
    +GET /api/reservas
    +DELETE /api/reservas/:id
  }
  class rotasAuth {
    <<module>>
    +POST /api/usuario/login
  }
  class reservaService {
    <<novo>>
    +listarObras(busca)
    +previa(matricula, obraId) Previa
    +reservar(matricula, obraId) Reserva
    +minhas(matricula) Reserva[]
    +cancelar(matricula, reservaId)
    +expirarVencidas(agora)
  }
  class filaReservas {
    <<novo>>
    +repassarExemplar(repos, exemplar, disponivelAte)
  }
  class devolucaoService {
    <<module>>
  }
  class expirarReservas {
    <<novo>>
    +iniciarExpiracaoDeReservas(servico, intervaloMin)
  }
  class situacaoUsuarioService {
    <<module>>
    +verificar(matricula) Usuario
  }
  class obraRepository {
    <<novo>>
    +buscar(texto)
    +resumo(obraId)
    +travar(obraId)
  }
  class reservaRepository {
    <<module>>
    +criar(usuarioId, obraId, data)
    +ativaDoUsuario(usuarioId, obraId)
    +doUsuario(usuarioId)
    +buscarDoUsuario(id, usuarioId)
    +encerrar(id, situacaoAtual, nova) Boolean
    +vencidas(agora)
  }
  class VinculoGateway {
    <<interface>>
    +consultarVinculo(matricula) Vinculo
    +autenticar(matricula, senha) Vinculo
  }
  class NotificacaoGateway {
    <<interface>>
    +enviarConfirmacaoReserva(reserva, posicao)
  }
  AcervoPage ..> rotasReservas : HTTP JSON
  MinhasReservasPage ..> rotasReservas : HTTP JSON
  rotasReservas --> reservaService
  rotasAuth --> VinculoGateway
  expirarReservas --> reservaService
  reservaService --> situacaoUsuarioService
  reservaService --> obraRepository
  reservaService --> reservaRepository
  reservaService --> filaReservas
  devolucaoService --> filaReservas
  filaReservas --> reservaRepository
  reservaService --> NotificacaoGateway
  situacaoUsuarioService --> VinculoGateway
```

| Elemento | Arquivo |
|----------|---------|
| `AcervoPage`, `MinhasReservasPage` | `frontend/src/pages/Acervo.jsx`, `MinhasReservas.jsx`; login com a aba "Aluno ou servidor" em `Login.jsx` |
| `rotasReservas` | `backend/src/routes/reservas.js` (`/api/reservas` exige o papel `USUARIO`; `/api/obras` aceita `USUARIO` e `BIBLIOTECARIO`) |
| `rotasAuth` | `backend/src/routes/auth.js` (`POST /api/usuario/login`); `seguranca.js` aceita o operador ou o usuário da sessão |
| `reservaService`, `filaReservas` | `backend/src/services/reservaService.js`, `filaReservas.js` |
| `expirarReservas` | `backend/src/jobs/expirarReservas.js`, iniciado em `server.js` |
| `obraRepository` | `backend/src/repositories/obraRepository.js` |
| `VinculoGateway.autenticar` | `backend/src/integration/vinculoGateway.js` (P-11) e `sigaaFake.js` (senha de teste = matrícula) |

#### 5.2.4 UC04 — Renovar Empréstimo ([Claude])

Implementado na v1.1. Reutiliza `situacaoUsuarioService`, `parametroService` e `model/calendario.js` (RN02). A renovação trava as obras dos itens (como no UC03) para que uma reserva criada no meio não deixe passar uma renovação (RN06), e o `UPDATE` só renova item ativo, do próprio usuário e abaixo do limite. Sem nenhum item renovado, a resposta é `422` com o código do motivo (FE04 ou FE05) e a lista `recusados`.

```mermaid
classDiagram
  direction TB
  class MeusEmprestimosPage {
    <<novo>>
    -selecionados
    +renovar()
  }
  class rotasRenovacoes {
    <<novo>>
    +GET /api/meus-emprestimos
    +POST /api/renovacoes
  }
  class renovacaoService {
    <<novo>>
    +listar(matricula) Item[]
    +renovar(matricula, itemIds) Resultado
  }
  class situacaoUsuarioService {
    <<module>>
    +verificar(matricula) Usuario
  }
  class parametroService {
    <<module>>
    +prazo(categoria) int
    +maximoRenovacoes() int
  }
  class calendario {
    <<module>>
    +dataPrevista(data, dias) String
  }
  class emprestimoRepository {
    <<module>>
    +itensAtivosDoUsuario(usuarioId)
    +renovar(itemId, usuarioId, novaData, maximo) Boolean
  }
  class reservaRepository {
    <<module>>
    +existeAguardando(obraId)
  }
  class NotificacaoGateway {
    <<interface>>
    +enviarComprovanteRenovacao(usuario, itens)
  }
  MeusEmprestimosPage ..> rotasRenovacoes : HTTP JSON
  rotasRenovacoes --> renovacaoService
  renovacaoService --> situacaoUsuarioService
  renovacaoService --> parametroService
  renovacaoService ..> calendario
  renovacaoService --> emprestimoRepository
  renovacaoService --> reservaRepository
  renovacaoService --> NotificacaoGateway
```

| Elemento | Arquivo |
|----------|---------|
| `MeusEmprestimosPage` | `frontend/src/pages/MeusEmprestimos.jsx` |
| `rotasRenovacoes` | `backend/src/routes/renovacoes.js` (papel `USUARIO`) |
| Coluna `renovacoes` | `backend/src/db/migrations/003_renovacoes.sql` |
| `renovacaoService` | `backend/src/services/renovacaoService.js` |

### 5.3 Padrão MVC

| UC | View | Controller | Model (Service e entidades) |
|----|------|------------|-----------------------------|
| UC01 Realizar Empréstimo | `frontend/src/pages/Emprestimo.jsx` | `backend/src/routes/emprestimos.js` | `emprestimoService`, `situacaoUsuarioService`, `parametroService`; tabelas `usuario`, `exemplar`, `obra`, `emprestimo`, `item_emprestimo` |
| UC02 Realizar Devolução | `frontend/src/pages/Devolucao.jsx` | `backend/src/routes/devolucoes.js` | `devolucaoService`, `model/multa.js`, `parametroService`; tabelas `item_emprestimo`, `exemplar`, `multa`, `reserva` |
| UC03 Reservar Exemplar | `frontend/src/pages/Acervo.jsx`, `MinhasReservas.jsx` | `backend/src/routes/reservas.js` | `reservaService`, `filaReservas`, `situacaoUsuarioService`, `jobs/expirarReservas.js`; tabelas `obra`, `exemplar`, `reserva` |
| UC04 Renovar Empréstimo | `frontend/src/pages/MeusEmprestimos.jsx` | `backend/src/routes/renovacoes.js` | `renovacaoService`, `situacaoUsuarioService`, `parametroService`, `model/calendario.js`; tabelas `item_emprestimo`, `reserva` |

**Caminho de uma requisição (UC01, confirmação):** o botão "Confirmar empréstimo" em `Emprestimo.jsx` faz `POST /api/emprestimos` com `{ matricula, tombos }` → o middleware `exigirPapel('BIBLIOTECARIO')` confere a sessão → `rotasEmprestimos` chama `emprestimoService.confirmar()` → o serviço revalida o usuário (SIGAA + pendências) e cada exemplar → numa transação do PostgreSQL (`container.emTransacao`), `emprestimoRepository.criar()`, `adicionarItem()` e `exemplarRepository.marcarEmprestado()` → `COMMIT` → depois da gravação, `notificacaoGateway.enviarComprovante()` → resposta `201` com o comprovante em JSON → a tela mostra o comprovante.

**Rastreabilidade da análise para o projeto:**

| Análise (VCP) | Projeto (arquitetura) |
|---------------|-----------------------|
| `TelaEmprestimo` «boundary» | `frontend/src/pages/Emprestimo.jsx` |
| `ControladorRealizarEmprestimo` «control» | `routes/emprestimos.js` e `services/emprestimoService.js` |
| Verificar Situação do Usuário («include») | `services/situacaoUsuarioService.js` |
| `SigaaGateway` «boundary» | `integration/vinculoGateway.js` (+ `sigaaFake.js`) |
| `EmailGateway` «boundary» | `integration/notificacaoGateway.js` |
| `Usuario`, `Obra`, `Exemplar`, `Emprestimo`, `ItemEmprestimo`, `Reserva`, `Multa` «entity» | Tabelas em `db/migrations/001_schema_inicial.sql` e `repositories/*.js` |

**Contrato da API do UC01:**

| Método e rota | Corpo | Sucesso | Erros de negócio |
|---------------|-------|---------|------------------|
| `POST /api/emprestimos/usuario` | `{ matricula }` | `200 { matricula, nome, categoria, ativos, limite, prazo }` | `422` FE01, FE02 (com `pendencias`); `503` FE05 |
| `POST /api/emprestimos/exemplar` | `{ matricula, tombos, tombo }` | `200 { tombo, titulo, dataPrevista }` | `422` FA01, FE03, FE04, `TOMBO_INEXISTENTE`, `TOMBO_DUPLICADO`, `INDISPONIVEL` |
| `POST /api/emprestimos` | `{ matricula, tombos }` | `201 { id, dataEmprestimo, usuario, itens }` | `422` (os anteriores), `409` `CONFLITO` |

Todas as rotas acima exigem login (`401`) e o papel `BIBLIOTECARIO` (`403`). Formato de erro: `{ "codigo": "FE03", "mensagem": "..." }`.

**Rotas de infraestrutura e autenticação (implementadas):**

| Método e rota | Corpo | Sucesso | Observação |
|---------------|-------|---------|------------|
| `POST /api/login` | `{ login, senha }` | `200 { login, papel }` + cookie de sessão | `401 LOGIN_INVALIDO` |
| `POST /api/logout` | — | `204` | Encerra a sessão |
| `GET /api/me` | — | `200 { login, papel }` | `401` sem sessão |
| `GET /api/saude` | — | `200 { "ok": true }` | Pública; health check do Render (ADR-06) |
| `GET /*` fora de `/api/` | — | `200` com o `index.html` do React | Só com `FRONTEND_DIST` definido (seção 5.8); `/api/*` desconhecida continua `404` em JSON |

**Contratos de UC02, UC03 e UC04 (implementados na v1.1):**

Seguem as mesmas convenções do UC01: API sem estado (ADR-03), erros de negócio com `422` e o mesmo formato `{codigo, mensagem}`, conflito de concorrência com `409`. As rotas do Usuário exigem o papel `USUARIO`, obtido pelo login via SIGAA (P-05).

| UC | Método e rota | Corpo | Sucesso | Erros de negócio |
|:--:|---------------|-------|---------|------------------|
| UC02 | `POST /api/devolucoes/exemplar` | `{ tombos, tombo }` | `200 { tombo, titulo, usuario, dataPrevista, diasAtraso, valorMulta }` | `422` FE01, FE02 |
| UC02 | `POST /api/devolucoes` | `{ tombos }` | `201 { dataDevolucao, itens, multas, separar: [{ tombo, reservadoPara, disponivelAte }] }` | `422` FE01, FE02; `409` `CONFLITO` (FE03) |
| — | `POST /api/usuario/login` | `{ matricula, senha }` | `200 { login, matricula, nome, categoria, papel: "USUARIO" }` + cookie de sessão | `401 LOGIN_INVALIDO`; `503` SIGAA indisponível |
| UC03 | `GET /api/obras?busca=` | — | `200 [{ id, titulo, autor, disponiveis, emprestados, fila, somenteConsultaLocal }]` | — |
| UC03 | `GET /api/reservas/previa?obraId=` | — | `200 { obraId, titulo, posicao }` | `422` FE01, FE02 (com `pendencias`), FE04, FE05, `DISPONIVEL_NA_ESTANTE` (FA01); `404 OBRA_INEXISTENTE`; `503` FE03 |
| UC03 | `POST /api/reservas` | `{ obraId }` | `201 { id, obraId, titulo, posicao, situacao: "AGUARDANDO" }` | `422` (os anteriores); `409` `CONFLITO` |
| UC03 | `GET /api/reservas` | — | `200 [{ id, obraId, titulo, situacao, posicao, dataReserva, disponivelAte }]` | — |
| UC03 | `DELETE /api/reservas/:id` | — | `204` | `404 RESERVA_INEXISTENTE` (inclusive reserva de outro usuário); `422 RESERVA_ENCERRADA` |
| UC04 | `GET /api/meus-emprestimos` | — | `200 [{ itemId, tombo, titulo, dataPrevista, renovacoes, maximo, renovavel, motivo }]` | `422` FE01, FE02; `503` FE03 |
| UC04 | `POST /api/renovacoes` | `{ itens: [itemId] }` | `200 { renovados: [{ itemId, tombo, titulo, dataPrevista, renovacoes }], recusados: [{ itemId, tombo, codigo, mensagem }] }` | `422` FE01, FE02, `ITENS_OBRIGATORIOS`, ou FE04/FE05/`ITEM_INEXISTENTE` quando nenhum item é renovado (com `recusados`); `503` FE03 |

### 5.4 Framework Utilizado

| Camada | Tecnologia |
|--------|------------|
| **Backend** | Node.js 20.12+ com Express 5 (módulos ES) |
| **View** | React 18 com Vite (proxy de `/api` para o backend em desenvolvimento) |
| **Banco de dados** | PostgreSQL 17 (imagem oficial `postgres:17-alpine`), acessado pelo driver `pg`, com migrações SQL numeradas |
| **Autenticação** | `express-session` (cookie de sessão) + senhas com `bcryptjs` |
| **Integração** | `fetch` nativo com tempo-limite de 5 s para o SIGAA; `nodemailer` para e-mail |
| **Testes (backend)** | Executor nativo `node --test` contra um PostgreSQL real (banco `sibi_test`, um schema descartável por ambiente de teste): serviço, API e modo de produção (`producao.test.js`) |
| **Testes e2e (frontend)** | **Jest** (runner) + **Playwright** (Chromium com janela visível, `headless: false`) em `frontend/e2e/`. `npm run test:e2e` recria o banco `sibi_e2e`, gera o build e sobe um backend próprio na porta 3100. `npm run test:e2e:render` roda contra o deploy do Render só os cenários que não gravam no banco (`E2E_BASE_URL` em `e2e/render.env`) |
| **Contêineres** | Docker + Docker Compose: `db` (Postgres), `backend` (`node:22-alpine`) e `frontend` (build Vite servido por `nginx:alpine`) |
| **Produção** | Render (Web Service, Node 22) + Supabase (PostgreSQL gerenciado), em serviço único; ver ADR-06 e seção 5.8 |
| **Build** | npm (`backend/` e `frontend/` independentes); `docker compose up --build` para o sistema completo |

**Como o framework implementa o MVC:**

| Elemento MVC | Mecanismo no framework |
|--------------|------------------------|
| **View** | Componentes React em `frontend/src/pages`, com estado local (`useState`). |
| **Controller** | `express.Router()` em `backend/src/routes`, com handlers `async`; o Express 5 encaminha as exceções ao tratador de erros central (`app.js`). |
| **Model (lógica)** | Módulos de serviço criados por funções fábrica e ligados em `container.js`. |
| **Model (persistência)** | Repositórios com SQL parametrizado (`query(sql, [$1, ...])`) sobre um `pg.Pool`; transações `BEGIN/COMMIT/ROLLBACK` num cliente exclusivo (`db/transacao.js`). |

### 5.5 Registro de Decisões Arquiteturais (ADR)

**ADR-01 — Integração com o SIGAA por interface**

| | |
|---|---|
| **Contexto** | O SIGAA pode ficar indisponível ou mudar sua API, e seu contrato ainda não foi documentado. |
| **Decisão** | Acessar o SIGAA apenas por `consultarVinculo(matricula)` (`integration/vinculoGateway.js`). A implementação é escolhida pela variável `SIGAA_FAKE`: cliente HTTP real ou SIGAA falso com matrículas de teste. |
| **Consequências** | O serviço é testado sem rede, e trocar a integração não afeta as regras de negócio. O contrato HTTP assumido (`GET /vinculos/{matricula}`) precisa ser confirmado com a equipe do SIGAA. |

**ADR-02 — Escolha do framework: Node.js + Express + React**

| | |
|---|---|
| **Contexto** | A v1.0 sugeria Spring Boot e Thymeleaf. A equipe precisa de um MVP simples, com poucos conceitos e sem instalação pesada. |
| **Decisão** | Backend em Node.js com Express e frontend React com Vite, em duas pastas independentes. |
| **Consequências** | Uma só linguagem (JavaScript) no front e no back, e a separação View ↔ Controller fica explícita pela API HTTP. Por outro lado, não há tipagem estática nem um ORM: as regras de dependência entre camadas são mantidas por convenção e revisão de código. |

**ADR-03 — API sem estado e confirmação transacional**

| | |
|---|---|
| **Contexto** | O empréstimo é montado em vários passos (usuário, exemplares, confirmação), e dois balcões podem disputar o mesmo exemplar. |
| **Decisão** | A lista em construção fica no estado do React. Cada chamada envia a matrícula e os tombos. A confirmação revalida tudo e grava numa única transação do PostgreSQL; o exemplar só muda para "Emprestado" se ainda estiver na situação validada (`UPDATE ... WHERE situacao = ...`: o segundo balcão espera o commit do primeiro e não encontra mais a linha), e um índice único parcial impede dois empréstimos ativos do mesmo exemplar. |
| **Consequências** | Não há sessão de "carrinho" no servidor e os testes ficam simples. Recarregar a página perde a lista não confirmada, o que é aceitável no balcão. Um conflito gera HTTP 409 e nada é gravado (pós-condição de falha). |

**ADR-04 — PostgreSQL como banco de dados**

| | |
|---|---|
| **Contexto** | A primeira versão do MVP usava SQLite pela simplicidade. O sistema terá vários balcões e campi acessando ao mesmo tempo, e a v1.0 já sugeria PostgreSQL. |
| **Decisão** | PostgreSQL 17 via driver `pg` (sem ORM). Migrações SQL numeradas, aplicadas pela API na partida e registradas em `schema_migracao`. |
| **Consequências** | Concorrência real entre conexões, transações e índices parciais nativos, e o mesmo banco no desenvolvimento e em produção. Por outro lado, os testes precisam de um Postgres em execução (fornecido pelo compose). |

**ADR-05 — Empacotamento com Docker Compose**

| | |
|---|---|
| **Contexto** | A equipe e os avaliadores precisam subir banco, API e frontend sem instalar PostgreSQL nem configurar cada máquina. |
| **Decisão** | Um `docker-compose.yml` com três serviços: `db` (imagem oficial `postgres:17-alpine`, volume `pgdata`, healthcheck), `backend` (imagem própria `node:22-alpine`) e `frontend` (build do Vite servido por `nginx:alpine`, que repassa `/api` ao backend). A API só sobe depois que o banco está saudável. |
| **Consequências** | Um comando (`docker compose up --build`) sobe o sistema inteiro. O frontend e a API ficam na mesma origem, então o cookie de sessão funciona sem CORS. As credenciais do compose servem só para desenvolvimento; em produção vêm de variáveis de ambiente seguras. |

**ADR-06 — Deploy no Render + Supabase, em serviço único**

| | |
|---|---|
| **Contexto** | A disciplina precisa do sistema acessível pela internet, sem custo, para demonstração e avaliação. O Docker Compose (ADR-05) resolve o ambiente local, mas não há servidor próprio para hospedá-lo. |
| **Decisão** | O banco é o PostgreSQL gerenciado do **Supabase**, acessado pelo **Session pooler**, porque a conexão direta só funciona por IPv6 e o Render só conecta por IPv4. A API e a tela rodam num único **Web Service do Render** (Node 22, plano grátis): o build do React é servido pelo próprio Express (`FRONTEND_DIST`), na mesma origem da API. Tudo é ligado por variáveis de ambiente que ficam desligadas por padrão (seção 5.8), e o Render usa `GET /api/saude` como health check. As migrações rodam na partida, então cada deploy atualiza o schema. |
| **Consequências** | Cada `git push` publica uma versão nova, com HTTPS automático, e o ambiente local e o Docker não mudam. Limitações do plano grátis: o Render dorme após cerca de 15 min sem acesso, e o primeiro acesso leva de 30 a 60 s; as sessões ficam em memória, então um reinício desloga todos; o Supabase pausa projetos inativos; o TLS cifra o tráfego, mas não valida o certificado (`rejectUnauthorized: false`). Antes de qualquer uso real, é preciso configurar o certificado CA do Supabase, guardar as sessões no Postgres e trocar a senha do operador `balcao`. Roteiro passo a passo: `docs/deploy-render-supabase.md`. |

### 5.6 Modelo de Dados

```mermaid
erDiagram
  USUARIO ||--o{ EMPRESTIMO : realiza
  EMPRESTIMO ||--|{ ITEM_EMPRESTIMO : contem
  EXEMPLAR ||--o{ ITEM_EMPRESTIMO : "emprestado em"
  OBRA ||--|{ EXEMPLAR : possui
  USUARIO ||--o{ RESERVA : faz
  OBRA ||--o{ RESERVA : "reservada em"
  EXEMPLAR |o--o{ RESERVA : "separado para"
  USUARIO ||--o{ MULTA : deve
  ITEM_EMPRESTIMO ||--o| MULTA : gera
  USUARIO {
    bigint id PK
    text matricula UK
    text nome
    text email
    text categoria
    timestamptz atualizado_em
  }
  OBRA {
    bigint id PK
    text titulo
    text autor
    text isbn
  }
  EXEMPLAR {
    bigint id PK
    text tombo UK
    bigint obra_id FK
    text situacao
    boolean consulta_local
  }
  EMPRESTIMO {
    bigint id PK
    bigint usuario_id FK
    date data_emprestimo
    text registrado_por
    timestamptz registrado_em
  }
  ITEM_EMPRESTIMO {
    bigint id PK
    bigint emprestimo_id FK
    bigint exemplar_id FK
    date data_prevista
    date data_devolucao
    integer renovacoes "RN06 (UC04)"
  }
  RESERVA {
    bigint id PK
    bigint usuario_id FK
    bigint obra_id FK
    bigint exemplar_id FK
    timestamptz data_reserva
    timestamptz disponivel_ate
    text situacao
  }
  MULTA {
    bigint id PK
    bigint usuario_id FK
    bigint item_emprestimo_id FK
    integer dias_atraso
    numeric valor
    text situacao
    timestamptz gerada_em
  }
```

Banco PostgreSQL 17. Chaves `BIGINT GENERATED ALWAYS AS IDENTITY`; situações com `CHECK` sobre valores fixos; índice único parcial `ux_item_ativo (exemplar_id) WHERE data_devolucao IS NULL`, que impede dois empréstimos ativos do mesmo exemplar. Tabelas de apoio: `parametro` (chave e valor das regras RN01, RN02, RN04, RN06 e RN07), `operador` (login, hash da senha e papel) e `schema_migracao` (controle das migrações). Script: `backend/src/db/migrations/001_schema_inicial.sql`.

**Migrações da v1.1** (só acréscimos, sem perda de dados). O UC02 não precisou de migração; cada UC seguinte traz a sua:

| Migração | Mudança | Motivo |
|----------|---------|--------|
| `002_reserva_fila.sql` (UC03, aplicada) | `CREATE UNIQUE INDEX ux_reserva_ativa ON reserva (usuario_id, obra_id) WHERE situacao IN ('AGUARDANDO','DISPONIVEL')` | Uma reserva ativa por usuário e obra (UC03, FE05) |
| `002_reserva_fila.sql` (UC03, aplicada) | `CREATE INDEX ix_reserva_fila ON reserva (obra_id, data_reserva) WHERE situacao = 'AGUARDANDO'` | Fila por ordem de pedido (P-10) |
| `002_reserva_fila.sql` (UC03, aplicada) | `CREATE INDEX ix_reserva_expiracao ON reserva (disponivel_ate) WHERE situacao = 'DISPONIVEL'` | Rotina de expiração (P-07) |
| `003_renovacoes.sql` (UC04, aplicada) | `ALTER TABLE item_emprestimo ADD COLUMN renovacoes INTEGER NOT NULL DEFAULT 0 CHECK (renovacoes >= 0)` | RN06: contar as renovações por item (UC04) |

O usuário (Aluno, Professor, Técnico) não ganha senha no SIBI: ele se autentica pelo SIGAA (P-05), e a tabela `usuario` continua sendo só um espelho dos dados do SIGAA.

### 5.7 Implantação (Docker)

```mermaid
flowchart LR
  NAV(["Navegador<br/>(bibliotecário e usuário)"])
  subgraph HOST["Docker Compose"]
    direction LR
    FE["frontend<br/>nginx:alpine<br/>:8080 → 80"]
    BE["backend<br/>node:22-alpine<br/>:3000"]
    DB[("db<br/>postgres:17-alpine<br/>:5432")]
    VOL[/"volume pgdata"/]
  end
  SIGAA(["SIGAA<br/>«sistema externo»"])
  SMTP(["Servidor SMTP<br/>«sistema externo»"])
  NAV -->|"HTTP :8080"| FE
  FE -->|"/api → backend:3000"| BE
  BE -->|"TCP 5432 (pg)"| DB
  DB --- VOL
  BE -.->|"HTTPS (SIGAA_FAKE=0)"| SIGAA
  BE -.->|"SMTP (EMAIL_FAKE=0)"| SMTP
  classDef c fill:#eef2f7,stroke:#444,color:#000
  class FE,BE,DB c
```

| Serviço | Imagem | Porta no host | Papel |
|---------|--------|---------------|-------|
| `db` | `postgres:17-alpine` (oficial) | 5432 | Banco `sibi`; na primeira subida, o script em `backend/docker/initdb/` cria também o `sibi_test` |
| `backend` | `backend/Dockerfile` (`node:22-alpine`) | 3000 | API; aplica as migrações na partida; sobe só com o `db` saudável |
| `frontend` | `frontend/Dockerfile` (build Vite + `nginx:alpine`) | 8080 | Serve a SPA e repassa `/api/` ao `backend` |

**Comandos:**

```powershell
docker compose up -d --build                         # sobe tudo
docker compose exec backend node src/db/seed.js      # acervo de exemplo e operador balcao/balcao
docker compose logs -f backend                       # comprovantes (EMAIL_FAKE=1) e erros
docker compose down                                  # para (mantém os dados)
docker compose down -v                               # para e apaga o banco
```

### 5.8 Implantação em produção (Render + Supabase)

Decisão registrada no ADR-06. Endereço da instância da disciplina: `https://biblio-cwdt.onrender.com`.

```mermaid
flowchart LR
  NAV(["Navegador<br/>(bibliotecário e usuário)"])
  subgraph RENDER["Render · Web Service (Node 22, plano grátis)"]
    direction TB
    PROXY["Proxy HTTPS do Render<br/>(X-Forwarded-Proto)"]
    subgraph EXP["backend/src/server.js (Express)"]
      direction TB
      SPA["/ e rotas do React<br/>express.static(FRONTEND_DIST)"]
      API["/api/...<br/>routes → services → repositories"]
      SAUDE["/api/saude<br/>(health check)"]
    end
  end
  subgraph SUPA["Supabase"]
    POOL["Session pooler<br/>(IPv4, :5432)"]
    PG[("PostgreSQL<br/>gerenciado")]
  end
  GH(["GitHub<br/>(git push)"])
  NAV -->|"HTTPS"| PROXY
  PROXY --> SPA
  PROXY --> API
  PROXY --> SAUDE
  API -->|"TLS (DATABASE_SSL=1)<br/>pool máx. 5"| POOL
  POOL --> PG
  GH -.->|"deploy automático<br/>(build do React + npm ci)"| RENDER
  classDef c fill:#eef2f7,stroke:#444,color:#000
  class PROXY,SPA,API,SAUDE,POOL,PG c
```

| Item | Local (Docker, 5.7) | Produção (Render + Supabase) |
|------|---------------------|------------------------------|
| Banco | contêiner `db` (`postgres:17-alpine`) | Supabase, via Session pooler, com TLS |
| Tela React | contêiner `frontend` (nginx) | servida pelo próprio Express (`FRONTEND_DIST`) |
| API | contêiner `backend` | Web Service do Render |
| HTTPS e cookie | HTTP; cookie sem `Secure` | HTTPS no proxy do Render; cookie `Secure` com `trust proxy` |
| Build | `docker compose up --build` | `cd frontend && npm ci && npm run build && cd ../backend && npm ci --omit=dev` |
| Partida | `node src/server.js` (migrações na partida) | `cd backend && node src/server.js` (migrações na partida) |

**Variáveis de ambiente do backend:**

| Variável | Local / Docker | Render | Efeito |
|----------|----------------|--------|--------|
| `DATABASE_URL` | `postgres://sibi:sibi@localhost:5432/sibi` (ou `db:5432` no compose) | URL do Session pooler do Supabase | Conexão com o PostgreSQL |
| `DATABASE_SSL` | `0` | `1` | Liga o TLS na conexão (`db/conexao.js`) |
| `DATABASE_POOL_MAX` | padrão `10` | `5` | Tamanho máximo do pool, dentro do limite do plano grátis |
| `FRONTEND_DIST` | vazio | `../frontend/dist` | O Express serve o build do React e devolve `index.html` em toda rota fora de `/api/` (`app.js`) |
| `COOKIE_SECURE` | vazio | `1` | Cookie de sessão só por HTTPS, confiando no proxy (`trust proxy`) |
| `SESSION_SECRET` | qualquer valor | gerado pelo Render | Assina o cookie de sessão |
| `SIGAA_FAKE`, `EMAIL_FAKE` | `1` | `1` | SIGAA de teste e comprovante no log (ADR-01) |
| `RESERVA_EXPIRACAO_MIN` | padrão `15` | padrão `15` | Intervalo da rotina de expiração de reservas (P-07); `0` desliga |
| `PORT` | `3000` | definida pelo Render | Porta HTTP da API |
| `TZ`, `NODE_VERSION` | — | `America/Maceio`, `22` | Fuso das datas de empréstimo e versão do Node no build |

---

## 6. Matriz de Rastreabilidade

| UC | Responsável | VCP | Sequência | Comunicação | Controller | Pacotes | Testes |
|----|-------------|:---:|:---------:|:-----------:|------------|---------|--------|
| UC01 Realizar Empréstimo | [Augusto] | Sim | Sim | Sim | `routes/emprestimos.js` | frontend/pages, routes, services, repositories, integration, model, db (PostgreSQL) | `backend/test/emprestimoService.test.js`, `api.test.js`, `calendario.test.js`, `producao.test.js`; e2e `frontend/e2e/emprestimo.e2e.test.js` |
| UC02 Realizar Devolução | [Claude] | Sim (4.2.1) | Sim (4.2.2) | Sim (4.2.3) | `routes/devolucoes.js` | frontend/pages, routes, services, repositories, integration, model | `backend/test/devolucaoService.test.js`, `multa.test.js`, `api.test.js`; e2e `frontend/e2e/emprestimo.e2e.test.js` (UC02) |
| UC03 Reservar Exemplar | [Claude] | Sim (4.3.1) | Sim (4.3.2) | Sim (4.3.3) | `routes/reservas.js` | frontend/pages, routes, services, repositories, integration, jobs | `backend/test/reservaService.test.js`, `api.test.js`; e2e `frontend/e2e/emprestimo.e2e.test.js` (UC03) |
| UC04 Renovar Empréstimo | [Claude] | Sim (4.4.1) | Sim (4.4.2) | Sim (4.4.3) | `routes/renovacoes.js` | frontend/pages, routes, services, repositories, integration, model | `backend/test/renovacaoService.test.js`, `api.test.js`; e2e `frontend/e2e/emprestimo.e2e.test.js` (UC04) |

---

## 7. Premissas Adotadas

Pontos que a v1.0 deixava em aberto e que o MVP resolveu com uma premissa. Cada uma pode ser revista sem mudar a arquitetura.

| ID | Dúvida | Premissa adotada | Onde muda, se for revista |
|----|--------|------------------|---------------------------|
| P-01 | Como o bibliotecário se autentica? | Login e senha próprios do SIBI (tabela `operador`) | `backend/src/routes/auth.js` |
| P-02 | Se o e-mail do comprovante falhar, o empréstimo vale? | Vale; a falha é registrada no log | `emprestimoService.confirmar` |
| P-03 | Os prazos são em dias corridos? E o fim de semana? | Dias corridos; sábado e domingo passam para a segunda-feira; feriados não são considerados | `backend/src/model/calendario.js` |
| P-04 | Qual é o contrato da API do SIGAA? | `GET /vinculos/{matricula}` com token, resposta `{matricula, nome, email, categoria, ativo}` | `backend/src/integration/vinculoGateway.js` |
| P-05 | Como o Usuário (UC03, UC04) se autentica? | Com matrícula e senha do SIGAA (`VinculoGateway.autenticar`); o SIBI não guarda senha de usuário, e a sessão recebe o papel `USUARIO` | `routes/auth.js`, `integration/vinculoGateway.js` |
| P-06 | Como contar os dias de atraso da multa? | Dias corridos entre a data prevista e a devolução, sem carência e sem considerar feriados (como em P-03) | `backend/src/model/multa.js` |
| P-07 | Quem expira as reservas não retiradas em 48 h? | Uma rotina na própria API, a cada 15 min: a reserva "Disponível" vencida passa a "Expirada", e o exemplar vai para o próximo da fila ou volta a "Disponível" | `jobs/expirarReservas.js`, `reservaService.expirarVencidas` |
| P-08 | A partir de quando conta o novo prazo da renovação? | Da data da renovação: nova data = maior entre a data prevista atual e hoje + prazo da categoria, com a regra do fim de semana (RN02) | `renovacaoService.renovar` |
| P-09 | Como a multa é paga? | Fora do escopo desta versão. O pagamento será registrado pelo Bibliotecário num caso de uso futuro (Quitar Multa); até lá, a multa "Pendente" bloqueia o usuário (RN03) | Novo UC |
| P-10 | Qual é a ordem da fila de reservas? | Ordem de pedido (`data_reserva`), com uma reserva ativa por usuário e obra; sem limite de reservas por usuário | `reservaRepository.proximaAguardando` (UC02); índice `ux_reserva_ativa` e `reservaService.reservar` (UC03) |
| P-11 | Qual é o contrato de autenticação do SIGAA? | `POST {SIGAA_URL}/autenticacao` com `{ matricula, senha }`, resposta `200` com o vínculo (mesmo formato de P-04) ou `401`. No SIGAA de teste, a senha é a própria matrícula | `backend/src/integration/vinculoGateway.js` (`autenticar`) |
