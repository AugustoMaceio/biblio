export function multaRepository(q) {
  return {
    async pendentesDoUsuario(usuarioId) {
      const { rows } = await q.query(
        `SELECT m.id, m.valor, m.dias_atraso AS "diasAtraso", ex.tombo
         FROM multa m
         JOIN item_emprestimo i ON i.id = m.item_emprestimo_id
         JOIN exemplar ex ON ex.id = i.exemplar_id
         WHERE m.usuario_id = $1 AND m.situacao = 'PENDENTE'`,
        [usuarioId],
      );
      return rows;
    },
  };
}
