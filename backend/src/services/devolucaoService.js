import { isoData } from '../model/calendario.js';
import { RegraNegocioError } from '../model/erros.js';
import { diasAtraso, valorMulta } from '../model/multa.js';
import { avisarSeparados, prazoDaReserva, repassarExemplar } from './filaReservas.js';

// ControladorRealizarDevolucao «control» (ESP#4.2.1), UC02 Realizar Devolução.
// API sem estado (ADR-03): a lista de tombos em construção vive no frontend.
// A devolução não exige vínculo ativo nem ausência de pendências (ESP#2, UC02).
export function criarDevolucaoService({ repos, emTransacao, parametroService, notificacaoGateway, hoje }) {
  // Passo 4: localiza o empréstimo ativo do tombo e calcula o atraso (RN04).
  async function validarItem(tombosNaLista, tombo) {
    const t = String(tombo ?? '').trim();
    if (!t) throw new RegraNegocioError('TOMBO_OBRIGATORIO', 'Informe o código de tombo.');
    if (tombosNaLista.includes(t)) throw new RegraNegocioError('FE02', `O exemplar ${t} já está na lista.`);

    const item = await repos.emprestimos.itemAtivoPorTombo(t);
    if (!item) {
      const exemplar = await repos.exemplares.buscarPorTombo(t);
      if (!exemplar) throw new RegraNegocioError('FE01', `Tombo ${t} não encontrado.`);
      throw new RegraNegocioError('FE02', `O exemplar ${t} não está emprestado.`);
    }

    const dias = diasAtraso(item.dataPrevista, isoData(hoje()));
    return { ...item, diasAtraso: dias, valorMulta: valorMulta(dias, await parametroService.valorMultaDia()) };
  }

  function resumoDoItem(i) {
    return {
      tombo: i.tombo,
      titulo: i.titulo,
      usuario: { matricula: i.matricula, nome: i.nome },
      dataPrevista: i.dataPrevista,
      diasAtraso: i.diasAtraso,
      valorMulta: i.valorMulta,
    };
  }

  // P-02: e-mails depois do commit; uma falha não desfaz a devolução.
  async function notificar(itens, separados, dataDevolucao) {
    const porUsuario = new Map();
    for (const i of itens) {
      if (!porUsuario.has(i.usuarioId)) {
        porUsuario.set(i.usuarioId, { usuario: { matricula: i.matricula, nome: i.nome, email: i.email }, itens: [] });
      }
      porUsuario.get(i.usuarioId).itens.push(resumoDoItem(i));
    }
    for (const c of porUsuario.values()) {
      try {
        await notificacaoGateway.enviarComprovanteDevolucao({ ...c, dataDevolucao });
      } catch (erro) {
        console.error(`[devolucao] Falha ao enviar comprovante de devolução para ${c.usuario.email}:`, erro.message);
      }
    }
    await avisarSeparados(notificacaoGateway, separados, 'devolucao');
  }

  return {
    // Passos 3 e 4 (repetidos por exemplar, passo 5).
    async consultarItem(tombosNaLista = [], tombo) {
      return resumoDoItem(await validarItem(tombosNaLista, tombo));
    },

    // Passos 6 a 8: revalida tudo e grava numa única transação.
    async confirmar(tombos) {
      if (!Array.isArray(tombos) || tombos.length === 0) {
        throw new RegraNegocioError('LISTA_VAZIA', 'Adicione ao menos um exemplar.');
      }
      const itens = [];
      for (const tombo of tombos) itens.push(await validarItem(itens.map((i) => i.tombo), tombo));

      const agora = hoje();
      const dataDevolucao = isoData(agora);
      const horas = await parametroService.horasReserva();
      const disponivelAte = prazoDaReserva(agora, horas);

      const separados = await emTransacao(async (r) => {
        // D-02 (feature 006): trava as obras, sempre na mesma ordem, contra uma reserva simultânea.
        for (const obraId of [...new Set(itens.map((i) => Number(i.obraId)))].sort((a, b) => a - b)) {
          await r.obras.travar(obraId);
        }
        const lista = [];
        for (const i of itens) {
          if (!(await r.emprestimos.registrarDevolucao(i.itemId, dataDevolucao))) {
            throw new RegraNegocioError(
              'CONFLITO',
              `O exemplar ${i.tombo} acabou de ser devolvido em outro balcão.`,
              { http: 409 },
            ); // FE03
          }
          if (i.diasAtraso > 0) {
            await r.multas.criar({
              usuarioId: i.usuarioId, itemId: i.itemId, diasAtraso: i.diasAtraso,
              valor: i.valorMulta, geradaEm: agora.toISOString(),
            }); // FA01 (RN04)
          }
          const separado = await repassarExemplar(r, i, disponivelAte); // FA02 (RN07)
          if (separado) lista.push(separado);
        }
        return lista;
      });

      await notificar(itens, separados, dataDevolucao);

      return {
        dataDevolucao,
        itens: itens.map(resumoDoItem),
        multas: itens
          .filter((i) => i.diasAtraso > 0)
          .map((i) => ({ tombo: i.tombo, matricula: i.matricula, diasAtraso: i.diasAtraso, valor: i.valorMulta })),
        separar: separados.map((s) => ({
          tombo: s.tombo,
          reservadoPara: { matricula: s.usuario.matricula, nome: s.usuario.nome },
          disponivelAte: s.disponivelAte,
        })),
      };
    },
  };
}
