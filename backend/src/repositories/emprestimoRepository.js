export function emprestimoRepository(q) {
  return {
    async criar({ usuarioId, dataEmprestimo, registradoPor, registradoEm }) {
      const { rows } = await q.query(
        `INSERT INTO emprestimo (usuario_id, data_emprestimo, registrado_por, registrado_em)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [usuarioId, dataEmprestimo, registradoPor, registradoEm],
      );
      return rows[0].id;
    },

    async adicionarItem({ emprestimoId, exemplarId, dataPrevista }) {
      await q.query(
        'INSERT INTO item_emprestimo (emprestimo_id, exemplar_id, data_prevista) VALUES ($1, $2, $3)',
        [emprestimoId, exemplarId, dataPrevista],
      );
    },

    async contarAtivos(usuarioId) {
      const { rows } = await q.query(
        `SELECT COUNT(*)::int AS qtd FROM item_emprestimo i JOIN emprestimo e ON e.id = i.emprestimo_id
         WHERE e.usuario_id = $1 AND i.data_devolucao IS NULL`,
        [usuarioId],
      );
      return rows[0].qtd;
    },

    async itensEmAtraso(usuarioId, hoje) {
      const { rows } = await q.query(
        `SELECT ex.tombo, o.titulo, i.data_prevista AS "dataPrevista"
         FROM item_emprestimo i
         JOIN emprestimo e ON e.id = i.emprestimo_id
         JOIN exemplar ex ON ex.id = i.exemplar_id
         JOIN obra o ON o.id = ex.obra_id
         WHERE e.usuario_id = $1 AND i.data_devolucao IS NULL AND i.data_prevista < $2::date
         ORDER BY i.data_prevista`,
        [usuarioId, hoje],
      );
      return rows;
    },

    // UC02: o empréstimo ativo de um exemplar, com o usuário e a obra.
    async itemAtivoPorTombo(tombo) {
      const { rows } = await q.query(
        `SELECT i.id AS "itemId", i.data_prevista AS "dataPrevista",
                ex.id AS "exemplarId", ex.tombo, ex.obra_id AS "obraId", o.titulo,
                u.id AS "usuarioId", u.matricula, u.nome, u.email
         FROM item_emprestimo i
         JOIN emprestimo e ON e.id = i.emprestimo_id
         JOIN usuario u ON u.id = e.usuario_id
         JOIN exemplar ex ON ex.id = i.exemplar_id
         JOIN obra o ON o.id = ex.obra_id
         WHERE ex.tombo = $1 AND i.data_devolucao IS NULL`,
        [tombo],
      );
      return rows[0];
    },

    // UC03, FE05: o usuário está com algum exemplar da obra?
    async ativoDaObra(usuarioId, obraId) {
      const { rows } = await q.query(
        `SELECT ex.tombo FROM item_emprestimo i
         JOIN emprestimo e ON e.id = i.emprestimo_id
         JOIN exemplar ex ON ex.id = i.exemplar_id
         WHERE e.usuario_id = $1 AND ex.obra_id = $2 AND i.data_devolucao IS NULL
         LIMIT 1`,
        [usuarioId, obraId],
      );
      return rows[0];
    },

    // UC04: itens ativos do usuário, com as renovações feitas (RN06).
    async itensAtivosDoUsuario(usuarioId) {
      const { rows } = await q.query(
        `SELECT i.id AS "itemId", ex.tombo, o.titulo, ex.obra_id AS "obraId",
                i.data_prevista AS "dataPrevista", i.renovacoes
         FROM item_emprestimo i
         JOIN emprestimo e ON e.id = i.emprestimo_id
         JOIN exemplar ex ON ex.id = i.exemplar_id
         JOIN obra o ON o.id = ex.obra_id
         WHERE e.usuario_id = $1 AND i.data_devolucao IS NULL
         ORDER BY i.data_prevista, i.id`,
        [usuarioId],
      );
      return rows.map((r) => ({ ...r, itemId: Number(r.itemId), obraId: Number(r.obraId) }));
    },

    // UC04: só renova item ativo, do próprio usuário e abaixo do limite; false = não renovou.
    async renovar(itemId, usuarioId, novaData, maximo) {
      const r = await q.query(
        `UPDATE item_emprestimo i SET data_prevista = $3, renovacoes = i.renovacoes + 1
         FROM emprestimo e
         WHERE i.id = $1 AND e.id = i.emprestimo_id AND e.usuario_id = $2
           AND i.data_devolucao IS NULL AND i.renovacoes < $4`,
        [itemId, usuarioId, novaData, maximo],
      );
      return r.rowCount === 1;
    },

    // Só grava se o item ainda estiver ativo; false = outro balcão devolveu antes (FE03).
    async registrarDevolucao(itemId, dataDevolucao) {
      const r = await q.query(
        'UPDATE item_emprestimo SET data_devolucao = $2 WHERE id = $1 AND data_devolucao IS NULL',
        [itemId, dataDevolucao],
      );
      return r.rowCount === 1;
    },

    async buscarComItens(id) {
      const { rows: [c] } = await q.query(
        `SELECT e.id, e.data_emprestimo AS "dataEmprestimo", e.registrado_por AS "registradoPor",
                u.matricula, u.nome, u.email, u.categoria
         FROM emprestimo e JOIN usuario u ON u.id = e.usuario_id WHERE e.id = $1`,
        [id],
      );
      if (!c) return undefined;
      const { rows: itens } = await q.query(
        `SELECT ex.tombo, o.titulo, i.data_prevista AS "dataPrevista"
         FROM item_emprestimo i
         JOIN exemplar ex ON ex.id = i.exemplar_id
         JOIN obra o ON o.id = ex.obra_id
         WHERE i.emprestimo_id = $1 ORDER BY i.id`,
        [id],
      );
      return {
        id: c.id,
        dataEmprestimo: c.dataEmprestimo,
        registradoPor: c.registradoPor,
        usuario: { matricula: c.matricula, nome: c.nome, email: c.email, categoria: c.categoria },
        itens,
      };
    },
  };
}
