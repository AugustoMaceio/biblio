import { isoData } from '../model/calendario.js';
import { RegraNegocioError } from '../model/erros.js';

// «include» Verificar Situação do Usuário (ESP#1.3): RN08 + RN03.
// Reutilizável pelos futuros UC03 (reserva) e UC04 (renovação).
export function criarSituacaoUsuarioService({ repos, vinculoGateway, hoje }) {
  async function pendencias(usuario) {
    const multas = (await repos.multas.pendentesDoUsuario(usuario.id)).map((m) => ({
      tipo: 'MULTA',
      descricao: `Multa pendente de R$ ${m.valor.toFixed(2).replace('.', ',')} (exemplar ${m.tombo})`,
    }));
    const atrasos = (await repos.emprestimos.itensEmAtraso(usuario.id, isoData(hoje()))).map((i) => ({
      tipo: 'ATRASO',
      descricao: `Exemplar ${i.tombo} (${i.titulo}) em atraso desde ${i.dataPrevista}`,
    }));
    return [...multas, ...atrasos];
  }

  return {
    pendencias,
    async verificar(matricula) {
      const m = String(matricula ?? '').trim();
      if (!m) throw new RegraNegocioError('MATRICULA_OBRIGATORIA', 'Informe a matrícula ou o SIAPE.');

      const vinculo = await vinculoGateway.consultarVinculo(m); // pode lançar FE05
      if (!vinculo.ativo) throw new RegraNegocioError('FE01', 'Usuário sem vínculo ativo.'); // RN08

      const usuario = await repos.usuarios.salvarDoVinculo(vinculo, hoje().toISOString());
      const lista = await pendencias(usuario);
      if (lista.length) {
        throw new RegraNegocioError('FE02', 'Usuário com pendências não pode realizar empréstimo.', {
          pendencias: lista,
        }); // RN03
      }
      return usuario;
    },
  };
}
