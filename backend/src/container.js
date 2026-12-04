import { transacao } from './db/transacao.js';
import { criarRepos } from './repositories/index.js';
import { criarEmprestimoService } from './services/emprestimoService.js';
import { criarParametroService } from './services/parametroService.js';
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
  return { pool, repos, parametroService, situacaoUsuarioService, emprestimoService };
}
