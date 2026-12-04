import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diasAtraso, valorMulta } from '../src/model/multa.js';

test('RN04 / P-06: atraso em dias corridos, zero no prazo', () => {
  assert.equal(diasAtraso('2026-12-03', '2026-12-03'), 0);
  assert.equal(diasAtraso('2026-12-10', '2026-12-03'), 0); // devolvido antes
  assert.equal(diasAtraso('2026-11-30', '2026-12-03'), 3);
  assert.equal(diasAtraso('2026-12-31', '2027-01-02'), 2); // virada de ano
  assert.equal(diasAtraso('2027-02-27', '2027-03-01'), 2); // fevereiro
});

test('RN04: valor = dias × valor do dia, com 2 casas', () => {
  assert.equal(valorMulta(3, 1), 3);
  assert.equal(valorMulta(0, 1), 0);
  assert.equal(valorMulta(3, 0.1), 0.3);
  assert.equal(valorMulta(7, 1.5), 10.5);
});
