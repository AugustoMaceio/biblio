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

// Empresta pelo UC01 e, se pedido, recua a data prevista para simular atraso.
async function emprestar(ambiente, matricula, tombos, dataPrevista) {
  await ambiente.emprestimoService.confirmar(matricula, tombos, 'balcao');
  if (dataPrevista) {
    await ambiente.pool.query(
      `UPDATE item_emprestimo i SET data_prevista = $2
       FROM exemplar ex WHERE ex.id = i.exemplar_id AND ex.tombo = ANY($1)`,
      [tombos, dataPrevista],
    );
  }
}

// Cria uma reserva "Aguardando" da obra do tombo, para o usuário, num instante dado.
async function reservar(ambiente, matricula, tombo, quando) {
  await ambiente.situacaoUsuarioService.verificar(matricula);
  await ambiente.pool.query(
    `INSERT INTO reserva (usuario_id, obra_id, data_reserva, situacao)
     SELECT u.id, ex.obra_id, $3, 'AGUARDANDO' FROM usuario u, exemplar ex
     WHERE u.matricula = $1 AND ex.tombo = $2`,
    [matricula, tombo, quando],
  );
}

async function itemDoTombo(pool, tombo) {
  const { rows } = await pool.query(
    `SELECT i.data_devolucao AS "dataDevolucao" FROM item_emprestimo i
     JOIN exemplar ex ON ex.id = i.exemplar_id WHERE ex.tombo = $1 ORDER BY i.id DESC LIMIT 1`,
    [tombo],
  );
  return rows[0];
}

describe('UC02 Realizar Devolução', () => {
  test('no prazo: registra a data, libera o exemplar, sem multa e com comprovante', async () => {
    const amb = await montarAmbiente();
    await emprestar(amb, 'A001', ['T-0001', 'T-0002']);

    const item = await amb.devolucaoService.consultarItem([], 'T-0001');
    assert.deepEqual(
      { usuario: item.usuario.matricula, diasAtraso: item.diasAtraso, valorMulta: item.valorMulta },
      { usuario: 'A001', diasAtraso: 0, valorMulta: 0 },
    );

    const r = await amb.devolucaoService.confirmar(['T-0001']);
    assert.equal(r.dataDevolucao, '2026-12-03');
    assert.deepEqual(r.multas, []);
    assert.deepEqual(r.separar, []);
    assert.equal((await itemDoTombo(amb.pool, 'T-0001')).dataDevolucao, '2026-12-03');
    assert.equal(await situacaoDoExemplar(amb.pool, 'T-0001'), 'DISPONIVEL');
    assert.equal(await situacaoDoExemplar(amb.pool, 'T-0002'), 'EMPRESTADO'); // não devolvido
    assert.equal(await contar(amb.pool, 'multa'), 0);
    assert.equal(amb.devolucoes.length, 1);
    assert.equal(amb.devolucoes[0].usuario.email, 'ana.aluna@exemplo.ifal.edu.br');
  });

  test('FA01 / RN04: atraso de 3 dias gera multa pendente de R$ 3,00 e bloqueia o usuário', async () => {
    const amb = await montarAmbiente();
    await emprestar(amb, 'A001', ['T-0001'], '2026-11-30');

    const item = await amb.devolucaoService.consultarItem([], 'T-0001');
    assert.equal(item.diasAtraso, 3);
    assert.equal(item.valorMulta, 3);

    const r = await amb.devolucaoService.confirmar(['T-0001']);
    assert.deepEqual(r.multas, [{ tombo: 'T-0001', matricula: 'A001', diasAtraso: 3, valor: 3 }]);
    const { rows } = await amb.pool.query('SELECT dias_atraso, valor, situacao FROM multa');
    assert.deepEqual(rows, [{ dias_atraso: 3, valor: 3, situacao: 'PENDENTE' }]);

    // RN03: a multa pendente impede novo empréstimo (UC01, FE02).
    await rejeitaCom(amb.emprestimoService.identificarUsuario('A001'), 'FE02');
  });

  test('FA02 / RN07: exemplar vai para a reserva mais antiga por 48 h e só ela pode emprestar', async () => {
    const amb = await montarAmbiente();
    await emprestar(amb, 'A001', ['T-0001']);
    await reservar(amb, 'T001', 'T-0001', '2026-12-02T09:00:00Z'); // mais recente
    await reservar(amb, 'P001', 'T-0001', '2026-12-01T09:00:00Z'); // mais antiga

    const r = await amb.devolucaoService.confirmar(['T-0001']);
    assert.equal(r.separar.length, 1);
    assert.equal(r.separar[0].reservadoPara.matricula, 'P001');
    assert.equal(r.separar[0].disponivelAte, new Date(2026, 11, 5, 10, 0, 0).toISOString());
    assert.equal(await situacaoDoExemplar(amb.pool, 'T-0001'), 'RESERVADO');

    const { rows } = await amb.pool.query(
      `SELECT u.matricula, r.situacao FROM reserva r JOIN usuario u ON u.id = r.usuario_id ORDER BY u.matricula`,
    );
    assert.deepEqual(rows, [{ matricula: 'P001', situacao: 'DISPONIVEL' }, { matricula: 'T001', situacao: 'AGUARDANDO' }]);
    assert.equal(amb.avisos.length, 1);
    assert.equal(amb.avisos[0].usuario.email, 'paula.prof@exemplo.ifal.edu.br');

    // UC01, FA01: outro usuário não leva; a dona da reserva leva e a reserva vira "Atendida".
    await rejeitaCom(amb.emprestimoService.adicionarExemplar('T001', [], 'T-0001'), 'FA01');
    await amb.emprestimoService.confirmar('P001', ['T-0001'], 'balcao');
    const { rows: [p] } = await amb.pool.query(
      `SELECT r.situacao FROM reserva r JOIN usuario u ON u.id = r.usuario_id WHERE u.matricula = 'P001'`,
    );
    assert.equal(p.situacao, 'ATENDIDA');
  });

  test('FE01 e FE02: tombo inexistente, sem empréstimo ativo e repetido na lista', async () => {
    const amb = await montarAmbiente();
    await emprestar(amb, 'A001', ['T-0001']);
    const s = amb.devolucaoService;
    await rejeitaCom(s.consultarItem([], 'NAO-EXISTE'), 'FE01');
    await rejeitaCom(s.consultarItem([], 'T-0002'), 'FE02');
    await rejeitaCom(s.consultarItem(['T-0001'], 'T-0001'), 'FE02');
    await rejeitaCom(s.consultarItem([], '  '), 'TOMBO_OBRIGATORIO');
    await rejeitaCom(s.confirmar([]), 'LISTA_VAZIA');
    await rejeitaCom(s.confirmar(['T-0001', 'T-0002']), 'FE02');
    assert.equal((await itemDoTombo(amb.pool, 'T-0001')).dataDevolucao, null); // nada gravado
  });

  test('a devolução não exige vínculo ativo nem ausência de pendências', async () => {
    const amb = await montarAmbiente();
    await emprestar(amb, 'A001', ['T-0001', 'T-0002'], '2026-11-30');
    // A001 está em atraso (pendência), e mesmo assim devolve.
    const r = await amb.devolucaoService.confirmar(['T-0001', 'T-0002']);
    assert.equal(r.itens.length, 2);
    assert.equal(r.multas.length, 2);
  });

  test('lista com usuários diferentes: um comprovante por usuário', async () => {
    const amb = await montarAmbiente();
    await emprestar(amb, 'A001', ['T-0001']);
    await emprestar(amb, 'P001', ['T-0002', 'T-0003']);
    await amb.devolucaoService.confirmar(['T-0001', 'T-0002', 'T-0003']);
    assert.deepEqual(
      amb.devolucoes.map((d) => [d.usuario.matricula, d.itens.length]).sort(),
      [['A001', 1], ['P001', 2]],
    );
  });

  test('FE03: duas devoluções simultâneas do mesmo exemplar, uma recebe CONFLITO e nada duplica', async () => {
    const amb = await montarAmbiente();
    await emprestar(amb, 'A001', ['T-0001'], '2026-11-30');
    const resultados = await Promise.allSettled([
      amb.devolucaoService.confirmar(['T-0001']),
      amb.devolucaoService.confirmar(['T-0001']),
    ]);
    const ok = resultados.filter((r) => r.status === 'fulfilled');
    const falhas = resultados.filter((r) => r.status === 'rejected');
    assert.equal(ok.length, 1);
    assert.equal(falhas.length, 1);
    assert.ok(['CONFLITO', 'FE02'].includes(falhas[0].reason.codigo));
    assert.equal(await contar(amb.pool, 'multa'), 1);
  });

  test('P-02: falha no e-mail não desfaz a devolução', async () => {
    const amb = await montarAmbiente({ falharEmail: true });
    await emprestar(amb, 'A001', ['T-0001']); // o UC01 também ignora a falha do e-mail
    await reservar(amb, 'P001', 'T-0001', '2026-12-01T09:00:00Z'); // aviso de reserva também falha
    const r = await amb.devolucaoService.confirmar(['T-0001']);
    assert.equal(r.itens.length, 1);
    assert.equal(r.separar.length, 1);
    assert.equal(await situacaoDoExemplar(amb.pool, 'T-0001'), 'RESERVADO');
  });
});
