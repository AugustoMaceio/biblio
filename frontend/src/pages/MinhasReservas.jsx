import { useEffect, useState } from 'react';
import { api } from '../api.js';

const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const SITUACAO = {
  AGUARDANDO: 'Aguardando', DISPONIVEL: 'Disponível para retirada', ATENDIDA: 'Atendida',
  EXPIRADA: 'Expirada', CANCELADA: 'Cancelada',
};
const ativa = (r) => r.situacao === 'AGUARDANDO' || r.situacao === 'DISPONIVEL';

// UC03, FA03: o usuário acompanha e cancela as reservas.
export default function MinhasReservas() {
  const [reservas, setReservas] = useState(null);
  const [erro, setErro] = useState(null);

  const carregar = () => api('/reservas').then(setReservas).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []);

  async function cancelar(r) {
    setErro(null);
    try {
      await api(`/reservas/${r.id}`, { metodo: 'DELETE' });
      await carregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  if (reservas === null && !erro) return <p className="centro">Carregando…</p>;

  return (
    <section className="cartao">
      <h1>Minhas reservas</h1>
      {erro && <div className="erro"><p>{erro}</p></div>}
      {reservas?.length === 0 && <p>Você não tem reservas.</p>}
      {reservas?.length > 0 && (
        <table>
          <thead>
            <tr><th>Título</th><th>Situação</th><th>Detalhe</th><th /></tr>
          </thead>
          <tbody>
            {reservas.map((r) => (
              <tr key={r.id}>
                <td>{r.titulo}</td>
                <td>{SITUACAO[r.situacao]}</td>
                <td>
                  {r.situacao === 'AGUARDANDO' && `${r.posicao}º da fila`}
                  {r.situacao === 'DISPONIVEL' && `Retire no balcão até ${dataHora(r.disponivelAte)}`}
                </td>
                <td>{ativa(r) && <button className="link" onClick={() => cancelar(r)}>Cancelar reserva</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
