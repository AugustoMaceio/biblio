# Interface: SIGAA, consulta de vínculo

> Feature: `001-realizar-emprestimo`. Direção: SIBI → SIGAA (cliente). Confidência: 🟡 (o contrato real não está documentado na `ESP`).

## Porta no SIBI (`backend/src/integration/vinculoGateway.js`)

```js
// Retorna { matricula, nome, email, categoria, ativo }
// Lança SigaaIndisponivelError em erro de rede, 5xx ou timeout
export async function consultarVinculo(matricula) { ... }
```

A implementação é escolhida pela variável `SIGAA_FAKE`: `1` usa `sigaaFake.js` e qualquer outro valor usa o cliente HTTP.

## Requisição assumida

- `GET ${SIGAA_URL}/vinculos/${matricula}` com `Authorization: Bearer ${SIGAA_TOKEN}` (lidos do `.env`, nunca versionados)
- `fetch` com `signal: AbortSignal.timeout(5000)`

## Resposta assumida

```json
{ "matricula": "2024001234", "nome": "Fulano de Tal", "email": "fulano@aluno.ifal.edu.br",
  "categoria": "ALUNO", "ativo": true }
```

## Erros

| Situação | Tratamento |
|----------|------------|
| 404 | `{ ativo: false }`, gera FE01 |
| 5xx, erro de rede, timeout | `SigaaIndisponivelError`, gera FE05 (o frontend oferece "tentar de novo") |
| Categoria desconhecida | `SigaaIndisponivelError` com log |

## Falso (`sigaaFake.js`)

| Matrícula | Resultado |
|-----------|-----------|
| `A001` | Aluno ativo |
| `T001` | Técnico ativo |
| `P001` | Professor ativo |
| `X001` | Vínculo inativo |
| `ERRO` | Lança `SigaaIndisponivelError` |
