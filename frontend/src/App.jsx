import { useEffect, useState } from 'react';
import { api } from './api.js';
import Devolucao from './pages/Devolucao.jsx';
import Emprestimo from './pages/Emprestimo.jsx';
import Login from './pages/Login.jsx';

const TELAS = { emprestimo: ['Empréstimo', Emprestimo], devolucao: ['Devolução', Devolucao] };

export default function App() {
  const [operador, setOperador] = useState(undefined); // undefined = carregando
  const [tela, setTela] = useState('emprestimo');
  const Tela = TELAS[tela][1];

  useEffect(() => {
    api('/me').then(setOperador).catch(() => setOperador(null));
  }, []);

  async function sair() {
    await api('/logout', { metodo: 'POST' });
    setOperador(null);
  }

  if (operador === undefined) return <p className="centro">Carregando…</p>;

  return (
    <>
      <header className="topo">
        <strong>SIBI-IFAL</strong> <span>Balcão de empréstimo</span>
        {operador && (
          <span className="sessao">
            {operador.login} <button className="link" onClick={sair}>Sair</button>
          </span>
        )}
      </header>
      <main>
        {operador ? (
          <>
            <nav className="abas" aria-label="Balcão">
              {Object.entries(TELAS).map(([chave, [rotulo]]) => (
                <button
                  key={chave}
                  className={chave === tela ? 'aba ativa' : 'aba'}
                  aria-current={chave === tela ? 'page' : undefined}
                  onClick={() => setTela(chave)}
                >
                  {rotulo}
                </button>
              ))}
            </nav>
            <Tela key={tela} />
          </>
        ) : (
          <Login onEntrar={(o) => { setTela('emprestimo'); setOperador(o); }} />
        )}
      </main>
    </>
  );
}
