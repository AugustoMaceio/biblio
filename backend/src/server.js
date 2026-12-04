import { criarApp } from './app.js';
import { criarContainer } from './container.js';
import { abrirBanco } from './db/conexao.js';
import { migrar } from './db/migrar.js';
import { criarNotificacaoGateway } from './integration/notificacaoGateway.js';
import { criarVinculoGateway } from './integration/vinculoGateway.js';
import { iniciarExpiracaoDeReservas } from './jobs/expirarReservas.js';

const pool = abrirBanco();
await migrar(pool);

const container = criarContainer({
  pool,
  vinculoGateway: criarVinculoGateway(),
  notificacaoGateway: criarNotificacaoGateway(),
});

const porta = Number(process.env.PORT || 3000);
const servidor = criarApp(container).listen(porta, () => {
  console.log(`SIBI-IFAL API em http://localhost:${porta} (SIGAA ${process.env.SIGAA_FAKE === '1' ? 'falso' : 'real'}, e-mail ${process.env.EMAIL_FAKE === '1' ? 'no console' : 'SMTP'})`);
});

// P-07: expiração das reservas não retiradas (RESERVA_EXPIRACAO_MIN=0 desliga).
const pararExpiracao = iniciarExpiracaoDeReservas(container.reservaService, {
  intervaloMin: Number(process.env.RESERVA_EXPIRACAO_MIN ?? 15),
});

// Encerramento limpo (docker compose stop envia SIGTERM).
for (const sinal of ['SIGTERM', 'SIGINT']) {
  process.on(sinal, () => {
    pararExpiracao();
    servidor.close(() => pool.end().then(() => process.exit(0)));
  });
}
