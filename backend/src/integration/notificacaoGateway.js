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

export function criarNotificacaoGateway(env = process.env) {
  const assunto = (e) => `SIBI-IFAL: comprovante de empréstimo nº ${e.id}`;

  if (env.EMAIL_FAKE === '1') {
    return {
      async enviarComprovante(e) {
        console.log(`[email-fake] Para: ${e.usuario.email}\nAssunto: ${assunto(e)}\n${textoComprovante(e)}\n`);
      },
    };
  }

  const porta = Number(env.SMTP_PORT || 587);
  const transporte = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: porta,
    secure: porta === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return {
    async enviarComprovante(e) {
      await transporte.sendMail({ from: env.EMAIL_FROM, to: e.usuario.email, subject: assunto(e), text: textoComprovante(e) });
    },
  };
}
