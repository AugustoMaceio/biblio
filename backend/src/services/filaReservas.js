// RN07 e P-10: um exemplar que fica livre (devolução, cancelamento ou expiração de reserva)
// vai para a reserva "Aguardando" mais antiga da obra, ou volta à estante.
// Roda dentro da transação de quem chamou, depois de travar a obra (D-02, feature 006).
// Devolve o aviso a enviar depois do commit, ou undefined.
export async function repassarExemplar(r, { exemplarId, tombo, obraId, titulo }, disponivelAte) {
  const reserva = await r.reservas.proximaAguardando(obraId);
  if (!reserva) {
    await r.exemplares.marcarDisponivel(exemplarId);
    return undefined;
  }
  await r.reservas.disponibilizar(reserva.id, exemplarId, disponivelAte);
  await r.exemplares.marcarReservado(exemplarId);
  return {
    tombo,
    titulo,
    disponivelAte,
    usuario: { matricula: reserva.matricula, nome: reserva.nome, email: reserva.email },
  };
}

// P-02: avisos depois do commit; uma falha só vai para o log.
export async function avisarSeparados(notificacaoGateway, separados, origem) {
  for (const s of separados) {
    try {
      await notificacaoGateway.avisarReservaDisponivel(s);
    } catch (erro) {
      console.error(`[${origem}] Falha ao enviar aviso de reserva para ${s.usuario.email}:`, erro.message);
    }
  }
}

export function prazoDaReserva(agora, horas) {
  return new Date(agora.getTime() + horas * 3_600_000).toISOString();
}
