# Roadmap: UC01 Realizar Empréstimo

> Identificador: `001-realizar-emprestimo`
> Data: `2026-12-03`
> Requirements: `_reversa_forward/001-realizar-emprestimo/requirements.md`
> Fonte: `_reversa_sdd/fontes/Especificacao_Projeto_SIBI_IFAL.md` (**`ESP`**)
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

> ⚠️ **Aviso de execução autônoma:** o `requirements.md` tem 3 marcadores `[DÚVIDA]` que não passaram pelo `/reversa-clarify`. Eles viraram premissas (seção 4) e as decisões que dependem deles estão marcadas com 🟡. Revise `questions.md` antes do coding.

> **Stack definida pelo usuário (2026-12-03):** Node.js + Express no backend e React simples no frontend, com a orientação "keep it simple". Isso substitui a sugestão Spring Boot de `ESP#5.4`, que deixa a equipe livre para trocar mediante justificativa.

## 1. Resumo da abordagem

Projeto greenfield com duas pastas, `backend/` e `frontend/`.

O backend é uma API REST em Express com camadas finas que espelham os pacotes de `ESP#5.1`: `routes` (controller), `services` (regras), `repositories` (SQL), `integration` (SIGAA e e-mail) e `model` (funções de domínio puras). O banco é SQLite num arquivo único, sem servidor para instalar.

O frontend é uma única página React (Vite) para o balcão. A lista de exemplares em construção fica no estado do React. A API não guarda estado entre chamadas: o cliente manda a matrícula e os tombos a cada passo, e a confirmação revalida tudo numa única transação. SIGAA e e-mail ficam atrás de módulos substituíveis (`ESP#5.5 ADR-01`), com versão falsa no modo de desenvolvimento.

Este UC também cria a base reutilizada por 002 a 004: o schema completo, a verificação de situação do usuário, os parâmetros e o login.

## 2. Princípios aplicados

Sem `.reversa/principles.md`. As diretrizes da `ESP` foram aplicadas como princípios:

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Dependências só "descem" (`ESP#5.1`) | `routes → services → repositories/integration → model`; `model` não importa nada | respeita |
| Integração externa por interface (`ESP#5.5 ADR-01`) | `integration/vinculoGateway.js` e `integration/notificacaoGateway.js` com implementação real e falsa | respeita |
| Consistência VCP ↔ interação ↔ código (`ESP#4.5`) | `emprestimoService` expõe `identificarUsuario`, `adicionarExemplar` e `confirmar` com os mesmos nomes da VCP | respeita, com ajustes (D-04, D-05) a refletir na `ESP` |
| Simplicidade (pedido do usuário) | Sem ORM, sem framework de estado no React, sem Docker | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Backend em Node.js 20+ com Express 4 e módulos ES (`"type": "module"`) | Pedido do usuário | Spring Boot (`ESP#5.4`), NestJS (pesado) | 🟢 |
| D-02 | Frontend em React 18 com Vite, `fetch` puro e CSS simples; proxy do Vite para `/api` | Pedido do usuário ("frontend simples") | Next.js, Redux, biblioteca de componentes | 🟢 |
| D-03 | SQLite via `better-sqlite3` (síncrono) num arquivo `backend/data/sibi.db`; migrações `.sql` numeradas aplicadas na partida por um script de ~20 linhas | Zero instalação, transações simples | PostgreSQL (`ESP#5.4`), ORM (Prisma, Sequelize) | 🟡 |
| D-04 | Nova entidade `obra`; `exemplar` pertence a uma obra; `reserva` aponta para a obra e, depois de separada, para o exemplar | RN06 e RN07 falam de reserva "para a obra" | Reserva só por exemplar (VCP) | 🟡 |
| D-05 | `data_prevista` e `data_devolucao` ficam em `item_emprestimo` | A devolução (UC02) e a renovação (UC04) são por exemplar | Datas em `emprestimo` (VCP) | 🟡 |
| D-06 | Limites, prazos, multa, renovações e horas de reserva na tabela `parametro`, lidos por `parametroService` | O Administrador mantém os parâmetros (`ESP#1.1`); a tela fica fora desta fila | Constantes no código | 🟡 |
| D-07 | API sem estado: `identificarUsuario(matricula)`, `adicionarExemplar(matricula, tombosAtuais, tombo)` e `confirmar(matricula, tombos, bibliotecario)`; a lista vive no React | Mais simples que sessão no servidor; a confirmação revalida tudo | Carrinho em sessão no servidor | 🟢 |
| D-08 | `usuario` local criado ou atualizado com os dados do SIGAA a cada identificação | Empréstimos e multas precisam de chave local | Não persistir o usuário | 🟡 |
| D-09 | `situacaoUsuarioService.verificar(matricula)` aplica RN08 e RN03 e é reutilizado por UC03 e UC04 | «include» Verificar Situação do Usuário (`ESP#1.3`) | Repetir a regra em cada serviço | 🟢 |
| D-10 | `model/calendario.js`: data prevista = hoje + prazo em dias corridos; sábado ou domingo vão para a segunda-feira | Premissa P-03 | Dias úteis com feriados | 🟡 |
| D-11 | Concorrência: na transação, `UPDATE exemplar SET situacao='EMPRESTADO' WHERE id=? AND situacao='DISPONIVEL'` e checagem de `changes === 1`, mais índice único de item ativo por exemplar | Impede empréstimo duplo sem trava explícita | Coluna de versão | 🟢 |
| D-12 | O e-mail é enviado depois do commit; uma falha vai para o log e não desfaz o empréstimo | Premissa P-02 | Enviar dentro da transação | 🟡 |
| D-13 | Login simples: `POST /api/login` confere usuário e senha (hash bcrypt) da tabela `operador` e grava a sessão com `express-session`; o middleware `exigirPapel('BIBLIOTECARIO')` protege as rotas | Premissa P-01 | JWT, LDAP, SSO do SIGAA | 🟡 |
| D-14 | `integration/sigaaGateway.js` usa `fetch` com `AbortSignal.timeout(5000)`; `integration/sigaaFake.js` é escolhido quando `SIGAA_FAKE=1` | ADR-01; o contrato real do SIGAA é desconhecido | Chamada direta no serviço | 🟡 |
| D-15 | E-mail via `nodemailer`; com `EMAIL_FAKE=1`, só imprime no console | Simples e substituível | Serviço de e-mail de terceiros | 🟢 |
| D-16 | Testes com o executor nativo `node --test` nos serviços, usando banco SQLite em memória (`:memory:`) e os gateways falsos | Sem dependência extra | Jest, Vitest | 🟢 |

## 4. Premissas

| Premissa | Origem (`requirements.md` seção) | Risco se errada |
|----------|----------------------------------|-----------------|
| P-01: o bibliotecário entra com usuário e senha próprios do SIBI (tabela `operador`) | §10, 1ª dúvida | Médio: troca o módulo de login, sem impacto nas regras |
| P-02: falha no envio de e-mail não desfaz o empréstimo e é registrada no log | §10, 2ª dúvida | Baixo |
| P-03: prazo em dias corridos, adiado para segunda-feira se cair no fim de semana; sem feriados | §10, 3ª dúvida | Médio: afeta as features 002 e 004 |

## 5. Delta arquitetural

Greenfield: todos os componentes são novos. A tabela mostra o mapeamento dos pacotes de `ESP#5.1` para a stack Node.

| Componente | Arquivo de origem | Tipo de mudança | Resumo |
|------------|-------------------|-----------------|--------|
| `backend/src/app.js`, `server.js` | `ESP#5.4` (substituído) | componente-novo | Express, JSON, sessão, rotas e tratamento de erros |
| `backend/src/db/` (`conexao.js`, `migrar.js`, `migrations/`) | `ESP#5.1 repository` | componente-novo | SQLite e migrações |
| `backend/src/model/` (`calendario.js`, `erros.js`, `categorias.js`) | `ESP#5.1 model` | componente-novo | Funções puras e `RegraNegocioError` |
| `backend/src/repositories/` (usuario, exemplar, emprestimo, reserva, multa, parametro, operador) | `ESP#5.1 repository` | componente-novo | SQL simples |
| `backend/src/integration/` (`vinculoGateway.js`, `notificacaoGateway.js`) | `ESP#5.5 ADR-01` | contrato-novo | SIGAA e e-mail, com versões falsas |
| `backend/src/services/` (`parametroService`, `situacaoUsuarioService`, `emprestimoService`) | `ESP#4.1.1 ControladorRealizarEmprestimo` | componente-novo | Regras do UC01 |
| `backend/src/routes/` (`auth.js`, `emprestimos.js`) | `ESP#5.2.1 EmprestimoController` | componente-novo | API REST |
| `frontend/src/pages/Login.jsx`, `Emprestimo.jsx` | `ESP#4.1.1 TelaEmprestimo` | componente-novo | Telas do balcão |

## 6. Delta no modelo de dados

- Resumo: migração `001_schema_inicial.sql` com 9 tabelas e os parâmetros padrão; dados de exemplo em `seed-dev.sql`.
- Detalhe completo em: `_reversa_forward/001-realizar-emprestimo/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|----------|------|--------------------|
| SIGAA, consulta de vínculo | HTTP (cliente) | `interfaces/sigaa-vinculo.md` |
| Comprovante de empréstimo | E-mail (SMTP) | `interfaces/email-comprovante.md` |
| API do balcão | HTTP JSON (servidor) | `interfaces/http-emprestimo.md` |

## 8. Plano de migração

n/a: projeto novo.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| O contrato real do SIGAA difere do assumido | alto | alto | Isolado em `vinculoGateway.js`; desenvolvimento com o falso |
| A troca de stack deixa `ESP#5` (pacotes Java, Thymeleaf, ADR-02) desatualizada | médio | alto | A equipe atualiza `ESP#5` e escreve o ADR-02 "Node + Express + React"; registrado em `questions.md` |
| D-04 e D-05 divergem da VCP (`ESP#4.5`) | médio | alto | Atualizar a VCP com `Obra` e as datas por item |
| SQLite não é o banco de produção | baixo | médio | SQL padrão, sem recursos exclusivos; trocar depois é simples |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `npm test` no backend cobrindo RN01, RN02, RN03, RN05, RN08, FA01 e FE05
- [ ] Cenários de `requirements.md` §7 executados manualmente pelo `onboarding.md`
- [ ] `cross-check.md` (se executado) sem CRITICAL nem HIGH

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-03 | Versão inicial gerada por `/reversa-plan` (modo autônomo), stack Node + Express + React | reversa |
