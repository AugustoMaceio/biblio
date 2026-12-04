import { useState } from 'react';
import { api } from '../api.js';

// P-01: o bibliotecário entra com login e senha do SIBI.
// P-05: o usuário (aluno, técnico, professor) entra com matrícula e senha do SIGAA.
const MODOS = {
  balcao: { rotulo: 'Bibliotecário', campo: 'Usuário', senha: 'Senha', rota: '/login', corpo: (l, s) => ({ login: l, senha: s }) },
  usuario: { rotulo: 'Aluno ou servidor', campo: 'Matrícula ou SIAPE', senha: 'Senha do SIGAA', rota: '/usuario/login', corpo: (l, s) => ({ matricula: l, senha: s }) },
};

export default function Login({ onEntrar }) {
  const [modo, setModo] = useState('balcao');
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const m = MODOS[modo];

  function trocar(novo) {
    setModo(novo); setLogin(''); setSenha(''); setErro('');
  }

  async function entrar(evento) {
    evento.preventDefault();
    setErro('');
    try {
      onEntrar(await api(m.rota, { metodo: 'POST', corpo: m.corpo(login, senha) }));
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <form className="cartao estreito" onSubmit={entrar}>
      <h1>Entrar</h1>
      <div className="alternar" role="group" aria-label="Tipo de acesso">
        {Object.entries(MODOS).map(([chave, { rotulo }]) => (
          <button
            key={chave}
            type="button"
            className={chave === modo ? 'aba ativa' : 'aba'}
            aria-pressed={chave === modo}
            onClick={() => trocar(chave)}
          >
            {rotulo}
          </button>
        ))}
      </div>
      <label>
        {m.campo}
        <input value={login} onChange={(e) => setLogin(e.target.value)} autoFocus required />
      </label>
      <label>
        {m.senha}
        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
      </label>
      {erro && <p className="erro">{erro}</p>}
      <button type="submit">Entrar</button>
    </form>
  );
}
