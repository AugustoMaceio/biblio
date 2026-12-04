// Limites e prazos vêm da tabela `parametro` (padrões de RN01 e RN02).
export function criarParametroService({ repos }) {
  async function numero(chave) {
    const valor = Number(await repos.parametros.valor(chave));
    if (!Number.isFinite(valor)) throw new Error(`Parâmetro ausente ou inválido: ${chave}`);
    return valor;
  }
  return {
    limite: (categoria) => numero(`limite.${categoria}`), // RN01
    prazo: (categoria) => numero(`prazo.${categoria}`),   // RN02
    valorMultaDia: () => numero('multa.valorDia'),        // RN04
    horasReserva: () => numero('reserva.horasDisponivel'), // RN07
    maximoRenovacoes: () => numero('renovacao.maximo'),    // RN06
  };
}
