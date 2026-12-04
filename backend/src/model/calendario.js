// Datas como texto 'YYYY-MM-DD' (data local do servidor).

export function isoData(data) {
  const a = data.getFullYear();
  const m = String(data.getMonth() + 1).padStart(2, '0');
  const d = String(data.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

// RN02 + premissa P-03: dias corridos; sábado ou domingo passam para a segunda-feira.
export function dataPrevista(dataEmprestimo, dias) {
  const [a, m, d] = dataEmprestimo.split('-').map(Number);
  const data = new Date(Date.UTC(a, m - 1, d + dias));
  const diaSemana = data.getUTCDay();
  if (diaSemana === 6) data.setUTCDate(data.getUTCDate() + 2);
  if (diaSemana === 0) data.setUTCDate(data.getUTCDate() + 1);
  return data.toISOString().slice(0, 10);
}
