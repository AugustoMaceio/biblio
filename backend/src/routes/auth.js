import bcrypt from 'bcryptjs';
import { Router } from 'express';

// Premissa P-01: login e senha próprios do SIBI (tabela operador).
export function rotasAuth({ repos }) {
  const r = Router();

  r.post('/login', async (req, res) => {
    const { login = '', senha = '' } = req.body ?? {};
    const operador = await repos.operadores.buscar(String(login));
    if (!operador || !bcrypt.compareSync(String(senha), operador.senha_hash)) {
      return res.status(401).json({ codigo: 'LOGIN_INVALIDO', mensagem: 'Usuário ou senha inválidos.' });
    }
    await new Promise((ok, falha) => req.session.regenerate((erro) => (erro ? falha(erro) : ok())));
    req.session.operador = { login: operador.login, papel: operador.papel };
    res.json(req.session.operador);
  });

  r.post('/logout', (req, res, next) => {
    req.session.destroy((erro) => (erro ? next(erro) : res.status(204).end()));
  });

  r.get('/me', (req, res) => {
    const operador = req.session?.operador;
    if (!operador) return res.status(401).json({ codigo: 'NAO_AUTENTICADO', mensagem: 'Faça login.' });
    res.json(operador);
  });

  return r;
}
