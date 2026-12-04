import { dataPrevista, isoData } from '../model/calendario.js';
import { RegraNegocioError, SigaaIndisponivelError } from '../model/erros.js';

// ControladorRenovarEmprestimo «control» (ESP#4.4.1), UC04 Renovar Empréstimo.
// O usuário é o da sessão (P-05); a seleção de itens vive no frontend (ADR-03).
export function criarRenovacaoService({
  repos, emTransacao, parametroService, situacaoUsuarioService, notificacaoGateway, hoje,
}) {
  // Passo 2: «include» Verificar Situação do Usuário (RN08, RN03). SIGAA fora do ar é o FE03 deste UC.
  async function verificarUsuario(matricula) {
    try {
      return await situacaoUsuarioService.verificar(matricula, { acao: 'renovar' });
    } catch (erro) {
      if (erro instanceof SigaaIndisponivelError) throw new SigaaIndisponivelError(erro.message, 'FE03');
      throw erro;
    }
  }

  // Passo 4 (RN06), com os repositórios do pool (listagem) ou da transação (renovação).
  async function motivoDaRecusa(r, item, maximo) {
    if (item.renovacoes >= maximo) {
      return { codigo: 'FE04', mensagem: `O exemplar ${item.tombo} já foi renovado ${item.renovacoes} vez(es), o limite.` };
    }
    if (await r.reservas.existeAguardando(item.obraId)) {
      return { codigo: 'FE05', mensagem: `Há reserva de outro usuário para "${item.titulo}".` };
    }
    return undefined;
  }

  // P-08: a maior entre a data prevista atual e hoje + prazo da categoria (fim de semana → segunda).
  function novaData(item, prazo) {
    const pelaRegra = dataPrevista(isoData(hoje()), prazo);
    return item.dataPrevista > pelaRegra ? item.dataPrevista : pelaRegra;
  }

  return {
    // Passos 1 e 2.
    async listar(matricula) {
      const usuario = await verificarUsuario(matricula);
      const maximo = await parametroService.maximoRenovacoes();
      const itens = await repos.emprestimos.itensAtivosDoUsuario(usuario.id);
      const lista = [];
      for (const i of itens) {
        const recusa = await motivoDaRecusa(repos, i, maximo);
        lista.push({
          itemId: i.itemId, tombo: i.tombo, titulo: i.titulo, dataPrevista: i.dataPrevista,
          renovacoes: i.renovacoes, maximo, renovavel: !recusa, motivo: recusa?.mensagem ?? null,
        });
      }
      return lista;
    },

    // Passos 3 a 6, com FA01 (renovação parcial).
    async renovar(matricula, itemIds) {
      const ids = [...new Set((Array.isArray(itemIds) ? itemIds : []).map(Number))];
      if (ids.length === 0 || ids.some((id) => !Number.isInteger(id))) {
        throw new RegraNegocioError('ITENS_OBRIGATORIOS', 'Selecione ao menos um empréstimo para renovar.');
      }
      const usuario = await verificarUsuario(matricula);
      const maximo = await parametroService.maximoRenovacoes();
      const prazo = await parametroService.prazo(usuario.categoria);

      const { renovados, recusados } = await emTransacao(async (r) => {
        const ativos = new Map((await r.emprestimos.itensAtivosDoUsuario(usuario.id)).map((i) => [i.itemId, i]));
        const escolhidos = ids.map((id) => ativos.get(id)).filter(Boolean);
        // D-02 (feature 006): trava as obras, em ordem, contra uma reserva criada no meio.
        for (const obraId of [...new Set(escolhidos.map((i) => i.obraId))].sort((a, b) => a - b)) {
          await r.obras.travar(obraId);
        }
        const ok = [];
        const nao = [];
        for (const id of ids) {
          const item = ativos.get(id);
          if (!item) {
            nao.push({ itemId: id, tombo: null, codigo: 'ITEM_INEXISTENTE', mensagem: 'Empréstimo não encontrado.' });
            continue;
          }
          const recusa = await motivoDaRecusa(r, item, maximo);
          if (recusa) {
            nao.push({ itemId: id, tombo: item.tombo, ...recusa });
            continue;
          }
          const data = novaData(item, prazo);
          if (!(await r.emprestimos.renovar(id, usuario.id, data, maximo))) {
            // Devolvido ou renovado em outra janela entre a leitura e a gravação.
            nao.push({ itemId: id, tombo: item.tombo, codigo: 'CONFLITO', mensagem: `O exemplar ${item.tombo} mudou enquanto a renovação era feita.` });
            continue;
          }
          ok.push({ itemId: id, tombo: item.tombo, titulo: item.titulo, dataPrevista: data, renovacoes: item.renovacoes + 1 });
        }
        if (ok.length === 0) {
          // FE04 / FE05: nada renovado; a transação volta e a resposta leva o motivo de cada item.
          throw new RegraNegocioError(nao[0].codigo, nao.length === 1 ? nao[0].mensagem : 'Nenhum dos itens pode ser renovado.', {
            recusados: nao,
          });
        }
        return { renovados: ok, recusados: nao };
      });

      try {
        await notificacaoGateway.enviarComprovanteRenovacao({
          usuario: { matricula: usuario.matricula, nome: usuario.nome, email: usuario.email },
          itens: renovados,
        });
      } catch (erro) {
        console.error(`[renovacao] Falha ao enviar comprovante para ${usuario.email}:`, erro.message); // P-02
      }
      return { renovados, recusados };
    },
  };
}
