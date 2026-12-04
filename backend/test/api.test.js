import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { criarApp } from '../src/app.js';
import { fecharAmbientes, montarAmbiente } from './helpers.js';

describe('API HTTP do balcão', () => {
  let servidor;
  let base;
  let cookie = '';

  async function chamar(metodo, caminho, corpo) {
    const resposta = await fetch(`${base}${caminho}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const setCookie = resposta.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const texto = await resposta.text();
    return { status: resposta.status, corpo: texto ? JSON.parse(texto) : null };
  }

  before(async () => {
    const ambiente = await montarAmbiente();
    await ambiente.pool.query(`INSERT INTO operador VALUES ('balcao', $1, 'BIBLIOTECARIO')`, [bcrypt.hashSync('balcao', 4)]);
    servidor = criarApp(ambiente, { segredoSessao: 'teste' }).listen(0);
    await new Promise((ok) => servidor.once('listening', ok));
    base = `http://127.0.0.1:${servidor.address().port}/api`;
  });

  after(async () => {
    await new Promise((ok) => servidor.close(ok));
    await fecharAmbientes();
  });

  test('rotas de empréstimo exigem login', async () => {
    const r = await chamar('POST', '/emprestimos/usuario', { matricula: 'A001' });
    assert.equal(r.status, 401);
  });

  test('rotas de devolução exigem login', async () => {
    const r = await chamar('POST', '/devolucoes', { tombos: ['T-0001'] });
    assert.equal(r.status, 401);
  });

  test('login com senha errada é recusado', async () => {
    const r = await chamar('POST', '/login', { login: 'balcao', senha: 'errada' });
    assert.equal(r.status, 401);
  });

  test('fluxo completo: login, identificar, adicionar, confirmar', async () => {
    assert.equal((await chamar('POST', '/login', { login: 'balcao', senha: 'balcao' })).status, 200);

    const usuario = await chamar('POST', '/emprestimos/usuario', { matricula: 'P001' });
    assert.equal(usuario.status, 200);
    assert.equal(usuario.corpo.limite, 5);

    const item = await chamar('POST', '/emprestimos/exemplar', { matricula: 'P001', tombos: [], tombo: 'T-0001' });
    assert.equal(item.status, 200);
    assert.equal(item.corpo.titulo, 'Engenharia de Software');

    const recusa = await chamar('POST', '/emprestimos/exemplar', { matricula: 'P001', tombos: [], tombo: 'T-0006' });
    assert.equal(recusa.status, 422);
    assert.equal(recusa.corpo.codigo, 'FE04');

    const confirmado = await chamar('POST', '/emprestimos', { matricula: 'P001', tombos: ['T-0001'] });
    assert.equal(confirmado.status, 201);
    assert.equal(confirmado.corpo.itens[0].dataPrevista, '2026-12-17');
  });

  test('UC02: consultar e confirmar a devolução do exemplar emprestado', async () => {
    const item = await chamar('POST', '/devolucoes/exemplar', { tombos: [], tombo: 'T-0001' });
    assert.equal(item.status, 200);
    assert.equal(item.corpo.usuario.matricula, 'P001');
    assert.equal(item.corpo.diasAtraso, 0);

    const recusa = await chamar('POST', '/devolucoes/exemplar', { tombos: [], tombo: 'T-0002' });
    assert.equal(recusa.status, 422);
    assert.equal(recusa.corpo.codigo, 'FE02');

    const confirmado = await chamar('POST', '/devolucoes', { tombos: ['T-0001'] });
    assert.equal(confirmado.status, 201);
    assert.equal(confirmado.corpo.dataDevolucao, '2026-12-03');
    assert.deepEqual(confirmado.corpo.multas, []);

    const repetida = await chamar('POST', '/devolucoes', { tombos: ['T-0001'] });
    assert.equal(repetida.status, 422);
    assert.equal(repetida.corpo.codigo, 'FE02');
  });

  test('SIGAA indisponível responde 503 com código FE05', async () => {
    const r = await chamar('POST', '/emprestimos/usuario', { matricula: 'ERRO' });
    assert.equal(r.status, 503);
    assert.equal(r.corpo.codigo, 'FE05');
  });

  test('UC03: o bibliotecário vê o acervo, mas as rotas de reserva exigem o papel USUARIO', async () => {
    assert.equal((await chamar('GET', '/obras?busca=engenharia')).status, 200);
    assert.equal((await chamar('GET', '/reservas')).status, 403);
    // A001 leva os três exemplares de "Engenharia de Software" para a obra poder ser reservada.
    const r = await chamar('POST', '/emprestimos', { matricula: 'A001', tombos: ['T-0001', 'T-0002', 'T-0003'] });
    assert.equal(r.status, 201);
  });

  test('UC03: login do usuário pelo SIGAA (P-05)', async () => {
    assert.equal((await chamar('POST', '/usuario/login', { matricula: 'P001', senha: 'errada' })).status, 401);
    const fora = await chamar('POST', '/usuario/login', { matricula: 'ERRO', senha: 'ERRO' });
    assert.equal(fora.status, 503);

    const r = await chamar('POST', '/usuario/login', { matricula: 'P001', senha: 'P001' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.corpo, {
      login: 'P001', matricula: 'P001', nome: 'Paula Professora', categoria: 'PROFESSOR', papel: 'USUARIO',
    });
    assert.equal((await chamar('GET', '/me')).corpo.papel, 'USUARIO');
    // O usuário não usa o balcão.
    assert.equal((await chamar('POST', '/emprestimos/usuario', { matricula: 'P001' })).status, 403);
    assert.equal((await chamar('POST', '/devolucoes', { tombos: ['T-0001'] })).status, 403);
  });

  test('UC03: acervo, prévia, reserva, minhas reservas e cancelamento', async () => {
    const [obra] = (await chamar('GET', '/obras?busca=engenharia')).corpo;
    assert.equal(obra.disponiveis, 0);
    assert.equal(obra.emprestados, 3);

    const previa = await chamar('GET', `/reservas/previa?obraId=${obra.id}`);
    assert.deepEqual(previa.corpo, { obraId: obra.id, titulo: 'Engenharia de Software', posicao: 1 });

    const criada = await chamar('POST', '/reservas', { obraId: obra.id });
    assert.equal(criada.status, 201);
    assert.equal(criada.corpo.situacao, 'AGUARDANDO');

    const repetida = await chamar('POST', '/reservas', { obraId: obra.id });
    assert.equal(repetida.status, 422);
    assert.equal(repetida.corpo.codigo, 'FE05');

    const outra = await chamar('GET', '/reservas/previa?obraId=2'); // "Padrões de Projeto" tem exemplar na estante
    assert.equal(outra.corpo.codigo, 'DISPONIVEL_NA_ESTANTE');

    const minhas = await chamar('GET', '/reservas');
    assert.deepEqual(minhas.corpo.map((m) => [m.titulo, m.situacao, m.posicao]), [['Engenharia de Software', 'AGUARDANDO', 1]]);

    assert.equal((await chamar('DELETE', `/reservas/${criada.corpo.id}`)).status, 204);
    const denovo = await chamar('DELETE', `/reservas/${criada.corpo.id}`);
    assert.equal(denovo.status, 422);
    assert.equal(denovo.corpo.codigo, 'RESERVA_ENCERRADA');
    assert.equal((await chamar('DELETE', '/reservas/9999')).status, 404);
  });

  test('UC04: meus empréstimos e renovação pela API', async () => {
    // P001 ainda está logado como usuário; o balcão empresta T-0004 a ela antes.
    assert.equal((await chamar('GET', '/meus-emprestimos')).corpo.length, 0);
    await chamar('POST', '/logout');
    assert.equal((await chamar('GET', '/meus-emprestimos')).status, 401);
    await chamar('POST', '/login', { login: 'balcao', senha: 'balcao' });
    assert.equal((await chamar('GET', '/meus-emprestimos')).status, 403);
    assert.equal((await chamar('POST', '/emprestimos', { matricula: 'P001', tombos: ['T-0004'] })).status, 201);
    await chamar('POST', '/logout');
    await chamar('POST', '/usuario/login', { matricula: 'P001', senha: 'P001' });

    const [item] = (await chamar('GET', '/meus-emprestimos')).corpo;
    assert.deepEqual(
      { tombo: item.tombo, renovacoes: item.renovacoes, maximo: item.maximo, renovavel: item.renovavel },
      { tombo: 'T-0004', renovacoes: 0, maximo: 2, renovavel: true },
    );
    const r = await chamar('POST', '/renovacoes', { itens: [item.itemId] });
    assert.equal(r.status, 200);
    assert.deepEqual(r.corpo.renovados.map((i) => [i.tombo, i.dataPrevista, i.renovacoes]), [['T-0004', '2026-12-17', 1]]);

    await chamar('POST', '/renovacoes', { itens: [item.itemId] });
    const limite = await chamar('POST', '/renovacoes', { itens: [item.itemId] });
    assert.equal(limite.status, 422);
    assert.equal(limite.corpo.codigo, 'FE04');
    assert.equal(limite.corpo.recusados[0].tombo, 'T-0004');
  });
});
