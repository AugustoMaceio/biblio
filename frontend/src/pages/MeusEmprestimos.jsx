import { useEffect, useState } from 'react';
import { api, formatarData } from '../api.js';

// TelaRenovacao «boundary» (ESP#4.4.1), UC04 Renovar Empréstimo.
export default function MeusEmprestimos() {
  const [itens, setItens] = useState(null);
  const [marcados, setMarcados] = useState([]);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  // Passos 1 e 2
  async function carregar() {
    try {
      setItens(await api('/meus-emprestimos'));
    } catch (e) {
      setErro(e);
      setItens([]);
    }
  }
  useEffect(() => { carregar(); }, []);

  const alternar = (id) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  // Passos 3 a 6 (FA01: parte pode ser recusada)
  async function renovar() {
    setErro(null);
    setResultado(null);
    setOcupado(true);
    try {
      setResultado(await api('/renovacoes', { metodo: 'POST', corpo: { itens: marcados } }));
      setMarcados([]);
      await carregar();
    } catch (e) {
      setErro(e);
    } finally {
      setOcupado(false);
    }
  }

  if (itens === null) return <p className="centro">Carregando…</p>;

  const recusas = resultado?.recusados ?? erro?.dados?.recusados ?? [];

  return (
    <section className="cartao">
      <h1>Meus empréstimos</h1>

      {erro && (
        <div className="erro">
          <p>{erro.message}</p>
          {erro.dados?.pendencias?.map((p) => <p key={p.descricao}>• {p.descricao}</p>)}
        </div>
      )}
      {resultado?.renovados.length > 0 && (
        <p className="sucesso">
          Renovado: {resultado.renovados.map((i) => `${i.tombo} até ${formatarData(i.dataPrevista)}`).join('; ')}.
          As novas datas foram enviadas por e-mail.
        </p>
      )}
      {recusas.length > 0 && (
        <div className="aviso">
          {recusas.map((r) => <p key={r.itemId}>Não renovado: {r.mensagem}</p>)}
        </div>
      )}

      {itens.length === 0 && !erro && <p>Você não tem empréstimos ativos.</p>}
      {itens.length > 0 && (
        <table>
          <thead>
            <tr><th /><th>Tombo</th><th>Título</th><th>Devolver até</th><th>Renovações</th><th>Situação</th></tr>
          </thead>
          <tbody>
            {itens.map((i) => (
              <tr key={i.itemId}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Selecionar ${i.tombo}`}
                    checked={marcados.includes(i.itemId)}
                    onChange={() => alternar(i.itemId)}
                  />
                </td>
                <td>{i.tombo}</td>
                <td>{i.titulo}</td>
                <td>{formatarData(i.dataPrevista)}</td>
                <td>{i.renovacoes} de {i.maximo}</td>
                <td>{i.renovavel ? 'pode renovar' : i.motivo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {itens.length > 0 && (
        <div className="acoes">
          <button onClick={renovar} disabled={ocupado || marcados.length === 0}>
            {ocupado ? 'Renovando…' : 'Renovar selecionados'}
          </button>
        </div>
      )}
    </section>
  );
}
