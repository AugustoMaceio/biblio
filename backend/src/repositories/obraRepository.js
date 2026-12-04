// UC03: acervo com os contadores da tela (passo 2) e a trava da obra (D-02, feature 006).
const RESUMO = `
  SELECT o.id, o.titulo, o.autor,
         COUNT(e.id) FILTER (WHERE NOT e.consulta_local AND e.situacao = 'DISPONIVEL')::int AS disponiveis,
         COUNT(e.id) FILTER (WHERE NOT e.consulta_local AND e.situacao <> 'DISPONIVEL')::int AS emprestados,
         COUNT(e.id) FILTER (WHERE NOT e.consulta_local)::int AS emprestaveis,
         (SELECT COUNT(*)::int FROM reserva r WHERE r.obra_id = o.id AND r.situacao = 'AGUARDANDO') AS fila
  FROM obra o LEFT JOIN exemplar e ON e.obra_id = o.id`;

function comoResumo(o) {
  return {
    id: Number(o.id),
    titulo: o.titulo,
    autor: o.autor,
    disponiveis: o.disponiveis,
    emprestados: o.emprestados,
    fila: o.fila,
    somenteConsultaLocal: o.emprestaveis === 0, // RN05
  };
}

export function obraRepository(q) {
  return {
    async buscar(texto = '') {
      const { rows } = await q.query(
        `${RESUMO}
         WHERE o.titulo ILIKE $1 OR COALESCE(o.autor, '') ILIKE $1
         GROUP BY o.id ORDER BY o.titulo LIMIT 50`,
        [`%${texto.trim()}%`],
      );
      return rows.map(comoResumo);
    },
    async resumo(obraId) {
      const { rows } = await q.query(`${RESUMO} WHERE o.id = $1 GROUP BY o.id`, [obraId]);
      return rows[0] && comoResumo(rows[0]);
    },
    // Serializa reserva, devolução, cancelamento e expiração da mesma obra (D-02).
    async travar(obraId) {
      await q.query('SELECT id FROM obra WHERE id = $1 FOR UPDATE', [obraId]);
    },
  };
}
