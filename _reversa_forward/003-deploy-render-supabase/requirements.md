# Requirements: Deploy no Render + Supabase

> Identificador: `003-deploy-render-supabase`
> Data: `2026-12-03`
> Pasta da extração reversa: `_reversa_sdd/` (âncora greenfield: `prd.md` + `sdd/uc01-realizar-emprestimo.md`; adendos 001 e 002 vigentes)
> Origem: **registro retroativo**. O código foi escrito fora do pipeline em 2026-12-03 e este documento descreve o que foi entregue.
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Publicar o MVP do UC01 na internet, sem custo, para uso em aula: o banco PostgreSQL fica no Supabase e a aplicação (API + tela React) roda num único Web Service do Render. A feature acrescenta ao backend chaves de configuração que ficam desligadas por padrão, de modo que o ambiente local e o Docker continuam iguais. Também inclui um roteiro de aula prática com o passo a passo do deploy.

## 2. Contexto

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/addenda/002-postgres-docker.md` | O banco já é PostgreSQL e as migrações rodam na partida, o que permite usar um Postgres gerenciado | 🟢 |
| `docs/Especificacao_Projeto_SIBI_IFAL.md#5.7` | Na implantação local, o nginx faz proxy de `/api` (mesma origem para o cookie) | 🟢 |
| `docs/deploy-render-supabase.md` | Arquitetura de produção, variáveis de ambiente e limitações do plano grátis | 🟢 |
| `backend/src/app.js`, `backend/src/db/conexao.js` | Código entregue | 🟢 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Professor da disciplina | Conduzir a aula prática de deploy | Segue `docs/deploy-render-supabase.md` com a turma |
| Aluno | Publicar o próprio SIBI-IFAL | Cria o banco no Supabase, o serviço no Render e testa pela URL pública |
| Avaliador | Testar o sistema sem instalar nada | Abre a URL `https://...onrender.com` e executa o roteiro |

## 4. Regras de negócio novas ou alteradas

Nenhuma. As regras do UC01 continuam inalteradas.

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Com `FRONTEND_DIST` definido, o Express serve o build do React, e toda rota fora de `/api/` devolve o `index.html` | Must | `GET /` e `GET /qualquer/rota` devolvem o HTML da tela; `/api/*` continua com a API | 🟢 |
| RF-02 | Com `DATABASE_SSL=1`, a conexão com o Postgres usa TLS | Must | Conecta no Session pooler do Supabase | 🟡 |
| RF-03 | O tamanho do pool de conexões é configurável por `DATABASE_POOL_MAX` (padrão 10) | Should | Com `DATABASE_POOL_MAX=5`, o pool não passa de 5 conexões | 🟢 |
| RF-04 | Com `COOKIE_SECURE=1`, o cookie de sessão só trafega por HTTPS, confiando no proxy do Render (`trust proxy`) | Must | Atrás de proxy HTTPS (`X-Forwarded-Proto: https`), o `Set-Cookie` sai com `Secure` | 🟢 |
| RF-05 | `GET /api/saude` responde `{ "ok": true }` sem exigir login (health check) | Must | 200 sem cookie | 🟢 |
| RF-06 | Roteiro de aula com o passo a passo do deploy, as variáveis, o teste em produção e a solução de problemas | Must | `docs/deploy-render-supabase.md` referenciado no README | 🟢 |
| RF-07 | Sem as variáveis novas, o comportamento local e o do Docker não mudam | Must | `npm test` e o `docker compose` seguem funcionando | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Segurança | Cookie `httpOnly` + `sameSite=lax` + `secure` em produção | `app.js` | 🟢 |
| Segurança | TLS cifra o tráfego com o Supabase; o certificado não é validado | `conexao.js`, `rejectUnauthorized: false` | 🟡 |
| Custo | Roda nos planos gratuitos do Render e do Supabase | Roteiro, seção 6 | 🟡 |
| Disponibilidade | O Render grátis dorme após ~15 min; a primeira requisição demora de 30 a 60 s | Roteiro, seção 6 | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Tela e API no mesmo serviço
  Dado o backend com FRONTEND_DIST apontando para o build do React
  Quando acesso "/" e "/emprestimos"
  Então recebo a tela do React
  E "/api/saude" responde {"ok": true}

Cenário: Cookie seguro atrás do proxy HTTPS
  Dado o backend com COOKIE_SECURE=1
  Quando faço login numa requisição repassada com X-Forwarded-Proto https
  Então o cookie de sessão vem marcado como Secure

Cenário: Ambiente local inalterado
  Dado o backend sem FRONTEND_DIST, DATABASE_SSL e COOKIE_SECURE
  Quando rodo os testes e o docker compose
  Então tudo funciona como na feature 002
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01, RF-02, RF-04, RF-05, RF-06, RF-07 | Must | Sem eles o deploy não funciona ou quebra o ambiente local |
| RF-03 | Should | Necessário só no plano grátis do Supabase |

## 9. Esclarecimentos

> Nenhuma sessão de dúvidas registrada ainda. As dúvidas abaixo estão em `questions.md`.

## 10. Lacunas

- 🔴 [DÚVIDA] O roteiro pede para escrever o "ADR-03 (Deploy)", mas a especificação já tem um ADR-03 (API sem estado) e vai até o ADR-05. O ADR de deploy deveria ser o ADR-06, escrito pelos alunos como entregável ou já incluído na especificação?
- 🔴 [DÚVIDA] `rejectUnauthorized: false` é aceitável fora da aula, ou o certificado CA do Supabase deve ser configurado antes de qualquer uso real?
- 🔴 [DÚVIDA] Com as sessões em memória, um reinício desloga todos os usuários. Isso é aceitável para o MVP, ou a sessão deve ir para o Postgres?

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Registro retroativo da feature (código já entregue) | reversa |
