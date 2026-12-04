import { useState } from 'react';
import { api } from '../api.js';

export default function Login({ onEntrar }) {
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');

  async function entrar(evento) {
    evento.preventDefault();
    setErro('');
    try {
      onEntrar(await api('/login', { metodo: 'POST', corpo: { login, senha } }));
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <form className="cartao estreito" onSubmit={entrar}>
      <h1>Entrar</h1>
      <label>
        Usuário
        <input value={login} onChange={(e) => setLogin(e.target.value)} autoFocus required />
      </label>
      <label>
        Senha
        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
      </label>
      {erro && <p className="erro">{erro}</p>}
      <button type="submit">Entrar</button>
    </form>
  );
}
