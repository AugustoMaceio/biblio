// RN04 + premissa P-06: atraso em dias corridos, sem carência; valor por dia de atraso por exemplar.
// Datas como texto 'YYYY-MM-DD', como em calendario.js.

function emDias(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, d) / 86_400_000;
}

// Dias entre a data prevista e a devolução; 0 quando devolvido no prazo.
export function diasAtraso(dataPrevista, dataDevolucao) {
  return Math.max(0, emDias(dataDevolucao) - emDias(dataPrevista));
}

// Valor em reais com 2 casas (dias × valor do dia).
export function valorMulta(dias, valorDia) {
  return Math.round(dias * valorDia * 100) / 100;
}
