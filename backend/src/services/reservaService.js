import { RegraNegocioError, SigaaIndisponivelError } from '../model/erros.js';
import { avisarSeparados, prazoDaReserva, repassarExemplar } from './filaReservas.js';

// ControladorReservarExemplar «control» (ESP#4.3.1), UC03 Reservar Exemplar.
// A reserva é da obra (P-10): fila por ordem de pedido, uma ativa por usuário e obra.
export function criarReservaService({
  repos, emTransacao, parametroService, situacaoUsuarioService, notificacaoGateway, hoje,
}) {
  // Passo 4: «include» Verificar Situação do Usuário (RN08, RN03). SIGAA fora do ar é o FE03 deste UC.
  async function verificarUsuario(matricula) {
    try {
      return await situacaoUsuarioService.verificar(matricula, { acao: 'reservar' });
    } catch (erro) {
      if (erro instanceof SigaaIndisponivelError) throw new SigaaIndisponivelError(erro.message, 'FE03');
      throw erro;
    }
  }

  function lerObraId(obraId) {
    const id = Number(obraId);
    if (!Number.isInteger(id) || id <= 0) throw new RegraNegocioError('OBRA_OBRIGATORIA', 'Informe a obra.');
    return id;
  }

  // Passo 5, com os repositórios do pool (prévia) ou da transação (confirmação).
  async function validarObra(r, usuario, obraId) {
    const obra = await r.obras.resumo(obraId);
    if (!obra) throw new RegraNegocioError('OBRA_INEXISTENTE', 'Obra não encontrada.', { http: 404 });
    if (obra.somenteConsultaLocal) {
      throw new RegraNegocioError('FE04', `"${obra.titulo}" é só para consulta local e não pode ser reservada.`); // RN05
    }
    if (obra.disponiveis > 0) {
      throw new RegraNegocioError(
        'DISPONIVEL_NA_ESTANTE',
        `Há exemplar de "${obra.titulo}" disponível na estante: a reserva não é necessária, retire no balcão.`,
      ); // FA01
    }
    if (await r.reservas.ativaDoUsuario(usuario.id, obraId)) {
      throw new RegraNegocioError('FE05', `Você já tem uma reserva ativa de "${obra.titulo}".`);
    }
    const emprestado = await r.emprestimos.ativoDaObra(usuario.id, obraId);
    if (emprestado) {
      throw new RegraNegocioError('FE05', `Você já está com o exemplar ${emprestado.tombo} de "${obra.titulo}".`);
    }
    return obra;
  }

  async function avisarSeguro(enviar, para) {
    try {
      await enviar();
    } catch (erro) {
      console.error(`[reserva] Falha ao enviar confirmação de reserva para ${para}:`, erro.message);
    }
  }

  // Encerra uma reserva ativa e, se ela segurava um exemplar, passa-o adiante (FA03, P-07).
  // { encerrada: false } se outro processo mudou a reserva antes; separado = aviso a enviar.
  async function encerrarNaTransacao(r, reserva, novaSituacao, agora) {
    if (!(await r.reservas.encerrar(reserva.id, reserva.situacao, novaSituacao))) return { encerrada: false };
    if (reserva.situacao !== 'DISPONIVEL' || !reserva.exemplarId) return { encerrada: true };
    const horas = await parametroService.horasReserva();
    return { encerrada: true, separado: await repassarExemplar(r, reserva, prazoDaReserva(agora, horas)) };
  }

  return {
    // Passos 1 e 2.
    async listarObras(busca = '') {
      return repos.obras.buscar(String(busca ?? ''));
    },

    // Passos 3 a 5: nada é gravado (API sem estado, ADR-03).
    async previa(matricula, obraId) {
      const id = lerObraId(obraId);
      const usuario = await verificarUsuario(matricula);
      const obra = await validarObra(repos, usuario, id);
      return { obraId: id, titulo: obra.titulo, posicao: obra.fila + 1 };
    },

    // Passos 6 e 7: revalida tudo com a obra travada e grava (D-02).
    async reservar(matricula, obraId) {
      const id = lerObraId(obraId);
      const usuario = await verificarUsuario(matricula);
      const agora = hoje();
      let reserva;
      try {
        reserva = await emTransacao(async (r) => {
          await r.obras.travar(id);
          const obra = await validarObra(r, usuario, id);
          const reservaId = await r.reservas.criar({ usuarioId: usuario.id, obraId: id, dataReserva: agora.toISOString() });
          return { id: reservaId, obraId: id, titulo: obra.titulo, posicao: obra.fila + 1, situacao: 'AGUARDANDO' };
        });
      } catch (erro) {
        if (erro.code === '23505') {
          // ux_reserva_ativa: outra confirmação do mesmo usuário chegou antes (D-05).
          throw new RegraNegocioError('CONFLITO', 'Esta reserva acabou de ser registrada em outra janela.', { http: 409 });
        }
        throw erro;
      }

      await avisarSeguro(
        () => notificacaoGateway.enviarConfirmacaoReserva({
          usuario: { matricula: usuario.matricula, nome: usuario.nome, email: usuario.email },
          titulo: reserva.titulo,
          posicao: reserva.posicao,
        }),
        usuario.email,
      ); // P-02
      return reserva;
    },

    // Minhas reservas. Não exige vínculo nem ausência de pendências: é só consulta.
    async minhas(matricula) {
      const usuario = await repos.usuarios.buscarPorMatricula(String(matricula));
      return usuario ? repos.reservas.doUsuario(usuario.id) : [];
    },

    // FA03: cancela uma reserva "Aguardando" ou "Disponível" do próprio usuário.
    async cancelar(matricula, reservaId) {
      const usuario = await repos.usuarios.buscarPorMatricula(String(matricula));
      const id = Number(reservaId);
      const naoAchou = () => new RegraNegocioError('RESERVA_INEXISTENTE', 'Reserva não encontrada.', { http: 404 });
      if (!usuario || !Number.isInteger(id)) throw naoAchou();

      const agora = hoje();
      const { separado } = await emTransacao(async (r) => {
        const achada = await r.reservas.buscarDoUsuario(id, usuario.id);
        if (!achada) throw naoAchou();
        await r.obras.travar(achada.obraId);
        const reserva = await r.reservas.buscarDoUsuario(id, usuario.id); // relida depois da trava
        if (!['AGUARDANDO', 'DISPONIVEL'].includes(reserva.situacao)) {
          throw new RegraNegocioError('RESERVA_ENCERRADA', 'Esta reserva já foi atendida, expirada ou cancelada.');
        }
        return encerrarNaTransacao(r, reserva, 'CANCELADA', agora);
      });
      await avisarSeparados(notificacaoGateway, separado ? [separado] : [], 'reserva');
    },

    // P-07: reservas "Disponível" não retiradas no prazo. Uma transação por reserva.
    async expirarVencidas(agora = hoje()) {
      const vencidas = await repos.reservas.vencidas(agora.toISOString());
      const separados = [];
      let expiradas = 0;
      for (const v of vencidas) {
        const { encerrada, separado } = await emTransacao(async (r) => {
          await r.obras.travar(v.obraId);
          // Se o usuário retirou ou cancelou nesse meio-tempo, encerrar não acha mais "DISPONIVEL".
          return encerrarNaTransacao(r, { ...v, situacao: 'DISPONIVEL' }, 'EXPIRADA', agora);
        });
        if (encerrada) expiradas += 1;
        if (separado) separados.push(separado);
      }
      await avisarSeparados(notificacaoGateway, separados, 'reserva');
      return { expiradas, separados: separados.length };
    },
  };
}
