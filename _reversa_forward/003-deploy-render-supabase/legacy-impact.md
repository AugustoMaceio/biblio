# Legacy Impact: Deploy no Render + Supabase

> Identificador: `003-deploy-render-supabase`
> Data: `2026-12-03`
> Feature greenfield sobre o código das features 001 e 002, sem legado extraído. Âncora: `_reversa_sdd/prd.md` + `_reversa_sdd/sdd/uc01-realizar-emprestimo.md`.
> **Registro retroativo:** T001 a T007 foram escritas fora do pipeline. Este agente só escreveu `backend/test/producao.test.js`.
> Política de edição no momento do registro: `allowLegacyEdits: true`, `allowedPaths: ["backend/**", "frontend/**", ".gitignore", "README.md", "docker-compose.yml", "docs/**"]`.

## Arquivos afetados

| Arquivo afetado | Componente | Tipo | Severidade | Justificativa |
|-----------------|------------|------|------------|---------------|
| `backend/src/app.js` | EmprestimoController / infraestrutura HTTP | regra-alterada | MEDIUM | Serve a SPA (`FRONTEND_DIST`), cookie `Secure` com `trust proxy` (`COOKIE_SECURE`), `GET /api/saude` |
| `backend/src/db/conexao.js` | Persistência | regra-alterada | MEDIUM | TLS opcional (`DATABASE_SSL`, sem validação do certificado) e `DATABASE_POOL_MAX` |
| `backend/.env.example` | Configuração | regra-alterada | LOW | Variáveis novas documentadas |
| `backend/test/producao.test.js` | Testes | componente-novo | LOW | 5 testes do modo produção |
| `docs/deploy-render-supabase.md` | Documentação | componente-novo | LOW | Roteiro de aula prática |
| `README.md` | Raiz | regra-alterada | LOW | Seção "Publicar na internet" |

## Diff conceitual

- **HTTP:** com as variáveis de produção ligadas, um só processo Express entrega a tela e a API na mesma origem. Sem elas, nada muda (o Docker continua com nginx na frente).
- **Persistência:** a mesma camada `pg`, agora com TLS opcional para um Postgres gerenciado. Schema e migrações não mudam.
- **Contrato novo:** `GET /api/saude` → `{ "ok": true }`, público.

## Preservadas

Todas as regras do UC01 (`001/regression-watch.md` W001 a W009) e da infraestrutura da feature 002 (W001 a W005): 28/28 testes passando.

## Modificadas

Nenhuma regra de negócio modificada.
