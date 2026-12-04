# Aula prática: deploy do SIBI-IFAL no Render + Supabase

**Objetivo:** publicar o MVP do UC01 na internet, de graça, com o banco PostgreSQL no **Supabase** e a aplicação (API + tela React) num único serviço web no **Render**.

**Duração estimada:** 60 a 90 minutos.
**Pré-requisitos:** o projeto rodando localmente com Docker (ver `README.md`), uma conta no GitHub e o código num repositório do GitHub.

> Os planos gratuitos mudam com o tempo. Se alguma tela estiver diferente do descrito aqui, procure a opção equivalente.

---

## 1. Entender a arquitetura de produção (10 min)

```
Navegador ──HTTPS──▶ Render (Web Service, Node 22)
                       ├─ /            → build do React (frontend/dist)
                       └─ /api/...     → Express (rotas → serviços → repositórios)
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

**Pergunta para a turma:** em qual camada do pacote de `ESP#5.1` estão as mudanças de deploy? Resposta: só na infraestrutura (`app.js` e `db/conexao.js`); nenhuma regra de negócio mudou.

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

Saída esperada: `Acervo de exemplo criado...` e `Operador "balcao" (senha "balcao") pronto.` No Supabase, em **Table Editor**, as tabelas `obra`, `exemplar`, `parametro` etc. devem aparecer.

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
| Branch | `main` (ou a sua) |
| Root Directory | *(vazio, raiz do repositório)* |
| Build Command | `cd frontend && npm ci && npm run build && cd ../backend && npm ci --omit=dev` |
| Start Command | `cd backend && node src/server.js` |
| Instance Type | **Free** |

4. Em **Environment Variables**, adicione:

| Variável | Valor | Para quê |
|---|---|---|
| `DATABASE_URL` | URL do Session pooler (passo 2) | conexão com o Supabase |
| `DATABASE_SSL` | `1` | o Supabase exige TLS |
| `DATABASE_POOL_MAX` | `5` | não estourar o limite de conexões do plano grátis |
| `FRONTEND_DIST` | `../frontend/dist` | o Express entrega a tela React |
| `COOKIE_SECURE` | `1` | cookie de sessão só por HTTPS |
| `SESSION_SECRET` | clique em **Generate** | assina o cookie de sessão |
| `SIGAA_FAKE` | `1` | SIGAA de teste (A001, P001, X001...) |
| `EMAIL_FAKE` | `1` | comprovante aparece nos **Logs** |
| `TZ` | `America/Maceio` | datas de empréstimo no fuso local |
| `NODE_VERSION` | `22` | versão do Node no build |

5. Em **Advanced → Health Check Path**, coloque `/api/saude`.
6. Clique em **Create Web Service** e acompanhe os **Logs**. Ao final, aparece:
   ```
   SIBI-IFAL API em http://localhost:10000 (SIGAA falso, e-mail no console)
   ```
   (a porta interna é definida pelo Render na variável `PORT`; o servidor já a lê).

As migrações rodam sozinhas a cada partida (`server.js` chama `migrar`), então o schema acompanha o código a cada deploy.

---

## 4. Testar em produção (10 min)

Abra `https://sibi-ifal.onrender.com` (o endereço aparece no topo do painel) e execute o roteiro:

| Passo | Entrada | Esperado |
|---|---|---|
| Login | `balcao` / `balcao` | tela "Novo empréstimo" |
| Caminho feliz | matrícula `A001`, tombos `T-0001` e `T-0002`, Confirmar | comprovante com prazo de 7 dias; o e-mail aparece nos **Logs** do Render |
| FE01 | `X001` | "Usuário sem vínculo ativo" |
| FE04 | `A001`, tombo `T-0010` | recusado: consulta local |
| Persistência | no Supabase, **Table Editor → emprestimo** | o empréstimo registrado está lá |

**Exercício:** desligue e ligue o serviço no Render (**Manual Deploy → Restart**) e confirme que os empréstimos continuam lá. Por que isso não aconteceria com o SQLite em disco no Render grátis?

---

## 5. Atualizações (5 min)

Cada `git push` na branch configurada dispara um novo deploy automático. Para testar, mude o texto do título em `frontend/src/pages/Emprestimo.jsx`, faça commit e push, e acompanhe os Logs.

---

## 6. Limitações do plano gratuito (discussão)

| Limitação | Efeito | Como mitigar |
|---|---|---|
| Render dorme após ~15 min sem acesso | primeiro acesso leva 30 a 60 s | aceitável para demonstração |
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
| `password authentication failed` | senha errada ou `[SUA-SENHA]` não substituída | redefinir a senha em Supabase → Database Settings |
| Login funciona mas "Faça login" logo em seguida | `COOKIE_SECURE=1` sem HTTPS, ou serviço reiniciou | acessar pela URL `https://` do Render |
| Página em branco em `/` | `FRONTEND_DIST` ausente ou build do frontend falhou | conferir o Build Command e a variável |
| `remaining connection slots are reserved` | conexões demais | `DATABASE_POOL_MAX=5` |

---

## Entregável da aula

1. URL pública do SIBI-IFAL funcionando.
2. Print do Table Editor do Supabase com o empréstimo registrado pela URL pública.
3. Revisão do **ADR-06 (Deploy no Render + Supabase)** da especificação (`docs/Especificacao_Projeto_SIBI_IFAL.md`, seção 5.5): confirmem ou corrijam o contexto (hospedagem gratuita para a disciplina), a decisão (Render + Supabase, serviço único) e as consequências, com o que vocês observaram no deploy e nas limitações da seção 6.
