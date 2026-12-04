import { useRef, useState } from 'react';
import { api, formatarData } from '../api.js';

const reais = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

// TelaDevolucao «boundary» (ESP#4.2.1): UC02 Realizar Devolução.
export default function Devolucao() {
  const [itens, setItens] = useState([]);
  const [tombo, setTombo] = useState('');
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [resumo, setResumo] = useState(null);
  const campoTombo = useRef(null);

  function recomecar() {
    setItens([]); setTombo(''); setErro(null); setResumo(null);
  }

  async function executar(acao) {
    setErro(null);
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  // Passos 3 a 5
  const adicionar = (evento) => {
    evento.preventDefault();
    executar(async () => {
      const item = await api('/devolucoes/exemplar', {
        metodo: 'POST',
        corpo: { tombos: itens.map((i) => i.tombo), tombo },
      });
      setItens((atual) => [...atual, item]);
      setTombo('');
    }).then(() => campoTombo.current?.focus());
  };

  // FA03
  const remover = (t) => setItens((atual) => atual.filter((i) => i.tombo !== t));

  // Passos 6 a 8
  const confirmar = () => executar(async () => {
    setResumo(await api('/devolucoes', { metodo: 'POST', corpo: { tombos: itens.map((i) => i.tombo) } }));
  });

  if (resumo) {
    return (
      <section className="cartao">
        <h1>Devolução registrada em {formatarData(resumo.dataDevolucao)}</h1>
        <TabelaItens itens={resumo.itens} />
        {resumo.multas.length > 0 && (
          <p className="aviso">
            Multa gerada: {resumo.multas.map((m) => `${m.tombo} (${m.matricula}), ${m.diasAtraso} dia(s), ${reais(m.valor)}`).join('; ')}.
          </p>
        )}
        {resumo.separar.map((s) => (
          <p key={s.tombo} className="aviso">
            Separar o exemplar {s.tombo} para {s.reservadoPara.nome} ({s.reservadoPara.matricula}), reservado até {dataHora(s.disponivelAte)}.
          </p>
        ))}
        <p>Comprovante enviado por e-mail a cada usuário.</p>
        <button onClick={recomecar} autoFocus>Nova devolução</button>
      </section>
    );
  }

  const totalMultas = itens.reduce((s, i) => s + i.valorMulta, 0);

  return (
    <section className="cartao">
      <h1>Nova devolução</h1>

      <form className="linha" onSubmit={adicionar}>
        <label>
          Código de tombo
          <input ref={campoTombo} value={tombo} onChange={(e) => setTombo(e.target.value)} autoFocus required />
        </label>
        <button type="submit" disabled={ocupado}>Adicionar</button>
      </form>

      {erro && <div className="erro"><p>{erro}</p></div>}

      {itens.length > 0 && <TabelaItens itens={itens} onRemover={remover} />}
      {totalMultas > 0 && <p className="aviso">Multa a gerar nesta devolução: {reais(totalMultas)}.</p>}

      <div className="acoes">
        <button onClick={confirmar} disabled={ocupado || itens.length === 0}>
          {ocupado ? 'Registrando…' : 'Confirmar devolução'}
        </button>
        <button className="secundario" onClick={recomecar} disabled={ocupado}>Cancelar</button>
      </div>
    </section>
  );
}

function TabelaItens({ itens, onRemover }) {
  return (
    <table>
      <thead>
        <tr><th>Tombo</th><th>Título</th><th>Usuário</th><th>Devolver até</th><th>Atraso</th>{onRemover && <th />}</tr>
      </thead>
      <tbody>
        {itens.map((i) => (
          <tr key={i.tombo}>
            <td>{i.tombo}</td>
            <td>{i.titulo}</td>
            <td>{i.usuario.nome} ({i.usuario.matricula})</td>
            <td>{formatarData(i.dataPrevista)}</td>
            <td className={i.diasAtraso > 0 ? 'atraso' : undefined}>
              {i.diasAtraso > 0 ? `${i.diasAtraso} dia(s), ${reais(i.valorMulta)}` : 'no prazo'}
            </td>
            {onRemover && (
              <td><button className="link" onClick={() => onRemover(i.tombo)}>Remover</button></td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
