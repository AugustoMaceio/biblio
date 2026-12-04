import path from 'node:path';
import express from 'express';
import session from 'express-session';
import { rotasAuth } from './routes/auth.js';
import { rotasDevolucoes } from './routes/devolucoes.js';
import { rotasEmprestimos } from './routes/emprestimos.js';
import { rotasRenovacoes } from './routes/renovacoes.js';
import { rotasObras, rotasReservas } from './routes/reservas.js';

export function criarApp(container, {
  segredoSessao = process.env.SESSION_SECRET || 'dev-somente',
  // Deploy num único serviço (Render): o Express também entrega o build do React.
  pastaFrontend = process.env.FRONTEND_DIST,
  // Atrás de HTTPS (Render): cookie só trafega cifrado. No Docker local (http) fica desligado.
  cookieSeguro = process.env.COOKIE_SECURE === '1',
} = {}) {
  const app = express();
  if (cookieSeguro) app.set('trust proxy', 1); // o Render termina o HTTPS no proxy dele
  app.use(express.json());
  app.use(session({
    secret: segredoSessao,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: cookieSeguro },
  }));

  app.get('/api/saude', (req, res) => res.json({ ok: true }));
  app.use('/api', rotasAuth(container));
  app.use('/api/emprestimos', rotasEmprestimos(container));
  app.use('/api/devolucoes', rotasDevolucoes(container));
  app.use('/api/obras', rotasObras(container));
  app.use('/api/reservas', rotasReservas(container));
  app.use('/api', rotasRenovacoes(container));

  if (pastaFrontend) {
    const pasta = path.resolve(pastaFrontend);
    app.use(express.static(pasta));
    // Qualquer rota que não seja /api devolve o index.html do React.
    app.get(/^(?!\/api\/).*/, (req, res) => res.sendFile(path.join(pasta, 'index.html')));
  }

  // Erros de negócio e FE05 viram { codigo, mensagem, ... }; o resto vira 500.
  // eslint-disable-next-line no-unused-vars
  app.use((erro, req, res, next) => {
    if (erro.codigo && erro.http) {
      return res.status(erro.http).json({ codigo: erro.codigo, mensagem: erro.message, ...erro.extra });
    }
    console.error(erro);
    res.status(500).json({ codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado no servidor.' });
  });

  return app;
}
