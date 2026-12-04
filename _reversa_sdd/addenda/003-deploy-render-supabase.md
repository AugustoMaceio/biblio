# Adendo: Deploy no Render + Supabase

> Identificador: `003-deploy-render-supabase`
> Data: `2026-12-03`
> Cenário: `greenfield`
> Origem: registro retroativo (código escrito fora do pipeline e registrado depois)

## Vigência

Vigente desde 2026-12-03.

## Resumo da entrega

Publicação do MVP do UC01 na internet, sem custo, para uso em aula. O banco PostgreSQL fica no **Supabase**, e a API com a tela React roda num único Web Service do **Render**. O backend ganhou chaves de configuração que ficam desligadas por padrão:

- `DATABASE_SSL`: TLS com o banco, sem validar o certificado;
- `DATABASE_POOL_MAX`: tamanho do pool de conexões;
- `FRONTEND_DIST`: o Express serve a SPA, com fallback para `index.html` fora de `/api/`;
- `COOKIE_SECURE`: cookie `Secure` com `trust proxy`.

Há também a rota pública `GET /api/saude`. Sem essas variáveis, o ambiente local e o Docker ficam como antes. A entrega inclui o roteiro de aula `docs/deploy-render-supabase.md` e a seção correspondente no README. Os 28 testes passam no Postgres, incluindo 5 novos do modo produção. O deploy real no Render e o TLS com o Supabase não foram verificados pelo agente. **9 de 9 ações concluídas.**

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | Stack | componente-novo | Além do Docker local, o sistema pode rodar em produção como um serviço único no Render, com Postgres gerenciado no Supabase |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Componentes | componente-novo | `app.js` pode servir a tela React (`FRONTEND_DIST`) e `conexao.js` aceita TLS e limite de pool por variável de ambiente |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Contratos | componente-novo | Novo endpoint público `GET /api/saude` → `{ "ok": true }`; com `COOKIE_SECURE=1`, o cookie de sessão só é emitido com `Secure`, sob HTTPS informado pelo proxy |
| `_reversa_sdd/sdd/uc01-realizar-emprestimo.md` | Regras | componente-novo | Regras de negócio do UC01 inalteradas |
| `_reversa_sdd/addenda/002-postgres-docker.md` | Resumo da entrega | componente-novo | A implantação com Docker Compose continua válida; esta entrega acrescenta um segundo alvo (Render + Supabase) sem alterá-la |
| `docs/Especificacao_Projeto_SIBI_IFAL.md` | 5.5, 5.7 | componente-novo | A decisão de deploy ainda não consta como ADR; premissa: entra como ADR-06, e não ADR-03 como sugere o roteiro (ver `questions.md` da feature) |

## Regras sob vigilância

W001, W002, W003, W004, W005 (seção Observações, sem peso de regressão), em `_reversa_forward/003-deploy-render-supabase/regression-watch.md`.

## Fontes

- `_reversa_forward/003-deploy-render-supabase/legacy-impact.md`
- `_reversa_forward/003-deploy-render-supabase/regression-watch.md`
- `_reversa_forward/003-deploy-render-supabase/requirements.md`
- `_reversa_forward/003-deploy-render-supabase/progress.jsonl`
- `_reversa_forward/003-deploy-render-supabase/questions.md`
