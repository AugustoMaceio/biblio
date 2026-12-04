import { Router } from 'express';
import { exigirPapel } from './seguranca.js';

// EmprestimoController (ESP#5.2.1). Contrato em interfaces/http-emprestimo.md.
export function rotasEmprestimos({ emprestimoService }) {
  const r = Router();
  r.use(exigirPapel('BIBLIOTECARIO'));

  r.post('/usuario', async (req, res) => {
    res.json(await emprestimoService.identificarUsuario(req.body?.matricula));
  });

  r.post('/exemplar', async (req, res) => {
    const { matricula, tombos = [], tombo } = req.body ?? {};
    res.json(await emprestimoService.adicionarExemplar(matricula, tombos, tombo));
  });

  r.post('/', async (req, res) => {
    const { matricula, tombos } = req.body ?? {};
    const emprestimo = await emprestimoService.confirmar(matricula, tombos, req.session.operador.login);
    res.status(201).json(emprestimo);
  });

  return r;
}
