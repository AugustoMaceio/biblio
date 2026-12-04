# SIBI-IFAL, MVP do UC01 Realizar Empréstimo

Sistema de Biblioteca do IFAL. Este MVP implementa só o **UC01 Realizar Empréstimo** (balcão do bibliotecário), com as regras RN01, RN02, RN03, RN05 e RN08 da especificação.

- `backend/`: API em Node.js + Express + PostgreSQL
- `frontend/`: tela do balcão em React (Vite), servida por nginx no Docker
- `docker-compose.yml`: Postgres, API e frontend
- Especificação: `docs/Especificacao_Projeto_SIBI_IFAL.md`; planejamento SDD (Reversa): `_reversa_sdd/` e `_reversa_forward/`

## Rodar tudo com Docker

Pré-requisito: Docker Desktop em execução.

```powershell
docker compose up -d --build
docker compose exec backend node src/db/seed.js
```

Abra http://localhost:8080 e entre com o usuário `balcao`, senha `balcao` (só para desenvolvimento).

| Serviço | Imagem | Porta |
|---------|--------|-------|
| `db` | `postgres:17-alpine` (volume `pgdata`) | 5432 |
| `backend` | `backend/Dockerfile` (`node:22-alpine`) | 3000 |
| `frontend` | `frontend/Dockerfile` (build Vite + `nginx:alpine`, proxy de `/api`) | 8080 |

Os dados ficam no volume `pgdata`. `docker compose down` preserva os dados; `docker compose down -v` apaga o banco.

## Desenvolver sem contêiner (só o Postgres no Docker)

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

## Publicar na internet (Render + Supabase)

Passo a passo em formato de aula prática: [docs/deploy-render-supabase.md](docs/deploy-render-supabase.md). Em produção, o Express também entrega a tela React (`FRONTEND_DIST`), e o banco fica no Supabase (`DATABASE_SSL=1`).

## Dados de teste

O ambiente vem com o **SIGAA falso** e o **e-mail no console** (o comprovante aparece no log do backend: `docker compose logs -f backend`).

| Matrícula | Situação no SIGAA falso |
|-----------|-------------------------|
| `A001` | Aluno ativo (limite 3, prazo 7 dias) |
| `T001` | Técnico ativo (limite 4, prazo 10 dias) |
| `P001` | Professor ativo (limite 5, prazo 14 dias) |
| `X001` | Vínculo inativo (FE01) |
| `ERRO` | SIGAA fora do ar (FE05) |

Tombos: `T-0001` a `T-0009` disponíveis; `T-0010` é de consulta local (FE04).

## Testes

Os testes usam um Postgres real (banco `sibi_test`, criado pelo compose na primeira subida do volume). Cada teste roda num schema próprio, apagado no final.

```powershell
docker compose up -d db
cd backend
npm test
```

### Testes e2e (Playwright + Jest)

Os testes ficam em `frontend/e2e/`. Eles abrem o Chromium com a janela visível (`headless: false`) e percorrem o UC01 pela tela: login, fluxo principal, FE01, FE03, FE04, RN05, FA02 e o limite RN01. Também conferem o serviço único da feature 003: `/api/saude`, link direto para uma rota do React e cookie `Secure` em HTTPS. Antes de rodar, o setup recria o banco `sibi_e2e`, gera o build do React e sobe um backend próprio em `http://localhost:3100`, que serve a tela e a API. O Docker em 3000/8080 não é usado.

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

A URL fica em `frontend/e2e/render.env` (`E2E_BASE_URL`). Nesse modo não há banco local nem backend próprio. O setup espera o `/api/saude` responder por até 2 min, porque o Render grátis dorme. **Só rodam os 10 cenários que não gravam no banco do Supabase.** O fluxo principal, o FE04 e o RN01 registram empréstimos e aparecem como `skipped`. O FA02 usa os exemplares T-0007 e T-0008 sem confirmar o empréstimo, então eles precisam estar disponíveis no acervo publicado. Se você trocou a senha do operador no Render, informe `E2E_LOGIN` e `E2E_SENHA` no `render.env`. Qualquer outra URL também funciona: por exemplo, `E2E_BASE_URL=http://localhost:8080` testa o Docker.

## Arquitetura

O backend segue as camadas da especificação (`ESP#5.1`); as dependências só "descem":

| Pasta | Papel (MVC) | Classe da análise |
|-------|-------------|-------------------|
| `frontend/src/pages/Emprestimo.jsx` | View | `TelaEmprestimo` «boundary» |
| `backend/src/routes/` | Controller | `EmprestimoController` |
| `backend/src/services/` | Model (regras) | `ControladorRealizarEmprestimo` «control» |
| `backend/src/repositories/` + `db/` | Model (persistência, PostgreSQL) | entidades «entity» |
| `backend/src/integration/` | Infraestrutura | `SigaaGateway`, `EmailGateway` «boundary» |
| `backend/src/model/` | Domínio puro | regras de calendário e erros |

Para usar o SIGAA e o e-mail reais, ajuste `SIGAA_FAKE=0`, `EMAIL_FAKE=0` e as variáveis `SIGAA_*` e `SMTP_*` (no `.env` ou no `docker-compose.yml`). O contrato assumido para o SIGAA está em `_reversa_forward/001-realizar-emprestimo/interfaces/sigaa-vinculo.md`.
