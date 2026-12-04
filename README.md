# SIBI-IFAL, Sistema de Biblioteca do IFAL (APSI - BSI - IFAL Maceió)

> **Projeto didático** da disciplina **Análise e Projeto de Sistemas de Informação (APSI)**, do curso de Bacharelado em Sistemas de Informação (BSI) do IFAL, campus Maceió. O sistema é um protótipo de estudo, não um produto em uso pela biblioteca.

O SIBI-IFAL informatiza a circulação do acervo de uma biblioteca. No balcão, o bibliotecário registra empréstimos e devoluções. Pela internet, alunos, técnicos e professores reservam obras e renovam empréstimos. O sistema aplica as regras do regulamento (limites, prazos, multas, fila de reservas) e consulta o SIGAA para validar o vínculo do usuário.

## Objetivos de aprendizagem

O projeto percorre o ciclo completo de um sistema, da especificação à publicação. Cada etapa tem um lugar no repositório onde pode ser estudada.

| # | Etapa | O que se pratica | Onde estudar |
|:-:|-------|------------------|--------------|
| 1 | **Especificar com casos de uso** | Atores, regras de negócio, UCs detalhados com fluxo principal, alternativos (FA) e de exceção (FE) | [Especificação](docs/Especificacao_Projeto_SIBI_IFAL.md), seções 1 e 2 |
| 2 | **Modelar com UML** | Diagramas de casos de uso, de atividade, de classes participantes (VCP), de sequência e de comunicação | Especificação, seções 3 e 4 (há também a versão em Word, com as figuras) |
| 3 | **Projetar em camadas** | Pacotes, classes de projeto, padrão MVC, decisões arquiteturais (ADR) e modelo de dados | Especificação, seção 5; código em `backend/src/` |
| 4 | **Testar** | Testes unitários e de integração do backend e testes ponta a ponta (e2e) pelo navegador | `backend/test/` e `frontend/e2e/` |
| 5 | **Empacotar com Docker** | Banco, API e tela em contêineres, com um único comando | `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` |
| 6 | **Publicar em ambiente remoto** | Deploy da aplicação no Render e do banco no Supabase | [Aula prática de deploy](docs/deploy-render-supabase.md) |

A rastreabilidade liga as etapas: cada UC da especificação aponta para o controller, o serviço e os testes que o implementam (matriz da seção 6 da especificação).

## O que o sistema faz (v1.1)

| Caso de uso | Ator | Resumo |
|-------------|------|--------|
| **UC01 Realizar Empréstimo** | Bibliotecário | Identifica o usuário no SIGAA, confere pendências e limites, registra os exemplares e envia o comprovante |
| **UC02 Realizar Devolução** | Bibliotecário | Registra a devolução, gera multa por atraso e separa o exemplar para a próxima reserva da fila |
| **UC03 Reservar Exemplar** | Usuário | Reserva uma obra toda emprestada e entra na fila; a reserva não retirada em 48 h expira |
| **UC04 Renovar Empréstimo** | Usuário | Estende o prazo de devolução, respeitando o limite de renovações e a fila de reservas |

Os quatro UCs compartilham o «include» **Verificar Situação do Usuário** (vínculo ativo no SIGAA e ausência de multa ou atraso).

## Tecnologias

| Camada | Tecnologia |
|--------|------------|
| View | React 18 com Vite |
| Controller e Model | Node.js 22 com Express 5 |
| Banco de dados | PostgreSQL 17, com migrações SQL numeradas |
| Testes | `node --test` (backend), Jest + Playwright (e2e) |
| Contêineres | Docker Compose |
| Produção | Render (aplicação) + Supabase (banco) |

## Organização do repositório

- `docs/`: especificação (Markdown e Word), diagramas e a aula prática de deploy
- `backend/`: API em Node.js + Express + PostgreSQL, com os testes em `backend/test/`
- `frontend/`: telas do balcão e do usuário em React, com os testes e2e em `frontend/e2e/`
- `docker-compose.yml`: Postgres, API e frontend


## Arquitetura em camadas

As dependências só "descem": a tela chama as rotas, as rotas chamam os serviços, e os serviços usam os repositórios e os gateways. Nenhuma camada de baixo conhece as de cima. A tabela mostra como cada classe da análise (seção 4 da especificação) virou código.

| Pasta | Papel (MVC) | Classe da análise | Exemplos |
|-------|-------------|-------------------|----------|
| `frontend/src/pages/` | View | Telas «boundary» | `Emprestimo.jsx`, `Devolucao.jsx`, `Acervo.jsx`, `MeusEmprestimos.jsx` |
| `backend/src/routes/` | Controller | Controladores HTTP | `emprestimos.js`, `devolucoes.js`, `reservas.js`, `renovacoes.js` |
| `backend/src/services/` | Model (regras) | Controladores dos UCs «control» | `emprestimoService.js`, `devolucaoService.js`, `reservaService.js`, `renovacaoService.js` |
| `backend/src/repositories/` + `db/` | Model (persistência) | Entidades «entity» | tabelas `emprestimo`, `item_emprestimo`, `reserva`, `multa` |
| `backend/src/integration/` | Infraestrutura | `SigaaGateway`, `EmailGateway` «boundary» | SIGAA e e-mail reais ou falsos |
| `backend/src/model/` | Domínio puro | Regras sem banco | calendário (prazos) e multa |
| `backend/src/jobs/` | Rotina agendada | — | expiração de reservas |

**Exercício sugerido:** escolha um passo do diagrama de sequência de um UC (seção 4 da especificação) e encontre a linha de código correspondente em `routes/` e `services/`.

## Como rodar

### Com Docker (recomendado)

Pré-requisito: Docker Desktop em execução.

```powershell
docker compose up -d --build
docker compose exec backend node src/db/seed.js
```

Abra http://localhost:8080. Na aba **Bibliotecário**, entre com o usuário `balcao`, senha `balcao`; na aba **Aluno ou servidor**, entre com uma matrícula do SIGAA falso e a própria matrícula como senha (por exemplo `P001` / `P001`). Essas credenciais servem só para desenvolvimento.

| Serviço | Imagem | Porta |
|---------|--------|-------|
| `db` | `postgres:17-alpine` (volume `pgdata`) | 5432 |
| `backend` | `backend/Dockerfile` (`node:22-alpine`) | 3000 |
| `frontend` | `frontend/Dockerfile` (build Vite + `nginx:alpine`, proxy de `/api`) | 8080 |

Os dados ficam no volume `pgdata`. `docker compose down` preserva os dados; `docker compose down -v` apaga o banco.

### Sem contêiner (só o Postgres no Docker)

Pré-requisito: Node.js 20.12 ou superior.

```powershell
docker compose up -d db
cd backend
npm install
Copy-Item .env.example .env
npm run seed
npm run dev
```

Em outro terminal:

```powershell
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173.

## Dados de teste

O ambiente vem com o **SIGAA falso** e o **e-mail no console**: comprovantes e avisos aparecem no log do backend (`docker compose logs -f backend`).

| Matrícula | Situação no SIGAA falso |
|-----------|-------------------------|
| `A001` | Aluno ativo (limite 3, prazo 7 dias) |
| `T001` | Técnico ativo (limite 4, prazo 10 dias) |
| `P001` | Professor ativo (limite 5, prazo 14 dias) |
| `X001` | Vínculo inativo (FE01) |
| `ERRO` | SIGAA fora do ar (FE05 no balcão, FE03 na área do usuário) |

No SIGAA falso, a senha de cada usuário é a própria matrícula (premissa P-11). Tombos: `T-0001` a `T-0009` disponíveis; `T-0010` é de consulta local (FE04). A rotina de expiração de reservas roda a cada `RESERVA_EXPIRACAO_MIN` minutos (padrão 15; `0` desliga).

## Testes

Os testes são a forma de conferir que o código cumpre a especificação: cada fluxo (FA, FE) e cada regra de negócio (RN) dos UCs tem pelo menos um teste com o mesmo identificador no nome.

### Testes do backend (unitários e de integração)

Ficam em `backend/test/`, um arquivo por serviço (`emprestimoService`, `devolucaoService`, `reservaService`, `renovacaoService`), mais as funções puras (`calendario`, `multa`), a API HTTP (`api.test.js`) e o modo de produção. Eles usam um Postgres real (banco `sibi_test`, criado pelo compose na primeira subida do volume). Cada teste roda num schema próprio, apagado no final, e a data de "hoje" é fixa, para os prazos darem sempre o mesmo resultado.

```powershell
docker compose up -d db
cd backend
npm test
```

### Testes e2e (Playwright + Jest)

Ficam em `frontend/e2e/`. Eles abrem o Chromium com a janela visível (`headless: false`) e usam o sistema como uma pessoa usaria: login, os quatro UCs pela tela (empréstimo, devolução, reserva e renovação, com os principais fluxos de exceção) e o serviço único de produção (`/api/saude`, link direto para uma rota do React, cookie `Secure` em HTTPS). Antes de rodar, o setup recria o banco `sibi_e2e`, gera o build do React e sobe um backend próprio em `http://localhost:3100`, que serve a tela e a API. O Docker em 3000/8080 não é usado.

```powershell
docker compose up -d db
cd frontend
npx playwright install chromium   # só na primeira vez
npm run test:e2e
```

Variáveis opcionais: `E2E_HEADLESS=1` esconde o navegador (útil em CI), `E2E_SLOWMO=0` tira a pausa entre as ações e `E2E_PORT` troca a porta.

#### Contra o deploy no Render + Supabase

```powershell
cd frontend
npm run test:e2e:render
```

A URL fica em `frontend/e2e/render.env` (`E2E_BASE_URL`). Nesse modo não há banco local nem backend próprio. O setup espera o `/api/saude` responder por até 2 min, porque o Render grátis dorme. **Só rodam os cenários que não gravam no banco do Supabase**; os que registram empréstimos, devoluções, reservas ou renovações aparecem como `skipped`. O FA02 do UC01 usa os exemplares T-0007 e T-0008 sem confirmar o empréstimo, então eles precisam estar disponíveis no acervo publicado. Se você trocou a senha do operador no Render, informe `E2E_LOGIN` e `E2E_SENHA` no `render.env`. Qualquer outra URL também funciona: por exemplo, `E2E_BASE_URL=http://localhost:8080` testa o Docker.

## Publicar na internet (Render + Supabase)

O passo a passo está em formato de aula prática: [docs/deploy-render-supabase.md](docs/deploy-render-supabase.md). Em produção, o Express também entrega a tela React (`FRONTEND_DIST`), o banco fica no Supabase (`DATABASE_SSL=1`) e as migrações rodam sozinhas a cada partida. A decisão está registrada no ADR-06 da especificação.

## Integrações reais

Para usar o SIGAA e o e-mail reais, ajuste `SIGAA_FAKE=0`, `EMAIL_FAKE=0` e as variáveis `SIGAA_*` e `SMTP_*` (no `.env` ou no `docker-compose.yml`). Os contratos assumidos para o SIGAA estão nas premissas P-04 (consulta de vínculo) e P-11 (autenticação) da especificação.
