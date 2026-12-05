import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gerar } from '../build.mjs';

const caminho = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const ler = (p) => readFileSync(caminho(p), 'utf8');

test('public/index.html está em dia com o template, o tema e a lib (rode node build.mjs)', () => {
  assert.equal(ler('public/index.html'), gerar());
});

test('a página embute a lib e o tema inteiros, sem marcas sobrando', () => {
  const html = ler('public/index.html');
  assert.ok(!html.includes('/*__'), 'marca de build sobrando');
  assert.ok(html.includes(ler('src/tema.css').trim()), 'tema.css embutido por inteiro');
  const lib = ler('lib/analise.mjs').replace(/^export\s+/gm, '');
  assert.ok(html.includes(lib.trim()), 'lib embutida por inteiro');
});

test('arquivo único: nada de script, estilo, imagem ou fonte de outro domínio', () => {
  const html = ler('public/index.html');
  assert.ok(!/<script[^>]+src=/i.test(html));
  assert.ok(!/<link[^>]+href=/i.test(html));
  assert.ok(!/<img\b/i.test(html));
  assert.ok(!/@import/i.test(html));
  const urls = (html.match(/https?:\/\/[a-z0-9.-]+/gi) || []).filter((u) => !/w3\.org/.test(u));
  for (const u of urls) {
    assert.ok(/^https:\/\/(mempool\.space|blockstream\.info|api\.venice\.ai|highlight-input\.vercel\.app|btc-chave-exposta\.vercel\.app)$/.test(u), 'host inesperado: ' + u);
  }
  // única URL de recurso: a fonte do próprio site
  const recursos = html.match(/url\(([^)]+)\)/g) || [];
  assert.deepEqual(recursos, ['url("/assets/geist.woff2")', 'url("/assets/geist-mono.woff2")']);
});

test('CSP da página restringe as conexões a mempool.space, blockstream.info e ao próprio site', () => {
  const html = ler('public/index.html');
  const m = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html);
  assert.ok(m);
  assert.match(m[1], /default-src 'none'/);
  assert.match(m[1], /connect-src 'self' https:\/\/mempool\.space https:\/\/blockstream\.info(;|$)/);
  assert.match(m[1], /font-src 'self'/);
  assert.ok(!/unsafe-eval/.test(m[1]));
});

test('textos fixos pedidos estão na página', () => {
  const html = ler('public/index.html');
  assert.ok(html.includes('lang="pt-BR"'));
  assert.ok(html.includes('Cole um endereço de Bitcoin'));
  assert.ok(html.includes('A consulta vai do seu navegador direto à mempool.space. Nada passa pelo nosso servidor.'));
  assert.ok(html.includes('href="/custo/"'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('Analisar outro'));
  assert.ok(html.includes('Copiar relatório'));
});

test('chips de exemplo: endereços públicos de vetor, válidos e do tipo anunciado', async () => {
  const { classificarEndereco, segwitDecodificar, base58CheckDecodificar, bytesParaHex } = await import('../lib/analise.mjs');
  const html = ler('public/index.html');
  const chips = [...html.matchAll(/data-exemplo="([^"]+)">([^<]+)<span class="tag">Exemplo<\/span>/g)].map((m) => [m[1], m[2].trim()]);
  assert.deepEqual(chips.map((c) => c[1]), ['Endereço SegWit nunca gasto', 'Endereço Taproot', 'Endereço Legacy reutilizado']);
  assert.deepEqual(chips.map((c) => classificarEndereco(c[0]).tipo), ['p2wpkh', 'p2tr', 'p2pkh']);
  // SegWit "nunca gasto": hash de 20 bytes zerados, para o qual ninguém conhece chave
  assert.equal(bytesParaHex(segwitDecodificar(chips[0][0]).programa), '00'.repeat(20));
  // Legacy: mesma chave do vetor do BIP-173 (chave privada 1, pública para todo mundo)
  assert.equal(bytesParaHex(base58CheckDecodificar(chips[2][0]).dados), '751e76e8199196d454941c45d1b3a323f1433bd6');
});

test('topo e campo seguem o tema compartilhado', () => {
  const html = ler('public/index.html');
  assert.match(html, /<a href="\/" aria-current="page">Verificar endereço<\/a><a href="\/custo\/">Custo de ataque<\/a>/);
  for (const tema of ['system', 'light', 'dark']) assert.ok(html.includes('data-tema="' + tema + '"'));
  assert.match(html, /class="send"[^>]*aria-label="Analisar"[^>]*disabled/);
  assert.ok(!/#f7931a/i.test(html.replace(/--btc:#f7931a;/, '')), 'laranja Bitcoin só existe como token do tema');
});
