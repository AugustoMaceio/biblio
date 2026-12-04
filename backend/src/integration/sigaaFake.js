import { SigaaIndisponivelError } from '../model/erros.js';

// SIGAA falso para desenvolvimento (SIGAA_FAKE=1). Ver interfaces/sigaa-vinculo.md.
const VINCULOS = {
  A001: { nome: 'Ana Aluna', email: 'ana.aluna@exemplo.ifal.edu.br', categoria: 'ALUNO', ativo: true },
  T001: { nome: 'Tiago Técnico', email: 'tiago.tecnico@exemplo.ifal.edu.br', categoria: 'TECNICO', ativo: true },
  P001: { nome: 'Paula Professora', email: 'paula.prof@exemplo.ifal.edu.br', categoria: 'PROFESSOR', ativo: true },
  X001: { nome: 'Xavier Egresso', email: 'xavier@exemplo.ifal.edu.br', categoria: 'ALUNO', ativo: false },
};

export async function consultarVinculoFake(matricula) {
  if (matricula === 'ERRO') throw new SigaaIndisponivelError();
  const v = VINCULOS[matricula];
  return v ? { matricula, ...v } : { matricula, ativo: false };
}

// P-05 no SIGAA falso: a senha de teste é a própria matrícula (A001 / A001).
// Devolve o vínculo, ou undefined se a matrícula ou a senha não conferem.
export async function autenticarFake(matricula, senha) {
  if (matricula === 'ERRO') throw new SigaaIndisponivelError();
  if (!VINCULOS[matricula] || senha !== matricula) return undefined;
  return { matricula, ...VINCULOS[matricula] };
}
