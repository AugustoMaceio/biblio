// Jest globalSetup: banco limpo, build do React e backend servindo tela + API numa porta só.
import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
import pg from 'pg';
import { BANCO_E2E, BASE_URL, PASTA_BACKEND, PASTA_FRONTEND, PORTA, URL_ADMIN, URL_BANCO } from './config.js';

async function recriarBanco() {
  const cliente = new pg.Client({ connectionString: URL_ADMIN });
  try {
    await cliente.connect();
  } catch (e) {
    throw new Error(`Postgres inacessível em ${URL_ADMIN}. Suba o banco com "docker compose up -d db". (${e.message})`);
  }
  await cliente.query(`DROP DATABASE IF EXISTS ${BANCO_E2E} WITH (FORCE)`);
  await cliente.query(`CREATE DATABASE ${BANCO_E2E}`);
  await cliente.end();
}

async function aguardarSaude(processo) {
  for (let i = 0; i < 100; i++) {
    if (processo.exitCode !== null) throw new Error('O backend dos testes e2e encerrou durante a partida.');
    try {
      if ((await fetch(`${BASE_URL}/api/saude`)).ok) return;
    } catch { /* ainda subindo */ }
    await new Promise((ok) => setTimeout(ok, 200));
  }
  throw new Error(`O backend não respondeu em ${BASE_URL}/api/saude.`);
}

export default async function () {
  await recriarBanco();

  // Migrações + acervo de exemplo (T-0001 a T-0010) + operador balcao/balcao.
  execFileSync(process.execPath, ['src/db/seed.js'], {
    cwd: PASTA_BACKEND,
    env: { ...process.env, DATABASE_URL: URL_BANCO },
    stdio: 'inherit',
  });

  execFileSync(process.execPath, [path.join(PASTA_FRONTEND, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'warn'], {
    cwd: PASTA_FRONTEND,
    stdio: 'inherit',
  });

  const backend = spawn(process.execPath, ['src/server.js'], {
    cwd: PASTA_BACKEND,
    env: {
      ...process.env,
      PORT: String(PORTA),
      DATABASE_URL: URL_BANCO,
      DATABASE_SSL: '0',
      FRONTEND_DIST: path.join(PASTA_FRONTEND, 'dist'),
      SESSION_SECRET: 'e2e',
      SIGAA_FAKE: '1',
      EMAIL_FAKE: '1',
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  globalThis.__BACKEND_E2E__ = backend;
  await aguardarSaude(backend);
}
