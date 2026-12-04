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