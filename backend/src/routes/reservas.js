import { Router } from 'express';
import { exigirPapel } from './seguranca.js';

// ReservaController (ESP#5.2.3), UC03 Reservar Exemplar. Contrato em ESP#5.3.
// O usuário é sempre o da sessão: ninguém reserva em nome de outro.
export function rotasObras({ reservaService }) {
  const r = Router();
  r.use(exigirPapel('USUARIO', 'BIBLIOTECARIO'));
  r.get('/', async (req, res) => {
    res.json(await reservaService.listarObras(req.query.busca));
  });
  return r;
}

export function rotasReservas({ reservaService }) {
  const r = Router();
  r.use(exigirPapel('USUARIO'));
  const matricula = (req) => req.session.usuario.matricula;

  r.get('/previa', async (req, res) => {
    res.json(await reservaService.previa(matricula(req), req.query.obraId));
  });

  r.post('/', async (req, res) => {
    res.status(201).json(await reservaService.reservar(matricula(req), req.body?.obraId));
  });

  r.get('/', async (req, res) => {
    res.json(await reservaService.minhas(matricula(req)));
  });

  r.delete('/:id', async (req, res) => {
    await reservaService.cancelar(matricula(req), req.params.id);
    res.status(204).end();
  });

  return r;
}
