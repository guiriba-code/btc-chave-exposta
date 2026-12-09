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
    assert.ok(/^https:\/\/(mempool\.space|blockstream\.info|blockchain\.info|api\.venice\.ai|highlight-input\.vercel\.app|btc-chave-exposta\.vercel\.app)$/.test(u), 'host inesperado: ' + u);
  }
  // única URL de recurso: a fonte do próprio site
  const recursos = html.match(/url\(([^)]+)\)/g) || [];
  assert.deepEqual(recursos, ['url("/assets/geist.woff2")', 'url("/assets/geist-mono.woff2")']);
});

test('CSP da página restringe as conexões a mempool.space, blockstream.info, blockchain.info e ao próprio site', () => {
  const html = ler('public/index.html');
  const m = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html);
  assert.ok(m);
  assert.match(m[1], /default-src 'none'/);
  assert.match(m[1], /connect-src 'self' https:\/\/mempool\.space https:\/\/blockstream\.info https:\/\/blockchain\.info(;|$)/);
  assert.match(m[1], /font-src 'self'/);
  assert.ok(!/unsafe-eval/.test(m[1]));
});

test('textos fixos pedidos estão na página', () => {
  const html = ler('public/index.html');
  assert.ok(html.includes('lang="pt-BR"'));
  assert.ok(html.includes('Cole um endereço de Bitcoin'));
  assert.ok(html.includes('A consulta vai do seu navegador direto à mempool.space (e à blockchain.com, para endereços que começam com 1). Nada passa pelo nosso servidor.'));
  assert.ok(!html.includes('/custo'), 'a calculadora não está no ar');
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('Analisar outro endereço'));
  assert.ok(html.includes('Copiar relatório'));
});

test('chips de exemplo: endereços reais com saldo, válidos e de tipos diferentes', async () => {
  const { classificarEndereco } = await import('../lib/analise.mjs');
  const html = ler('public/index.html');
  const chips = [...html.matchAll(/data-exemplo="([^"]+)">([^<]+)<span class="chip__btc"><\/span>/g)].map((m) => m[1]);
  assert.equal(chips.length, 5);
  assert.deepEqual(chips.map((c) => classificarEndereco(c).tipo), ['p2sh', 'p2wsh', 'p2tr', 'p2wpkh', 'p2pkh']);
  assert.ok(html.includes('id="recomecar"'));
});

test('topo e campo seguem o tema compartilhado', () => {
  const html = ler('public/index.html');
  assert.match(html, /<nav aria-label="Ferramentas"><a href="\/" aria-current="page">Verificar endereço<\/a><\/nav>/);
  for (const tema of ['system', 'light', 'dark']) assert.ok(html.includes('data-tema="' + tema + '"'));
  assert.match(html, /class="send"[^>]*aria-label="Analisar"[^>]*disabled/);
  assert.ok(!/#f7931a/i.test(html.replace(/--btc:#f7931a;/, '')), 'laranja Bitcoin só existe como token do tema');
});
