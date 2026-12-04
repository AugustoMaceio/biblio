# Questions: Deploy no Render + Supabase

> Dúvidas não resolvidas pelo `/reversa-clarify`. Cada uma virou premissa no `roadmap.md` §4.

| # | Dúvida | Premissa adotada | Onde impacta |
|---|--------|------------------|--------------|
| 1 | O roteiro pede o "ADR-03 (Deploy)", mas o ADR-03 já existe (API sem estado) | P-01: entregável dos alunos, numerado ADR-06 | `docs/deploy-render-supabase.md` §Entregável; `docs/Especificacao_Projeto_SIBI_IFAL.md` §5.5 |
| 2 | TLS sem validar o certificado (`rejectUnauthorized: false`) | P-02: aceitável para a aula | `backend/src/db/conexao.js` |
| 3 | Sessões em memória (reinício desloga) | P-03: aceitável no MVP | `backend/src/app.js` |

## Observação encontrada no registro

- `docs/Especificacao_Projeto_SIBI_IFAL.md`, linha 1: começa com `fi# Especificação do Projeto`. O "fi" parece ter sido digitado por engano e quebra o título no Markdown. O arquivo não foi alterado aqui.
