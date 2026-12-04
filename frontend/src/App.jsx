import { useEffect, useState } from 'react';
import { api } from './api.js';
import Acervo from './pages/Acervo.jsx';
import Devolucao from './pages/Devolucao.jsx';
import Emprestimo from './pages/Emprestimo.jsx';
import Login from './pages/Login.jsx';
import MeusEmprestimos from './pages/MeusEmprestimos.jsx';
import MinhasReservas from './pages/MinhasReservas.jsx';

// As abas dependem do papel da sessão: o balcão (bibliotecário) ou o usuário (P-05).
const AREAS = {
  BIBLIOTECARIO: {
    titulo: 'Balcão de empréstimo',
    telas: { emprestimo: ['Empréstimo', Emprestimo], devolucao: ['Devolução', Devolucao] },
  },
  USUARIO: {
    titulo: 'Minha biblioteca',
    telas: {
      acervo: ['Acervo', Acervo],
      reservas: ['Minhas reservas', MinhasReservas],
      emprestimos: ['Meus empréstimos', MeusEmprestimos],
    },
  },
};

export default function App() {
  const [conta, setConta] = useState(undefined); // undefined = carregando
  const [tela, setTela] = useState(null);
  const area = conta && (AREAS[conta.papel] ?? AREAS.BIBLIOTECARIO);
  const chaveTela = area && (tela in area.telas ? tela : Object.keys(area.telas)[0]);
  const Tela = area?.telas[chaveTela][1];

  useEffect(() => {
    api('/me').then(setConta).catch(() => setConta(null));
  }, []);

  async function sair() {
    await api('/logout', { metodo: 'POST' });
    setConta(null);
  }

  if (conta === undefined) return <p className="centro">Carregando…</p>;

  return (
    <>
      <header className="topo">
        <strong>SIBI-IFAL</strong> <span>{area?.titulo ?? 'Biblioteca'}</span>
        {conta && (
          <span className="sessao">
            {conta.nome ?? conta.login} <button className="link" onClick={sair}>Sair</button>
          </span>
        )}
      </header>
      <main>
        {conta ? (
          <>
            <nav className="abas" aria-label="Telas">
              {Object.entries(area.telas).map(([chave, [rotulo]]) => (
                <button
                  key={chave}
                  className={chave === chaveTela ? 'aba ativa' : 'aba'}
                  aria-current={chave === chaveTela ? 'page' : undefined}
                  onClick={() => setTela(chave)}
                >
                  {rotulo}
                </button>
              ))}
            </nav>
            <Tela key={chaveTela} />
          </>
        ) : (
          <Login onEntrar={(c) => { setTela(null); setConta(c); }} />
        )}
      </main>
    </>
  );
}
