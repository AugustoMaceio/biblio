# Legacy Impact: Testes e2e com Playwright + Jest

> Identificador: `004-testes-e2e-playwright`
> Data: `2026-12-03`
> Feature greenfield sobre o código das features 001 a 003, sem legado extraído. Âncora: `_reversa_sdd/prd.md` + `_reversa_sdd/sdd/uc01-realizar-emprestimo.md`.
> **Registro retroativo:** o código foi escrito antes do registro, a pedido do usuário.
> Política de edição no momento do registro: `allowLegacyEdits: true`, `allowedPaths: ["backend/**", "frontend/**", ".gitignore", "README.md", "docker-compose.yml", "docs/**"]`.

## Arquivos afetados

| Arquivo afetado | Componente | Tipo | Severidade | Justificativa |
|-----------------|------------|------|------------|---------------|
| `frontend/e2e/config.js` | Testes e2e | componente-novo | LOW | URLs, porta, banco e opções do navegador |
| `frontend/e2e/setup.js` | Testes e2e | componente-novo | LOW | Prepara banco, build e backend |
| `frontend/e2e/teardown.js` | Testes e2e | componente-novo | LOW | Encerra o backend |
| `frontend/e2e/emprestimo.e2e.test.js` | Testes e2e | componente-novo | LOW | 8 cenários do UC01 pela tela |
| `frontend/jest.e2e.config.js` | Testes e2e | componente-novo | LOW | Config do Jest |
| `frontend/package.json` | Frontend | regra-alterada | LOW | Script `test:e2e` e 3 devDependencies |
| `frontend/package-lock.json` | Frontend | regra-alterada | LOW | Dependências instaladas |
| `README.md` | Raiz | regra-alterada | LOW | Seção de testes e2e, incluindo o modo Render |
| `frontend/e2e/render.env` | Testes e2e | componente-novo | LOW | URL do deploy no Render (`E2E_BASE_URL`) |

## Diff conceitual

- **Testes:** o UC01 passa a ser verificado também pela interface, num navegador real, além dos testes de serviço e de API do backend.
- **Código de produção:** nenhuma linha alterada. O build do frontend e a imagem Docker não incluem as devDependencies novas.

## Preservadas

Todas as regras do UC01 e da infraestrutura (features 001 a 003). Os 28 testes do backend não foram tocados.

## Modificadas

Nenhuma regra de negócio modificada.
