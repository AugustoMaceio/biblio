import crypto from 'node:crypto';
import { criarContainer } from '../src/container.js';
import { abrirBanco } from '../src/db/conexao.js';
import { migrar } from '../src/db/migrar.js';
import { autenticarFake, consultarVinculoFake } from '../src/integration/sigaaFake.js';

export const HOJE = new Date(2026, 11, 3, 10, 0, 0); // quinta-feira, 03/12/2026
const URL_TESTE = process.env.TEST_DATABASE_URL || 'postgres://sibi:sibi@localhost:5432/sibi_test';
const abertos = [];

async function comAdmin(sql) {
  const admin = abrirBanco(URL_TESTE, { max: 1 });
  try {
    await admin.query(sql);
  } finally {
    await admin.end();
  }
}

// Schema descartável e migrado, com 2 obras e 6 exemplares (T-0006 é de consulta local).
export async function montarAmbiente({ falharEmail = false } = {}) {
  const schema = `t_${crypto.randomBytes(6).toString('hex')}`;
  try {
    await comAdmin(`CREATE SCHEMA ${schema}`);
  } catch (erro) {
    throw new Error(`Postgres de teste indisponível em ${URL_TESTE} (suba com "docker compose up -d db"): ${erro.message}`);
  }
  const pool = abrirBanco(URL_TESTE, { options: `-c search_path=${schema}` });
  abertos.push({ pool, schema });
  await migrar(pool);
  await pool.query(`
    INSERT INTO obra (titulo) VALUES ('Engenharia de Software'), ('Padrões de Projeto');
    INSERT INTO exemplar (tombo, obra_id, consulta_local)
    SELECT v.tombo, o.id, v.consulta_local FROM (VALUES
      ('T-0001', 'Engenharia de Software', FALSE), ('T-0002', 'Engenharia de Software', FALSE),
      ('T-0003', 'Engenharia de Software', FALSE), ('T-0004', 'Padrões de Projeto', FALSE),
      ('T-0005', 'Padrões de Projeto', FALSE),     ('T-0006', 'Padrões de Projeto', TRUE)
    ) AS v(tombo, titulo, consulta_local) JOIN obra o ON o.titulo = v.titulo;`);

  const emails = [];
  const devolucoes = []; // UC02: comprovantes de devolução
  const avisos = [];     // UC02, FA02: avisos de reserva disponível
  const confirmacoes = []; // UC03: confirmações de reserva
  const renovacoes = [];   // UC04: comprovantes de renovação
  const registrar = (lista) => async (m) => {
    if (falharEmail) throw new Error('SMTP fora do ar');
    lista.push(m);
  };
  const notificacaoGateway = {
    enviarComprovante: registrar(emails),
    enviarComprovanteDevolucao: registrar(devolucoes),
    avisarReservaDisponivel: registrar(avisos),
    enviarConfirmacaoReserva: registrar(confirmacoes),
    enviarComprovanteRenovacao: registrar(renovacoes),
  };
  const container = criarContainer({
    pool,
    vinculoGateway: { consultarVinculo: consultarVinculoFake, autenticar: autenticarFake },
    notificacaoGateway,
    hoje: () => new Date(HOJE),
  });
  return { ...container, emails, devolucoes, avisos, confirmacoes, renovacoes };
}

// Fecha os pools e apaga os schemas criados (chamar em after()).
export async function fecharAmbientes() {
  while (abertos.length) {
    const { pool, schema } = abertos.pop();
    await pool.end();
    await comAdmin(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  }
}

export async function situacaoDoExemplar(pool, tombo) {
  const { rows } = await pool.query('SELECT situacao FROM exemplar WHERE tombo = $1', [tombo]);
  return rows[0].situacao;
}

export async function contar(pool, tabela) {
  const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM ${tabela}`);
  return rows[0].n;
}
