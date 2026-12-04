import { useRef, useState } from 'react';
import { api, formatarData, NOME_CATEGORIA } from '../api.js';

// TelaEmprestimo «boundary» (ESP#4.1.1): UC01 Realizar Empréstimo.
export default function Emprestimo() {
  const [matricula, setMatricula] = useState('');
  const [usuario, setUsuario] = useState(null);
  const [itens, setItens] = useState([]);
  const [tombo, setTombo] = useState('');
  const [erro, setErro] = useState(null); // { mensagem, codigo, pendencias }
  const [ocupado, setOcupado] = useState(false);
  const [comprovante, setComprovante] = useState(null);
  const campoTombo = useRef(null);

  function recomecar() {
    setMatricula(''); setUsuario(null); setItens([]); setTombo('');
    setErro(null); setComprovante(null);
  }

  async function executar(acao) {
    setErro(null);
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      setErro({ mensagem: e.message, codigo: e.codigo, pendencias: e.dados?.pendencias });
    } finally {
      setOcupado(false);
    }
  }

  // Passos 3-4
  const identificar = (evento) => {
    evento?.preventDefault();
    executar(async () => {
      setUsuario(await api('/emprestimos/usuario', { metodo: 'POST', corpo: { matricula } }));
      setTimeout(() => campoTombo.current?.focus(), 0);
    });
  };

  // Passos 5-7
  const adicionar = (evento) => {
    evento.preventDefault();
    executar(async () => {
      const item = await api('/emprestimos/exemplar', {
        metodo: 'POST',
        corpo: { matricula: usuario.matricula, tombos: itens.map((i) => i.tombo), tombo },
      });
      setItens((atual) => [...atual, item]);
      setTombo('');
    }).then(() => campoTombo.current?.focus());
  };

  // FA02
  const remover = (t) => setItens((atual) => atual.filter((i) => i.tombo !== t));

  // Passos 8-9
  const confirmar = () => executar(async () => {
    setComprovante(await api('/emprestimos', {
      metodo: 'POST',
      corpo: { matricula: usuario.matricula, tombos: itens.map((i) => i.tombo) },
    }));
  });

  if (comprovante) {
    return (
      <section className="cartao">
        <h1>Empréstimo nº {comprovante.id} registrado</h1>
        <p>
          {comprovante.usuario.nome} ({comprovante.usuario.matricula}), em {formatarData(comprovante.dataEmprestimo)}.
          Comprovante enviado para {comprovante.usuario.email}.
        </p>
        <TabelaItens itens={comprovante.itens} />
        <button onClick={recomecar} autoFocus>Novo empréstimo</button>
      </section>
    );
  }

  const limiteAtingido = usuario && usuario.ativos + itens.length >= usuario.limite;

  return (
    <section className="cartao">
      <h1>Novo empréstimo</h1>

      {!usuario && (
        <form className="linha" onSubmit={identificar}>
          <label>
            Matrícula ou SIAPE
            <input value={matricula} onChange={(e) => setMatricula(e.target.value)} autoFocus required />
          </label>
          <button type="submit" disabled={ocupado}>Identificar</button>
        </form>
      )}

      {erro && (
        <div className="erro">
          <p>{erro.mensagem}</p>
          {erro.pendencias && (
            <ul>{erro.pendencias.map((p, i) => <li key={i}>{p.descricao}</li>)}</ul>
          )}
          {erro.codigo === 'FE05' && !usuario && (
            <button onClick={identificar} disabled={ocupado}>Tentar de novo</button>
          )}
        </div>
      )}

      {usuario && (
        <>
          <dl className="usuario">
            <dt>Usuário</dt><dd>{usuario.nome} ({usuario.matricula})</dd>
            <dt>Categoria</dt><dd>{NOME_CATEGORIA[usuario.categoria]}, prazo de {usuario.prazo} dias</dd>
            <dt>Empréstimos</dt><dd>{usuario.ativos} ativos + {itens.length} nesta lista, de um limite de {usuario.limite}</dd>
          </dl>

          {limiteAtingido ? (
            <p className="aviso">Limite da categoria atingido. Confirme o empréstimo com a lista atual.</p>
          ) : (
            <form className="linha" onSubmit={adicionar}>
              <label>
                Código de tombo
                <input ref={campoTombo} value={tombo} onChange={(e) => setTombo(e.target.value)} required />
              </label>
              <button type="submit" disabled={ocupado}>Adicionar</button>
            </form>
          )}

          {itens.length > 0 && <TabelaItens itens={itens} onRemover={remover} />}

          <div className="acoes">
            <button onClick={confirmar} disabled={ocupado || itens.length === 0}>
              {ocupado ? 'Registrando…' : 'Confirmar empréstimo'}
            </button>
            <button className="secundario" onClick={recomecar} disabled={ocupado}>Cancelar</button>
          </div>
        </>
      )}
    </section>
  );
}

function TabelaItens({ itens, onRemover }) {
  return (
    <table>
      <thead>
        <tr><th>Tombo</th><th>Título</th><th>Devolver até</th>{onRemover && <th />}</tr>
      </thead>
      <tbody>
        {itens.map((i) => (
          <tr key={i.tombo}>
            <td>{i.tombo}</td>
            <td>{i.titulo}</td>
            <td>{formatarData(i.dataPrevista)}</td>
            {onRemover && (
              <td><button className="link" onClick={() => onRemover(i.tombo)}>Remover</button></td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
