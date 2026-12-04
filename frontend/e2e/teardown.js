// Jest globalTeardown: encerra o backend iniciado no setup.
export default async function () {
  const backend = globalThis.__BACKEND_E2E__;
  if (!backend || backend.exitCode !== null) return;
  await new Promise((ok) => {
    backend.once('exit', ok);
    backend.kill();
  });
}
