import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { contar, fecharAmbientes, montarAmbiente, situacaoDoExemplar } from './helpers.js';

after(fecharAmbientes);

// Garante que a promessa rejeita com o código de negócio esperado.
async function rejeitaCom(promessa, codigo) {
  await assert.rejects(promessa, (erro) => {
    assert.equal(erro.codigo, codigo);
    return true;
  });
}

describe('UC01 Realizar Empréstimo', () => {
  test('caminho feliz: aluno empresta 2 exemplares, prazo de 7 dias e comprovante enviado', async () => {
    const { emprestimoService: s, pool, emails } = await montarAmbiente();

    const usuario = await s.identificarUsuario('A001');
    assert.deepEqual(
      { categoria: usuario.categoria, ativos: usuario.ativos, limite: usuario.limite, prazo: usuario.prazo },
      { categoria: 'ALUNO', ativos: 0, limite: 3, prazo: 7 },
    );

    const item = await s.adicionarExemplar('A001', [], 'T-0001');
    assert.equal(item.dataPrevista, '2026-12-10');

    const emprestimo = await s.confirmar('A001', ['T-0001', 'T-0002'], 'balcao');
    assert.equal(typeof emprestimo.id, 'number');
    assert.equal(emprestimo.itens.length, 2);
    assert.equal(emprestimo.dataEmprestimo, '2026-12-03');
    assert.equal(emprestimo.registradoPor, 'balcao');
    assert.ok(emprestimo.itens.every((i) => i.dataPrevista === '2026-12-10'));
    assert.equal(await situacaoDoExemplar(pool, 'T-0001'), 'EMPRESTADO');
    assert.equal(await situacaoDoExemplar(pool, 'T-0002'), 'EMPRESTADO');
    assert.equal(emails.length, 1);
    assert.equal(emails[0].usuario.email, 'ana.aluna@exemplo.ifal.edu.br');
  });

  test('RN02: prazos de professor (14 dias) e técnico (10 dias, domingo vira segunda)', async () => {
    const { emprestimoService: s } = await montarAmbiente();
    await s.identificarUsuario('P001');
    await s.identificarUsuario('T001');
    assert.equal((await s.adicionarExemplar('P001', [], 'T-0001')).dataPrevista, '2026-12-17');
    assert.equal((await s.adicionarExemplar('T001', [], 'T-0001')).dataPrevista, '2026-12-14');
  });

  test('FE01 / RN08: usuário sem vínculo ativo', async () => {
    const { emprestimoService: s, pool } = await montarAmbiente();
    await rejeitaCom(s.identificarUsuario('X001'), 'FE01');
    await rejeitaCom(s.identificarUsuario('NAO-EXISTE'), 'FE01');
    assert.equal(await contar(pool, 'usuario'), 0);
  });

  test('FE05: SIGAA indisponível', async () => {
    const { emprestimoService: s } = await montarAmbiente();
    await assert.rejects(s.identificarUsuario('ERRO'), (e) => e.codigo === 'FE05' && e.http === 503);
  });

  test('FE02 / RN03: multa pendente bloqueia o empréstimo e é listada', async () => {
    const { emprestimoService: s, pool } = await montarAmbiente();
    await s.confirmar('A001', ['T-0001'], 'balcao');
    await pool.query(`UPDATE item_emprestimo SET data_devolucao = '2026-12-03'`);
    await pool.query(`INSERT INTO multa (usuario_id, item_emprestimo_id, dias_atraso, valor, situacao, gerada_em)
                      SELECT e.usuario_id, i.id, 2, 2.00, 'PENDENTE', now()
                      FROM item_emprestimo i JOIN emprestimo e ON e.id = i.emprestimo_id`);
    await assert.rejects(s.identificarUsuario('A001'), (e) => {
      assert.equal(e.codigo, 'FE02');
      assert.equal(e.extra.pendencias.length, 1);
      assert.equal(e.extra.pendencias[0].tipo, 'MULTA');
      assert.match(e.extra.pendencias[0].descricao, /R\$ 2,00/);
      return true;
    });
  });

  test('FE02 / RN03: item em atraso bloqueia o empréstimo', async () => {
    const { emprestimoService: s, pool } = await montarAmbiente();
    await s.confirmar('A001', ['T-0001'], 'balcao');
    await pool.query(`UPDATE item_emprestimo SET data_prevista = '2026-12-01'`);
    await assert.rejects(s.identificarUsuario('A001'), (e) =>
      e.codigo === 'FE02' && e.extra.pendencias[0].tipo === 'ATRASO');
  });

  test('FE03 / RN01: limite de 3 para aluno considera ativos + lista', async () => {
    const { emprestimoService: s } = await montarAmbiente();
    await s.confirmar('A001', ['T-0001', 'T-0002'], 'balcao');
    const usuario = await s.identificarUsuario('A001');
    assert.equal(usuario.ativos, 2);
    await s.adicionarExemplar('A001', [], 'T-0003');
    await rejeitaCom(s.adicionarExemplar('A001', ['T-0003'], 'T-0004'), 'FE03');
    await rejeitaCom(s.confirmar('A001', ['T-0003', 'T-0004'], 'balcao'), 'FE03');
  });

  test('FE04 / RN05: exemplar de consulta local é recusado', async () => {
    const { emprestimoService: s } = await montarAmbiente();
    await s.identificarUsuario('A001');
    await rejeitaCom(s.adicionarExemplar('A001', [], 'T-0006'), 'FE04');
  });

  test('FA01: exemplar reservado para outro usuário é recusado; para o próprio usuário é emprestado', async () => {
    const { emprestimoService: s, pool } = await montarAmbiente();
    await s.identificarUsuario('A001');
    await s.identificarUsuario('P001');
    await pool.query(`UPDATE exemplar SET situacao = 'RESERVADO' WHERE tombo = 'T-0004'`);
    await pool.query(`
      INSERT INTO reserva (usuario_id, obra_id, exemplar_id, data_reserva, disponivel_ate, situacao)
      SELECT u.id, ex.obra_id, ex.id, '2026-11-30', '2026-12-05', 'DISPONIVEL'
      FROM usuario u, exemplar ex WHERE u.matricula = 'P001' AND ex.tombo = 'T-0004'`);

    await rejeitaCom(s.adicionarExemplar('A001', [], 'T-0004'), 'FA01');

    await s.confirmar('P001', ['T-0004'], 'balcao');
    assert.equal(await situacaoDoExemplar(pool, 'T-0004'), 'EMPRESTADO');
    const { rows } = await pool.query('SELECT situacao FROM reserva');
    assert.equal(rows[0].situacao, 'ATENDIDA');
  });

  test('tombo duplicado, inexistente e exemplar já emprestado são recusados', async () => {
    const { emprestimoService: s } = await montarAmbiente();
    await s.identificarUsuario('A001');
    await rejeitaCom(s.adicionarExemplar('A001', ['T-0001'], 'T-0001'), 'TOMBO_DUPLICADO');
    await rejeitaCom(s.adicionarExemplar('A001', [], 'T-9999'), 'TOMBO_INEXISTENTE');
    await s.confirmar('A001', ['T-0001'], 'balcao');
    await rejeitaCom(s.adicionarExemplar('A001', [], 'T-0001'), 'INDISPONIVEL');
  });

  test('exemplar não pode ser adicionado antes de identificar o usuário', async () => {
    const { emprestimoService: s } = await montarAmbiente();
    await rejeitaCom(s.adicionarExemplar('A001', [], 'T-0001'), 'USUARIO_NAO_IDENTIFICADO');
  });

  test('confirmação com lista vazia é recusada', async () => {
    const { emprestimoService: s } = await montarAmbiente();
    await rejeitaCom(s.confirmar('A001', [], 'balcao'), 'LISTA_VAZIA');
  });

  test('concorrência: dois balcões disputam o mesmo exemplar; só um grava e o outro é desfeito por inteiro', async () => {
    const { emprestimoService: s, pool } = await montarAmbiente();
    const [a, b] = await Promise.allSettled([
      s.confirmar('A001', ['T-0001', 'T-0002'], 'balcao-1'),
      s.confirmar('P001', ['T-0002'], 'balcao-2'),
    ]);
    const sucessos = [a, b].filter((r) => r.status === 'fulfilled');
    const falha = [a, b].find((r) => r.status === 'rejected');
    assert.equal(sucessos.length, 1);
    assert.ok(['CONFLITO', 'INDISPONIVEL'].includes(falha.reason.codigo), `código inesperado: ${falha.reason.codigo}`);
    assert.equal(await contar(pool, 'emprestimo'), 1);
    // Se B ganhou T-0002, o T-0001 de A precisa ter sido desfeito junto (pós-condição de falha).
    const aGanhou = a.status === 'fulfilled';
    assert.equal(await situacaoDoExemplar(pool, 'T-0001'), aGanhou ? 'EMPRESTADO' : 'DISPONIVEL');
    assert.equal(await contar(pool, 'item_emprestimo'), aGanhou ? 2 : 1);
  });

  test('P-02: falha no e-mail não desfaz o empréstimo', async () => {
    const { emprestimoService: s, pool } = await montarAmbiente({ falharEmail: true });
    const erroOriginal = console.error;
    console.error = () => {};
    try {
      const emprestimo = await s.confirmar('A001', ['T-0001'], 'balcao');
      assert.ok(emprestimo.id);
      assert.equal(await contar(pool, 'emprestimo'), 1);
      assert.equal(await situacaoDoExemplar(pool, 'T-0001'), 'EMPRESTADO');
    } finally {
      console.error = erroOriginal;
    }
  });
});
