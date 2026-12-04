import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { contaDaSessao } from './seguranca.js';

function novaSessao(req) {
  return new Promise((ok, falha) => req.session.regenerate((erro) => (erro ? falha(erro) : ok())));
}

// P-01: o bibliotecário entra com login e senha do SIBI (tabela operador).
// P-05: o usuário entra com matrícula e senha do SIGAA; o SIBI não guarda essa senha.
export function rotasAuth({ repos, vinculoGateway, hoje = () => new Date() }) {
  const r = Router();

  r.post('/login', async (req, res) => {
    const { login = '', senha = '' } = req.body ?? {};
    const operador = await repos.operadores.buscar(String(login));
    if (!operador || !bcrypt.compareSync(String(senha), operador.senha_hash)) {
      return res.status(401).json({ codigo: 'LOGIN_INVALIDO', mensagem: 'Usuário ou senha inválidos.' });
    }
    await novaSessao(req);
    req.session.operador = { login: operador.login, papel: operador.papel };
    res.json(req.session.operador);
  });

  r.post('/usuario/login', async (req, res) => {
    const matricula = String(req.body?.matricula ?? '').trim();
    const senha = String(req.body?.senha ?? '');
    const vinculo = matricula && senha ? await vinculoGateway.autenticar(matricula, senha) : undefined; // 503 se fora do ar
    if (!vinculo) {
      return res.status(401).json({ codigo: 'LOGIN_INVALIDO', mensagem: 'Matrícula ou senha do SIGAA inválidas.' });
    }
    // Espelho local para as chaves estrangeiras (D-08, feature 001). Vínculo inativo entra, mas não reserva (FE01).
    await repos.usuarios.salvarDoVinculo(vinculo, hoje().toISOString());
    await novaSessao(req);
    req.session.usuario = {
      login: vinculo.matricula, matricula: vinculo.matricula, nome: vinculo.nome,
      categoria: vinculo.categoria, papel: 'USUARIO',
    };
    res.json(req.session.usuario);
  });

  r.post('/logout', (req, res, next) => {
    req.session.destroy((erro) => (erro ? next(erro) : res.status(204).end()));
  });

  r.get('/me', (req, res) => {
    const conta = contaDaSessao(req);
    if (!conta) return res.status(401).json({ codigo: 'NAO_AUTENTICADO', mensagem: 'Faça login.' });
    res.json(conta);
  });

  return r;
}
