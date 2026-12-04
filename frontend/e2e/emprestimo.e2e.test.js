// UC01 Realizar Empréstimo, ponta a ponta no navegador (Playwright + Jest).
// Modo local: todos os cenários, sobre o banco sibi_e2e recriado no setup.
// Modo remoto (Render + Supabase): só os cenários que não gravam no banco; os
// marcados com `soLocal` registram empréstimos e ficam de fora.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { chromium } from 'playwright';
import { BASE_URL, LOGIN, OPCOES_NAVEGADOR, REMOTO, SENHA } from './config.js';

const soLocal = REMOTO ? test.skip : test;

let navegador;
let contexto;
let pagina;

beforeAll(async () => {
  navegador = await chromium.launch(OPCOES_NAVEGADOR);
});

afterAll(async () => {
  await navegador?.close();
});

beforeEach(async () => {
  contexto = await navegador.newContext(); // cookies isolados por teste
  pagina = await contexto.newPage();
  await pagina.goto(BASE_URL);
});

afterEach(async () => {
  await contexto?.close();
});

async function entrar(login = LOGIN, senha = SENHA) {
  await pagina.getByLabel('Usuário').fill(login);
  await pagina.getByLabel('Senha').fill(senha);
  await pagina.getByRole('button', { name: 'Entrar' }).click();
}

async function identificar(matricula) {
  await pagina.getByLabel('Matrícula ou SIAPE').fill(matricula);
  await pagina.getByRole('button', { name: 'Identificar' }).click();
}

async function adicionar(tombo) {
  await pagina.getByLabel('Código de tombo').fill(tombo);
  await pagina.getByRole('button', { name: 'Adicionar' }).click();
  await pagina.getByRole('cell', { name: tombo, exact: true }).waitFor();
}

const textoDoErro = () => pagina.locator('.erro').first().innerText();

describe('Serviço único (tela + API, feature 003)', () => {
  test('GET /api/saude responde ok', async () => {
    const r = await pagina.request.get(`${BASE_URL}/api/saude`);
    expect(r.status()).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
  });

  test('link direto para uma rota do frontend abre a tela', async () => {
    await pagina.goto(`${BASE_URL}/emprestimos/novo`);
    await pagina.getByRole('heading', { name: 'Entrar' }).waitFor();
  });

  test('o cookie de sessão é Secure quando o site está em HTTPS', async () => {
    await entrar();
    await pagina.getByRole('heading', { name: 'Novo empréstimo' }).waitFor();
    const cookies = await contexto.cookies(BASE_URL);
    expect(cookies.length).toBeGreaterThan(0);
    for (const c of cookies) {
      expect(c.httpOnly).toBe(true);
      expect(c.secure).toBe(BASE_URL.startsWith('https://'));
    }
  });
});

describe('Login', () => {
  test('senha errada mostra erro e mantém a tela de login', async () => {
    await entrar(LOGIN, 'senha-errada-e2e');
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('Usuário ou senha inválidos');
    expect(await pagina.getByRole('heading', { name: 'Entrar' }).isVisible()).toBe(true);
  });

  test('login e logout do operador', async () => {
    await entrar();
    await pagina.getByRole('heading', { name: 'Novo empréstimo' }).waitFor();
    await pagina.getByRole('button', { name: 'Sair' }).click();
    await pagina.getByRole('heading', { name: 'Entrar' }).waitFor();
  });
});

describe('UC01 Realizar Empréstimo', () => {
  beforeEach(async () => {
    await entrar();
    await pagina.getByRole('heading', { name: 'Novo empréstimo' }).waitFor();
  });

  soLocal('fluxo principal: aluno leva dois exemplares e recebe o comprovante', async () => {
    await identificar('A001');
    await pagina.getByText('Ana Aluna (A001)').waitFor();

    await adicionar('T-0001');
    await adicionar('T-0003');
    await pagina.getByRole('button', { name: 'Confirmar empréstimo' }).click();

    await pagina.getByRole('heading', { name: /Empréstimo nº \d+ registrado/ }).waitFor();
    const corpo = await pagina.locator('section').innerText();
    expect(corpo).toContain('ana.aluna@exemplo.ifal.edu.br');
    expect(corpo).toContain('T-0001');
    expect(corpo).toContain('T-0003');

    await pagina.getByRole('button', { name: 'Novo empréstimo' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').waitFor();
  });

  soLocal('FE04: exemplar já emprestado não entra na lista', async () => {
    await identificar('P001');
    await adicionar('T-0005');
    await pagina.getByRole('button', { name: 'Confirmar empréstimo' }).click();
    await pagina.getByRole('heading', { name: /registrado/ }).waitFor();

    await pagina.getByRole('button', { name: 'Novo empréstimo' }).click();
    await identificar('T001');
    await pagina.getByLabel('Código de tombo').fill('T-0005');
    await pagina.getByRole('button', { name: 'Adicionar' }).click();
    await pagina.locator('.erro').waitFor();
    expect(await pagina.getByRole('cell', { name: 'T-0005' }).count()).toBe(0);
  });

  test('identificação mostra nome, categoria e limite do usuário (SIGAA de teste)', async () => {
    await identificar('P001');
    await pagina.getByText('Paula Professora (P001)').waitFor();
    expect(await pagina.locator('dl.usuario').innerText()).toMatch(/limite de 5/);
  });

  test('RN05: exemplar de consulta local é recusado', async () => {
    await identificar('P001');
    await pagina.getByLabel('Código de tombo').fill('T-0010');
    await pagina.getByRole('button', { name: 'Adicionar' }).click();
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('consulta local');
  });

  test('FE03: tombo inexistente é recusado', async () => {
    await identificar('P001');
    await pagina.getByLabel('Código de tombo').fill('E2E-NAO-EXISTE');
    await pagina.getByRole('button', { name: 'Adicionar' }).click();
    await pagina.locator('.erro').waitFor();
    expect(await pagina.getByRole('cell', { name: 'E2E-NAO-EXISTE' }).count()).toBe(0);
  });

  test('FE01: usuário sem vínculo ativo não é identificado', async () => {
    await identificar('X001');
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('sem vínculo ativo');
    expect(await pagina.getByLabel('Código de tombo').count()).toBe(0);
  });

  // Não grava: a lista só existe na tela até a confirmação, e o teste cancela.
  // No Render, depende de T-0007 e T-0008 estarem disponíveis no acervo.
  test('FA02: item removido da lista antes de confirmar', async () => {
    await identificar('P001');
    await adicionar('T-0007');
    await adicionar('T-0008');
    await pagina.getByRole('row', { name: /T-0007/ }).getByRole('button', { name: 'Remover' }).click();

    expect(await pagina.getByRole('cell', { name: 'T-0007', exact: true }).count()).toBe(0);
    expect(await pagina.getByRole('cell', { name: 'T-0008', exact: true }).count()).toBe(1);

    await pagina.getByRole('button', { name: 'Cancelar' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').waitFor();
  });

  soLocal('RN01: ao atingir o limite da categoria o campo de tombo some', async () => {
    // A001 já tem 2 empréstimos ativos do fluxo principal; limite do aluno = 3.
    // O describe do UC02, mais abaixo, devolve um deles (T-0001).
    await identificar('A001');
    await pagina.getByText('2 ativos').waitFor();
    await adicionar('T-0009');
    await pagina.getByText('Limite da categoria atingido').waitFor();
    expect(await pagina.getByLabel('Código de tombo').count()).toBe(0);
  });
});

// UC02 (feature 005). Só no modo local: grava no banco, e o Render só recebe o UC02
// quando o branch v1.1 for para a main.
describe('UC02 Realizar Devolução', () => {
  beforeEach(async () => {
    await entrar();
    await pagina.getByRole('heading', { name: 'Novo empréstimo' }).waitFor();
    await pagina.getByRole('button', { name: 'Devolução', exact: true }).click();
    await pagina.getByRole('heading', { name: 'Nova devolução' }).waitFor();
  });

  soLocal('FE02: exemplar que não está emprestado é recusado', async () => {
    await pagina.getByLabel('Código de tombo').fill('T-0010');
    await pagina.getByRole('button', { name: 'Adicionar' }).click();
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('não está emprestado');
  });

  soLocal('FA03: item removido da lista e devolução cancelada', async () => {
    await adicionar('T-0001');
    await pagina.getByRole('row', { name: /T-0001/ }).getByRole('button', { name: 'Remover' }).click();
    expect(await pagina.getByRole('cell', { name: 'T-0001', exact: true }).count()).toBe(0);
    await pagina.getByRole('button', { name: 'Cancelar' }).click();
    expect(await pagina.getByRole('button', { name: 'Confirmar devolução' }).isDisabled()).toBe(true);
  });

  soLocal('fluxo principal: devolve no prazo o exemplar da aluna e libera o limite', async () => {
    await adicionar('T-0001');
    expect(await pagina.getByRole('row', { name: /T-0001/ }).innerText()).toContain('Ana Aluna (A001)');
    expect(await pagina.getByRole('row', { name: /T-0001/ }).innerText()).toContain('no prazo');
    await pagina.getByRole('button', { name: 'Confirmar devolução' }).click();
    await pagina.getByRole('heading', { name: /Devolução registrada em/ }).waitFor();

    // A001 volta a ter espaço no limite (RN01): 1 ativo do fluxo principal.
    await pagina.getByRole('button', { name: 'Empréstimo', exact: true }).click();
    await identificar('A001');
    await pagina.getByText('1 ativos').waitFor();
  });
});
// UC03 (feature 006). Só no modo local, pelo mesmo motivo do UC02.
// Estado herdado dos describes acima: A001 está com T-0003 (UML), P001 com T-0005 (Padrões).
describe('UC03 Reservar Exemplar', () => {
  async function entrarComoUsuario(matricula) {
    await pagina.getByRole('button', { name: 'Aluno ou servidor' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').fill(matricula);
    await pagina.getByLabel('Senha do SIGAA').fill(matricula); // SIGAA de teste: senha = matrícula
    await pagina.getByRole('button', { name: 'Entrar' }).click();
    await pagina.getByRole('heading', { name: 'Acervo' }).waitFor();
  }

  async function reservar(titulo) {
    await pagina.getByLabel('Título ou autor').fill(titulo);
    await pagina.getByRole('button', { name: 'Buscar' }).click();
    await pagina.getByRole('row', { name: new RegExp(titulo) }).getByRole('button', { name: 'Reservar' }).click();
  }

  soLocal('senha do SIGAA errada é recusada', async () => {
    await pagina.getByRole('button', { name: 'Aluno ou servidor' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').fill('T001');
    await pagina.getByLabel('Senha do SIGAA').fill('errada');
    await pagina.getByRole('button', { name: 'Entrar' }).click();
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('senha do SIGAA inválidas');
  });

  soLocal('FA01: obra com exemplar na estante não precisa de reserva', async () => {
    await entrarComoUsuario('T001');
    await reservar('Padrões de Projeto'); // T-0006 está na estante
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('retire no balcão');
  });

  soLocal('fluxo principal e FA03: reservar, ver a posição, cancelar e reservar de novo', async () => {
    // O balcão empresta T-0004 a P001: os dois exemplares de UML ficam fora da estante.
    await entrar();
    await identificar('P001');
    await adicionar('T-0004');
    await pagina.getByRole('button', { name: 'Confirmar empréstimo' }).click();
    await pagina.getByRole('heading', { name: /registrado/ }).waitFor();
    await pagina.getByRole('button', { name: 'Sair' }).click();

    await entrarComoUsuario('T001');
    await reservar('UML');
    await pagina.getByText('Você será o 1º da fila').waitFor();
    await pagina.getByRole('button', { name: 'Confirmar reserva' }).click();
    await pagina.getByText(/registrada: você é o 1º da fila/).waitFor();

    await pagina.getByRole('button', { name: 'Minhas reservas', exact: true }).click();
    const linha = pagina.getByRole('row', { name: /UML/ });
    expect(await linha.innerText()).toContain('1º da fila');
    await linha.getByRole('button', { name: 'Cancelar reserva' }).click();
    await pagina.getByRole('cell', { name: 'Cancelada' }).waitFor();

    await pagina.getByRole('button', { name: 'Acervo', exact: true }).click();
    await reservar('UML');
    await pagina.getByRole('button', { name: 'Confirmar reserva' }).click();
    await pagina.getByText(/registrada/).waitFor();
  });

  soLocal('FE05: quem está com um exemplar da obra não reserva', async () => {
    await entrarComoUsuario('A001');
    await reservar('UML'); // A001 está com T-0003
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('já está com o exemplar T-0003');
  });

  soLocal('UC02 + UC01: a devolução separa o exemplar para a reserva e a dona retira no balcão', async () => {
    await entrar();
    await pagina.getByRole('heading', { name: 'Novo empréstimo' }).waitFor();
    await pagina.getByRole('button', { name: 'Devolução', exact: true }).click();
    await adicionar('T-0004');
    await pagina.getByRole('button', { name: 'Confirmar devolução' }).click();
    await pagina.getByText(/Separar o exemplar T-0004 para Tiago Técnico \(T001\)/).waitFor();

    await pagina.getByRole('button', { name: 'Empréstimo', exact: true }).click();
    await identificar('T001');
    await adicionar('T-0004');
    await pagina.getByRole('button', { name: 'Confirmar empréstimo' }).click();
    await pagina.getByRole('heading', { name: /registrado/ }).waitFor();
    await pagina.getByRole('button', { name: 'Sair' }).click();

    await entrarComoUsuario('T001');
    await pagina.getByRole('button', { name: 'Minhas reservas', exact: true }).click();
    await pagina.getByRole('cell', { name: 'Atendida' }).first().waitFor();
  });
});

// UC04 (feature 007). Só no modo local. Estado herdado: T001 está com T-0004 e A001 com T-0003,
// os dois exemplares de UML; não há reserva aguardando para UML.
describe('UC04 Renovar Empréstimo', () => {
  async function entrarComoUsuario(matricula) {
    await pagina.getByRole('button', { name: 'Aluno ou servidor' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').fill(matricula);
    await pagina.getByLabel('Senha do SIGAA').fill(matricula);
    await pagina.getByRole('button', { name: 'Entrar' }).click();
    await pagina.getByRole('heading', { name: 'Acervo' }).waitFor();
    await pagina.getByRole('button', { name: 'Meus empréstimos', exact: true }).click();
    await pagina.getByRole('heading', { name: 'Meus empréstimos' }).waitFor();
  }

  async function renovar(tombo) {
    await pagina.getByLabel(`Selecionar ${tombo}`).check();
    await pagina.getByRole('button', { name: 'Renovar selecionados' }).click();
  }

  soLocal('renova até o limite e depois recusa (RN06, FE04)', async () => {
    await entrarComoUsuario('T001');
    const linha = pagina.getByRole('row', { name: /T-0004/ });
    expect(await linha.innerText()).toContain('0 de 2');

    await renovar('T-0004');
    await pagina.getByText(/Renovado: T-0004 até/).waitFor();
    await linha.getByText('1 de 2').waitFor();

    await renovar('T-0004');
    await linha.getByText('2 de 2').waitFor();
    expect(await linha.innerText()).toContain('limite');

    await renovar('T-0004');
    await pagina.locator('.erro').waitFor();
    expect(await pagina.locator('.aviso').innerText()).toContain('Não renovado');
  });

  soLocal('FE05: reserva de outro usuário para a obra impede a renovação', async () => {
    // P001 reserva UML, que está toda emprestada.
    await pagina.getByRole('button', { name: 'Aluno ou servidor' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').fill('P001');
    await pagina.getByLabel('Senha do SIGAA').fill('P001');
    await pagina.getByRole('button', { name: 'Entrar' }).click();
    await pagina.getByLabel('Título ou autor').fill('UML');
    await pagina.getByRole('button', { name: 'Buscar' }).click();
    await pagina.getByRole('row', { name: /UML/ }).getByRole('button', { name: 'Reservar' }).click();
    await pagina.getByRole('button', { name: 'Confirmar reserva' }).click();
    await pagina.getByText(/registrada/).waitFor();
    await pagina.getByRole('button', { name: 'Sair' }).click();

    await entrarComoUsuario('A001');
    const linha = pagina.getByRole('row', { name: /T-0003/ });
    expect(await linha.innerText()).toContain('Há reserva de outro usuário');
    await renovar('T-0003');
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('Há reserva de outro usuário');
  });
});
