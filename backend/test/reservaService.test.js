import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { contar, fecharAmbientes, montarAmbiente, situacaoDoExemplar } from './helpers.js';

after(fecharAmbientes);

async function rejeitaCom(promessa, codigo) {
  await assert.rejects(promessa, (erro) => {
    assert.equal(erro.codigo, codigo);
    return true;
  });
}

async function idDaObra(pool, titulo) {
  const { rows } = await pool.query('SELECT id FROM obra WHERE titulo = $1', [titulo]);
  return Number(rows[0].id);
}

async function situacoes(pool) {
  const { rows } = await pool.query(
    `SELECT u.matricula, r.situacao FROM reserva r JOIN usuario u ON u.id = r.usuario_id ORDER BY r.id`,
  );
  return rows.map((r) => `${r.matricula}:${r.situacao}`);
}

// "Engenharia de Software" (T-0001 a T-0003) toda emprestada para A001 (limite do aluno = 3).
async function obraToda(amb) {
  await amb.emprestimoService.confirmar('A001', ['T-0001', 'T-0002', 'T-0003'], 'balcao');
  return idDaObra(amb.pool, 'Engenharia de Software');
}

describe('UC03 Reservar Exemplar', () => {
  test('acervo: busca por título com disponíveis, emprestados e fila', async () => {
    const amb = await montarAmbiente();
    await amb.emprestimoService.confirmar('P001', ['T-0001'], 'balcao');
    const [obra] = await amb.reservaService.listarObras('engenharia');
    assert.deepEqual(
      { titulo: obra.titulo, disponiveis: obra.disponiveis, emprestados: obra.emprestados, fila: obra.fila },
      { titulo: 'Engenharia de Software', disponiveis: 2, emprestados: 1, fila: 0 },
    );
    assert.equal((await amb.reservaService.listarObras('')).length, 2);
  });

  test('fluxo principal: prévia com a posição, reserva "Aguardando" e confirmação por e-mail', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);

    assert.deepEqual(await amb.reservaService.previa('T001', obraId), { obraId, titulo: 'Engenharia de Software', posicao: 1 });
    await amb.reservaService.reservar('T001', obraId);
    assert.equal((await amb.reservaService.previa('P001', obraId)).posicao, 2);

    const r = await amb.reservaService.reservar('P001', obraId);
    assert.deepEqual({ ...r, id: undefined }, {
      id: undefined, obraId, titulo: 'Engenharia de Software', posicao: 2, situacao: 'AGUARDANDO',
    });
    assert.deepEqual(await situacoes(amb.pool), ['T001:AGUARDANDO', 'P001:AGUARDANDO']);
    assert.deepEqual(amb.confirmacoes.map((c) => [c.usuario.email, c.posicao]), [
      ['tiago.tecnico@exemplo.ifal.edu.br', 1], ['paula.prof@exemplo.ifal.edu.br', 2],
    ]);

    const [minha] = await amb.reservaService.minhas('P001');
    assert.deepEqual(
      { titulo: minha.titulo, situacao: minha.situacao, posicao: minha.posicao, disponivelAte: minha.disponivelAte },
      { titulo: 'Engenharia de Software', situacao: 'AGUARDANDO', posicao: 2, disponivelAte: null },
    );
    assert.equal((await amb.reservaService.listarObras('engenharia'))[0].fila, 2);
  });

  test('FA01: com exemplar na estante a reserva não é necessária', async () => {
    const amb = await montarAmbiente();
    const obraId = await idDaObra(amb.pool, 'Engenharia de Software');
    await rejeitaCom(amb.reservaService.previa('P001', obraId), 'DISPONIVEL_NA_ESTANTE');
    await rejeitaCom(amb.reservaService.reservar('P001', obraId), 'DISPONIVEL_NA_ESTANTE');
    assert.equal(await contar(amb.pool, 'reserva'), 0);
  });

  test('FE04: obra só de consulta local não é reservável; obra inexistente dá 404', async () => {
    const amb = await montarAmbiente();
    await amb.pool.query(`
      INSERT INTO obra (titulo) VALUES ('Dicionário');
      INSERT INTO exemplar (tombo, obra_id, consulta_local) SELECT 'T-0099', id, TRUE FROM obra WHERE titulo = 'Dicionário';`);
    await rejeitaCom(amb.reservaService.previa('P001', await idDaObra(amb.pool, 'Dicionário')), 'FE04');
    await assert.rejects(amb.reservaService.previa('P001', 9999), (e) => e.codigo === 'OBRA_INEXISTENTE' && e.http === 404);
  });

  test('FE01, FE02 e FE03: vínculo inativo, pendências e SIGAA fora do ar', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);
    await rejeitaCom(amb.reservaService.previa('X001', obraId), 'FE01');
    await assert.rejects(amb.reservaService.previa('ERRO', obraId), (e) => e.codigo === 'FE03' && e.http === 503);

    // P001 fica em atraso com um exemplar de outra obra.
    await amb.emprestimoService.confirmar('P001', ['T-0004'], 'balcao');
    await amb.pool.query(`UPDATE item_emprestimo SET data_prevista = '2026-11-30' WHERE data_devolucao IS NULL
      AND exemplar_id = (SELECT id FROM exemplar WHERE tombo = 'T-0004')`);
    await assert.rejects(amb.reservaService.previa('P001', obraId), (e) => {
      assert.equal(e.codigo, 'FE02');
      assert.match(e.message, /não pode reservar/);
      assert.equal(e.extra.pendencias.length, 1);
      return true;
    });
  });

  test('FE05: reserva ativa repetida ou exemplar da obra já emprestado ao usuário', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);
    await rejeitaCom(amb.reservaService.previa('A001', obraId), 'FE05'); // A001 está com os exemplares
    await amb.reservaService.reservar('P001', obraId);
    await rejeitaCom(amb.reservaService.previa('P001', obraId), 'FE05');
    await rejeitaCom(amb.reservaService.reservar('P001', obraId), 'FE05');
    assert.equal(await contar(amb.pool, 'reserva'), 1);
  });

  test('concorrência: duas confirmações do mesmo usuário gravam uma reserva só', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);
    const resultados = await Promise.allSettled([
      amb.reservaService.reservar('P001', obraId),
      amb.reservaService.reservar('P001', obraId),
    ]);
    assert.equal(resultados.filter((r) => r.status === 'fulfilled').length, 1);
    const [falha] = resultados.filter((r) => r.status === 'rejected');
    assert.ok(['FE05', 'CONFLITO'].includes(falha.reason.codigo));
    assert.equal(await contar(amb.pool, 'reserva'), 1);
  });

  test('integração com UC02 e UC01: a devolução separa para a reserva, que vira "Atendida" na retirada', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);
    await amb.reservaService.reservar('P001', obraId);

    const devolucao = await amb.devolucaoService.confirmar(['T-0002']);
    assert.equal(devolucao.separar[0].reservadoPara.matricula, 'P001');
    const [minha] = await amb.reservaService.minhas('P001');
    assert.equal(minha.situacao, 'DISPONIVEL');
    assert.equal(minha.disponivelAte, new Date(2026, 11, 5, 10, 0, 0).toISOString());

    await amb.emprestimoService.confirmar('P001', ['T-0002'], 'balcao');
    assert.deepEqual(await situacoes(amb.pool), ['P001:ATENDIDA']);
  });

  test('FA03: cancelar reserva "Aguardando"; repetir ou cancelar a de outro usuário é recusado', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);
    const { id } = await amb.reservaService.reservar('P001', obraId);
    await rejeitaCom(amb.reservaService.cancelar('T001', id), 'RESERVA_INEXISTENTE');
    await amb.reservaService.cancelar('P001', id);
    assert.deepEqual(await situacoes(amb.pool), ['P001:CANCELADA']);
    await rejeitaCom(amb.reservaService.cancelar('P001', id), 'RESERVA_ENCERRADA');
    // Depois de cancelar, pode reservar de novo (o índice único só vale para as ativas).
    await amb.reservaService.reservar('P001', obraId);
  });

  test('FA03: cancelar reserva "Disponível" passa o exemplar ao próximo da fila, ou à estante', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);
    const { id } = await amb.reservaService.reservar('P001', obraId);
    await amb.reservaService.reservar('T001', obraId);
    await amb.devolucaoService.confirmar(['T-0001']); // separa para P001
    amb.avisos.length = 0;

    await amb.reservaService.cancelar('P001', id);
    assert.deepEqual(await situacoes(amb.pool), ['P001:CANCELADA', 'T001:DISPONIVEL']);
    assert.equal(await situacaoDoExemplar(amb.pool, 'T-0001'), 'RESERVADO');
    assert.deepEqual(amb.avisos.map((a) => [a.usuario.matricula, a.tombo]), [['T001', 'T-0001']]);

    const [daT001] = await amb.reservaService.minhas('T001');
    await amb.reservaService.cancelar('T001', daT001.id);
    assert.equal(await situacaoDoExemplar(amb.pool, 'T-0001'), 'DISPONIVEL');
  });

  test('P-07: reserva "Disponível" vencida expira e o exemplar vai para o próximo', async () => {
    const amb = await montarAmbiente();
    const obraId = await obraToda(amb);
    await amb.reservaService.reservar('P001', obraId);
    await amb.reservaService.reservar('T001', obraId);
    await amb.devolucaoService.confirmar(['T-0001']); // P001 até 05/12/2026 10:00
    amb.avisos.length = 0;

    assert.deepEqual(await amb.reservaService.expirarVencidas(new Date(2026, 11, 5, 9, 59)), { expiradas: 0, separados: 0 });
    assert.deepEqual(await amb.reservaService.expirarVencidas(new Date(2026, 11, 5, 10, 15)), { expiradas: 1, separados: 1 });
    assert.deepEqual(await situacoes(amb.pool), ['P001:EXPIRADA', 'T001:DISPONIVEL']);
    assert.equal(amb.avisos[0].usuario.matricula, 'T001');
    // A nova reserva conta 48 h a partir da expiração.
    const [daT001] = await amb.reservaService.minhas('T001');
    assert.equal(daT001.disponivelAte, new Date(2026, 11, 7, 10, 15).toISOString());

    // P001 não leva mais o exemplar: ele é de T001 agora (UC01, FA01).
    await rejeitaCom(amb.emprestimoService.adicionarExemplar('P001', [], 'T-0001'), 'FA01');

    // T001 também não retira: expira e, sem fila, o exemplar volta à estante.
    await amb.reservaService.expirarVencidas(new Date(2026, 11, 8, 0, 0));
    assert.equal(await situacaoDoExemplar(amb.pool, 'T-0001'), 'DISPONIVEL');
  });

  test('P-02: falha no e-mail não desfaz a reserva', async () => {
    const amb = await montarAmbiente({ falharEmail: true });
    const obraId = await obraToda(amb);
    const r = await amb.reservaService.reservar('P001', obraId);
    assert.equal(r.situacao, 'AGUARDANDO');
    assert.equal(await contar(amb.pool, 'reserva'), 1);
  });
});
