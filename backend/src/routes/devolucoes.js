import { Router } from 'express';
import { exigirPapel } from './seguranca.js';

// DevolucaoController (ESP#5.2.2), UC02 Realizar Devolução. Contrato em ESP#5.3.
export function rotasDevolucoes({ devolucaoService }) {
  const r = Router();
  r.use(exigirPapel('BIBLIOTECARIO'));

  r.post('/exemplar', async (req, res) => {
    const { tombos = [], tombo } = req.body ?? {};
    res.json(await devolucaoService.consultarItem(tombos, tombo));
  });

  r.post('/', async (req, res) => {
    res.status(201).json(await devolucaoService.confirmar(req.body?.tombos));
  });

  return r;
}
