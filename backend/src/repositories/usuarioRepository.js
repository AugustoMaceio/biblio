// q: pool ou cliente de transação do pg.
export function usuarioRepository(q) {
  return {
    async buscarPorMatricula(matricula) {
      const { rows } = await q.query('SELECT * FROM usuario WHERE matricula = $1', [matricula]);
      return rows[0];
    },
    // D-08 (feature 001): o SIGAA é a fonte da verdade; a cópia local existe para as chaves estrangeiras.
    async salvarDoVinculo(v, atualizadoEm) {
      const { rows } = await q.query(
        `INSERT INTO usuario (matricula, nome, email, categoria, atualizado_em)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (matricula) DO UPDATE SET
           nome = EXCLUDED.nome, email = EXCLUDED.email,
           categoria = EXCLUDED.categoria, atualizado_em = EXCLUDED.atualizado_em
         RETURNING *`,
        [v.matricula, v.nome, v.email, v.categoria, atualizadoEm],
      );
      return rows[0];
    },
  };
}
