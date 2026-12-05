import test from 'node:test';
import assert from 'node:assert/strict';
import {
  criarHandler, validarConsulta, montarMensagem, limparResumo, SYSTEM_PROMPT, DEFAULT_MODEL, VENICE_URL, CACHE_CONTROL_OK,
} from '../lib/resumo.mjs';
import { TIPOS, parametrosResumo, normalizar, fatosDeEsplora } from '../lib/analise.mjs';
import rota from '../api/resumo.js';

const BASE = 'https://exemplo.test/api/resumo?';
const Q_OK = 'v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=none';
const RESUMO = 'A chave pública deste endereço já apareceu na blockchain e ainda há saldo guardado nele. Isso só seria um problema se alguém conseguisse quebrar curvas elípticas de 256 bits, o que ninguém mostrou publicamente. O passo indicado é mover o saldo para um endereço novo, protegido por hash.';

function respostaVenice(texto, status = 200) {
  return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: texto } }] }), {
    status, headers: { 'content-type': 'application/json' },
  });
}

// troca o fetch global durante o teste e devolve a lista de chamadas feitas
function comFetch(t, impl) {
  const chamadas = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    chamadas.push({ url: String(url), init });
    return impl(url, init, chamadas.length);
  };
  t.after(() => { globalThis.fetch = original; });
  return chamadas;
}

const get = (h, q, init) => h(new Request(BASE + q, init));

test('api/resumo.js exporta o handler no formato Web da Vercel', () => {
  assert.equal(typeof rota.fetch, 'function');
  assert.equal(DEFAULT_MODEL, 'claude-haiku-5-5');
  assert.equal(VENICE_URL, 'https://api.venice.ai/api/v1/chat/completions');
});

test('sem chave configurada: 204 e nenhuma chamada externa', async (t) => {
  const chamadas = comFetch(t, () => respostaVenice(RESUMO));
  const h = criarHandler({ env: {} });
  const r = await get(h, Q_OK);
  assert.equal(r.status, 204);
  assert.equal(await r.text(), '');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(chamadas.length, 0);
});

test('chave aceita em VENICE_API_KEY, VENICE ou Venice', async (t) => {
  for (const env of [{ VENICE_API_KEY: 'k1' }, { VENICE: 'k2' }, { Venice: ' k3 ' }]) {
    const chamadas = [];
    const h = criarHandler({ env, fetch: async (url, init) => { chamadas.push(init); return respostaVenice(RESUMO); } });
    const r = await get(h, Q_OK);
    assert.equal(r.status, 200);
    assert.equal(chamadas[0].headers.authorization, 'Bearer ' + Object.values(env)[0].trim());
  }
});

test('configurado: chama a Venice com o corpo combinado e devolve { resumo } com cache público', async (t) => {
  const chamadas = comFetch(t, () => respostaVenice('  ' + RESUMO + '\n'));
  const h = criarHandler({ env: { Venice: 'segredo-de-teste' } });
  const r = await get(h, Q_OK);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'public, s-maxage=2592000, stale-while-revalidate=86400');
  assert.equal(r.headers.get('cache-control'), CACHE_CONTROL_OK);
  assert.match(r.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await r.json(), { resumo: RESUMO });

  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0].url, 'https://api.venice.ai/api/v1/chat/completions');
  const init = chamadas[0].init;
  assert.equal(init.method, 'POST');
  assert.equal(init.headers.authorization, 'Bearer segredo-de-teste');
  assert.ok(init.signal instanceof AbortSignal);
  const corpo = JSON.parse(init.body);
  assert.equal(corpo.model, DEFAULT_MODEL);
  assert.equal(corpo.max_tokens, 350);
  assert.equal(corpo.temperature, 0.3);
  assert.deepEqual(corpo.venice_parameters, { include_venice_system_prompt: false, disable_thinking: true, strip_thinking_response: true });
  assert.equal(corpo.messages.length, 2);
  assert.equal(corpo.messages[0].role, 'system');
  assert.equal(corpo.messages[0].content, SYSTEM_PROMPT);
  assert.equal(corpo.messages[1].role, 'user');
  const fatos = JSON.parse(corpo.messages[1].content);
  assert.equal(fatos.tipo_de_endereco, 'SegWit nativo (P2WPKH)');
  assert.equal(fatos.chave_publica_exposta, true);
  assert.equal(fatos.saldo, 'entre 0,1 e 10 BTC');
  assert.equal(fatos.veredito, 'Exposta com saldo');
  assert.ok(fatos.recomendacoes_para_este_endereco[0].startsWith('Mova o saldo'));
  // a chave nunca volta para o cliente
  assert.ok(!JSON.stringify([...r.headers]).includes('segredo-de-teste'));
});

test('RESUMO_MODEL no ambiente troca o modelo', async () => {
  let corpo;
  const h = criarHandler({ env: { VENICE: 'k', RESUMO_MODEL: 'outro-modelo' }, fetch: async (u, init) => { corpo = JSON.parse(init.body); return respostaVenice(RESUMO); } });
  await get(h, Q_OK);
  assert.equal(corpo.model, 'outro-modelo');
});

test('parâmetros inválidos: 400, sem chamar a Venice', async (t) => {
  const chamadas = comFetch(t, () => respostaVenice(RESUMO));
  const h = criarHandler({ env: { VENICE: 'k' } });
  const ruins = [
    '',
    'v=2&t=p2wpkh&e=1&s=2&r=1&p=0&m=none', // versão
    'v=1&t=p2xx&e=1&s=2&r=1&p=0&m=none', // tipo
    'v=1&t=P2WPKH&e=1&s=2&r=1&p=0&m=none', // maiúsculas
    'v=1&t=p2wpkh&e=2&s=2&r=1&p=0&m=none',
    'v=1&t=p2wpkh&e=1&s=4&r=1&p=0&m=none',
    'v=1&t=p2wpkh&e=1&s=-1&r=1&p=0&m=none',
    'v=1&t=p2wpkh&e=1&s=2&r=x&p=0&m=none',
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=9&m=none',
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=outro',
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=0', // falta m
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=none&x=1', // parâmetro extra
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=none&a=bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', // endereço nunca é aceito
    't=p2wpkh&v=1&e=1&s=2&r=1&p=0&m=none', // fora da ordem canônica
    'v=1&t=p2wpkh&t=p2tr&e=1&s=2&r=1&p=0&m=none', // repetido
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=none&k=2&n=3', // k/n sem multisig
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=multi&k=2&n=3', // multisig em tipo de chave única
    'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=multi', // multisig sem k/n
    'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=multi&k=3&n=2', // k > n
    'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=multi&k=0&n=2',
    'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=multi&k=2&n=17',
    'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=multi&k=02&n=3',
    'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=multi&k=2&n=3%20',
    'v=1&t=p2wsh&e=0&s=2&r=1&p=0&m=multi&k=2&n=3', // script só aparece depois do gasto
    'v=1&t=p2wsh&e=1&s=2&r=1&p=0&m=none', // gasto de P2WSH sempre revela script
    'v=1&t=p2tr&e=0&s=1&r=0&p=0&m=none', // Taproot é exposto por desenho
    'v=1&t=p2pk&e=0&s=1&r=0&p=0&m=none',
    'v=1&t=p2pkh&e=0&s=1&r=0&p=1&m=none', // gasto pendente já expõe
    'v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=none' + '&z='.padEnd(200, 'a'),
  ];
  for (const q of ruins) {
    const r = await get(h, q);
    assert.equal(r.status, 400, q);
    assert.equal(r.headers.get('cache-control'), 'no-store', q);
    assert.equal(validarConsulta('?' + q), null, q);
  }
  assert.equal(chamadas.length, 0);
});

test('toda combinação que a página consegue gerar é aceita pela API', () => {
  let n = 0;
  const scripts = [null, { m: 'multi', k: 2, n: 3 }, { m: 'multi', k: 15, n: 16 }, { m: 'single', aninhado: true }, { m: 'unk' }];
  for (const tipo of Object.keys(TIPOS)) {
    for (const gastos of [0, 2]) for (const saldo of [0, 5, 5e7, 5e9]) for (const receb of [1, 3]) for (const mg of [0, 1]) for (const script of scripts) {
      const json = {
        chain_stats: { funded_txo_count: receb, funded_txo_sum: saldo + 10, spent_txo_count: gastos, spent_txo_sum: 5, tx_count: 0 },
        mempool_stats: { funded_txo_count: 0, funded_txo_sum: 0, spent_txo_count: mg, spent_txo_sum: mg ? 5 : 0, tx_count: 0 },
      };
      if (!mg) json.chain_stats.funded_txo_sum = saldo + 5;
      const q = parametrosResumo(normalizar(tipo, fatosDeEsplora(tipo, json), script));
      const v = validarConsulta('?' + q);
      assert.ok(v, q);
      assert.equal(v.canonico, q);
      assert.ok(montarMensagem(v.n).length > 100);
      n++;
    }
  }
  assert.ok(n > 400);
});

test('falha da Venice (erro HTTP, rede, JSON ruim, texto vazio) vira 204', async () => {
  const falhas = [
    async () => respostaVenice(RESUMO, 500),
    async () => respostaVenice(RESUMO, 401),
    async () => { throw new TypeError('fetch failed'); },
    async () => new Response('<html>', { status: 200 }),
    async () => new Response(JSON.stringify({ choices: [] }), { status: 200 }),
    async () => respostaVenice(''),
    async () => respostaVenice('curto'),
  ];
  for (const impl of falhas) {
    const h = criarHandler({ env: { VENICE: 'k' }, fetch: impl });
    const r = await get(h, Q_OK);
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.equal(await r.text(), '');
  }
});

test('tempo limite: a chamada é abortada e vira 204', async () => {
  let abortou = false;
  const h = criarHandler({
    env: { VENICE: 'k' },
    timeoutMs: 20,
    fetch: (url, init) => new Promise((_, rej) => {
      init.signal.addEventListener('abort', () => { abortou = true; rej(new DOMException('aborted', 'AbortError')); });
    }),
  });
  const r = await get(h, Q_OK);
  assert.equal(r.status, 204);
  assert.equal(abortou, true);
});

test('cache em memória: a mesma combinação chama a Venice uma vez só', async () => {
  let n = 0;
  const h = criarHandler({ env: { VENICE: 'k' }, fetch: async () => { n++; return respostaVenice(RESUMO); } });
  const a = await get(h, Q_OK);
  const b = await get(h, Q_OK);
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.deepEqual(await b.json(), { resumo: RESUMO });
  assert.equal(b.headers.get('cache-control'), CACHE_CONTROL_OK);
  assert.equal(n, 1);
  await get(h, 'v=1&t=p2tr&e=1&s=1&r=0&p=0&m=none');
  assert.equal(n, 2);
});

test('pedidos simultâneos iguais compartilham uma chamada', async () => {
  let n = 0;
  let liberar;
  const trava = new Promise((res) => { liberar = res; });
  const h = criarHandler({ env: { VENICE: 'k' }, fetch: async () => { n++; await trava; return respostaVenice(RESUMO); } });
  const p = [get(h, Q_OK), get(h, Q_OK), get(h, Q_OK)];
  liberar();
  const rs = await Promise.all(p);
  assert.deepEqual(rs.map((r) => r.status), [200, 200, 200]);
  assert.equal(n, 1);
});

test('falha recente não é repetida de imediato; depois de um tempo tenta de novo', async () => {
  let n = 0;
  let relogio = Date.UTC(2026, 11, 5, 12, 0, 0);
  const h = criarHandler({ env: { VENICE: 'k' }, agora: () => relogio, fetch: async () => { n++; return respostaVenice('x', 500); } });
  assert.equal((await get(h, Q_OK)).status, 204);
  assert.equal((await get(h, Q_OK)).status, 204);
  assert.equal(n, 1);
  relogio += 11 * 60 * 1000;
  assert.equal((await get(h, Q_OK)).status, 204);
  assert.equal(n, 2);
});

test('teto diário de chamadas: acima dele responde 204; zera no dia seguinte', async () => {
  let n = 0;
  let relogio = Date.UTC(2026, 11, 5, 12, 0, 0);
  const h = criarHandler({ env: { VENICE: 'k' }, limiteDiario: 3, agora: () => relogio, fetch: async () => { n++; return respostaVenice(RESUMO); } });
  const qs = ['p2pkh', 'p2wpkh'].flatMap((t) => [0, 1, 2, 3].map((s) => 'v=1&t=' + t + '&e=1&s=' + s + '&r=0&p=0&m=none'));
  const status = [];
  for (const q of qs.slice(0, 5)) status.push((await get(h, q)).status);
  assert.deepEqual(status, [200, 200, 200, 204, 204]);
  assert.equal(n, 3);
  // o que já está em memória continua sendo servido mesmo com o teto estourado
  assert.equal((await get(h, qs[0])).status, 200);
  assert.equal(n, 3);
  relogio += 24 * 3600 * 1000;
  assert.equal((await get(h, qs[5])).status, 200);
  assert.equal(n, 4);
});

test('métodos: só GET e HEAD', async () => {
  const h = criarHandler({ env: { VENICE: 'k' }, fetch: async () => respostaVenice(RESUMO) });
  const r = await h(new Request(BASE + Q_OK, { method: 'POST', body: '{}' }));
  assert.equal(r.status, 405);
  assert.equal(r.headers.get('allow'), 'GET, HEAD');
});

test('prompt de sistema: pt-BR, condicional, sem inventar fatos', () => {
  assert.match(SYSTEM_PROMPT, /português do Brasil/);
  assert.match(SYSTEM_PROMPT, /só importa SE alguém conseguir quebrar curvas elípticas de 256 bits/);
  assert.match(SYSTEM_PROMPT, /Ninguém mostrou isso publicamente/);
  assert.match(SYSTEM_PROMPT, /Use somente o que está no JSON/);
  assert.match(SYSTEM_PROMPT, /3 a 5 frases curtas/);
  assert.match(SYSTEM_PROMPT, /sem emojis/);
  assert.match(SYSTEM_PROMPT, /sem saudação/);
  assert.match(SYSTEM_PROMPT, /Sem listas/);
});

test('filtro de saída descarta data, porcentagem, link, lista, emoji e certeza de roubo', () => {
  assert.equal(limparResumo(RESUMO), RESUMO);
  assert.equal(limparResumo('"' + RESUMO + '"'), RESUMO);
  assert.equal(limparResumo('<think>pensando</think>' + RESUMO), RESUMO);
  for (const ruim of [
    RESUMO + ' Isso deve acontecer até 2030.',
    RESUMO + ' A chance é de 20%.',
    RESUMO + ' Veja https://exemplo.com.',
    '- ' + RESUMO,
    RESUMO + ' **Atenção**',
    RESUMO + ' \u{1F680}',
    RESUMO + ' Suas moedas serão roubadas.',
    'x'.repeat(1300),
    null, 42, '',
  ]) assert.equal(limparResumo(ruim), null, String(ruim).slice(-40));
});
