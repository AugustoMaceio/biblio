import { CATEGORIAS } from '../model/categorias.js';
import { SigaaIndisponivelError } from '../model/erros.js';
import { consultarVinculoFake } from './sigaaFake.js';

// SigaaGateway «boundary» (ESP#4.1.1), isolado por interface conforme ADR-01.
// consultarVinculo(matricula) -> { matricula, nome, email, categoria, ativo }
export function criarVinculoGateway(env = process.env) {
  if (env.SIGAA_FAKE === '1') return { consultarVinculo: consultarVinculoFake };

  return {
    async consultarVinculo(matricula) {
      let resposta;
      try {
        resposta = await fetch(`${env.SIGAA_URL}/vinculos/${encodeURIComponent(matricula)}`, {
          headers: { Authorization: `Bearer ${env.SIGAA_TOKEN ?? ''}` },
          signal: AbortSignal.timeout(Number(env.SIGAA_TIMEOUT_MS || 5000)),
        });
      } catch {
        throw new SigaaIndisponivelError(); // rede ou tempo-limite (FE05)
      }
      if (resposta.status === 404) return { matricula, ativo: false };
      if (!resposta.ok) throw new SigaaIndisponivelError();

      const v = await resposta.json();
      if (!CATEGORIAS.includes(v.categoria)) {
        console.error(`[sigaa] Categoria desconhecida para ${matricula}: ${v.categoria}`);
        throw new SigaaIndisponivelError();
      }
      return { matricula: v.matricula, nome: v.nome, email: v.email, categoria: v.categoria, ativo: Boolean(v.ativo) };
    },
  };
}
