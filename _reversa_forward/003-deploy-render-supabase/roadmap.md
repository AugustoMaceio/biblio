# Roadmap: Deploy no Render + Supabase

> Identificador: `003-deploy-render-supabase`
> Data: `2026-12-03`
> Requirements: `_reversa_forward/003-deploy-render-supabase/requirements.md`
> Registro retroativo: as decisões abaixo descrevem o código entregue.

> ⚠️ O `requirements.md` tem 3 marcadores `[DÚVIDA]` que não passaram pelo `/reversa-clarify`. Eles viraram premissas (seção 4).

## 1. Resumo da abordagem

Um único Web Service no Render executa `cd backend && node src/server.js`. O Build Command compila o React (`frontend/dist`) e instala o backend sem as dependências de desenvolvimento. O Express ganha três chaves opcionais: `FRONTEND_DIST` (servir a SPA com fallback para `index.html`), `COOKIE_SECURE` (cookie `Secure` + `trust proxy`) e o health check `/api/saude`. A conexão ganha `DATABASE_SSL` (TLS) e `DATABASE_POOL_MAX`. O banco é o Postgres gerenciado do Supabase, acessado pelo **Session pooler** (IPv4, compatível com o Render). As migrações já rodavam na partida (feature 002), então cada deploy atualiza o schema sozinho.

## 2. Princípios aplicados

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Dependências só "descem" (`ESP#5.1`) | Mudanças só em `app.js` e `db/conexao.js` (infraestrutura) | respeita |
| Simplicidade | Um serviço, sem Docker em produção; tudo ligado por variáveis de ambiente | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Render (Web Service, Node 22, plano grátis) | Deploy a partir do GitHub com HTTPS automático | Railway, Fly.io, VPS | 🟢 |
| D-02 | Supabase (Postgres gerenciado) via **Session pooler** | Plano grátis; a conexão direta é só IPv6, e o Render conecta por IPv4 | Neon, Render Postgres (expira no grátis) | 🟢 |
| D-03 | Serviço único: o Express serve o React (`FRONTEND_DIST`) | Mesma origem, então o cookie de sessão funciona sem CORS (como o proxy do nginx no Docker) | Static Site separado + CORS | 🟢 |
| D-04 | `COOKIE_SECURE=1` liga `cookie.secure` e `trust proxy 1` | O HTTPS termina no proxy do Render | Sempre `secure` (quebraria o Docker em http) | 🟢 |
| D-05 | `DATABASE_SSL=1` com `rejectUnauthorized: false` | O Supabase exige TLS; a validação da CA fica para depois (P-02) | Embutir o certificado CA | 🟡 |
| D-06 | `DATABASE_POOL_MAX` (padrão 10; 5 no Render) | Limite de conexões do plano grátis | Pool fixo | 🟢 |
| D-07 | `GET /api/saude` público | Health Check Path do Render | Health check em `/` | 🟢 |

## 4. Premissas

| Premissa | Origem (`requirements.md` seção) | Risco se errada |
|----------|----------------------------------|-----------------|
| P-01: o ADR de deploy é um entregável dos alunos; quando escrito, deve ser numerado como ADR-06 | §10, 1ª dúvida | Baixo: numeração inconsistente na especificação |
| P-02: TLS sem validar o certificado é aceitável para a aula | §10, 2ª dúvida | Médio: vulnerável a interceptação em uso real |
| P-03: sessões em memória são aceitáveis no MVP | §10, 3ª dúvida | Baixo: reinício ou deploy desloga os usuários |

## 5. Delta arquitetural

| Componente | Origem | Tipo de mudança | Resumo |
|------------|--------|-----------------|--------|
| `backend/src/app.js` | feature 001 | regra-alterada | `FRONTEND_DIST`, `COOKIE_SECURE`, `/api/saude` |
| `backend/src/db/conexao.js` | feature 002 | regra-alterada | `DATABASE_SSL`, `DATABASE_POOL_MAX` |
| `backend/.env.example` | feature 002 | regra-alterada | Variáveis novas documentadas |
| `docs/deploy-render-supabase.md` | — | componente-novo | Roteiro de aula prática |
| `README.md` | feature 002 | regra-alterada | Seção "Publicar na internet" |

## 6. Delta no modelo de dados

n/a: o schema não muda. O mesmo `001_schema_inicial.sql` roda no Supabase.

## 7. Delta de contratos externos

| Contrato | Tipo | Detalhe |
|----------|------|---------|
| `GET /api/saude` | HTTP | `200 {"ok": true}`, sem autenticação |
| Postgres gerenciado | TCP + TLS | `DATABASE_URL` do Session pooler do Supabase |

## 8. Plano de migração

n/a: o banco do Supabase nasce vazio; `npm run seed` com `DATABASE_SSL=1` cria o schema e os dados de exemplo.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| O Render dorme e o primeiro acesso demora | baixo | alto | Aceitável para demonstração |
| O Supabase pausa projetos inativos | médio | médio | Reativar no painel; documentado no roteiro |
| A interface dos painéis muda | baixo | médio | O roteiro avisa e descreve a intenção de cada passo |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] Testes do modo produção (RF-01, RF-04, RF-05) passando
- [ ] `npm test` completo passando (RF-07)
- [ ] Deploy real no Render + Supabase executado pelo usuário (fora do alcance do agente)

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Registro retroativo gerado por `/reversa-plan` | reversa |
