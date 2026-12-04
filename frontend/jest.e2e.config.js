// Testes e2e: Jest como runner, Playwright controlando o Chromium (com janela visível).
export default {
  rootDir: '.',
  roots: ['<rootDir>/e2e'],
  testMatch: ['**/*.e2e.test.js'],
  testEnvironment: 'node',
  transform: {},
  globalSetup: '<rootDir>/e2e/setup.js',
  globalTeardown: '<rootDir>/e2e/teardown.js',
  maxWorkers: 1, // um navegador por vez; os testes compartilham o banco sibi_e2e
  testTimeout: 60_000,
  verbose: true,
};
