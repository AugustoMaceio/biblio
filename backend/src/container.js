import { transacao } from './db/transacao.js';
import { criarRepos } from './repositories/index.js';
import { criarDevolucaoService } from './services/devolucaoService.js';
import { criarEmprestimoService } from './services/emprestimoService.js';
import { criarParametroService } from './services/parametroService.js';
import { criarRenovacaoService } from './services/renovacaoService.js';
import { criarReservaService } from './services/reservaService.js';
import { criarSituacaoUsuarioService } from './services/situacaoUsuarioService.js';

// Liga as camadas. Os testes passam um pool de teste, gateways falsos e um relógio fixo.
export function criarContainer({ pool, vinculoGateway, notificacaoGateway, hoje = () => new Date() }) {
  const repos = criarRepos(pool);
  // Executa fn(reposDaTransacao) entre BEGIN e COMMIT, num cliente exclusivo do pool.
  const emTransacao = (fn) => transacao(pool, (cliente) => fn(criarRepos(cliente)));

  const parametroService = criarParametroService({ repos });
  const situacaoUsuarioService = criarSituacaoUsuarioService({ repos, vinculoGateway, hoje });
  const emprestimoService = criarEmprestimoService({
    repos, emTransacao, parametroService, situacaoUsuarioService, notificacaoGateway, hoje,
  });
  const devolucaoService = criarDevolucaoService({
    repos, emTransacao, parametroService, notificacaoGateway, hoje,
  });
  const reservaService = criarReservaService({
    repos, emTransacao, parametroService, situacaoUsuarioService, notificacaoGateway, hoje,
  });
  const renovacaoService = criarRenovacaoService({
    repos, emTransacao, parametroService, situacaoUsuarioService, notificacaoGateway, hoje,
  });
  return {
    pool, repos, vinculoGateway, hoje, parametroService, situacaoUsuarioService,
    emprestimoService, devolucaoService, reservaService, renovacaoService,
  };
}
