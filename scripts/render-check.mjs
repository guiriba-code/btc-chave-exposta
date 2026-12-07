// render-check.mjs — abre public/index.html num Chrome real (Playwright), com a rede simulada,
// confere o comportamento e grava capturas em shots/. Não faz parte de `npm test` (precisa de navegador).
// Uso: node scripts/render-check.mjs
import { createRequire } from 'node:module';
const EXEMPLOS = [...readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').matchAll(/data-exemplo="([^"]+)"/g)].map((m) => m[1]);
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
for (const p of ['playwright', '/opt/npm-tools/node_modules/playwright']) {
  try { ({ chromium } = require(p)); break; } catch (e) { /* tenta o próximo */ }
}
if (!chromium) { console.error('Playwright não encontrado'); process.exit(2); }

const ORIGEM = 'https://verificador.test';
const html = readFileSync(join(raiz, 'public/index.html'));
const fonte = readFileSync(join(raiz, 'public/assets/geist.woff2'));
const fonteMono = readFileSync(join(raiz, 'public/assets/geist-mono.woff2'));
mkdirSync(join(raiz, 'shots'), { recursive: true });

const stats = (o = {}) => ({
  address: 'x',
  chain_stats: { funded_txo_count: o.rec || 0, funded_txo_sum: o.recSoma || 0, spent_txo_count: o.gas || 0, spent_txo_sum: o.gasSoma || 0, tx_count: (o.rec || 0) + (o.gas || 0) },
  mempool_stats: { funded_txo_count: 0, funded_txo_sum: 0, spent_txo_count: o.mGas || 0, spent_txo_sum: o.mGasSoma || 0, tx_count: o.mGas || 0 },
});

const BC1Q = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const BC1P = 'bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr';
const P2SH = '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy';
const PKS = ['02' + 'ab'.repeat(32), '03' + 'cd'.repeat(32), '02' + 'ef'.repeat(32)];
const MULTI = 'OP_PUSHNUM_2 ' + PKS.map((k) => 'OP_PUSHBYTES_33 ' + k).join(' ') + ' OP_PUSHNUM_3 OP_CHECKMULTISIG';

const falhas = [];
const ok = (cond, msg) => { if (!cond) { falhas.push(msg); console.log('  FALHOU: ' + msg); } else console.log('  ok: ' + msg); };

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

// Cria uma página com a rede toda simulada. `rede` decide o que as APIs públicas respondem.
async function abrir({ largura, esquema = 'light', rede, resumo = null, viaArquivo = false }) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 844 }, colorScheme: esquema, deviceScaleFactor: 2 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], viaArquivo ? undefined : { origin: ORIGEM }).catch(() => {});
  const page = await ctx.newPage();
  const erros = [];
  const saldosExemplo = [];
  const pedidos = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  page.on('pageerror', (e) => erros.push('pageerror: ' + e.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === 'file:') return route.continue();
    // saldos dos chips de exemplo: respondidos à parte e fora da lista de pedidos verificados
    const ex = url.pathname.match(/^\/api\/address\/([^/]+)$/);
    if (ex && EXEMPLOS.includes(ex[1])) {
      saldosExemplo.push(url.href);
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(stats({ rec: 3, recSoma: ex[1] === EXEMPLOS[2] ? 50000000 : 15000000000000, gas: 1, gasSoma: 1000 })) });
    }
    pedidos.push(url.href);
    if (url.origin === ORIGEM) {
      if (url.pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
      if (url.pathname === '/assets/geist.woff2') return route.fulfill({ status: 200, contentType: 'font/woff2', body: fonte });
      if (url.pathname === '/assets/geist-mono.woff2') return route.fulfill({ status: 200, contentType: 'font/woff2', body: fonteMono });
      if (url.pathname === '/api/resumo') {
        if (!resumo) return route.fulfill({ status: 204, body: '' });
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ resumo }) });
      }
      return route.fulfill({ status: 404, body: '' });
    }
    const r = rede ? rede(url) : null;
    if (r === null || r === undefined) return route.abort('failed');
    return route.fulfill({ status: r.status || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r.body) });
  });
  await page.goto(viaArquivo ? pathToFileURL(join(raiz, 'public/index.html')).href : ORIGEM + '/');
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, erros, pedidos };
}

async function analisar(page, texto) {
  await page.fill('#endereco', texto);
  await page.press('#endereco', 'Enter');
  await page.waitForSelector('#resultado .relatorio, #resultado .card:not(.carregando), #erro:not([hidden])', { timeout: 20000 });
  await page.waitForTimeout(450); // transição do campo subindo
}

async function semEstouro(page, rotulo) {
  const d = await page.evaluate(() => {
    const largura = document.documentElement.clientWidth;
    const fora = [];
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect();
      if (r.width > 0 && (r.right > largura + 0.5 || r.left < -0.5) && !e.closest('.so-leitor')) fora.push(e.tagName + '.' + e.className);
    }
    return { rolagem: document.documentElement.scrollWidth, largura, fora: fora.slice(0, 5) };
  });
  ok(d.rolagem <= d.largura && d.fora.length === 0, rotulo + ': sem estouro horizontal (' + d.rolagem + '/' + d.largura + ') ' + d.fora.join(','));
}

const foto = (page, nome) => page.screenshot({ path: join(raiz, 'shots', 'verificador-' + nome + '.png'), fullPage: true });
const texto = (page, sel) => page.locator(sel).first().innerText();

const cenarios = {
  a: { nome: 'a-bc1q-nunca-gasto', endereco: BC1Q, rede: (u) => (u.hostname === 'mempool.space' ? { body: stats({ rec: 1, recSoma: 25000000 }) } : null), nivel: 'Protegido por hash' },
  b: { nome: 'b-bc1q-gasto-com-saldo', endereco: BC1Q, rede: (u) => (u.hostname === 'mempool.space' ? { body: stats({ rec: 3, recSoma: 250000000, gas: 1, gasSoma: 100000000 }) } : null), nivel: 'Exposta com saldo',
    resumo: 'A chave pública deste endereço já apareceu na blockchain num gasto, e ainda há saldo guardado nele. Isso só vira problema se alguém conseguir quebrar curvas elípticas de 256 bits, o que ninguém mostrou publicamente. O passo indicado é mover o saldo inteiro para um endereço novo, protegido por hash.' },
  c: { nome: 'c-bc1p-com-saldo', endereco: BC1P, rede: (u) => (u.hostname === 'mempool.space' ? { body: stats({ rec: 1, recSoma: 5000000 }) } : null), nivel: 'Exposta com saldo' },
  d: { nome: 'd-offline', endereco: BC1Q, rede: () => null, nivel: 'Depende do histórico' },
};

// ---------------------------------------------------------------- capturas: 390 e 1280, claro e escuro
for (const largura of [390, 1280]) {
  for (const esquema of ['light', 'dark']) {
    console.log('\n[' + largura + 'px ' + esquema + ']');
    {
      const { ctx, page, erros } = await abrir({ largura, esquema, rede: () => null });
      await foto(page, 'inicio-' + largura + '-' + esquema);
      await semEstouro(page, 'início');
      ok(erros.length === 0, 'início: console sem erros ' + erros.join(' | '));
      await ctx.close();
    }
    for (const c of Object.values(cenarios)) {
      const { ctx, page, erros, pedidos } = await abrir({ largura, esquema, rede: c.rede, resumo: c.resumo });
      await analisar(page, c.endereco);
      if (c.resumo) await page.waitForSelector('#resumo-ia:not([hidden])', { timeout: 5000 });
      ok((await page.getAttribute('.resposta', 'data-rotulo')) === c.nivel, c.nome + ': veredito "' + c.nivel + '"');
      await semEstouro(page, c.nome);
      await foto(page, c.nome + '-' + largura + '-' + esquema);
      // falha de rede simulada gera "Failed to load resource" do próprio navegador; o que não pode haver é erro de script
      const errosDeScript = erros.filter((e) => !/^Failed to load resource/.test(e));
      ok(errosDeScript.length === 0, c.nome + ': console sem erros de script ' + errosDeScript.join(' | '));
      ok(pedidos.every((p) => !p.startsWith(ORIGEM) || !p.includes(c.endereco)), c.nome + ': o endereço nunca vai para o próprio site');
      await ctx.close();
    }
  }
}

// ---------------------------------------------------------------- comportamento (390px e 360px)
console.log('\n[comportamento]');
{
  const { ctx, page, erros, pedidos } = await abrir({ largura: 360, rede: cenarios.b.rede, resumo: cenarios.b.resumo });
  ok(await page.locator('#analisar').isDisabled(), 'botão enviar desabilitado com o campo vazio');
  ok((await page.locator('#analisar').getAttribute('aria-label')) === 'Analisar', 'botão enviar tem aria-label "Analisar"');
  await semEstouro(page, '360px início');

  // realce ao vivo
  await page.fill('#endereco', 'bc1qar0srrr7xfkvy5l6');
  ok((await texto(page, '#dica')).includes('Ainda não é um endereço'), 'texto incompleto: dica discreta');
  ok(await page.locator('#erro').isHidden(), 'texto incompleto: sem vermelho antes de enviar');
  ok(!(await page.locator('#analisar').isDisabled()), 'botão enviar habilita com texto');
  await page.fill('#endereco', BC1P);
  ok((await texto(page, '#dica .pill')) === 'Taproot (P2TR)', 'realce ao vivo mostra "Taproot (P2TR)" dentro do campo');
  await semEstouro(page, '360px com endereço Taproot digitado');
  await foto(page, 'realce-360-light');
  await page.fill('#endereco', '0x742d35Cc6634C0532925a3b844Bc454e4438f44e');
  ok((await texto(page, '#dica')).includes('só Bitcoin'), 'endereço Ethereum: dica "por enquanto só Bitcoin"');

  // erro só depois de enviar
  await analisar(page, 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdx');
  ok((await texto(page, '#erro')) === 'Endereço inválido: confira se copiou inteiro.', 'checksum errado: erro claro depois de enviar');
  ok((await page.locator('#endereco').getAttribute('aria-invalid')) === 'true', 'campo marcado como inválido');
  await foto(page, 'erro-360-light');

  // aviso de outra rede
  await analisar(page, '0x742d35Cc6634C0532925a3b844Bc454e4438f44e');
  ok((await texto(page, '#resultado')).includes('primeira transação enviada'), 'Ethereum: aviso com a frase sobre a chave pública');
  await analisar(page, 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx');
  ok((await texto(page, '#resultado')).includes('mainnet'), 'testnet: aviso de que só mainnet é analisada');
  ok(pedidos.filter((p) => !p.startsWith(ORIGEM)).length === 0, 'inválido/aviso: nenhuma consulta à rede');

  // relatório completo
  await analisar(page, '  bitcoin:' + BC1Q.toUpperCase() + '?amount=1 ');
  await page.waitForSelector('#resumo-ia:not([hidden])');
  const corpo = await texto(page, '#resultado');
  for (const b of await page.locator('.secao__botao').all()) await b.click();
  await page.waitForTimeout(400);
  const corpo2 = await page.locator('#resultado').innerText();
  for (const trecho of ['Não', 'Por que esse resultado', 'O que fazer', 'Dados do endereço', 'Outras formas de expor a chave', 'Ninguém mostrou isso publicamente', 'SegWit nativo (P2WPKH)', '1,5 BTC', 'mempool.space', 'Resumo escrito por IA']) {
    ok(corpo2.includes(trecho), 'relatório contém "' + trecho + '"');
  }
  ok((await page.locator('#resultado .lista').first().locator('> li').count()) === 6, 'seis critérios');
  ok((await page.locator('a[href*="custo"]').count()) === 0, 'sem link para a calculadora');
  await foto(page, 'secoes-abertas');
  const resumoUrl = pedidos.find((p) => p.includes('/api/resumo'));
  ok(resumoUrl === ORIGEM + '/api/resumo?v=1&t=p2wpkh&e=1&s=2&r=1&p=0&m=none', 'chamada do resumo leva só tipo, flags e faixa: ' + resumoUrl);
  ok(pedidos.filter((p) => p.includes('mempool.space')).every((p) => p === 'https://mempool.space/api/address/' + BC1Q), 'consulta vai direto a mempool.space/api/address/{endereço}');
  await semEstouro(page, '360px relatório');
  await foto(page, 'b-360-light');

  // autoexame em memória
  ok(await page.locator('.marcar__nota').isHidden(), 'nota do autoexame escondida sem marcas');
  await page.check('#auto-xpub');
  ok(await page.locator('.marcar__nota').isVisible(), 'nota do autoexame aparece ao marcar');

  // copiar
  await page.click('text=Copiar relatório');
  await page.waitForFunction(() => document.querySelector('.acoes__estado').textContent.length > 0);
  ok((await texto(page, '.acoes__estado')) === 'Relatório copiado.', 'copiar relatório confirma');
  const copiado = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  ok(copiado.includes('Veredito: Exposta com saldo [Risco]') && copiado.includes('[x] Compartilhei a chave pública estendida'), 'texto copiado traz veredito e item marcado');

  // tema
  await page.click('[data-tema="dark"]');
  ok((await page.evaluate(() => document.documentElement.dataset.colorScheme)) === 'dark', 'tema escuro aplica data-color-scheme');
  ok((await page.evaluate(() => localStorage.getItem('tema'))) === 'dark', 'tema lembrado no localStorage');
  ok((await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(12, 12, 14)', 'fundo escuro do tema');
  await page.click('[data-tema="system"]');
  ok((await page.evaluate(() => document.documentElement.dataset.colorScheme)) === undefined, 'tema do sistema remove o atributo');

  // analisar outro
  await page.click('text=Analisar outro');
  ok((await page.inputValue('#endereco')) === '' && (await page.locator('#resultado').innerHTML()) === '', '"Analisar outro endereço" limpa campo e relatório');
  ok((await page.evaluate(() => document.activeElement.id)) === 'endereco', 'foco volta para o campo');
  ok((await page.getAttribute('body', 'data-estado')) === 'inicio', 'campo volta para o centro');

  // chip de exemplo preenche e envia
  await page.click('.exemplos .chip >> nth=1');
  await page.waitForSelector('#resultado .relatorio');
  const EX = 'bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97';
  ok((await page.inputValue('#endereco')) === EX, 'chip de exemplo preenche o campo');
  ok(pedidos.some((p) => p.startsWith('https://mempool.space/api/address/' + EX)), 'chip de exemplo dispara a análise');
  // apagar o campo limpa o resultado
  await page.fill('#endereco', '');
  ok((await page.getAttribute('body', 'data-estado')) === 'inicio' && (await page.locator('#resultado').innerHTML()) === '', 'apagar o endereço limpa o resultado');
  await foto(page, 'inicio-exemplos');

  ok(erros.length === 0, 'comportamento: console sem erros ' + erros.join(' | '));
  await ctx.close();
}

// reserva: mempool falha, blockstream responde
{
  const { ctx, page, erros, pedidos } = await abrir({ largura: 390, rede: (u) => (u.hostname === 'blockstream.info' ? { body: stats({ rec: 1, recSoma: 1000 }) } : { status: 503, body: {} }) });
  await analisar(page, BC1Q);
  ok((await texto(page, '#resultado')).includes('blockstream.info'), 'reserva: usa blockstream.info quando mempool.space falha');
  ok(pedidos.some((p) => p === 'https://blockstream.info/api/address/' + BC1Q), 'reserva: URL do blockstream correta');
  ok(erros.filter((e) => !/503/.test(e)).length === 0, 'reserva: console sem erros de script ' + erros.join(' | '));
  await ctx.close();
}

// P2SH gasto: lê o script na lista de transações
{
  const rede = (u) => {
    if (u.hostname !== 'mempool.space') return null;
    if (u.pathname.endsWith('/txs')) return { body: [{ txid: 'aa', vin: [{ prevout: { scriptpubkey_address: P2SH }, inner_redeemscript_asm: MULTI }] }] };
    return { body: stats({ rec: 2, recSoma: 300000000, gas: 1, gasSoma: 100000000 }) };
  };
  const { ctx, page, erros, pedidos } = await abrir({ largura: 390, rede });
  await analisar(page, P2SH);
  const corpo = await texto(page, '#resultado');
  ok(corpo.includes('multisig 2-de-3'), 'P2SH gasto: script revelado "multisig 2-de-3"');
  ok(corpo.includes('multiplica o custo do ataque por 2'), 'P2SH gasto: critério explica o ganho linear');
  ok(pedidos.includes('https://mempool.space/api/address/' + P2SH + '/txs'), 'P2SH gasto: busca só a primeira página de transações');
  await foto(page, 'p2sh-multisig-390-light');
  ok(erros.length === 0, 'P2SH: console sem erros ' + erros.join(' | '));
  await ctx.close();
}
// P2SH gasto com /txs falhando: relatório sai mesmo assim
{
  const rede = (u) => (u.hostname === 'mempool.space' && !u.pathname.endsWith('/txs') ? { body: stats({ rec: 2, recSoma: 300, gas: 1, gasSoma: 100 }) } : null);
  const { ctx, page } = await abrir({ largura: 390, rede });
  await analisar(page, P2SH);
  ok((await texto(page, '#resultado')).includes('script não identificado'), 'P2SH com /txs fora do ar: relatório sai com "script não identificado"');
  await ctx.close();
}
// P2PK: consulta por scripthash
{
  const G = '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798';
  const { ctx, page, pedidos } = await abrir({ largura: 390, rede: (u) => (u.hostname === 'mempool.space' ? { body: stats({ rec: 1, recSoma: 5000000000 }) } : null) });
  await analisar(page, G);
  ok((await page.getAttribute('.resposta', 'data-rotulo')) === 'Exposta com saldo', 'P2PK com saldo: "Exposta com saldo"');
  ok(pedidos.some((p) => /^https:\/\/mempool\.space\/api\/scripthash\/[0-9a-f]{64}$/.test(p)), 'P2PK: consulta por scripthash');
  await semEstouro(page, 'P2PK 390px');
  await ctx.close();
}

// arquivo aberto direto (file://) com a rede bloqueada: modo offline
{
  const { ctx, page, erros, pedidos } = await abrir({ largura: 390, rede: () => null, viaArquivo: true });
  await analisar(page, BC1P);
  ok((await page.getAttribute('.resposta', 'data-rotulo')) === 'Exposta por desenho', 'file:// sem rede: Taproot em modo offline');
  ok((await texto(page, '#resultado')).includes('A consulta à blockchain não funcionou'), 'file:// sem rede: nota de modo offline');
  ok(!pedidos.some((p) => p.includes('/api/resumo')), 'file://: não tenta chamar /api/resumo');
  const errosDeScript = erros.filter((e) => !/geist(-mono)?\.woff2|ERR_FAILED|ERR_FILE_NOT_FOUND|Failed to load resource/.test(e));
  ok(errosDeScript.length === 0, 'file://: sem erros de script ' + errosDeScript.join(' | '));
  await foto(page, 'arquivo-offline-390-light');
  await ctx.close();
}

await browser.close();
console.log('\n' + (falhas.length ? falhas.length + ' verificação(ões) falharam:\n- ' + falhas.join('\n- ') : 'todas as verificações passaram'));
process.exit(falhas.length ? 1 : 0);
