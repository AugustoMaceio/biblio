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
  };
}
