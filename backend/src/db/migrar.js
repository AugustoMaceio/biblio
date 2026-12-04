import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transacao } from './transacao.js';

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

// Aplica, em ordem, os arquivos migrations/*.sql ainda não registrados.
export async function migrar(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migracao (
    versao TEXT PRIMARY KEY, aplicada_em TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const { rows } = await pool.query('SELECT versao FROM schema_migracao');
  const aplicadas = new Set(rows.map((r) => r.versao));
  const arquivos = fs.readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort();
  for (const arquivo of arquivos) {
    if (aplicadas.has(arquivo)) continue;
    await transacao(pool, async (c) => {
      await c.query(fs.readFileSync(path.join(pasta, arquivo), 'utf8'));
      await c.query('INSERT INTO schema_migracao (versao) VALUES ($1)', [arquivo]);
    });
  }
}
