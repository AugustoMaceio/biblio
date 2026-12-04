import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { abrirBanco } from './conexao.js';
import { migrar } from './migrar.js';

const pool = abrirBanco();
try {
  await migrar(pool);
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM obra');
  if (rows[0].n === 0) {
    await pool.query(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'seed-dev.sql'), 'utf8'));
    console.log('Acervo de exemplo criado: 5 obras e 10 exemplares (T-0001 a T-0010).');
  } else {
    console.log('Acervo já possui obras; dados de exemplo não foram reaplicados.');
  }
  await pool.query(
    `INSERT INTO operador (login, senha_hash, papel) VALUES ($1, $2, 'BIBLIOTECARIO')
     ON CONFLICT (login) DO UPDATE SET senha_hash = EXCLUDED.senha_hash`,
    ['balcao', bcrypt.hashSync('balcao', 10)],
  );
  console.log('Operador "balcao" (senha "balcao") pronto.');
} finally {
  await pool.end();
}
