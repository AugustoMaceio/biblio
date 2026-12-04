// Configuração compartilhada dos testes e2e (setup, teardown e testes).
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));

export const PASTA_FRONTEND = path.resolve(aqui, '..');
export const PASTA_BACKEND = path.resolve(aqui, '../../backend');

// Postgres do docker-compose.yml. O banco sibi_e2e é recriado a cada execução.
export const URL_ADMIN = process.env.E2E_ADMIN_URL || 'postgres://sibi:sibi@localhost:5432/postgres';
export const BANCO_E2E = 'sibi_e2e';
export const URL_BANCO = URL_ADMIN.replace(/\/[^/?]+(\?|$)/, `/${BANCO_E2E}$1`);

// Backend próprio dos testes, numa porta diferente da do Docker (3000).
export const PORTA = Number(process.env.E2E_PORT || 3100);

// Modo remoto: com E2E_BASE_URL (ex.: o Render, ver e2e/render.env), os testes
// rodam contra o sistema publicado, sem banco local nem backend próprio, e só os
// cenários que não gravam no banco (Supabase) são executados.
export const REMOTO = Boolean(process.env.E2E_BASE_URL);
export const BASE_URL = REMOTO ? process.env.E2E_BASE_URL.replace(/\/+$/, '') : `http://localhost:${PORTA}`;

// Operador do seed (docs/deploy-render-supabase.md). Troque se mudou a senha no Render.
export const LOGIN = process.env.E2E_LOGIN || 'balcao';
export const SENHA = process.env.E2E_SENHA || 'balcao';

// O Render grátis dorme: a primeira requisição pode levar até ~1 min.
export const ESPERA_PARTIDA_MS = Number(process.env.E2E_ESPERA_MS || (REMOTO ? 120_000 : 20_000));

// headless: false por padrão (o navegador aparece). E2E_HEADLESS=1 esconde, útil em CI.
export const OPCOES_NAVEGADOR = {
  headless: process.env.E2E_HEADLESS === '1',
  slowMo: Number(process.env.E2E_SLOWMO ?? 150),
};
