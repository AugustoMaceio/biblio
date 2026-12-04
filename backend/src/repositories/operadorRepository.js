export function operadorRepository(q) {
  return {
    async buscar(login) {
      const { rows } = await q.query('SELECT * FROM operador WHERE login = $1', [login]);
      return rows[0];
    },
  };
}
