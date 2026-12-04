import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { criarApp } from '../src/app.js';
import { fecharAmbientes, montarAmbiente } from './helpers.js';

// Feature 003: modo de produção (serviço único no Render).
describe('Modo produção: FRONTEND_DIST, COOKIE_SECURE e /api/saude', () => {
  let servidor;
  let base;
  let pasta;

  before(async () => {
    pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'sibi-dist-'));
    fs.writeFileSync(path.join(pasta, 'index.html'), '<!doctype html><div id="root">SIBI</div>');
    fs.writeFileSync(path.join(pasta, 'app.js'), 'console.log(1)');

    const ambiente = await montarAmbiente();
    await ambiente.pool.query(`INSERT INTO operador VALUES ('balcao', $1, 'BIBLIOTECARIO')`, [bcrypt.hashSync('balcao', 4)]);
    servidor = criarApp(ambiente, { segredoSessao: 'teste', pastaFrontend: pasta, cookieSeguro: true }).listen(0);
    await new Promise((ok) => servidor.once('listening', ok));
    base = `http://127.0.0.1:${servidor.address().port}`;
  });

  after(async () => {
    await new Promise((ok) => servidor.close(ok));
    await fecharAmbientes();
    fs.rmSync(pasta, { recursive: true, force: true });
  });

  test('GET /api/saude responde ok sem login', async () => {
    const r = await fetch(`${base}/api/saude`);
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { ok: true });
  });

  test('a tela React é servida em / e em rotas do frontend (fallback para index.html)', async () => {
    for (const caminho of ['/', '/emprestimos/novo']) {
      const r = await fetch(`${base}${caminho}`);
      assert.equal(r.status, 200, caminho);
      assert.match(await r.text(), /id="root"/, caminho);
    }
    const estatico = await fetch(`${base}/app.js`);
    assert.equal(await estatico.text(), 'console.log(1)');
  });

  test('rotas /api desconhecidas não devolvem a tela', async () => {
    const r = await fetch(`${base}/api/nao-existe`);
    assert.equal(r.status, 404);
    assert.doesNotMatch(await r.text(), /id="root"/);
  });

  test('atrás do proxy HTTPS, o cookie de sessão sai com Secure', async () => {
    const r = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-Proto': 'https' },
      body: JSON.stringify({ login: 'balcao', senha: 'balcao' }),
    });
    assert.equal(r.status, 200);
    const cookie = r.headers.get('set-cookie') ?? '';
    assert.match(cookie, /;\s*Secure/i);
    assert.match(cookie, /;\s*HttpOnly/i);
  });

  test('sem HTTPS no proxy, o cookie Secure não é emitido', async () => {
    const r = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: 'balcao', senha: 'balcao' }),
    });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('set-cookie'), null);
  });
});
