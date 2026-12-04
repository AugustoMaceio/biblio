# Especificação do Projeto
## Sistema de Biblioteca do IFAL (SIBI-IFAL)

| Campo | Preenchimento |
|-------|---------------|
| Disciplina | Análise e Projeto de Sistemas de Informação |
| Campus | [Maceió / Arapiraca / …] |
| Equipe | [Nome 1], [Nome 2], [Nome 3], [Nome 4] |
| Data | 03/12/2026 |
| Versão | 1.1 |

### Histórico de versões

| Versão | Data | Alteração |
|--------|------|-----------|
| 1.0 | [dd/mm/aaaa] | Versão inicial: visão, UCs, modelagem e arquitetura sugerida (Spring Boot) |
| 1.1 | 03/12/2026 | Arquitetura atualizada para Node.js + Express + React + PostgreSQL, empacotada com Docker Compose (MVP do UC01 implementado); VCP com a classe `Obra` e as datas em `ItemEmprestimo`; modelo de dados, implantação, ADR-02 a ADR-05 e premissas adotadas |

### Responsabilidade por Use Case

| UC Principal | Responsável | Ator primário | Situação |
|--------------|-------------|---------------|----------|
| UC01 Realizar Empréstimo | [Nome 1] | Bibliotecário | **Implementado (MVP)** |
| UC02 Realizar Devolução | [Nome 2] | Bibliotecário | Próxima iteração |
| UC03 Reservar Exemplar | [Nome 3] | Usuário | Próxima iteração |
| UC04 Renovar Empréstimo | [Nome 4] | Usuário | Próxima iteração |

---

## 1. Visão Geral do Sistema

O SIBI-IFAL informatiza a circulação do acervo das bibliotecas dos campi do IFAL. Alunos, professores e técnicos podem consultar o acervo e reservar ou renovar empréstimos pela internet. O bibliotecário registra empréstimos e devoluções no balcão, e o sistema aplica automaticamente os prazos e as multas do regulamento da biblioteca. O sistema se integra ao SIGAA para validar o vínculo ativo do usuário e envia notificações por e-mail.

> **Escopo do MVP (v1.1):** só o **UC01 Realizar Empréstimo** está implementado. O modelo de dados já prevê reservas, multas e parâmetros, para que UC02, UC03 e UC04 entrem nas próximas iterações sem migração destrutiva.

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
| RN04 | Multa de R$ 1,00 por dia de atraso por exemplar [ajustar ao regulamento]. | Parâmetro `multa.valorDia` (uso no UC02) |
| RN05 | Exemplar marcado como "Consulta local" não pode ser emprestado. | Campo `exemplar.consulta_local` |
| RN06 | Renovação permitida até 2 vezes, desde que não haja reserva para a obra. | Parâmetro `renovacao.maximo` (uso no UC04) |
| RN07 | A reserva fica disponível por 48 horas após a devolução do exemplar. | Parâmetro `reserva.horasDisponivel` (uso no UC02 e no UC03) |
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
  classDef actor fill:#fff7e6,stroke:#b36b00,color:#000
  classDef sys fill:#eef2f7,stroke:#555,color:#000
  classDef mvp fill:#e3f2e1,stroke:#2f7d32,color:#000
  class U,B,ADM actor
  class S,M sys
  class UC01,UCV mvp
```

> Em verde, os casos de uso implementados no MVP.

---

## 2. Use Cases Principais Detalhados

> Cada membro da equipe é responsável por um UC Principal. O UC01 é apresentado completo, como exemplo; os demais seguem o mesmo modelo.

### UC01 — Realizar Empréstimo

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Nome 1] |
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

> Fora do MVP (próxima iteração). O modelo de dados já tem `item_emprestimo.data_devolucao`, a tabela `multa` e a tabela `reserva`.

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Nome 2] |
| **Objetivo** | [Registrar o retorno de exemplares e, se houver atraso, gerar multa] |
| **Ator primário** | Bibliotecário |
| **Atores secundários** | [ ] |
| **Pré-condições** | [ ] |
| **Pós-condições (sucesso)** | [ ] |
| **Pós-condições (falha)** | [ ] |
| **Regras de negócio** | RN04, RN07 [completar] |

**Fluxo principal**

| Passo | Responsável | Ação |
|:----:|-------------|------|
| 1 | [Ator] | [ ] |
| 2 | Sistema | [ ] |
| 3 | [Ator] | [ ] |
| 4 | Sistema | [ ] |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | [n] | [Existe reserva para a obra: avisar o próximo usuário da fila (RN07)] | [Passo] |
| FE01 | [n] | [Devolução em atraso: «extend» Calcular Multa (RN04)] | [Passo] |

### UC03 — Reservar Exemplar

> Fora do MVP (próxima iteração). A reserva é feita para a **obra** (ver VCP, seção 4.1.1).

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Nome 3] |
| **Objetivo** | [Garantir a vez do usuário em uma obra sem exemplares disponíveis] |
| **Ator primário** | Usuário |
| **Atores secundários** | [ ] |
| **Pré-condições** | [ ] |
| **Pós-condições (sucesso)** | [ ] |
| **Pós-condições (falha)** | [ ] |
| **Regras de negócio** | RN03, RN07, RN08 [completar] |

**Fluxo principal**

| Passo | Responsável | Ação |
|:----:|-------------|------|
| 1 | [Ator] | [ ] |
| 2 | Sistema | [ ] |
| 3 | [Ator] | [ ] |
| 4 | Sistema | [ ] |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | [n] | [Obra com exemplar disponível na estante] | [Passo] |
| FE01 | [n] | [Usuário com pendência (RN03)] | [Passo] |

### UC04 — Renovar Empréstimo

> Fora do MVP (próxima iteração). A renovação é por exemplar (`item_emprestimo`).

| Campo | Descrição |
|-------|-----------|
| **Responsável** | [Nome 4] |
| **Objetivo** | [Estender o prazo de devolução pela internet] |
| **Ator primário** | Usuário |
| **Atores secundários** | [ ] |
| **Pré-condições** | [ ] |
| **Pós-condições (sucesso)** | [ ] |
| **Pós-condições (falha)** | [ ] |
| **Regras de negócio** | RN03, RN06 [completar] |

**Fluxo principal**

| Passo | Responsável | Ação |
|:----:|-------------|------|
| 1 | [Ator] | [ ] |
| 2 | Sistema | [ ] |
| 3 | [Ator] | [ ] |
| 4 | Sistema | [ ] |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | [n] | [Limite de 2 renovações atingido (RN06)] | [Passo] |
| FE01 | [n] | [Obra reservada por outro usuário ou empréstimo já vencido (RN03)] | [Passo] |

---

## 3. Diagrama de Atividade — Circulação de um Exemplar

O diagrama descreve o processo de circulação de um exemplar, do empréstimo à devolução. Cada raia (subgrafo) representa um ator, e os losangos são decisões com as regras de negócio aplicadas. No MVP, o trecho até "Enviar comprovante por e-mail" está implementado; a devolução fica para o UC02.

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

### 4.2 UC02 — Realizar Devolução ([Nome 2])

> Fora do MVP.

- **VCP (classes participantes):** TelaDevolucao, ControladorRealizarDevolucao, Emprestimo, ItemEmprestimo, Exemplar, Obra, Multa, Reserva, EmailGateway [inserir diagrama].
- **Diagrama de Sequência:** [inserir diagrama, com fragmentos `alt`, `opt` e `loop` correspondentes aos fluxos alternativos do UC].
- **Diagrama de Comunicação:** [opcional, se já houver um para a equipe].

### 4.3 UC03 — Reservar Exemplar ([Nome 3])

> Fora do MVP.

- **VCP (classes participantes):** TelaReserva, ControladorReservarExemplar, Usuario, Obra, Exemplar, Reserva [inserir diagrama].
- **Diagrama de Sequência:** [inserir diagrama].
- **Diagrama de Comunicação:** [opcional].

### 4.4 UC04 — Renovar Empréstimo ([Nome 4])

> Fora do MVP.

- **VCP (classes participantes):** TelaRenovacao, ControladorRenovarEmprestimo, Usuario, Emprestimo, ItemEmprestimo, Reserva [inserir diagrama].
- **Diagrama de Sequência:** [inserir diagrama].
- **Diagrama de Comunicação:** [opcional].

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
| UC02 | [ ] | [ ] | [ ] | Fora do MVP |
| UC03 | [ ] | [ ] | [ ] | Fora do MVP |
| UC04 | [ ] | [ ] | [ ] | Fora do MVP |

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
| `frontend/src/pages` | Telas React (login e balcão de empréstimo); a lista de exemplares em construção fica no estado do componente. | View |
| `frontend/src/api.js` | Chamadas `fetch` à API, com tratamento do formato de erro `{codigo, mensagem}`. | View (infraestrutura) |
| `backend/src/routes` | Recebe as requisições HTTP, aplica a autorização por papel e chama os serviços. | Controller |
| `backend/src/services` | Regras de negócio (RN01, RN02, RN03, RN05, RN08); orquestra cada UC. | Model (lógica) |
| `backend/src/repositories` | Acesso a dados com SQL parametrizado; cada repositório recebe o pool ou o cliente de uma transação. | Model (persistência) |
| `backend/src/db` | Pool de conexões PostgreSQL (`pg`), transações (`BEGIN/COMMIT`), migrações versionadas e dados de exemplo. | Model (persistência) |
| `backend/src/integration` | Acesso ao SIGAA e ao serviço de e-mail, com implementações reais e falsas. | Infraestrutura |
| `backend/src/model` | Funções de domínio puras (calendário de prazos), categorias e erros de negócio. | Model (domínio) |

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

#### 5.2.2 UC02 — Realizar Devolução ([Nome 2])

[Fora do MVP. Sugestão: `routes/devolucoes.js`, `services/devolucaoService.js`, `repositories/multaRepository.js` (escrita), `notificacaoGateway.enviarComprovanteDevolucao`. Inserir diagrama.]

#### 5.2.3 UC03 — Reservar Exemplar ([Nome 3])

[Fora do MVP. Reutiliza `situacaoUsuarioService`. Inserir diagrama.]

#### 5.2.4 UC04 — Renovar Empréstimo ([Nome 4])

[Fora do MVP. Reutiliza `situacaoUsuarioService` e `parametroService`. Inserir diagrama.]

### 5.3 Padrão MVC

| UC | View | Controller | Model (Service e entidades) |
|----|------|------------|-----------------------------|
| UC01 Realizar Empréstimo | `frontend/src/pages/Emprestimo.jsx` | `backend/src/routes/emprestimos.js` | `emprestimoService`, `situacaoUsuarioService`, `parametroService`; tabelas `usuario`, `exemplar`, `obra`, `emprestimo`, `item_emprestimo` |
| UC02 Realizar Devolução | [ ] | [ ] | [ ] |
| UC03 Reservar Exemplar | [ ] | [ ] | [ ] |
| UC04 Renovar Empréstimo | [ ] | [ ] | [ ] |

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

### 5.4 Framework Utilizado

| Camada | Tecnologia |
|--------|------------|
| **Backend** | Node.js 20.12+ com Express 5 (módulos ES) |
| **View** | React 18 com Vite (proxy de `/api` para o backend em desenvolvimento) |
| **Banco de dados** | PostgreSQL 17 (imagem oficial `postgres:17-alpine`), acessado pelo driver `pg`, com migrações SQL numeradas |
| **Autenticação** | `express-session` (cookie de sessão) + senhas com `bcryptjs` |
| **Integração** | `fetch` nativo com tempo-limite de 5 s para o SIGAA; `nodemailer` para e-mail |
| **Testes** | Executor nativo `node --test` contra um PostgreSQL real (banco `sibi_test`, um schema descartável por ambiente de teste) |
| **Contêineres** | Docker + Docker Compose: `db` (Postgres), `backend` (`node:22-alpine`) e `frontend` (build Vite servido por `nginx:alpine`) |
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
  }
```

Banco PostgreSQL 17. Chaves `BIGINT GENERATED ALWAYS AS IDENTITY`; situações com `CHECK` sobre valores fixos; índice único parcial `ux_item_ativo (exemplar_id) WHERE data_devolucao IS NULL`, que impede dois empréstimos ativos do mesmo exemplar. Tabelas de apoio: `parametro` (chave e valor das regras RN01, RN02, RN04, RN06 e RN07), `operador` (login, hash da senha e papel) e `schema_migracao` (controle das migrações). Script: `backend/src/db/migrations/001_schema_inicial.sql`.

### 5.7 Implantação (Docker)

```mermaid
flowchart LR
  NAV(["Navegador<br/>(bibliotecário)"])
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

---

## 6. Matriz de Rastreabilidade

| UC | Responsável | VCP | Sequência | Comunicação | Controller | Pacotes | Testes |
|----|-------------|:---:|:---------:|:-----------:|------------|---------|--------|
| UC01 Realizar Empréstimo | [Nome 1] | Sim | Sim | Sim | `routes/emprestimos.js` | frontend/pages, routes, services, repositories, integration, model, db (PostgreSQL) | `backend/test/emprestimoService.test.js`, `api.test.js`, `calendario.test.js` |
| UC02 Realizar Devolução | [Nome 2] | [ ] | [ ] | [ ] | [ ] | [ ] | Fora do MVP |
| UC03 Reservar Exemplar | [Nome 3] | [ ] | [ ] | [ ] | [ ] | [ ] | Fora do MVP |
| UC04 Renovar Empréstimo | [Nome 4] | [ ] | [ ] | [ ] | [ ] | [ ] | Fora do MVP |

---

## 7. Premissas Adotadas

Pontos que a v1.0 deixava em aberto e que o MVP resolveu com uma premissa. Cada uma pode ser revista sem mudar a arquitetura.

| ID | Dúvida | Premissa adotada | Onde muda, se for revista |
|----|--------|------------------|---------------------------|
| P-01 | Como o bibliotecário se autentica? | Login e senha próprios do SIBI (tabela `operador`) | `backend/src/routes/auth.js` |
| P-02 | Se o e-mail do comprovante falhar, o empréstimo vale? | Vale; a falha é registrada no log | `emprestimoService.confirmar` |
| P-03 | Os prazos são em dias corridos? E o fim de semana? | Dias corridos; sábado e domingo passam para a segunda-feira; feriados não são considerados | `backend/src/model/calendario.js` |
| P-04 | Qual é o contrato da API do SIGAA? | `GET /vinculos/{matricula}` com token, resposta `{matricula, nome, email, categoria, ativo}` | `backend/src/integration/vinculoGateway.js` |
