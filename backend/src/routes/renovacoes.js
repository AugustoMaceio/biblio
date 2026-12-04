import { Router } from 'express';
import { exigirPapel } from './seguranca.js';

// RenovacaoController (ESP#5.2.4), UC04 Renovar Empréstimo. Contrato em ESP#5.3.
// Montado em /api: GET /api/meus-emprestimos e POST /api/renovacoes.
export function rotasRenovacoes({ renovacaoService }) {
  const r = Router();
  const usuario = exigirPapel('USUARIO');
  const matricula = (req) => req.session.usuario.matricula;

  r.get('/meus-emprestimos', usuario, async (req, res) => {
    res.json(await renovacaoService.listar(matricula(req)));
  });

  r.post('/renovacoes', usuario, async (req, res) => {
    res.json(await renovacaoService.renovar(matricula(req), req.body?.itens));
  });

  return r;
}
