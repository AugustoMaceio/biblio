import { emprestimoRepository } from './emprestimoRepository.js';
import { exemplarRepository } from './exemplarRepository.js';
import { multaRepository } from './multaRepository.js';
import { obraRepository } from './obraRepository.js';
import { operadorRepository } from './operadorRepository.js';
import { parametroRepository } from './parametroRepository.js';
import { reservaRepository } from './reservaRepository.js';
import { usuarioRepository } from './usuarioRepository.js';

// q: o pool (uso normal) ou o cliente de uma transação (ver container.emTransacao).
export function criarRepos(q) {
  return {
    usuarios: usuarioRepository(q),
    obras: obraRepository(q),
    exemplares: exemplarRepository(q),
    emprestimos: emprestimoRepository(q),
    multas: multaRepository(q),
    reservas: reservaRepository(q),
    parametros: parametroRepository(q),
    operadores: operadorRepository(q),
  };
}
