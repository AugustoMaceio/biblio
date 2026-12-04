export function parametroRepository(q) {
  return {
    async valor(chave) {
      const { rows } = await q.query('SELECT valor FROM parametro WHERE chave = $1', [chave]);
      return rows[0]?.valor;
    },
  };
}
