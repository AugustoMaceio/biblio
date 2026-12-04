export function exemplarRepository(q) {
  return {
    async buscarPorTombo(tombo) {
      const { rows } = await q.query(
        'SELECT e.*, o.titulo FROM exemplar e JOIN obra o ON o.id = e.obra_id WHERE e.tombo = $1',
        [tombo],
      );
      return rows[0];
    },
    // Só muda se a situação ainda for a que foi validada; false = outro balcão chegou antes.
    // No Postgres, o UPDATE concorrente espera o commit do primeiro e então não acha mais a linha.
    async marcarEmprestado(id, situacaoEsperada) {
      const r = await q.query(
        `UPDATE exemplar SET situacao = 'EMPRESTADO' WHERE id = $1 AND situacao = $2`,
        [id, situacaoEsperada],
      );
      return r.rowCount === 1;
    },
  };
}
