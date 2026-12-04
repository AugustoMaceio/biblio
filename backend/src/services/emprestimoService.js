import { dataPrevista, isoData } from '../model/calendario.js';
import { NOME_CATEGORIA } from '../model/categorias.js';
import { RegraNegocioError } from '../model/erros.js';

// ControladorRealizarEmprestimo «control» (ESP#4.1.1), UC01 Realizar Empréstimo.
// API sem estado (ADR-03): a lista de tombos em construção vive no frontend.
export function criarEmprestimoService({
  repos, emTransacao, parametroService, situacaoUsuarioService, notificacaoGateway, hoje,
}) {
  // Passo 6: valida um exemplar para o usuário, considerando os tombos já na lista.
  async function validarExemplar(usuario, tombosNaLista, tombo) {
    const t = String(tombo ?? '').trim();
    if (!t) throw new RegraNegocioError('TOMBO_OBRIGATORIO', 'Informe o código de tombo.');
    if (tombosNaLista.includes(t)) {
      throw new RegraNegocioError('TOMBO_DUPLICADO', `O exemplar ${t} já está na lista.`);
    }

    const exemplar = await repos.exemplares.buscarPorTombo(t);
    if (!exemplar) throw new RegraNegocioError('TOMBO_INEXISTENTE', `Tombo ${t} não encontrado.`);
    if (exemplar.consulta_local) {
      throw new RegraNegocioError('FE04', `O exemplar ${t} é de consulta local e não pode ser emprestado.`); // RN05
    }
    if (exemplar.situacao === 'EMPRESTADO') {
      throw new RegraNegocioError('INDISPONIVEL', `O exemplar ${t} já está emprestado.`);
    }

    let reserva = null;
    if (exemplar.situacao === 'RESERVADO') {
      reserva = await repos.reservas.disponivelParaExemplar(exemplar.id);
      if (!reserva || reserva.usuario_id !== usuario.id) {
        throw new RegraNegocioError('FA01', `O exemplar ${t} está reservado para outro usuário.`);
      }
    }

    const limite = await parametroService.limite(usuario.categoria);
    const ativos = await repos.emprestimos.contarAtivos(usuario.id);
    if (ativos + tombosNaLista.length >= limite) {
      throw new RegraNegocioError(
        'FE03',
        `Limite de ${limite} empréstimos da categoria ${NOME_CATEGORIA[usuario.categoria]} atingido.`,
      ); // RN01
    }

    const prazo = await parametroService.prazo(usuario.categoria);
    return {
      exemplar,
      reserva,
      tombo: exemplar.tombo,
      titulo: exemplar.titulo,
      dataPrevista: dataPrevista(isoData(hoje()), prazo), // RN02
    };
  }

  async function buscarUsuarioIdentificado(matricula) {
    const usuario = await repos.usuarios.buscarPorMatricula(String(matricula ?? '').trim());
    if (!usuario) {
      throw new RegraNegocioError('USUARIO_NAO_IDENTIFICADO', 'Identifique o usuário antes de informar exemplares.');
    }
    return usuario;
  }

  return {
    // Passos 3 e 4.
    async identificarUsuario(matricula) {
      const usuario = await situacaoUsuarioService.verificar(matricula);
      return {
        matricula: usuario.matricula,
        nome: usuario.nome,
        categoria: usuario.categoria,
        ativos: await repos.emprestimos.contarAtivos(usuario.id),
        limite: await parametroService.limite(usuario.categoria),
        prazo: await parametroService.prazo(usuario.categoria),
      };
    },

    // Passos 5 e 6 (repetidos por exemplar, passo 7).
    async adicionarExemplar(matricula, tombosNaLista = [], tombo) {
      const usuario = await buscarUsuarioIdentificado(matricula);
      const v = await validarExemplar(usuario, tombosNaLista, tombo);
      return { tombo: v.tombo, titulo: v.titulo, dataPrevista: v.dataPrevista };
    },

    // Passos 8 e 9: revalida tudo e grava numa única transação.
    async confirmar(matricula, tombos, bibliotecario) {
      if (!Array.isArray(tombos) || tombos.length === 0) {
        throw new RegraNegocioError('LISTA_VAZIA', 'Adicione ao menos um exemplar.');
      }
      const usuario = await situacaoUsuarioService.verificar(matricula);
      const validados = [];
      for (const tombo of tombos) {
        validados.push(await validarExemplar(usuario, validados.map((v) => v.tombo), tombo));
      }

      const agora = hoje();
      const id = await emTransacao(async (r) => {
        // D-02 (feature 006): exemplar reservado sai com a obra travada, sem cruzar com a expiração
        // ou o cancelamento da reserva. Mesma ordem de trava da devolução.
        const obrasReservadas = validados.filter((v) => v.reserva).map((v) => Number(v.exemplar.obra_id));
        for (const obraId of [...new Set(obrasReservadas)].sort((a, b) => a - b)) await r.obras.travar(obraId);
        const emprestimoId = await r.emprestimos.criar({
          usuarioId: usuario.id,
          dataEmprestimo: isoData(agora),
          registradoPor: bibliotecario,
          registradoEm: agora.toISOString(),
        });
        for (const v of validados) {
          if (!(await r.exemplares.marcarEmprestado(v.exemplar.id, v.exemplar.situacao))) {
            throw new RegraNegocioError(
              'CONFLITO',
              `O exemplar ${v.tombo} acabou de ser emprestado em outro balcão.`,
              { http: 409 },
            );
          }
          await r.emprestimos.adicionarItem({
            emprestimoId, exemplarId: v.exemplar.id, dataPrevista: v.dataPrevista,
          });
          // A reserva pode ter expirado ou sido cancelada depois da validação (feature 006).
          if (v.reserva && !(await r.reservas.marcarAtendida(v.reserva.id))) {
            throw new RegraNegocioError(
              'CONFLITO',
              `A reserva do exemplar ${v.tombo} acabou de expirar ou ser cancelada.`,
              { http: 409 },
            );
          }
        }
        return emprestimoId;
      });

      const emprestimo = await repos.emprestimos.buscarComItens(id);
      // P-02: o comprovante sai após o commit; uma falha não desfaz o empréstimo.
      try {
        await notificacaoGateway.enviarComprovante(emprestimo);
      } catch (erro) {
        console.error(`[comprovante] Falha ao enviar o e-mail do empréstimo ${id}:`, erro.message);
      }
      return emprestimo;
    },
  };
}
