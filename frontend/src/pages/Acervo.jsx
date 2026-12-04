import { useEffect, useState } from 'react';
import { api } from '../api.js';

// TelaReserva «boundary» (ESP#4.3.1), UC03 Reservar Exemplar: passos 1 a 7.
export default function Acervo() {
  const [busca, setBusca] = useState('');
  const [obras, setObras] = useState([]);
  const [previa, setPrevia] = useState(null);
  const [feito, setFeito] = useState(null);
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function executar(acao) {
    setErro(null);
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      setErro(e);
    } finally {
      setOcupado(false);
    }
  }

  const pesquisar = (texto) => executar(async () => {
    setObras(await api(`/obras?busca=${encodeURIComponent(texto)}`));
  });

  useEffect(() => { pesquisar(''); }, []);

  const buscar = (evento) => {
    evento.preventDefault();
    setPrevia(null); setFeito(null);
    pesquisar(busca);
  };

  // Passos 3 a 5
  const solicitar = (obra) => executar(async () => {
    setFeito(null);
    setPrevia(null);
    setPrevia(await api(`/reservas/previa?obraId=${obra.id}`));
  });

  // Passos 6 e 7
  const confirmar = () => executar(async () => {
    const reserva = await api('/reservas', { metodo: 'POST', corpo: { obraId: previa.obraId } });
    setPrevia(null);
    setFeito(reserva);
    setObras(await api(`/obras?busca=${encodeURIComponent(busca)}`));
  });

  return (
    <section className="cartao">
      <h1>Acervo</h1>
      <form className="linha" onSubmit={buscar}>
        <label>
          Título ou autor
          <input value={busca} onChange={(e) => setBusca(e.target.value)} autoFocus />
        </label>
        <button type="submit" disabled={ocupado}>Buscar</button>
      </form>

      {erro && (
        <div className="erro">
          <p>{erro.message}</p>
          {erro.dados?.pendencias?.map((p) => <p key={p.descricao}>• {p.descricao}</p>)}
        </div>
      )}

      {previa && (
        <div className="aviso" role="dialog" aria-label="Confirmar reserva">
          <p>Reservar "{previa.titulo}"? Você será o {previa.posicao}º da fila.</p>
          <div className="acoes">
            <button onClick={confirmar} disabled={ocupado}>Confirmar reserva</button>
            <button className="secundario" onClick={() => setPrevia(null)} disabled={ocupado}>Desistir</button>
          </div>
        </div>
      )}

      {feito && (
        <p className="sucesso">
          Reserva de "{feito.titulo}" registrada: você é o {feito.posicao}º da fila. A confirmação foi enviada por e-mail.
        </p>
      )}

      <table>
        <thead>
          <tr><th>Título</th><th>Autor</th><th>Na estante</th><th>Emprestados</th><th>Fila</th><th /></tr>
        </thead>
        <tbody>
          {obras.map((o) => (
            <tr key={o.id}>
              <td>{o.titulo}</td>
              <td>{o.autor}</td>
              <td>{o.somenteConsultaLocal ? 'só consulta local' : o.disponiveis}</td>
              <td>{o.emprestados}</td>
              <td>{o.fila}</td>
              <td><button className="link" onClick={() => solicitar(o)} disabled={ocupado}>Reservar</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {obras.length === 0 && !ocupado && <p>Nenhuma obra encontrada.</p>}
    </section>
  );
}
