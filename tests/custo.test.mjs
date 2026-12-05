import test from 'node:test';
import assert from 'node:assert/strict';
import { custoGPU, custoASIC, custoQuantico, premio, saldoDeEquilibrio, bitsDeSeguranca, numCurto, usd, tempo, razao } from '../lib/custo.mjs';

const perto = (a, b, tol = 0.05) => assert.ok(Math.abs(a - b) / b <= tol, `${a} não está a ${tol * 100}% de ${b}`);

test('bits de segurança: 256 → 128 (rho) e ~85 (n/3); P-384 continua em 128 sob n/3', () => {
  assert.equal(bitsDeSeguranca(256, 2), 128);
  perto(bitsDeSeguranca(256, 3), 85.33, 0.001);
  assert.equal(bitsDeSeguranca(384, 3), 128);
});

test('GPU: reproduz o tweet do Guillemet (2^85, 5 bi ops/s → ~2.000 bi GPU-horas, ~US$ 860 bi)', () => {
  const r = custoGPU({ bits: 85, opsPorSeg: 5e9, usdPorHora: 0.40, nGPUs: 1e6 });
  perto(r.gpuHoras, 2.15e12, 0.01);
  perto(r.custo, 860e9, 0.01);
  perto(r.anos, 2.15e12 / 1e6 / 8766, 0.001);        // ~245 anos com 1 milhão de GPUs
});

test('ASIC: 2^85 hashes ≈ meio dia da rede e ≈ US$ 15 mi de eletricidade', () => {
  const r = custoASIC({ bits: 85, fator: 1, hashrateEHs: 895, jPorTH: 20, usdPorKWh: 0.07, fracRede: 1, usdPorTH: 10 });
  perto(r.dias, 0.5, 0.01);
  perto(r.eletricidade, 15e6, 0.02);
  perto(r.potenciaGW, 17.9, 0.01);
  perto(r.hardware, 8.95e9, 0.001);
});

test('ASIC: operação de curva 100–1000× mais cara que um hash → US$ 1,5–15 bi por chave', () => {
  const base = { bits: 85, hashrateEHs: 895, jPorTH: 20, usdPorKWh: 0.07, fracRede: 1, usdPorTH: 10 };
  perto(custoASIC({ ...base, fator: 100 }).eletricidade, 1.5e9, 0.02);
  perto(custoASIC({ ...base, fator: 1000 }).eletricidade, 15e9, 0.02);
  perto(custoASIC({ ...base, fator: 100 }).dias, 50, 0.01);
});

test('ASIC: frota menor alonga o prazo e barateia o hardware, sem mudar a eletricidade', () => {
  const base = { bits: 85, fator: 100, hashrateEHs: 895, jPorTH: 20, usdPorKWh: 0.07, usdPorTH: 10 };
  const a = custoASIC({ ...base, fracRede: 1 }), b = custoASIC({ ...base, fracRede: 0.1 });
  perto(b.dias, a.dias * 10, 0.001);
  perto(b.hardware, a.hardware / 10, 0.001);
  assert.equal(a.eletricidade, b.eletricidade);
});

test('prêmio e saldo de equilíbrio: carteira da Binance (248.598 BTC ≈ US$ 11 bi) e a razão de ~80×', () => {
  const p = premio({ btc: 248598, precoUSD: 44250, queda: 0 });
  perto(p, 11e9, 0.01);
  perto(860e9 / p, 78, 0.02);
  perto(saldoDeEquilibrio({ custo: 1.5e9, precoUSD: 44250, queda: 0 }), 33898, 0.001);
  perto(saldoDeEquilibrio({ custo: 1.5e9, precoUSD: 44250, queda: 0.5 }), 67797, 0.001);
});

test('quântico: custo é a máquina; por chave sai amortizado', () => {
  const r = custoQuantico({ qubitsFisicos: 1e6, usdPorQubit: 1000, horasPorChave: 10, vidaUtilAnos: 5, disponibilidade: 0.5, potenciaMW: 10, usdPorKWh: 0.07 });
  assert.equal(r.maquina, 1e9);
  perto(r.chavesPorAno, 438.3, 0.001);
  perto(r.energiaPorChave, 7000, 0.001);
  perto(r.amortizadoPorChave, 1e9 / (5 * 438.3) + 7000, 0.001);
});

test('formatação', () => {
  assert.equal(numCurto(860e9), '860 bi');
  assert.equal(numCurto(1.5e9), '1,5 bi');
  assert.equal(numCurto(15e9), '15 bi');
  assert.equal(numCurto(15.04e6), '15 mi');
  assert.equal(numCurto(999.99e9), '1 tri');
  assert.equal(numCurto(7.6e24), '7,6 × 10^24');
  assert.equal(numCurto(9.97e24), '1 × 10^25');
  assert.equal(usd(11e9), 'US$ 11 bi');
  assert.equal(tempo(0.5 / 365.25), '12 horas');
  assert.equal(tempo(50 / 365.25), '50 dias');
  assert.equal(tempo(245), '245 anos');
  assert.match(tempo(1e20), /vezes a idade do universo/);
  assert.equal(razao(78.2), '78 vezes');
  assert.equal(razao(1.4), '1,4 vez');
  assert.equal(razao(0.14), '14%');
});
