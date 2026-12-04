import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { fecharAmbientes, montarAmbiente } from './helpers.js';

after(fecharAmbientes);

async function rejeitaCom(promessa, codigo) {
  await assert.rejects(promessa, (erro) => {
    assert.equal(erro.codigo, codigo);
    return true;
  });
  return promessa.catch((e) => e);
}

// Ajusta um item ativo pelo tombo (data prevista e renovações feitas).
async function ajustar(pool, tombo, { dataPrevista, renovacoes }) {
  await pool.query(
    `UPDATE item_emprestimo i SET data_prevista = COALESCE($2, i.data_prevista), renovacoes = COALESCE($3, i.renovacoes)
     FROM exemplar ex WHERE ex.id = i.exemplar_id AND ex.tombo = $1 AND i.data_devolucao IS NULL`,
    [tombo, dataPrevista ?? null, renovacoes ?? null],
  );
}

const porTombo = (lista, tombo) => lista.find((i) => i.tombo === tombo);

describe('UC04 Renovar Empréstimo', () => {
  test('lista os itens com renovações e renova: nova data = hoje + prazo (P-08) e contador +1', async () => {
    const amb = await montarAmbiente();
    await amb.emprestimoService.confirmar('P001', ['T-0001'], 'balcao');
    await ajustar(amb.pool, 'T-0001', { dataPrevista: '2026-12-05' });

    const [item] = await amb.renovacaoService.listar('P001');
    assert.deepEqual(
      { tombo: item.tombo, dataPrevista: item.dataPrevista, renovacoes: item.renovacoes, maximo: item.maximo, renovavel: item.renovavel },
      { tombo: 'T-0001', dataPrevista: '2026-12-05', renovacoes: 0, maximo: 2, renovavel: true },
    );

    const r = await amb.renovacaoService.renovar('P001', [item.itemId]);
    assert.deepEqual(r.renovados.map((i) => [i.tombo, i.dataPrevista, i.renovacoes]), [['T-0001', '2026-12-17', 1]]);
    assert.deepEqual(r.recusados, []);
    assert.equal((await amb.renovacaoService.listar('P001'))[0].dataPrevista, '2026-12-17');
    assert.equal(amb.renovacoes.length, 1);
    assert.equal(amb.renovacoes[0].itens[0].dataPrevista, '2026-12-17');
  });

  test('RN02: prazo que cai no domingo passa para segunda; a data nunca diminui', async () => {
    const amb = await montarAmbiente();
    await amb.emprestimoService.confirmar('T001', ['T-0001', 'T-0002'], 'balcao'); // técnico: 10 dias
    await ajustar(amb.pool, 'T-0002', { dataPrevista: '2026-12-20' }); // já além de hoje + 10
    const itens = await amb.renovacaoService.listar('T001');
    const r = await amb.renovacaoService.renovar('T001', itens.map((i) => i.itemId));
    assert.equal(porTombo(r.renovados, 'T-0001').dataPrevista, '2026-12-14'); // 13/12 é domingo
    assert.equal(porTombo(r.renovados, 'T-0002').dataPrevista, '2026-12-20');
  });

  test('FA01 e FE04: renovação parcial; com todos no limite nada é gravado', async () => {
    const amb = await montarAmbiente();
    await amb.emprestimoService.confirmar('P001', ['T-0001', 'T-0004'], 'balcao');
    await ajustar(amb.pool, 'T-0004', { renovacoes: 2 });
    const itens = await amb.renovacaoService.listar('P001');
    assert.equal(porTombo(itens, 'T-0004').renovavel, false);
    assert.match(porTombo(itens, 'T-0004').motivo, /limite/);

    const r = await amb.renovacaoService.renovar('P001', itens.map((i) => i.itemId));
    assert.deepEqual(r.renovados.map((i) => i.tombo), ['T-0001']);
    assert.deepEqual(r.recusados.map((i) => [i.tombo, i.codigo]), [['T-0004', 'FE04']]);

    await ajustar(amb.pool, 'T-0001', { renovacoes: 2 });
    const erro = await rejeitaCom(amb.renovacaoService.renovar('P001', itens.map((i) => i.itemId)), 'FE04');
    assert.equal(erro.extra.recusados.length, 2);
    assert.equal(amb.renovacoes.length, 1); // só a primeira renovação mandou e-mail
  });

  test('FE05: reserva aguardando para a obra impede a renovação', async () => {
    const amb = await montarAmbiente();
    await amb.emprestimoService.confirmar('P001', ['T-0001', 'T-0002', 'T-0003'], 'balcao');
    const { rows: [obra] } = await amb.pool.query(`SELECT id FROM obra WHERE titulo = 'Engenharia de Software'`);
    await amb.reservaService.reservar('T001', Number(obra.id));

    const itens = await amb.renovacaoService.listar('P001');
    assert.ok(itens.every((i) => !i.renovavel && /reserva/.test(i.motivo)));
    await rejeitaCom(amb.renovacaoService.renovar('P001', [itens[0].itemId]), 'FE05');
    assert.equal((await amb.renovacaoService.listar('P001'))[0].renovacoes, 0);
  });

  test('item de outro usuário ou inexistente é recusado sem expor dados', async () => {
    const amb = await montarAmbiente();
    await amb.emprestimoService.confirmar('A001', ['T-0004'], 'balcao');
    await amb.emprestimoService.confirmar('P001', ['T-0001'], 'balcao');
    const [daAna] = await amb.renovacaoService.listar('A001');
    const erro = await rejeitaCom(amb.renovacaoService.renovar('P001', [daAna.itemId, 9999]), 'ITEM_INEXISTENTE');
    assert.deepEqual(erro.extra.recusados.map((r) => r.tombo), [null, null]);
    assert.equal((await amb.renovacaoService.listar('A001'))[0].renovacoes, 0);
    await rejeitaCom(amb.renovacaoService.renovar('P001', []), 'ITENS_OBRIGATORIOS');
  });

  test('FE01, FE02 e FE03: vínculo inativo, pendência e SIGAA fora do ar', async () => {
    const amb = await montarAmbiente();
    await rejeitaCom(amb.renovacaoService.listar('X001'), 'FE01');
    await assert.rejects(amb.renovacaoService.listar('ERRO'), (e) => e.codigo === 'FE03' && e.http === 503);

    await amb.emprestimoService.confirmar('P001', ['T-0001'], 'balcao');
    await ajustar(amb.pool, 'T-0001', { dataPrevista: '2026-12-01' }); // em atraso
    const erro = await rejeitaCom(amb.renovacaoService.listar('P001'), 'FE02');
    assert.match(erro.message, /não pode renovar/);
    await rejeitaCom(amb.renovacaoService.renovar('P001', [1]), 'FE02');
  });

  test('concorrência: duas renovações simultâneas do último uso permitido gravam uma só', async () => {
    const amb = await montarAmbiente();
    await amb.emprestimoService.confirmar('P001', ['T-0001'], 'balcao');
    await ajustar(amb.pool, 'T-0001', { renovacoes: 1 });
    const [item] = await amb.renovacaoService.listar('P001');
    const resultados = await Promise.allSettled([
      amb.renovacaoService.renovar('P001', [item.itemId]),
      amb.renovacaoService.renovar('P001', [item.itemId]),
    ]);
    assert.equal(resultados.filter((r) => r.status === 'fulfilled').length, 1);
    const [falha] = resultados.filter((r) => r.status === 'rejected');
    assert.ok(['FE04', 'CONFLITO'].includes(falha.reason.codigo));
    assert.equal((await amb.renovacaoService.listar('P001'))[0].renovacoes, 2);
  });

  test('P-02: falha no e-mail não desfaz a renovação', async () => {
    const amb = await montarAmbiente({ falharEmail: true });
    await amb.emprestimoService.confirmar('P001', ['T-0001'], 'balcao');
    const [item] = await amb.renovacaoService.listar('P001');
    const r = await amb.renovacaoService.renovar('P001', [item.itemId]);
    assert.equal(r.renovados.length, 1);
    assert.equal((await amb.renovacaoService.listar('P001'))[0].renovacoes, 1);
  });
});
