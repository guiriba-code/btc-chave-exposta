import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TIPOS, NIVEIS, fatosDeEsplora, normalizar, avaliar, nivelDoVeredito, montarRelatorio, relatorioTexto,
  analisarScriptAsm, detectarScript, rotuloScript, formatarBTC, faixaSaldo, parametrosResumo,
  classificarEndereco, SIGNIFICADO, AUTOEXAME,
} from '../lib/analise.mjs';

const PK = '02' + 'ab'.repeat(32);
const PK2 = '03' + 'cd'.repeat(32);
const PK3 = '02' + 'ef'.repeat(32);
const PK65 = '04' + '11'.repeat(64);

function esplora({ recebidos = 0, somaRecebida = 0, gastos = 0, somaGasta = 0, mGastos = 0, mSomaGasta = 0, mRecebidos = 0, mSomaRecebida = 0 }) {
  return {
    address: 'x',
    chain_stats: { funded_txo_count: recebidos, funded_txo_sum: somaRecebida, spent_txo_count: gastos, spent_txo_sum: somaGasta, tx_count: recebidos + gastos },
    mempool_stats: { funded_txo_count: mRecebidos, funded_txo_sum: mSomaRecebida, spent_txo_count: mGastos, spent_txo_sum: mSomaGasta, tx_count: mGastos + mRecebidos },
  };
}

const EXEMPLOS = {
  p2pkh: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
  p2sh: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
  p2wpkh: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
  p2wsh: 'bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3',
  p2tr: 'bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr',
  p2pk: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
};

test('fatos derivados do formato Esplora', () => {
  const f = fatosDeEsplora('p2wpkh', esplora({ recebidos: 3, somaRecebida: 900, gastos: 1, somaGasta: 300, mRecebidos: 1, mSomaRecebida: 50, mGastos: 1, mSomaGasta: 100 }));
  assert.equal(f.saldo, 550);
  assert.equal(f.recebimentos, 4);
  assert.equal(f.gastos, 2);
  assert.equal(f.gastoPendente, true);
  assert.equal(f.entradaPendente, true);
  assert.equal(f.chaveExposta, true);
  assert.equal(f.recebeuMaisDeUmaVez, true);
  assert.equal(f.saldoAtrasDeChaveExposta, true);
});

test('receber nunca expõe a chave de endereço com hash; só o gasto expõe', () => {
  for (const tipo of ['p2pkh', 'p2sh', 'p2wpkh', 'p2wsh']) {
    const soRecebeu = fatosDeEsplora(tipo, esplora({ recebidos: 50, somaRecebida: 5e9 }));
    assert.equal(soRecebeu.chaveExposta, false, tipo);
    assert.equal(soRecebeu.saldoAtrasDeChaveExposta, false, tipo);
    const gastouNaMempool = fatosDeEsplora(tipo, esplora({ recebidos: 1, somaRecebida: 1000, mGastos: 1, mSomaGasta: 1000 }));
    assert.equal(gastouNaMempool.chaveExposta, true, tipo);
    assert.equal(gastouNaMempool.gastoPendente, true, tipo);
  }
});

test('Taproot e P2PK: chave exposta por desenho, mesmo sem uso', () => {
  for (const tipo of ['p2tr', 'p2pk']) {
    const f = fatosDeEsplora(tipo, esplora({}));
    assert.equal(f.expostaPorDesenho, true);
    assert.equal(f.chaveExposta, true);
    assert.equal(f.saldoAtrasDeChaveExposta, false);
  }
});

test('resposta malformada da API é rejeitada', () => {
  assert.throws(() => fatosDeEsplora('p2pkh', {}));
  assert.throws(() => fatosDeEsplora('p2pkh', null));
  assert.throws(() => fatosDeEsplora('p2pkh', { chain_stats: {}, mempool_stats: {} }));
  const ruim = esplora({ recebidos: 1 });
  ruim.chain_stats.funded_txo_sum = '100';
  assert.throws(() => fatosDeEsplora('p2pkh', ruim));
  const negativo = esplora({});
  negativo.mempool_stats.spent_txo_count = -1;
  assert.throws(() => fatosDeEsplora('p2pkh', negativo));
  assert.throws(() => fatosDeEsplora('p2xx', esplora({})));
});

// --- matriz completa: tipo × gastou × saldo × pendente ---------------------
function nivelEsperado(tipo, gastou, temSaldo, pendente) {
  const porDesenho = tipo === 'p2tr' || tipo === 'p2pk';
  const exposta = porDesenho || gastou || pendente;
  if (!exposta) return 'protegido';
  if (temSaldo) return 'exposta_com_saldo';
  return porDesenho ? 'desenho_sem_saldo' : 'exposta_sem_saldo';
}

test('matriz tipo × gasto × saldo × mempool pendente gera o nível esperado', () => {
  let combinacoes = 0;
  for (const tipo of Object.keys(TIPOS)) {
    for (const gastou of [false, true]) {
      for (const temSaldo of [false, true]) {
        for (const pendente of [false, true]) {
          const json = esplora({
            recebidos: gastou || temSaldo || pendente ? 2 : 0,
            somaRecebida: 3000,
            gastos: gastou ? 1 : 0,
            somaGasta: gastou ? 1000 : 0,
            mGastos: pendente ? 1 : 0,
            mSomaGasta: pendente ? 1000 : 0,
          });
          // sem saldo: zera o recebido que sobrou
          if (!temSaldo) json.chain_stats.funded_txo_sum = json.chain_stats.spent_txo_sum + json.mempool_stats.spent_txo_sum;
          if (!gastou && !pendente && !temSaldo) json.chain_stats.funded_txo_count = 0;
          const fatos = fatosDeEsplora(tipo, json);
          assert.equal(fatos.saldo > 0, temSaldo);
          const rel = montarRelatorio(classificarEndereco(EXEMPLOS[tipo]), fatos, null, 'mempool.space');
          const esperado = nivelEsperado(tipo, gastou, temSaldo, pendente);
          const rotulo = tipo + ' gastou=' + gastou + ' saldo=' + temSaldo + ' pendente=' + pendente;
          assert.equal(rel.veredito.nivel, esperado, rotulo);
          assert.equal(rel.veredito.status, NIVEIS[esperado].status, rotulo);
          assert.equal(rel.veredito.rotulo, NIVEIS[esperado].rotulo, rotulo);
          assert.ok(rel.veredito.frase.length > 20, rotulo);
          // critério e (janela de mempool) acompanha o pendente
          const e = rel.criterios.find((c) => c.id === 'e');
          assert.equal(e.status, pendente ? 'atencao' : 'ok', rotulo);
          if (pendente) assert.match(rel.veredito.frase, /ainda não confirmou/, rotulo);
          // critério c é "risco" exatamente quando há saldo atrás de chave exposta
          const c = rel.criterios.find((x) => x.id === 'c');
          assert.equal(c.status, esperado === 'exposta_com_saldo' ? 'risco' : 'ok', rotulo);
          // "mover o saldo" só é prioridade quando exposta com saldo
          const mover = rel.recomendacoes.find((r) => r.id === 'mover');
          assert.equal(Boolean(mover && mover.prioridade), esperado === 'exposta_com_saldo', rotulo);
          // a ressalva do gasto futuro aparece só no nível protegido
          assert.equal(Boolean(rel.veredito.ressalva), esperado === 'protegido', rotulo);
          assert.deepEqual(rel.criterios.map((x) => x.id), ['a', 'b', 'c', 'd', 'e', 'f']);
          combinacoes++;
        }
      }
    }
  }
  assert.equal(combinacoes, 6 * 2 * 2 * 2);
});

test('os quatro níveis têm rótulo de texto e status próprios', () => {
  assert.deepEqual(
    ['protegido', 'exposta_sem_saldo', 'exposta_com_saldo', 'desenho_sem_saldo'].map((n) => [NIVEIS[n].rotulo, NIVEIS[n].status]),
    [['Protegido por hash', 'ok'], ['Exposta, sem saldo', 'atencao'], ['Exposta com saldo', 'risco'], ['Exposta por desenho, sem saldo', 'atencao']],
  );
});

test('modo offline: veredito condicional, só pelo tipo', () => {
  for (const tipo of Object.keys(TIPOS)) {
    const rel = montarRelatorio(classificarEndereco(EXEMPLOS[tipo]), null, null, null);
    assert.equal(rel.offline, true);
    assert.equal(rel.resumoParams, null);
    assert.match(rel.notas[0], /Modo offline/);
    if (TIPOS[tipo].comHash) {
      assert.equal(rel.veredito.nivel, 'offline_hash');
      assert.match(rel.veredito.frase, /Se você nunca enviou a partir dele, a chave está protegida por hash/);
      assert.equal(rel.veredito.status, 'neutro');
    } else {
      assert.equal(rel.veredito.nivel, 'offline_desenho');
      assert.match(rel.veredito.frase, /Se houver saldo/);
    }
    assert.equal(rel.fatos.find((f) => f.rotulo === 'Saldo').valor, 'não consultado');
    for (const id of ['c', 'd', 'e']) assert.equal(rel.criterios.find((c) => c.id === id).status, 'neutro');
  }
});

test('script: multisig 2-de-3 e SegWit aninhado de chave única', () => {
  const multi = 'OP_PUSHNUM_2 OP_PUSHBYTES_33 ' + PK + ' OP_PUSHBYTES_33 ' + PK2 + ' OP_PUSHBYTES_33 ' + PK3 + ' OP_PUSHNUM_3 OP_CHECKMULTISIG';
  assert.deepEqual(analisarScriptAsm(multi), { m: 'multi', k: 2, n: 3 });
  assert.equal(rotuloScript(analisarScriptAsm(multi)), 'multisig 2-de-3');

  const aninhado = 'OP_0 OP_PUSHBYTES_20 ' + 'ab'.repeat(20);
  assert.deepEqual(analisarScriptAsm(aninhado), { m: 'single', aninhado: true });
  assert.equal(rotuloScript(analisarScriptAsm(aninhado)), 'chave única (SegWit aninhado)');

  const umDeDois = 'OP_PUSHNUM_1 OP_PUSHBYTES_65 ' + PK65 + ' OP_PUSHBYTES_33 ' + PK + ' OP_PUSHNUM_2 OP_CHECKMULTISIG';
  assert.deepEqual(analisarScriptAsm(umDeDois), { m: 'multi', k: 1, n: 2 });

  assert.deepEqual(analisarScriptAsm('OP_PUSHBYTES_33 ' + PK + ' OP_CHECKSIG'), { m: 'single', aninhado: false });
  assert.deepEqual(analisarScriptAsm('OP_0 OP_PUSHBYTES_32 ' + 'ab'.repeat(32)), { m: 'wsh' });
});

test('script: formatos estranhos viram "não identificado", sem exceção', () => {
  const casos = [
    '', '   ', null, undefined, 42, 'OP_DUP OP_HASH160',
    'OP_PUSHNUM_3 OP_PUSHBYTES_33 ' + PK + ' OP_PUSHBYTES_33 ' + PK2 + ' OP_PUSHNUM_2 OP_CHECKMULTISIG', // k > n
    'OP_PUSHNUM_2 OP_PUSHBYTES_33 ' + PK + ' OP_PUSHNUM_3 OP_CHECKMULTISIG', // faltam chaves
    'OP_PUSHNUM_2 OP_PUSHBYTES_33 zz OP_PUSHBYTES_33 ' + PK2 + ' OP_PUSHNUM_2 OP_CHECKMULTISIG',
    'OP_PUSHNUM_17 OP_PUSHBYTES_33 ' + PK + ' OP_PUSHNUM_17 OP_CHECKMULTISIG',
    'OP_IF OP_PUSHNUM_2 OP_PUSHBYTES_33 ' + PK + ' OP_PUSHBYTES_33 ' + PK2 + ' OP_PUSHNUM_2 OP_CHECKMULTISIG OP_ENDIF',
  ];
  for (const asm of casos) assert.deepEqual(analisarScriptAsm(asm), { m: 'unk' }, String(asm));
  assert.equal(rotuloScript({ m: 'unk' }), 'script não identificado');
});

test('detectarScript lê o input certo na lista de transações (formato Esplora)', () => {
  const p2sh = EXEMPLOS.p2sh;
  const p2wsh = EXEMPLOS.p2wsh;
  const multi = 'OP_PUSHNUM_2 OP_PUSHBYTES_33 ' + PK + ' OP_PUSHBYTES_33 ' + PK2 + ' OP_PUSHBYTES_33 ' + PK3 + ' OP_PUSHNUM_3 OP_CHECKMULTISIG';
  const txs = [
    { txid: 'a', vin: [{ prevout: { scriptpubkey_address: 'outro' }, inner_redeemscript_asm: 'OP_0 OP_PUSHBYTES_20 ' + 'cd'.repeat(20) }] },
    { txid: 'b', vin: [{ prevout: { scriptpubkey_address: p2sh }, inner_redeemscript_asm: multi }] },
  ];
  assert.deepEqual(detectarScript('p2sh', p2sh, txs), { m: 'multi', k: 2, n: 3 });

  const aninhado = [{ vin: [{ prevout: { scriptpubkey_address: p2sh }, inner_redeemscript_asm: 'OP_0 OP_PUSHBYTES_20 ' + 'ab'.repeat(20) }] }];
  assert.deepEqual(detectarScript('p2sh', p2sh, aninhado), { m: 'single', aninhado: true });

  // P2SH-P2WSH: o multisig está no witness script
  const p2shWsh = [{ vin: [{ prevout: { scriptpubkey_address: p2sh }, inner_redeemscript_asm: 'OP_0 OP_PUSHBYTES_32 ' + 'ab'.repeat(32), inner_witnessscript_asm: multi }] }];
  assert.deepEqual(detectarScript('p2sh', p2sh, p2shWsh), { m: 'multi', k: 2, n: 3 });

  const wsh = [{ vin: [{ prevout: { scriptpubkey_address: p2wsh }, inner_witnessscript_asm: multi }] }];
  assert.deepEqual(detectarScript('p2wsh', p2wsh, wsh), { m: 'multi', k: 2, n: 3 });

  // melhor esforço: nada disso pode quebrar o relatório
  // lista sem nenhum gasto do endereço: o script foi revelado num gasto mais antigo, fora da página
  assert.deepEqual(detectarScript('p2sh', p2sh, []), { m: 'unk', longe: true });
  assert.equal(rotuloScript({ m: 'unk', longe: true }), 'revelado num gasto antigo, não lido');
  assert.deepEqual(detectarScript('p2sh', p2sh, null), { m: 'unk' });
  assert.deepEqual(detectarScript('p2sh', p2sh, [null, {}, { vin: 'x' }, { vin: [null, {}] }]), { m: 'unk', longe: true });
  assert.deepEqual(detectarScript('p2wsh', p2wsh, [{ vin: [{ prevout: { scriptpubkey_address: p2wsh } }] }]), { m: 'unk' });
  assert.deepEqual(detectarScript('p2wpkh', EXEMPLOS.p2wpkh, wsh), { m: 'none' });
});

test('critério de multisig: k chaves multiplicam o custo por k; Taproot não ganha nada', () => {
  const gasto = fatosDeEsplora('p2wsh', esplora({ recebidos: 2, somaRecebida: 5000, gastos: 1, somaGasta: 1000 }));
  const rel = montarRelatorio(classificarEndereco(EXEMPLOS.p2wsh), gasto, { m: 'multi', k: 2, n: 3 }, 'mempool.space');
  const f = rel.criterios.find((c) => c.id === 'f');
  assert.equal(f.status, 'ok');
  assert.match(f.porque, /multisig 2-de-3/);
  assert.match(f.porque, /multiplica o custo do ataque por 2/);
  assert.match(f.porque, /não torna imune/);
  assert.equal(rel.fatos.find((x) => x.rotulo === 'Script revelado').valor, 'multisig 2-de-3');
  assert.equal(rel.veredito.nivel, 'exposta_com_saldo'); // multisig ajuda, mas não muda o nível

  const um = montarRelatorio(classificarEndereco(EXEMPLOS.p2sh), fatosDeEsplora('p2sh', esplora({ recebidos: 1, somaRecebida: 10, gastos: 1, somaGasta: 10 })), { m: 'multi', k: 1, n: 2 }, 'x');
  assert.equal(um.criterios.find((c) => c.id === 'f').status, 'atencao');

  const semLeitura = montarRelatorio(classificarEndereco(EXEMPLOS.p2sh), fatosDeEsplora('p2sh', esplora({ recebidos: 1, somaRecebida: 10, gastos: 1, somaGasta: 10 })), null, 'x');
  assert.equal(semLeitura.fatos.find((x) => x.rotulo === 'Script revelado').valor, 'script não identificado');

  const naoGasto = montarRelatorio(classificarEndereco(EXEMPLOS.p2wsh), fatosDeEsplora('p2wsh', esplora({ recebidos: 1, somaRecebida: 10 })), null, 'x');
  assert.equal(naoGasto.fatos.find((x) => x.rotulo === 'Script revelado'), undefined);
  assert.match(naoGasto.criterios.find((c) => c.id === 'f').porque, /primeiro gasto/);

  const tr = montarRelatorio(classificarEndereco(EXEMPLOS.p2tr), fatosDeEsplora('p2tr', esplora({ recebidos: 1, somaRecebida: 10 })), null, 'x');
  assert.match(tr.criterios.find((c) => c.id === 'f').porque, /MuSig/);
  assert.equal(tr.criterios.find((c) => c.id === 'f').status, 'neutro');
});

test('tamanho do hash por tipo', () => {
  const esperado = { p2pkh: '160 bits', p2sh: '160 bits', p2wpkh: '160 bits', p2wsh: '256 bits', p2tr: 'nenhum (a chave está no endereço)', p2pk: 'nenhum (a chave está no endereço)' };
  for (const tipo of Object.keys(TIPOS)) {
    const rel = montarRelatorio(classificarEndereco(EXEMPLOS[tipo]), fatosDeEsplora(tipo, esplora({})), null, 'mempool.space');
    assert.equal(rel.fatos.find((f) => f.rotulo === 'Tamanho do hash').valor, esperado[tipo]);
    assert.equal(rel.fatos[0].valor, TIPOS[tipo].nome);
  }
});

test('recomendações: prioridade primeiro, sem repetição, conjunto base sempre presente', () => {
  const casos = [
    ['p2wpkh', esplora({ recebidos: 1, somaRecebida: 1000 })],
    ['p2wpkh', esplora({ recebidos: 3, somaRecebida: 3000, gastos: 1, somaGasta: 1000 })],
    ['p2pkh', esplora({ recebidos: 1, somaRecebida: 1000, gastos: 1, somaGasta: 1000 })],
    ['p2tr', esplora({ recebidos: 1, somaRecebida: 1000 })],
    ['p2tr', esplora({})],
    ['p2pk', esplora({ recebidos: 1, somaRecebida: 5e9 })],
  ];
  for (const [tipo, json] of casos) {
    const rel = montarRelatorio(classificarEndereco(EXEMPLOS[tipo]), fatosDeEsplora(tipo, json), null, 'x');
    const ids = rel.recomendacoes.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, 'sem repetição');
    const primeiraGeral = rel.recomendacoes.findIndex((r) => !r.prioridade);
    assert.ok(rel.recomendacoes.slice(primeiraGeral).every((r) => !r.prioridade), 'prioridade vem antes');
    assert.ok(rel.recomendacoes.some((r) => r.prioridade), 'sempre há ao menos um item de prioridade');
    for (const id of ['multisig', 'xpub', 'migracao']) assert.ok(ids.includes(id), id);
    assert.ok(ids.includes('nao_reutilizar') || ids.includes('aposentar'));
  }
  const tr = montarRelatorio(classificarEndereco(EXEMPLOS.p2tr), fatosDeEsplora('p2tr', esplora({ recebidos: 1, somaRecebida: 1000 })), null, 'x');
  assert.equal(tr.recomendacoes.find((r) => r.id === 'taproot').prioridade, true);
  assert.match(tr.recomendacoes.find((r) => r.id === 'mover').texto, /bc1q/);
  assert.match(tr.recomendacoes.find((r) => r.id === 'migracao').texto, /golpe/);
});

test('formatação de BTC e faixas de saldo', () => {
  assert.equal(formatarBTC(0), '0 BTC');
  assert.equal(formatarBTC(1), '0,00000001 BTC');
  assert.equal(formatarBTC(150000000), '1,5 BTC');
  assert.equal(formatarBTC(123456789012), '1.234,56789012 BTC');
  assert.equal(formatarBTC(2100000000000000), '21.000.000 BTC');
  assert.equal(faixaSaldo(0), 0);
  assert.equal(faixaSaldo(1), 1);
  assert.equal(faixaSaldo(9999999), 1);
  assert.equal(faixaSaldo(10000000), 2);
  assert.equal(faixaSaldo(1000000000), 2);
  assert.equal(faixaSaldo(1000000001), 3);
});

test('parâmetros do resumo: nunca levam endereço nem valor exato', () => {
  const fatos = fatosDeEsplora('p2wsh', esplora({ recebidos: 4, somaRecebida: 123456789, gastos: 1, somaGasta: 1000 }));
  const rel = montarRelatorio(classificarEndereco(EXEMPLOS.p2wsh), fatos, { m: 'multi', k: 2, n: 3 }, 'mempool.space');
  assert.equal(rel.resumoParams, 'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=multi&k=2&n=3');
  assert.ok(!rel.resumoParams.includes(EXEMPLOS.p2wsh));
  assert.ok(!rel.resumoParams.includes('123456'));
  const simples = montarRelatorio(classificarEndereco(EXEMPLOS.p2wpkh), fatosDeEsplora('p2wpkh', esplora({ recebidos: 1, somaRecebida: 5 })), null, 'x');
  assert.equal(simples.resumoParams, 'v=1&t=p2wpkh&e=0&s=1&r=0&p=0&m=none');
  assert.equal(parametrosResumo(normalizar('p2tr', null, null)), null);
});

test('enquadramento: bloco fixo presente e nenhuma frase de certeza, previsão ou enchimento', () => {
  assert.match(SIGNIFICADO.join(' '), /só vira problema se alguém conseguir quebrar curvas elípticas de 256 bits/);
  assert.match(SIGNIFICADO.join(' '), /Ninguém mostrou isso publicamente/);
  assert.match(SIGNIFICADO.join(' '), /mede exposição/);
  assert.ok(AUTOEXAME.length >= 4);

  const proibido = [
    /ser(á|ão) roubad/i, /vai ser roubad/i, /vão roubar/i, /foi quebrad/i, /já quebr/i, /com certeza/i, /garantid/i,
    /vale ressaltar/i, /em resumo/i, /é importante (notar|destacar|lembrar)/i, /além disso/i, /em suma/i,
    /à prova de quântic[oa]s?(?!")/i, /(?<!não torna |sem tornar )imune\b/i,
    /\b20[2-9]\d\b/, /%/, /\p{Extended_Pictographic}/u,
  ];
  const textos = [];
  for (const tipo of Object.keys(TIPOS)) {
    const variantes = [
      null,
      esplora({}),
      esplora({ recebidos: 1, somaRecebida: 1000 }),
      esplora({ recebidos: 3, somaRecebida: 3000, gastos: 1, somaGasta: 1000 }),
      esplora({ recebidos: 1, somaRecebida: 1000, gastos: 1, somaGasta: 1000 }),
      esplora({ recebidos: 2, somaRecebida: 2000, mGastos: 1, mSomaGasta: 1000 }),
    ];
    for (const json of variantes) {
      for (const script of [null, { m: 'multi', k: 2, n: 3 }, { m: 'multi', k: 1, n: 2 }, { m: 'single', aninhado: true }, { m: 'unk' }, { m: 'unk', longe: true }]) {
        const rel = montarRelatorio(classificarEndereco(EXEMPLOS[tipo]), json ? fatosDeEsplora(tipo, json) : null, script, 'mempool.space');
        const txt = relatorioTexto(rel, ['xpub'], '');
        textos.push(txt);
        assert.match(txt, /O que isso significa/);
        assert.match(txt, /Ninguém mostrou isso publicamente/);
      }
    }
  }
  for (const txt of textos) {
    for (const re of proibido) assert.ok(!re.test(txt), 'trecho proibido ' + re + ' em:\n' + (txt.match(re) || [''])[0]);
  }
});

test('texto copiável traz veredito, fatos, critérios, autoexame marcado e passos numerados', () => {
  const fatos = fatosDeEsplora('p2wpkh', esplora({ recebidos: 3, somaRecebida: 250000000, gastos: 1, somaGasta: 100000000 }));
  const rel = montarRelatorio(classificarEndereco(EXEMPLOS.p2wpkh), fatos, null, 'mempool.space');
  const txt = relatorioTexto(rel, ['assinatura'], 'Resumo de teste.');
  assert.match(txt, /bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq/);
  assert.match(txt, /Veredito: Exposta com saldo \[Risco\]/);
  assert.match(txt, /- Saldo: 1,5 BTC/);
  assert.match(txt, /- \[x\] Assinei uma mensagem/);
  assert.match(txt, /- \[ \] Compartilhei a chave pública estendida/);
  assert.match(txt, /Prioridade para este endereço:\n1\. Mova o saldo/);
  assert.match(txt, /Higiene geral:/);
  assert.match(txt, /Resumo de teste\./);
  assert.ok(!/undefined|\[object/.test(txt));
});

test('motor aceita entrada vinda só de parâmetros (sem números exatos)', () => {
  const av = avaliar({ tipo: 'p2wpkh', offline: false, porDesenho: false, exposta: true, gastou: true, saldoPositivo: true, faixa: 2, recebeuMaisDeUmaVez: true, pendente: false, script: { m: 'none' } });
  assert.equal(av.veredito.nivel, 'exposta_com_saldo');
  const tudo = JSON.stringify(av);
  assert.ok(!/undefined|NaN/.test(tudo));
  assert.equal(nivelDoVeredito({ tipo: 'p2tr', offline: false, porDesenho: true, exposta: true, saldoPositivo: false }), 'desenho_sem_saldo');
});

test('respostaSimples: cada nível tem resposta curta, porquê e ação', async () => {
  const { respostaSimples, montarRelatorio, classificarEndereco } = await import('../lib/analise.mjs');
  const c = classificarEndereco('bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq');
  const fat = (gastos, saldo) => ({ saldo, recebimentos: 2, gastos, gastoPendente: false });
  const casos = [
    [fat(0, 1e8), 'Sim', 'ok'],
    [fat(1, 15e7), 'Não', 'risco'],
    [fat(1, 0), 'Vazio, mas exposto', 'atencao'],
    [null, 'Depende', 'neutro'],
  ];
  for (const [f, resp, st] of casos) {
    const r = respostaSimples(montarRelatorio(c, f, null, f ? 'mempool.space' : null));
    assert.equal(r.resposta, resp); assert.equal(r.status, st);
    assert.ok(r.porque.length > 20 && r.porque.length < 200, r.porque);
    assert.ok(r.acao.length > 10);
  }
  const risco = respostaSimples(montarRelatorio(c, fat(1, 15e7), null, 'x'));
  assert.match(risco.porque, /1,5 BTC/);
  const tr = classificarEndereco('bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr');
  assert.equal(respostaSimples(montarRelatorio(tr, fat(0, 0), null, 'x')).resposta, 'Vazio, mas exposto');
  assert.match(respostaSimples(montarRelatorio(tr, fat(0, 5e7), null, 'x')).porque, /primeiro depósito/);
});
