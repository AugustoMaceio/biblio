# Questions: Testes e2e com Playwright + Jest

> Dúvidas não resolvidas pelo `/reversa-clarify`. Cada uma virou premissa no `roadmap.md` §4.

| # | Dúvida | Premissa adotada | Onde impacta |
|---|--------|------------------|--------------|
| 1 | O teste do RN01 depende dos 2 empréstimos da A001 feitos no fluxo principal | P-01: aceitável; os testes do arquivo rodam em ordem | `frontend/e2e/emprestimo.e2e.test.js` |
| 2 | `headless: false` por padrão quebra um CI sem display | P-02: sem CI por enquanto; quando houver, ele usa `E2E_HEADLESS=1` | `frontend/e2e/config.js` |
