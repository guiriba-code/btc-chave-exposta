import test from 'node:test';
import assert from 'node:assert/strict';
import { classificarEndereco, fatosDeEsplora, mesmaChaveEmP2pk, montarRelatorio } from '../lib/analise.mjs';

// 12cbQL…: endereço Legacy da chave que recebeu a recompensa do bloco 9 em P2PK (e enviou BTC ao Hal Finney).
// Valores observados em 09/12/2026: Esplora vê só o P2PKH; blockchain.com soma os 18 BTC em P2PK.
const ENDERECO = '12cbQLTFMXRnSzktFkuoG3eHoMeFtpTu3S';
const esplora = (rec, gasto = 0, nRec = 1, nGasto = 0) => ({
  chain_stats: { funded_txo_count: nRec, funded_txo_sum: rec, spent_txo_count: nGasto, spent_txo_sum: gasto },
  mempool_stats: { funded_txo_count: 0, funded_txo_sum: 0, spent_txo_count: 0, spent_txo_sum: 0 },
});

test('detecta a mesma chave em P2PK pela diferença com a blockchain.com', () => {
  const fatos = fatosDeEsplora('p2pkh', esplora(44412447, 0, 138));
  const r = mesmaChaveEmP2pk({ total_received: 44412447 + 30000000000, final_balance: 1844412447 }, fatos);
  assert.equal(r.detectada, true);
  assert.equal(r.saldo, 1800000000);
  assert.ok(r.recebido > 0);
});

test('sem diferença, não há P2PK', () => {
  const fatos = fatosDeEsplora('p2pkh', esplora(1000, 0));
  assert.deepEqual(mesmaChaveEmP2pk({ total_received: 1000, final_balance: 1000 }, fatos), { detectada: false, recebido: 0, saldo: 0 });
  // blockchain.com atrasada (menos recebido) também não conta
  assert.equal(mesmaChaveEmP2pk({ total_received: 900, final_balance: 900 }, fatos).detectada, false);
});

test('resposta fora do formato lança erro', () => {
  const fatos = fatosDeEsplora('p2pkh', esplora(1000));
  assert.throws(() => mesmaChaveEmP2pk({}, fatos));
  assert.throws(() => mesmaChaveEmP2pk({ total_received: -1, final_balance: 0 }, fatos));
  assert.throws(() => mesmaChaveEmP2pk(null, fatos));
});

test('Legacy que nunca gastou, mas com a chave em P2PK, sai como exposto com saldo', () => {
  const classif = classificarEndereco(ENDERECO);
  const fatos = fatosDeEsplora('p2pkh', esplora(44412447, 0, 138));
  const rel = montarRelatorio(classif, fatos, null, 'mempool.space', { detectada: true, recebido: 30000000000, saldo: 1800000000 });
  assert.equal(rel.veredito.nivel, 'exposta_com_saldo');
  assert.match(rel.veredito.frase, /P2PK/);
  assert.match(rel.veredito.frase, /18 BTC em P2PK/);
  const b = rel.criterios.find((c) => c.id === 'b');
  assert.equal(b.status, 'atencao');
  assert.match(b.porque, /outro caminho/);
  assert.ok(rel.fatos.some((f) => f.rotulo === 'Mesma chave em P2PK' && /^Sim/.test(f.valor)));
  assert.ok(rel.fatos.some((f) => f.rotulo === 'Fonte dos dados' && /blockchain\.com/.test(f.valor)));
  assert.match(rel.resumoParams, /t=p2pkh&e=1/);
});

test('chave em P2PK sem saldo em lugar nenhum: exposta, sem saldo', () => {
  const classif = classificarEndereco(ENDERECO);
  const fatos = fatosDeEsplora('p2pkh', esplora(1000, 1000, 1, 1));
  const rel = montarRelatorio(classif, fatos, null, 'mempool.space', { detectada: true, recebido: 5000000000, saldo: 0 });
  assert.equal(rel.veredito.nivel, 'exposta_sem_saldo');
  assert.match(rel.veredito.frase, /saldo é zero/);
});

test('sem P2PK, o Legacy que nunca gastou continua protegido', () => {
  const classif = classificarEndereco(ENDERECO);
  const fatos = fatosDeEsplora('p2pkh', esplora(1000));
  const rel = montarRelatorio(classif, fatos, null, 'mempool.space', { detectada: false, recebido: 0, saldo: 0 });
  assert.equal(rel.veredito.nivel, 'protegido');
  assert.ok(rel.fatos.some((f) => f.rotulo === 'Mesma chave em P2PK' && f.valor === 'Não'));
});

test('se a conferência falhar, avisa na nota e não muda o veredito', () => {
  const classif = classificarEndereco(ENDERECO);
  const fatos = fatosDeEsplora('p2pkh', esplora(1000));
  const rel = montarRelatorio(classif, fatos, null, 'mempool.space', { erro: true });
  assert.equal(rel.veredito.nivel, 'protegido');
  assert.ok(rel.notas.some((t) => /cole a chave pública/.test(t)));
  assert.ok(rel.fatos.some((f) => f.rotulo === 'Mesma chave em P2PK' && f.valor === 'não conferido'));
  assert.ok(rel.fatos.some((f) => f.rotulo === 'Fonte dos dados' && f.valor === 'mempool.space'));
});

test('resposta simples fala de P2PK e soma os dois saldos', async () => {
  const { respostaSimples } = await import('../lib/analise.mjs');
  const classif = classificarEndereco(ENDERECO);
  const fatos = fatosDeEsplora('p2pkh', esplora(44412447, 0, 138));
  const rel = montarRelatorio(classif, fatos, null, 'mempool.space', { detectada: true, recebido: 30000000000, saldo: 1800000000 });
  const r = respostaSimples(rel);
  assert.equal(r.resposta, 'Não');
  assert.match(r.porque, /P2PK/);
  assert.match(r.porque, /18,44412447 BTC/);
  assert.match(r.acao, /P2PK/);
  const falhou = montarRelatorio(classif, fatos, null, 'mempool.space', { erro: true });
  assert.match(falhou.notaP2pk, /cole a chave pública/);
});
