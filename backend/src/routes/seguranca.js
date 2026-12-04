// Quem está na sessão: o operador do balcão (P-01) ou o usuário autenticado pelo SIGAA (P-05).
export const contaDaSessao = (req) => req.session?.operador ?? req.session?.usuario;

export function exigirPapel(...papeis) {
  return (req, res, next) => {
    const conta = contaDaSessao(req);
    if (!conta) return res.status(401).json({ codigo: 'NAO_AUTENTICADO', mensagem: 'Faça login.' });
    if (!papeis.includes(conta.papel)) return res.status(403).json({ codigo: 'SEM_PERMISSAO', mensagem: 'Acesso negado.' });
    next();
  };
}
