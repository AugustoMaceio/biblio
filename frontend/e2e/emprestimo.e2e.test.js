// UC01 Realizar Empréstimo, ponta a ponta no navegador (Playwright + Jest).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { chromium } from 'playwright';
import { BASE_URL, OPCOES_NAVEGADOR } from './config.js';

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

async function entrar(login = 'balcao', senha = 'balcao') {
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

describe('Login', () => {
  test('senha errada mostra erro e mantém a tela de login', async () => {
    await entrar('balcao', 'errada');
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

  test('fluxo principal: aluno leva dois exemplares e recebe o comprovante', async () => {
    await identificar('A001');
    await pagina.getByText('Ana Aluna (A001)').waitFor();

    await adicionar('T-0001');
    await adicionar('T-0003');
    await pagina.getByRole('button', { name: 'Confirmar empréstimo' }).click();

    const titulo = pagina.getByRole('heading', { name: /Empréstimo nº \d+ registrado/ });
    await titulo.waitFor();
    const corpo = await pagina.locator('section').innerText();
    expect(corpo).toContain('ana.aluna@exemplo.ifal.edu.br');
    expect(corpo).toContain('T-0001');
    expect(corpo).toContain('T-0003');

    await pagina.getByRole('button', { name: 'Novo empréstimo' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').waitFor();
  });

  test('FE04: exemplar já emprestado não entra na lista', async () => {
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

  test('RN05: exemplar de consulta local é recusado', async () => {
    await identificar('T001');
    await pagina.getByLabel('Código de tombo').fill('T-0010');
    await pagina.getByRole('button', { name: 'Adicionar' }).click();
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('consulta local');
  });

  test('FE01: usuário sem vínculo ativo não é identificado', async () => {
    await identificar('X001');
    await pagina.locator('.erro').waitFor();
    expect(await textoDoErro()).toContain('sem vínculo ativo');
    expect(await pagina.getByLabel('Código de tombo').count()).toBe(0);
  });

  test('FA02: item removido da lista antes de confirmar', async () => {
    await identificar('T001');
    await adicionar('T-0007');
    await adicionar('T-0008');
    await pagina.getByRole('row', { name: /T-0007/ }).getByRole('button', { name: 'Remover' }).click();

    expect(await pagina.getByRole('cell', { name: 'T-0007', exact: true }).count()).toBe(0);
    expect(await pagina.getByRole('cell', { name: 'T-0008', exact: true }).count()).toBe(1);

    await pagina.getByRole('button', { name: 'Cancelar' }).click();
    await pagina.getByLabel('Matrícula ou SIAPE').waitFor();
  });

  test('RN01: ao atingir o limite da categoria o campo de tombo some', async () => {
    // A001 já tem 2 empréstimos ativos do fluxo principal; limite do aluno = 3.
    await identificar('A001');
    await pagina.getByText('2 ativos').waitFor();
    await adicionar('T-0009');
    await pagina.getByText('Limite da categoria atingido').waitFor();
    expect(await pagina.getByLabel('Código de tombo').count()).toBe(0);
  });
});
