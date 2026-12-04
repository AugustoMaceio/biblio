import nodemailer from 'nodemailer';

// EmailGateway «boundary» (ESP#4.1.1). Ver interfaces/email-comprovante.md.

function formatarData(iso) {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export function textoComprovante(e) {
  const linhas = e.itens.map((i) => `  - ${i.tombo}  ${i.titulo}  (devolver até ${formatarData(i.dataPrevista)})`);
  return [
    `Olá, ${e.usuario.nome}.`,
    '',
    `Empréstimo nº ${e.id} registrado em ${formatarData(e.dataEmprestimo)}:`,
    ...linhas,
    '',
    'Atrasos na devolução geram multa por dia, conforme o regulamento da biblioteca.',
    'SIBI-IFAL',
  ].join('\n');
}

const reais = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;

// UC02: um comprovante por usuário, com as multas geradas (RN04).
export function textoComprovanteDevolucao(c) {
  const linhas = c.itens.map((i) => `  - ${i.tombo}  ${i.titulo}${
    i.diasAtraso > 0 ? `  (${i.diasAtraso} dia(s) de atraso, multa de ${reais(i.valorMulta)})` : ''}`);
  const total = c.itens.reduce((s, i) => s + i.valorMulta, 0);
  return [
    `Olá, ${c.usuario.nome}.`,
    '',
    `Devolução registrada em ${formatarData(c.dataDevolucao)}:`,
    ...linhas,
    '',
    ...(total > 0 ? [`Multa pendente: ${reais(total)}. Enquanto houver multa, novos empréstimos ficam bloqueados.`, ''] : []),
    'SIBI-IFAL',
  ].join('\n');
}

// UC02, FA02: o exemplar chegou para a reserva (RN07).
export function textoAvisoReserva(s) {
  const ate = new Date(s.disponivelAte).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  return [
    `Olá, ${s.usuario.nome}.`,
    '',
    `O exemplar ${s.tombo} de "${s.titulo}", que você reservou, está separado no balcão.`,
    `Retire até ${ate}. Depois disso, a reserva expira.`,
    '',
    'SIBI-IFAL',
  ].join('\n');
}

// UC03: confirmação da reserva com a posição na fila (P-10).
export function textoConfirmacaoReserva(r) {
  return [
    `Olá, ${r.usuario.nome}.`,
    '',
    `Sua reserva de "${r.titulo}" foi registrada. Você é o ${r.posicao}º da fila.`,
    'Quando um exemplar for devolvido para você, avisaremos por e-mail e ele ficará separado no balcão por 48 horas.',
    '',
    'SIBI-IFAL',
  ].join('\n');
}

// UC04: novas datas dos itens renovados.
export function textoComprovanteRenovacao(c) {
  return [
    `Olá, ${c.usuario.nome}.`,
    '',
    'Renovação registrada. Novas datas de devolução:',
    ...c.itens.map((i) => `  - ${i.tombo}  ${i.titulo}  (devolver até ${formatarData(i.dataPrevista)}; renovação ${i.renovacoes})`),
    '',
    'SIBI-IFAL',
  ].join('\n');
}

export function criarNotificacaoGateway(env = process.env) {
  const assunto = (e) => `SIBI-IFAL: comprovante de empréstimo nº ${e.id}`;
  const mensagens = {
    comprovante: (e) => ({ to: e.usuario.email, subject: assunto(e), text: textoComprovante(e) }),
    devolucao: (c) => ({ to: c.usuario.email, subject: 'SIBI-IFAL: comprovante de devolução', text: textoComprovanteDevolucao(c) }),
    reserva: (s) => ({ to: s.usuario.email, subject: `SIBI-IFAL: sua reserva de "${s.titulo}" está disponível`, text: textoAvisoReserva(s) }),
    renovacao: (c) => ({ to: c.usuario.email, subject: 'SIBI-IFAL: comprovante de renovação', text: textoComprovanteRenovacao(c) }),
    confirmacao: (r) => ({ to: r.usuario.email, subject: `SIBI-IFAL: reserva de "${r.titulo}" registrada`, text: textoConfirmacaoReserva(r) }),
  };

  if (env.EMAIL_FAKE === '1') {
    const imprimir = (m) => console.log(`[email-fake] Para: ${m.to}\nAssunto: ${m.subject}\n${m.text}\n`);
    return {
      async enviarComprovante(e) { imprimir(mensagens.comprovante(e)); },
      async enviarComprovanteDevolucao(c) { imprimir(mensagens.devolucao(c)); },
      async avisarReservaDisponivel(s) { imprimir(mensagens.reserva(s)); },
      async enviarConfirmacaoReserva(r) { imprimir(mensagens.confirmacao(r)); },
      async enviarComprovanteRenovacao(c) { imprimir(mensagens.renovacao(c)); },
    };
  }

  const porta = Number(env.SMTP_PORT || 587);
  const transporte = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: porta,
    secure: porta === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  const enviar = (m) => transporte.sendMail({ from: env.EMAIL_FROM, ...m });
  return {
    async enviarComprovante(e) { await enviar(mensagens.comprovante(e)); },
    async enviarComprovanteDevolucao(c) { await enviar(mensagens.devolucao(c)); },
    async avisarReservaDisponivel(s) { await enviar(mensagens.reserva(s)); },
    async enviarConfirmacaoReserva(r) { await enviar(mensagens.confirmacao(r)); },
    async enviarComprovanteRenovacao(c) { await enviar(mensagens.renovacao(c)); },
  };
}
