export function exigirPapel(papel) {
  return (req, res, next) => {
    const operador = req.session?.operador;
    if (!operador) return res.status(401).json({ codigo: 'NAO_AUTENTICADO', mensagem: 'Faça login.' });
    if (operador.papel !== papel) return res.status(403).json({ codigo: 'SEM_PERMISSAO', mensagem: 'Acesso negado.' });
    next();
  };
}
