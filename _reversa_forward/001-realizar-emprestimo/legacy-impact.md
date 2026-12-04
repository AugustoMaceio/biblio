# Legacy Impact: UC01 Realizar Empréstimo

> Identificador: `001-realizar-emprestimo`
> Data: `2026-12-03`
> Feature greenfield, sem legado pré-existente. Âncora: `_reversa_sdd/prd.md` + `_reversa_sdd/sdd/uc01-realizar-emprestimo.md`.
> Política de edição no momento da execução: `allowLegacyEdits: true`, `allowedPaths: ["backend/**", "frontend/**", ".gitignore", "README.md"]`. Nenhuma escrita fora dessa lista.

## Arquivos afetados

| Arquivo afetado | Componente (spec SDD) | Tipo | Severidade | Justificativa |
|-----------------|------------------------|------|------------|---------------|
| `backend/package.json`, `backend/.env.example` | Projeto backend | componente-novo | LOW | Scaffolding |
| `backend/src/db/conexao.js`, `migrar.js` | Persistência | componente-novo | LOW | SQLite e migrações |
| `backend/src/db/migrations/001_schema_inicial.sql` | Entidades «entity» | componente-novo | MEDIUM | Schema base de toda a circulação, que futuros UCs vão estender |
| `backend/src/db/seed-dev.sql`, `seed.js` | Dados de desenvolvimento | componente-novo | LOW | Só no ambiente de desenvolvimento |
| `backend/src/model/*.js` | Domínio puro | componente-novo | MEDIUM | `calendario.js` implementa RN02 com a premissa P-03 |
| `backend/src/repositories/*.js` | Entidades «entity» | componente-novo | LOW | SQL de acesso |
| `backend/src/services/situacaoUsuarioService.js` | Verificar Situação do Usuário («include») | componente-novo | HIGH | RN03 + RN08; será reutilizado por UC03 e UC04 |
| `backend/src/services/emprestimoService.js`, `parametroService.js` | ControladorRealizarEmprestimo «control» | componente-novo | HIGH | RN01, RN02, RN05, FA01 e a transação do empréstimo |
| `backend/src/integration/*.js` | SigaaGateway, EmailGateway «boundary» | componente-novo | MEDIUM | O contrato do SIGAA é assumido (🟡) |
| `backend/src/routes/*.js`, `app.js`, `server.js`, `container.js` | EmprestimoController | componente-novo | MEDIUM | API e autenticação (P-01) |
| `backend/test/*.js` | Testes | componente-novo | LOW | 23 testes |
| `frontend/**` | TelaEmprestimo «boundary» | componente-novo | LOW | Tela do balcão |
| `.gitignore`, `README.md` | Raiz do projeto | componente-novo | LOW | Higiene e instruções |

## Diff conceitual

- **Persistência:** passa a existir o schema da circulação (usuário, obra, exemplar, empréstimo, item, reserva, multa, parâmetro, operador). Reserva e multa só são lidas neste UC; quem as escreve serão UC02 e UC03.
- **Regras:** RN01, RN02, RN03, RN05 e RN08 ficam centralizadas nos serviços. A API não guarda estado e a confirmação revalida tudo antes de gravar.
- **Integrações:** SIGAA e e-mail atrás de módulos substituíveis, com versões falsas ligadas por `SIGAA_FAKE` e `EMAIL_FAKE`.

## Preservadas

n/a: projeto greenfield, sem regras 🟢 extraídas de legado.

## Modificadas

n/a: projeto greenfield.
