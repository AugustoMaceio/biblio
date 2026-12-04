// Chamada à API do backend (proxy do Vite em /api). Lança Error com .codigo e .dados em caso de erro.
export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const resposta = await fetch(`/api${caminho}`, {
    method: metodo,
    credentials: 'same-origin',
    headers: corpo ? { 'Content-Type': 'application/json' } : {},
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (resposta.status === 204) return null;
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(dados.mensagem || `Erro ${resposta.status}`);
    erro.codigo = dados.codigo;
    erro.status = resposta.status;
    erro.dados = dados;
    throw erro;
  }
  return dados;
}

export function formatarData(iso) {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export const NOME_CATEGORIA = { ALUNO: 'Aluno', TECNICO: 'Técnico', PROFESSOR: 'Professor' };
