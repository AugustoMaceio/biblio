# Aula prática: deploy do SIBI-IFAL no Render + Supabase

**Objetivo:** publicar a v1.1 do SIBI-IFAL na internet, de graça, com o banco PostgreSQL no **Supabase** e a aplicação (API + telas React) num único serviço web no **Render**. A v1.1 tem os quatro casos de uso da especificação: no balcão, UC01 Realizar Empréstimo e UC02 Realizar Devolução; na área do usuário, UC03 Reservar Exemplar e UC04 Renovar Empréstimo.

**Duração estimada:** 60 a 90 minutos.
**Pré-requisitos:** o projeto rodando localmente com Docker (ver `README.md`), uma conta no GitHub e o código num repositório do GitHub.

> Os planos gratuitos mudam com o tempo. Se alguma tela estiver diferente do descrito aqui, procure a opção equivalente.

---

## 1. Entender a arquitetura de produção (10 min)

```
Navegador ──HTTPS──▶ Render (Web Service, Node 22)
                       ├─ /            → build do React (frontend/dist)
                       ├─ /api/...     → Express (rotas → serviços → repositórios)
                       └─ a cada 15 min → rotina que expira reservas (P-07)
                                              │
                                              └──TLS──▶ Supabase (PostgreSQL)
```

Compare com o ambiente local do `docker-compose.yml`:

| | Local (Docker) | Produção (Render + Supabase) |
|---|---|---|
| Banco | contêiner `db` (`postgres:17-alpine`) | Supabase (Postgres gerenciado) |
| Tela React | contêiner `frontend` (nginx) | servida pelo próprio Express (`FRONTEND_DIST`) |
| API | contêiner `backend` | Web Service do Render |
| HTTPS | não | sim, feito pelo Render |

**Por que um serviço só?** Tela e API no mesmo endereço fazem o cookie de login funcionar sem configurar CORS. Esse é o mesmo motivo de o nginx fazer proxy de `/api` no Docker.

**Pergunta para a turma:** em qual camada do pacote de `ESP#5.1` estão as mudanças de deploy? Resposta: só na infraestrutura (`app.js` e `db/conexao.js`); nenhuma regra de negócio mudou. A rotina de expiração de reservas (`jobs/expirarReservas.js`) também roda dentro do mesmo processo, sem serviço extra.

---

## 2. Criar o banco no Supabase (15 min)

1. Acesse https://supabase.com, entre com o GitHub e clique em **New project**.
2. Nome `sibi-ifal`, defina uma **senha forte do banco** (guarde-a) e escolha a região mais próxima (ex.: South America, São Paulo).
3. Com o projeto criado, clique em **Connect** (no topo) e copie a URL de conexão do **Session pooler**, que se parece com:
   ```
   postgresql://postgres.<id-do-projeto>:[SUA-SENHA]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres
   ```
   Troque `[SUA-SENHA]` pela senha do passo 2.

> ⚠️ **Use o Session pooler, não a "Direct connection".** A conexão direta do Supabase só funciona por IPv6, e o Render só conecta por IPv4. Com a URL errada, o deploy falha com `ENETUNREACH` ou timeout.

4. Crie as tabelas e os dados de exemplo **a partir da sua máquina**, apontando o seed para o Supabase. Na pasta do projeto, no PowerShell:
   ```powershell
   cd backend
   npm ci
   $env:DATABASE_URL = "postgresql://postgres.<id-do-projeto>:[SUA-SENHA]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres"
   $env:DATABASE_SSL = "1"
   npm run seed
   ```
   No Linux ou no macOS: `DATABASE_URL="..." DATABASE_SSL=1 npm run seed`. As variáveis definidas no terminal têm prioridade sobre um `backend/.env` local.

Saída esperada: `Acervo de exemplo criado...` e `Operador "balcao" (senha "balcao") pronto.` O seed aplica as três migrações (`001_schema_inicial`, `002_reserva_fila` e `003_renovacoes`). No Supabase, em **Table Editor**, as tabelas `obra`, `exemplar`, `reserva`, `parametro` etc. devem aparecer, e `schema_migracao` deve ter as três linhas.

> **Banco já criado na v1.0?** Não precisa recriar nem rodar o seed de novo. As migrações 002 e 003 só acrescentam índices e a coluna `item_emprestimo.renovacoes` (com valor 0 nos empréstimos existentes), e o servidor as aplica sozinho na próxima partida (passo 3).

> Em produção real, troque a senha do operador `balcao` logo depois. Para a aula, ela fica assim.

---

## 3. Publicar no Render (20 min)

1. Acesse https://render.com e entre com o GitHub.
2. **New → Web Service** e selecione o repositório do projeto.
3. Preencha:

| Campo | Valor |
|---|---|
| Name | `sibi-ifal` |
| Language | `Node` |
| Branch | `main` (ou a sua; veja o aviso abaixo) |
| Root Directory | *(vazio, raiz do repositório)* |
| Build Command | `cd frontend && npm ci && npm run build && cd ../backend && npm ci --omit=dev` |
| Start Command | `cd backend && node src/server.js` |
| Instance Type | **Free** |

> **Qual branch publicar?** O Render publica a branch escolhida. Os UC02 a UC04 estão na branch `v1.1-uc02-uc04`: enquanto ela não for mesclada na `main`, publique-a diretamente ou o site terá só o UC01.

4. Em **Environment Variables**, adicione:

| Variável | Valor | Para quê |
|---|---|---|
| `DATABASE_URL` | URL do Session pooler (passo 2) | conexão com o Supabase |
| `DATABASE_SSL` | `1` | o Supabase exige TLS |
| `DATABASE_POOL_MAX` | `5` | não estourar o limite de conexões do plano grátis |
| `FRONTEND_DIST` | `../frontend/dist` | o Express entrega a tela React |
| `COOKIE_SECURE` | `1` | cookie de sessão só por HTTPS |
| `SESSION_SECRET` | clique em **Generate** | assina o cookie de sessão |
| `SIGAA_FAKE` | `1` | SIGAA de teste (A001, P001, X001...); na área do usuário, a senha é a própria matrícula |
| `EMAIL_FAKE` | `1` | comprovantes, avisos de reserva e confirmações aparecem nos **Logs** |
| `TZ` | `America/Maceio` | datas de empréstimo no fuso local |
| `NODE_VERSION` | `22` | versão do Node no build |
| `RESERVA_EXPIRACAO_MIN` | *(opcional)* `15` | intervalo, em minutos, da rotina que expira reservas não retiradas em 48 h; `0` desliga |

5. Em **Advanced → Health Check Path**, coloque `/api/saude`.
6. Clique em **Create Web Service** e acompanhe os **Logs**. Ao final, aparece:
   ```
   SIBI-IFAL API em http://localhost:10000 (SIGAA falso, e-mail no console)
   ```
   (a porta interna é definida pelo Render na variável `PORT`; o servidor já a lê).

As migrações rodam sozinhas a cada partida (`server.js` chama `migrar`), então o schema acompanha o código a cada deploy. Na mesma partida, a rotina de expiração de reservas faz a primeira rodada.

---

## 4. Testar em produção (20 min)

Abra `https://sibi-ifal.onrender.com` (o endereço aparece no topo do painel) e execute o roteiro **nesta ordem**: cada passo usa o estado deixado pelo anterior. Para trocar de perfil, use **Sair** no canto superior direito.

**4.1 Balcão: UC01 Realizar Empréstimo** (aba **Bibliotecário**, `balcao` / `balcao`)

| Passo | Entrada | Esperado |
|---|---|---|
| Login | `balcao` / `balcao` | abas "Empréstimo" e "Devolução"; tela "Novo empréstimo" |
| Caminho feliz | matrícula `A001`, tombos `T-0001` e `T-0002`, Confirmar | comprovante com prazo de 7 dias; o e-mail aparece nos **Logs** do Render. Os dois exemplares de "Engenharia de Software" ficam emprestados |
| FE01 | `X001` | "Usuário sem vínculo ativo" |
| FE04 | `A001`, tombo `T-0010` | recusado: consulta local |

**4.2 Usuário: UC03 Reservar Exemplar** (aba **Aluno ou servidor**, `P001` / `P001`)

| Passo | Entrada | Esperado |
|---|---|---|
| Login | `P001` / `P001` | abas "Acervo", "Minhas reservas" e "Meus empréstimos" |
| FA01 | Acervo: buscar `Código Limpo`, Reservar | "a reserva não é necessária, retire no balcão" (há exemplar na estante) |
| Caminho feliz | buscar `Engenharia`, Reservar, Confirmar reserva | "você é o 1º da fila"; a confirmação aparece nos **Logs** |
| FE05 | Reservar `Engenharia` de novo | "Você já tem uma reserva ativa" |
| Minhas reservas | aba "Minhas reservas" | "Aguardando", 1º da fila |

**4.3 Usuário: UC04 Renovar Empréstimo** (sair e entrar com `A001` / `A001`)

| Passo | Entrada | Esperado |
|---|---|---|
| FE05 | Meus empréstimos: marcar `T-0001`, Renovar selecionados | recusado: "Há reserva de outro usuário" (a reserva de P001 bloqueia a renovação, RN06) |

**4.4 Balcão: UC02 Realizar Devolução** (sair e entrar com `balcao` / `balcao`)

| Passo | Entrada | Esperado |
|---|---|---|
| FA02 | aba Devolução, tombo `T-0001`, Confirmar devolução | "Separar o exemplar T-0001 para Paula Professora (P001)"; o aviso de reserva aparece nos **Logs** |
| FE02 | tombo `T-0005` | "não está emprestado" |

**4.5 De volta ao usuário** (`P001` e depois `A001`)

| Passo | Entrada | Esperado |
|---|---|---|
| Reserva disponível | `P001`, Minhas reservas | "Disponível para retirada", com o prazo de 48 h |
| Renovação | `A001`, Meus empréstimos: marcar `T-0002`, Renovar selecionados | "Renovado"; a coluna passa a "1 de 2" (a reserva já está "Disponível", não "Aguardando") |

**4.6 Persistência**

| Onde | Esperado |
|---|---|
| Supabase, **Table Editor → emprestimo** e **item_emprestimo** | os empréstimos, a devolução de `T-0001` e `renovacoes = 1` em `T-0002` |
| Supabase, **Table Editor → reserva** | a reserva de P001 com situação `DISPONIVEL` e `disponivel_ate` preenchido |

> Os testes automatizados `npm run test:e2e:render` (pasta `frontend/`) só fazem consultas que não gravam no banco. O roteiro acima grava; para repeti-lo do zero, apague os dados no Supabase ou crie um projeto novo.

**Exercício:** desligue e ligue o serviço no Render (**Manual Deploy → Restart**) e confirme que os empréstimos e as reservas continuam lá. Por que isso não aconteceria com o SQLite em disco no Render grátis? E por que é preciso entrar de novo depois do restart (dica: seção 6)?

---

## 5. Atualizações (5 min)

Cada `git push` na branch configurada dispara um novo deploy automático. Para testar, mude o texto do título em `frontend/src/pages/Emprestimo.jsx`, faça commit e push, e acompanhe os Logs.

---

## 6. Limitações do plano gratuito (discussão)

| Limitação | Efeito | Como mitigar |
|---|---|---|
| Render dorme após ~15 min sem acesso | primeiro acesso leva 30 a 60 s | aceitável para demonstração |
| A rotina de expiração de reservas só roda com o serviço acordado | uma reserva pode expirar depois das 48 h; a rotina roda na partida e recupera o atraso | aceitável para demonstração; em produção, um plano sem hibernação |
| Sessões ficam na memória do servidor | reinício ou novo deploy desloga todo mundo | guardar sessões no Postgres (`connect-pg-simple`), tema para o UC seguinte |
| Supabase pausa projetos inativos por ~1 semana | o banco precisa ser reativado no painel | acessar o projeto periodicamente |
| `rejectUnauthorized: false` no TLS | o tráfego é cifrado, mas o certificado não é validado | em produção, configurar o certificado CA do Supabase |

---

## Solução de problemas

| Sintoma nos Logs | Causa provável | Correção |
|---|---|---|
| `Defina DATABASE_URL` | variável ausente | conferir o passo 3.4 |
| `ENETUNREACH` ou timeout ao conectar | usou a "Direct connection" (IPv6) | trocar pela URL do **Session pooler** |
| `no pg_hba.conf entry ... no encryption` | TLS desligado | `DATABASE_SSL=1` |
| `column "renovacoes" does not exist` | o deploy ainda é de uma versão antiga, ou a migração 003 falhou | conferir a branch publicada e a tabela `schema_migracao` |
| `Matrícula ou senha do SIGAA inválidas` | na área do usuário, a senha errada | com `SIGAA_FAKE=1`, a senha é a própria matrícula (`P001` / `P001`) |
| `password authentication failed` | senha errada ou `[SUA-SENHA]` não substituída | redefinir a senha em Supabase → Database Settings |
| Login funciona mas "Faça login" logo em seguida | `COOKIE_SECURE=1` sem HTTPS, ou serviço reiniciou | acessar pela URL `https://` do Render |
| Página em branco em `/` | `FRONTEND_DIST` ausente ou build do frontend falhou | conferir o Build Command e a variável |
| `remaining connection slots are reserved` | conexões demais | `DATABASE_POOL_MAX=5` |

---

## Entregável da aula

1. URL pública do SIBI-IFAL funcionando.
2. Prints do Table Editor do Supabase com o empréstimo, a devolução, a reserva e a renovação registrados pela URL pública (passo 4.6).
3. Revisão do **ADR-06 (Deploy no Render + Supabase)** da especificação (`docs/Especificacao_Projeto_SIBI_IFAL.md`, seção 5.5): confirmem ou corrijam o contexto (hospedagem gratuita para a disciplina), a decisão (Render + Supabase, serviço único) e as consequências, com o que vocês observaram no deploy e nas limitações da seção 6.
