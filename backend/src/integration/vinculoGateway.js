import { CATEGORIAS } from '../model/categorias.js';
import { SigaaIndisponivelError } from '../model/erros.js';
import { autenticarFake, consultarVinculoFake } from './sigaaFake.js';

// SigaaGateway «boundary» (ESP#4.1.1), isolado por interface conforme ADR-01.
// consultarVinculo(matricula) -> { matricula, nome, email, categoria, ativo }
// autenticar(matricula, senha) -> o mesmo vínculo, ou undefined se as credenciais não conferem (P-05)
export function criarVinculoGateway(env = process.env) {
  if (env.SIGAA_FAKE === '1') return { consultarVinculo: consultarVinculoFake, autenticar: autenticarFake };

  async function chamar(caminho, opcoes = {}) {
    try {
      return await fetch(`${env.SIGAA_URL}${caminho}`, {
        ...opcoes,
        headers: { Authorization: `Bearer ${env.SIGAA_TOKEN ?? ''}`, ...opcoes.headers },
        signal: AbortSignal.timeout(Number(env.SIGAA_TIMEOUT_MS || 5000)),
      });
    } catch {
      throw new SigaaIndisponivelError(); // rede ou tempo-limite
    }
  }

  async function lerVinculo(resposta, matricula) {
    const v = await resposta.json();
    if (!CATEGORIAS.includes(v.categoria)) {
      console.error(`[sigaa] Categoria desconhecida para ${matricula}: ${v.categoria}`);
      throw new SigaaIndisponivelError();
    }
    return { matricula: v.matricula, nome: v.nome, email: v.email, categoria: v.categoria, ativo: Boolean(v.ativo) };
  }

  return {
    async consultarVinculo(matricula) {
      const resposta = await chamar(`/vinculos/${encodeURIComponent(matricula)}`);
      if (resposta.status === 404) return { matricula, ativo: false };
      if (!resposta.ok) throw new SigaaIndisponivelError();
      return lerVinculo(resposta, matricula);
    },

    // P-11: POST /autenticacao { matricula, senha } -> 200 vínculo | 401. O SIBI não guarda a senha.
    async autenticar(matricula, senha) {
      const resposta = await chamar('/autenticacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricula, senha }),
      });
      if (resposta.status === 401 || resposta.status === 404) return undefined;
      if (!resposta.ok) throw new SigaaIndisponivelError();
      return lerVinculo(resposta, matricula);
    },
  };
}
