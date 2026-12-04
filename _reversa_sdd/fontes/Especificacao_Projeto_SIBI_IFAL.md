# Especificação do Projeto
## Sistema de Biblioteca do IFAL (SIBI-IFAL)

| Campo | Preenchimento |
|-------|---------------|
| Disciplina | Análise e Projeto de Sistemas de Informação |
| Campus | [Maceió / Arapiraca / …] |
| Equipe | [Nome 1], [Nome 2], [Nome 3], [Nome 4] |
| Data | [dd/mm/aaaa] |
| Versão | 1.0 |

### Responsabilidade por Use Case

| UC Principal | Responsável | Ator primário |
|--------------|-------------|---------------|
| UC01 Realizar Empréstimo | [Nome 1] | Bibliotecário |
| UC02 Realizar Devolução | [Nome 2] | Bibliotecário |
| UC03 Reservar Exemplar | [Nome 3] | Usuário |
| UC04 Renovar Empréstimo | [Nome 4] | Usuário |

---

## 1. Visão Geral do Sistema

O SIBI-IFAL informatiza a circulação do acervo das bibliotecas dos campi do IFAL. Ele permite que alunos, professores e técnicos consultem o acervo, reservem e renovem empréstimos pela internet, e que o bibliotecário registre empréstimos e devoluções no balcão, aplicando automaticamente os prazos e as multas definidos no regulamento da biblioteca. O sistema se integra ao SIGAA para validar o vínculo ativo do usuário e envia notificações por e-mail.

### 1.1 Atores

| Ator | Tipo | Descrição |
|------|------|-----------|
| Usuário (Aluno, Professor, Técnico) | Primário | Pessoa com vínculo ativo no IFAL que usa o acervo. |
| Bibliotecário | Primário | Servidor que opera o balcão de circulação. |
| Administrador | Primário | Mantém os parâmetros do sistema (prazos, limites, multas). |
| SIGAA | Secundário (sistema) | Confirma o vínculo ativo e a categoria do usuário. |
| Serviço de E-mail | Secundário (sistema) | Envia comprovantes e avisos. |

### 1.2 Regras de Negócio

| ID | Regra |
|----|-------|
| RN01 | Limite de empréstimos simultâneos: Aluno 3, Técnico 4, Professor 5. |
| RN02 | Prazo de devolução: Aluno 7 dias, Técnico 10 dias, Professor 14 dias. |
| RN03 | Usuário com multa pendente ou empréstimo em atraso não pode emprestar, reservar nem renovar. |
| RN04 | Multa de R$ 1,00 por dia de atraso por exemplar [ajustar ao regulamento]. |
| RN05 | Exemplar marcado como "Consulta local" não pode ser emprestado. |
| RN06 | Renovação permitida até 2 vezes, desde que não haja reserva para a obra. |
| RN07 | A reserva fica disponível por 48 horas após a devolução do exemplar. |
| RN08 | O usuário precisa ter vínculo ativo no SIGAA. |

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
  class U,B,ADM actor
  class S,M sys
```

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
| **Pré-condições** | Bibliotecário autenticado; exemplares fisicamente presentes no balcão. |
| **Pós-condições (sucesso)** | Empréstimo registrado com data de devolução; exemplares com situação "Emprestado"; comprovante enviado por e-mail. |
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
| 9 | Sistema | Registra o empréstimo, altera a situação dos exemplares para "Emprestado" e envia o comprovante por e-mail. |
| 10 | — | O UC termina. |

**Fluxos alternativos e de exceção**

| ID | Passo | Condição e tratamento | Retorno |
|:--:|:----:|-----------------------|---------|
| FA01 | 6 | Exemplar reservado para outro usuário: o Sistema informa e não o adiciona à lista. | Passo 5 |
| FA02 | 8 | Bibliotecário remove um exemplar da lista: o Sistema o retira e recalcula as datas. | Passo 8 |
| FE01 | 4 | Vínculo inativo no SIGAA (RN08): o Sistema exibe "Usuário sem vínculo ativo". | Encerra o UC |
| FE02 | 4 | Usuário com multa ou atraso pendente (RN03): o Sistema exibe as pendências. | Encerra o UC |
| FE03 | 6 | Limite de empréstimos atingido (RN01): o Sistema informa o limite da categoria. | Passo 8 |
| FE04 | 6 | Exemplar de consulta local (RN05): o Sistema recusa o exemplar. | Passo 5 |
| FE05 | 4 | SIGAA indisponível: o Sistema informa a falha e permite nova tentativa. | Passo 3 |

### UC02 — Realizar Devolução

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

O diagrama descreve o processo de circulação de um exemplar, do empréstimo à devolução. Cada raia (subgrafo) representa um ator, e os losangos são decisões com as regras de negócio aplicadas.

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

---

## 4. Modelagem por Use Case

### 4.1 UC01 — Realizar Empréstimo

#### 4.1.1 VCP — Visão de Classes Participantes

```mermaid
classDiagram
  direction LR
  class TelaEmprestimo {
    <<boundary>>
    +informarUsuario(matricula)
    +informarExemplar(tombo)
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
    -Date dataPrevistaDevolucao
    -Date dataDevolucao
    +adicionarItem(Exemplar ex)
  }
  class ItemEmprestimo {
    <<entity>>
    -Date dataPrevista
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
    -String situacao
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
  Usuario "1" -- "0..*" Reserva
  Reserva "0..*" --> "1" Exemplar : reserva
```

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
  Sigaa-->>Ctrl: vinculo
  alt vínculo inativo (FE01)
    Ctrl-->>Tela: erro "Sem vínculo ativo"
  else vínculo ativo
    Ctrl->>U: possuiPendencia()
    U-->>Ctrl: false
    Ctrl-->>Tela: dadosUsuario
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

- **VCP (classes participantes):** TelaDevolucao, ControladorRealizarDevolucao, Emprestimo, ItemEmprestimo, Exemplar, Multa, Reserva, EmailGateway [inserir diagrama].
- **Diagrama de Sequência:** [inserir diagrama, com fragmentos `alt`, `opt` e `loop` correspondentes aos fluxos alternativos do UC].
- **Diagrama de Comunicação:** [opcional, se já houver um para a equipe].

### 4.3 UC03 — Reservar Exemplar ([Nome 3])

- **VCP (classes participantes):** TelaReserva, ControladorReservarExemplar, Usuario, Exemplar, Reserva [inserir diagrama].
- **Diagrama de Sequência:** [inserir diagrama].
- **Diagrama de Comunicação:** [opcional].

### 4.4 UC04 — Renovar Empréstimo ([Nome 4])

- **VCP (classes participantes):** TelaRenovacao, ControladorRenovarEmprestimo, Usuario, Emprestimo, Reserva [inserir diagrama].
- **Diagrama de Sequência:** [inserir diagrama].
- **Diagrama de Comunicação:** [opcional].

### 4.5 Consistência entre os Modelos

Toda mensagem do diagrama de interação deve existir como operação na classe que a recebe, na VCP. Exemplo para o UC01:

| UC | Mensagem (Sequência) | Classe receptora (VCP) | Operação existe? |
|:--:|----------------------|------------------------|:----------------:|
| UC01 | `identificarUsuario(matricula)` | `ControladorRealizarEmprestimo` | Sim |
| UC01 | `consultarVinculo(matricula)` | `SigaaGateway` | Sim |
| UC01 | `possuiPendencia()` | `Usuario` | Sim |
| UC01 | `estaDisponivel()` | `Exemplar` | Sim |
| UC01 | `adicionarItem(ex)` | `Emprestimo` | Sim |
| UC01 | `enviarComprovante(e)` | `EmailGateway` | Sim |
| UC02 | [ ] | [ ] | [ ] |
| UC03 | [ ] | [ ] | [ ] |
| UC04 | [ ] | [ ] | [ ] |

---

## 5. Arquitetura do Projeto

A arquitetura segue o padrão MVC sobre um framework web em camadas. As classes de controle da VCP reaparecem como Controllers e Services, e as entidades, como Model.

### 5.1 Diagrama de Pacotes

```mermaid
flowchart TB
  subgraph ROOT["br.edu.ifal.sibi"]
    direction TB
    V["view<br/>(templates Thymeleaf)"]
    C["controller"]
    S["service"]
    M["model"]
    R["repository"]
    I["integration"]
  end
  V -.-> C
  C -.-> S
  S -.-> M
  S -.-> R
  S -.-> I
  R -.-> M
  I -.-> M
  classDef p fill:#eef2f7,stroke:#444,color:#000
  class V,C,S,M,R,I p
```

| Pacote | Responsabilidade | Camada MVC |
|--------|------------------|------------|
| `view` | Templates Thymeleaf e páginas. | View |
| `controller` | Recebe as requisições HTTP e chama os serviços. | Controller |
| `service` | Regras de negócio (RN01 a RN08); orquestra cada UC. | Model (lógica) |
| `model` | Entidades JPA. | Model (dados) |
| `repository` | Interfaces de acesso a dados. | Model (persistência) |
| `integration` | Acesso ao SIGAA e ao serviço de e-mail. | Infraestrutura |

> Regra de dependência: as setas só descem. O pacote `model` não depende de nenhum outro, e `view` nunca acessa `repository`.

### 5.2 Diagrama de Classes e Interfaces

#### 5.2.1 UC01 — Realizar Empréstimo

```mermaid
classDiagram
  direction TB
  namespace controller {
    class EmprestimoController {
      -service
      +novo() String
      +identificarUsuario(matricula) String
      +adicionarExemplar(tombo) String
      +confirmar() String
    }
  }
  namespace service {
    class EmprestimoService {
      <<interface>>
      +identificarUsuario(matricula) Usuario
      +adicionarExemplar(tombo) LocalDate
      +confirmar() Emprestimo
    }
    class EmprestimoServiceImpl
  }
  namespace repository {
    class UsuarioRepository { <<interface>> }
    class ExemplarRepository { <<interface>> }
    class EmprestimoRepository { <<interface>> }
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
    class SigaaRestGateway
    class EmailNotificacaoGateway
  }
  namespace model {
    class Usuario
    class Emprestimo
    class Exemplar
  }
  EmprestimoController --> EmprestimoService
  EmprestimoService <|.. EmprestimoServiceImpl
  EmprestimoServiceImpl --> UsuarioRepository
  EmprestimoServiceImpl --> ExemplarRepository
  EmprestimoServiceImpl --> EmprestimoRepository
  EmprestimoServiceImpl --> VinculoGateway
  EmprestimoServiceImpl --> NotificacaoGateway
  VinculoGateway <|.. SigaaRestGateway
  NotificacaoGateway <|.. EmailNotificacaoGateway
  EmprestimoServiceImpl ..> Emprestimo
  EmprestimoServiceImpl ..> Usuario
  EmprestimoServiceImpl ..> Exemplar
```

#### 5.2.2 UC02 — Realizar Devolução ([Nome 2])

[Classes e interfaces do UC02, por exemplo `DevolucaoController`, `DevolucaoService` e `MultaRepository`. Inserir diagrama.]

#### 5.2.3 UC03 — Reservar Exemplar ([Nome 3])

[Classes e interfaces do UC03. Inserir diagrama.]

#### 5.2.4 UC04 — Renovar Empréstimo ([Nome 4])

[Classes e interfaces do UC04. Inserir diagrama.]

### 5.3 Padrão MVC

| UC | View | Controller | Model (Service e entidades) |
|----|------|------------|-----------------------------|
| UC01 Realizar Empréstimo | `emprestimo/form.html` | `EmprestimoController` | `EmprestimoService`; `Usuario`, `Exemplar`, `Emprestimo` |
| UC02 Realizar Devolução | [ ] | [ ] | [ ] |
| UC03 Reservar Exemplar | [ ] | [ ] | [ ] |
| UC04 Renovar Empréstimo | [ ] | [ ] | [ ] |

**Caminho de uma requisição (UC01):** `POST /emprestimos/confirmar` → `EmprestimoController.confirmar()` → `EmprestimoService.confirmar()` → `EmprestimoRepository.save()` e `NotificacaoGateway.enviarComprovante()` → redireciona para `emprestimo/comprovante.html`.

**Rastreabilidade da análise para o projeto:**

| Análise (VCP) | Projeto (arquitetura) |
|---------------|-----------------------|
| `TelaEmprestimo` «boundary» | `view/emprestimo/form.html` |
| `ControladorRealizarEmprestimo` «control» | `EmprestimoController` e `EmprestimoService` |
| `SigaaGateway` «boundary» | `VinculoGateway` e `SigaaRestGateway` |
| `Usuario`, `Exemplar`, `Emprestimo` «entity» | `model.*` e `repository.*` |

### 5.4 Framework Utilizado

| Camada | Tecnologia (sugestão; a equipe pode trocar e justificar) |
|--------|----------------------------------------------------------|
| **Framework** | Spring Boot 3.x (Spring MVC e Spring Data JPA) |
| **View** | Thymeleaf no balcão, ou SPA em React/Angular consumindo API REST |
| **Banco de dados** | PostgreSQL |
| **Integração** | Cliente REST para o SIGAA; Spring Mail |
| **Build** | Maven, Java 21 |

**Como o framework implementa o MVC:**

| Elemento MVC | Mecanismo no framework |
|--------------|------------------------|
| **View** | Templates Thymeleaf resolvidos pelo `ViewResolver`. |
| **Controller** | Classes `@Controller` com `@GetMapping` e `@PostMapping`. |
| **Model (lógica)** | Beans `@Service`. |
| **Model (persistência)** | Interfaces `JpaRepository` e entidades `@Entity`. |

Alternativas equivalentes: Django 5 (MTV), Laravel 11, ASP.NET Core MVC, Angular ou React com API.

### 5.5 Registro de Decisões Arquiteturais (ADR)

**ADR-01 — Integração com o SIGAA por interface**

| | |
|---|---|
| **Contexto** | O SIGAA pode ficar indisponível ou mudar sua API. |
| **Decisão** | Acessar o SIGAA apenas pela interface `VinculoGateway`; a implementação `SigaaRestGateway` fica no pacote `integration`. |
| **Consequências** | O serviço pode ser testado com um mock, e trocar a integração não afeta as regras de negócio. |

**ADR-02 — [Escolha do framework]**

| | |
|---|---|
| **Contexto** | [ ] |
| **Decisão** | [ ] |
| **Consequências** | [ ] |

---

## 6. Matriz de Rastreabilidade

| UC | Responsável | VCP | Sequência | Comunicação | Controller | Pacotes |
|----|-------------|:---:|:---------:|:-----------:|------------|---------|
| UC01 Realizar Empréstimo | [Nome 1] | Sim | Sim | Sim | `EmprestimoController` | controller, service, model, integration |
| UC02 Realizar Devolução | [Nome 2] | [ ] | [ ] | [ ] | [ ] | [ ] |
| UC03 Reservar Exemplar | [Nome 3] | [ ] | [ ] | [ ] | [ ] | [ ] |
| UC04 Renovar Empréstimo | [Nome 4] | [ ] | [ ] | [ ] | [ ] | [ ] |
