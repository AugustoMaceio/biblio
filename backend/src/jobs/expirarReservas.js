// P-07: expira as reservas "Disponível" não retiradas no prazo (RN07) e passa o exemplar adiante.
// Roda uma vez na partida (o Render grátis dorme sem acesso) e depois a cada `intervaloMin` minutos.
// Devolve a função que para a rotina.
export function iniciarExpiracaoDeReservas(reservaService, { intervaloMin = 15, log = console } = {}) {
  if (!(intervaloMin > 0)) return () => {};

  let rodando = false;
  async function rodar() {
    if (rodando) return; // uma rodada lenta não se sobrepõe à próxima
    rodando = true;
    try {
      const { expiradas, separados } = await reservaService.expirarVencidas();
      if (expiradas) log.log(`[reservas] ${expiradas} reserva(s) expirada(s); ${separados} exemplar(es) separado(s) para a fila.`);
    } catch (erro) {
      log.error('[reservas] Falha na rotina de expiração:', erro.message);
    } finally {
      rodando = false;
    }
  }

  rodar();
  const timer = setInterval(rodar, intervaloMin * 60_000);
  timer.unref(); // não segura o processo no encerramento
  return () => clearInterval(timer);
}
