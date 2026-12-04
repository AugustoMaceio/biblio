export function reservaRepository(q) {
  return {
    async disponivelParaExemplar(exemplarId) {
      const { rows } = await q.query(
        `SELECT * FROM reserva WHERE exemplar_id = $1 AND situacao = 'DISPONIVEL'`,
        [exemplarId],
      );
      return rows[0];
    },
    async marcarAtendida(id) {
      await q.query(`UPDATE reserva SET situacao = 'ATENDIDA' WHERE id = $1`, [id]);
    },
    // UC02, FA02: a reserva mais antiga da obra (P-10). FOR UPDATE: dois balcões não
    // separam exemplares diferentes para a mesma reserva.
    async proximaAguardando(obraId) {
      const { rows } = await q.query(
        `SELECT r.id, r.usuario_id AS "usuarioId", u.matricula, u.nome, u.email
         FROM reserva r JOIN usuario u ON u.id = r.usuario_id
         WHERE r.obra_id = $1 AND r.situacao = 'AGUARDANDO'
         ORDER BY r.data_reserva, r.id
         LIMIT 1
         FOR UPDATE OF r`,
        [obraId],
      );
      return rows[0];
    },
    async disponibilizar(id, exemplarId, disponivelAte) {
      await q.query(
        `UPDATE reserva SET situacao = 'DISPONIVEL', exemplar_id = $2, disponivel_ate = $3 WHERE id = $1`,
        [id, exemplarId, disponivelAte],
      );
    },
  };
}
