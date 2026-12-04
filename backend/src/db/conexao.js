import pg from 'pg';

// DATE (oid 1082) como texto 'YYYY-MM-DD', BIGINT (oid 20) e NUMERIC (oid 1700) como número,
// para que a API devolva o mesmo JSON de antes. Os ids cabem com folga em Number.
pg.types.setTypeParser(1082, (valor) => valor);
pg.types.setTypeParser(20, (valor) => Number(valor));
pg.types.setTypeParser(1700, (valor) => Number(valor));

// DATABASE_SSL=1 liga TLS (obrigatório no Supabase). O Postgres do Docker local não usa TLS.
export function abrirBanco(url = process.env.DATABASE_URL, opcoes = {}) {
  if (!url) throw new Error('Defina DATABASE_URL (ex.: postgres://sibi:sibi@localhost:5432/sibi).');
  const ssl = process.env.DATABASE_SSL === '1' ? { rejectUnauthorized: false } : undefined;
  return new pg.Pool({ connectionString: url, ssl, max: Number(process.env.DATABASE_POOL_MAX || 10), ...opcoes });
}
