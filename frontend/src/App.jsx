import { useEffect, useState } from 'react';
import { api } from './api.js';
import Emprestimo from './pages/Emprestimo.jsx';
import Login from './pages/Login.jsx';

export default function App() {
  const [operador, setOperador] = useState(undefined); // undefined = carregando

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
      <main>{operador ? <Emprestimo /> : <Login onEntrar={setOperador} />}</main>
    </>
  );
}
