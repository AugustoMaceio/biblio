const ATIVAS = `('AGUARDANDO','DISPONIVEL')`;

export function reservaRepository(q) {
  return {
    async disponivelParaExemplar(exemplarId) {
      const { rows } = await q.query(
        `SELECT * FROM reserva WHERE exemplar_id = $1 AND situacao = 'DISPONIVEL'`,
        [exemplarId],
      );
      return rows[0];
    },
    // UC01, FA01. Só muda se ainda estiver "Disponível"; false = expirou ou foi cancelada antes.
    async marcarAtendida(id) {
      const r = await q.query(
        `UPDATE reserva SET situacao = 'ATENDIDA' WHERE id = $1 AND situacao = 'DISPONIVEL'`,
        [id],
      );
      return r.rowCount === 1;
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

    // UC03 (feature 006)
    async criar({ usuarioId, obraId, dataReserva }) {
      const { rows } = await q.query(
        `INSERT INTO reserva (usuario_id, obra_id, data_reserva, situacao)
         VALUES ($1, $2, $3, 'AGUARDANDO') RETURNING id`,
        [usuarioId, obraId, dataReserva],
      );
      return Number(rows[0].id);
    },
    // FE05: reserva "Aguardando" ou "Disponível" do usuário para a obra.
    async ativaDoUsuario(usuarioId, obraId) {
      const { rows } = await q.query(
        `SELECT id, situacao FROM reserva WHERE usuario_id = $1 AND obra_id = $2 AND situacao IN ${ATIVAS}`,
        [usuarioId, obraId],
      );
      return rows[0];
    },
    async tamanhoDaFila(obraId) {
      const { rows } = await q.query(
        `SELECT COUNT(*)::int AS n FROM reserva WHERE obra_id = $1 AND situacao = 'AGUARDANDO'`,
        [obraId],
      );
      return rows[0].n;
    },
    // UC04, RN06: há fila para a obra?
    async existeAguardando(obraId) {
      const { rows } = await q.query(
        `SELECT 1 FROM reserva WHERE obra_id = $1 AND situacao = 'AGUARDANDO' LIMIT 1`,
        [obraId],
      );
      return rows.length > 0;
    },
    // Minhas reservas (FA03), com a posição das que aguardam (P-10).
    async doUsuario(usuarioId) {
      const { rows } = await q.query(
        `SELECT r.id, r.obra_id AS "obraId", o.titulo, r.situacao,
                r.data_reserva AS "dataReserva", r.disponivel_ate AS "disponivelAte",
                CASE WHEN r.situacao = 'AGUARDANDO' THEN (
                  SELECT COUNT(*)::int FROM reserva f
                  WHERE f.obra_id = r.obra_id AND f.situacao = 'AGUARDANDO'
                    AND (f.data_reserva, f.id) <= (r.data_reserva, r.id)
                ) END AS posicao
         FROM reserva r JOIN obra o ON o.id = r.obra_id
         WHERE r.usuario_id = $1
         ORDER BY (r.situacao IN ${ATIVAS}) DESC, r.data_reserva DESC, r.id DESC`,
        [usuarioId],
      );
      return rows.map((r) => ({
        ...r,
        id: Number(r.id),
        obraId: Number(r.obraId),
        dataReserva: r.dataReserva.toISOString(),
        disponivelAte: r.disponivelAte ? r.disponivelAte.toISOString() : null,
      }));
    },
    async buscarDoUsuario(id, usuarioId) {
      const { rows } = await q.query(
        `SELECT r.id, r.obra_id AS "obraId", r.exemplar_id AS "exemplarId", r.situacao, ex.tombo, o.titulo
         FROM reserva r JOIN obra o ON o.id = r.obra_id LEFT JOIN exemplar ex ON ex.id = r.exemplar_id
         WHERE r.id = $1 AND r.usuario_id = $2 FOR UPDATE OF r`,
        [id, usuarioId],
      );
      return rows[0];
    },
    // Só muda se a reserva ainda estiver na situação esperada; false = outro processo chegou antes.
    async encerrar(id, situacaoAtual, novaSituacao) {
      const r = await q.query(
        'UPDATE reserva SET situacao = $3 WHERE id = $1 AND situacao = $2',
        [id, situacaoAtual, novaSituacao],
      );
      return r.rowCount === 1;
    },
    // P-07: reservas "Disponível" com o prazo vencido.
    async vencidas(agora) {
      const { rows } = await q.query(
        `SELECT r.id, r.obra_id AS "obraId", r.exemplar_id AS "exemplarId", ex.tombo, o.titulo
         FROM reserva r JOIN obra o ON o.id = r.obra_id LEFT JOIN exemplar ex ON ex.id = r.exemplar_id
         WHERE r.situacao = 'DISPONIVEL' AND r.disponivel_ate < $1
         ORDER BY r.disponivel_ate, r.id`,
        [agora],
      );
      return rows;
    },
  };
}
