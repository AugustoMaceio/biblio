import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dataPrevista, isoData } from '../src/model/calendario.js';

test('isoData usa a data local', () => {
  assert.equal(isoData(new Date(2026, 11, 3, 23, 30)), '2026-12-03');
});

test('prazo que cai em dia útil não muda (quinta + 7 = quinta)', () => {
  assert.equal(dataPrevista('2026-12-03', 7), '2026-12-10');
});

test('prazo que cai no sábado passa para a segunda-feira', () => {
  assert.equal(dataPrevista('2026-12-04', 1), '2026-12-07');
});

test('prazo que cai no domingo passa para a segunda-feira', () => {
  assert.equal(dataPrevista('2026-12-03', 10), '2026-12-14');
});

test('prazo atravessa a virada de mês e de ano', () => {
  assert.equal(dataPrevista('2026-12-28', 7), '2027-01-04');
});
