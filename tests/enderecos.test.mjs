import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  sha256, bytesParaHex, hexParaBytes, base58CheckDecodificar, bech32Decodificar, bech32Codificar,
  converterBits, segwitDecodificar, chavePublicaValida, classificarEndereco, scriptHashP2pk, MSG_INVALIDO,
} from '../lib/analise.mjs';

const G_COMPRIMIDA = '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798';
const G_INTEIRA = '0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8';
const GENESIS_PK = '04678afdb0fe5548271967f1a67130b7105cd6a828e03909a67962e0ea1f61deb649f6bc3f4cef38c4f35504e51ec112de5c384df7ba0b8d578a4c702b6bf11d5f';

test('sha256 bate com node:crypto em vários tamanhos', () => {
  for (const n of [0, 1, 3, 55, 56, 57, 63, 64, 65, 119, 120, 121, 200, 1000]) {
    const dados = new Uint8Array(n);
    for (let i = 0; i < n; i++) dados[i] = (i * 31 + n) & 0xff;
    assert.equal(bytesParaHex(sha256(dados)), createHash('sha256').update(dados).digest('hex'), 'tamanho ' + n);
  }
  assert.equal(bytesParaHex(sha256(new TextEncoder().encode('abc'))),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('Base58Check: checksum conferido de forma independente', () => {
  const d = base58CheckDecodificar('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa');
  assert.equal(d.versao, 0);
  assert.equal(bytesParaHex(d.dados), '62e907b15cbf27d5425399ebf6f0fb50ebb88f18');
  const corpo = Buffer.concat([Buffer.from([0]), Buffer.from(d.dados)]);
  const soma = createHash('sha256').update(createHash('sha256').update(corpo).digest()).digest().subarray(0, 4);
  assert.equal(soma.toString('hex'), 'c29b7d93');
  assert.equal(base58CheckDecodificar('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb'), null);
  assert.equal(base58CheckDecodificar('0OIl'), null);
});

const VALIDOS = [
  ['1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', 'p2pkh'],
  ['3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy', 'p2sh'],
  ['bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', 'p2wpkh'],
  ['bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3', 'p2wsh'],
  ['bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr', 'p2tr'],
  ['bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0', 'p2tr'],
  ['BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4', 'p2wpkh'],
];

test('endereços mainnet válidos são classificados pelo tipo', () => {
  for (const [end, tipo] of VALIDOS) {
    const c = classificarEndereco(end);
    assert.equal(c.status, 'ok', end);
    assert.equal(c.tipo, tipo, end);
    assert.equal(c.rede, 'mainnet');
  }
});

test('bech32 em maiúsculas é aceito e normalizado para minúsculas', () => {
  const c = classificarEndereco('BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4');
  assert.equal(c.endereco, 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');
});

test('programas witness dos vetores BIP-173/BIP-350', () => {
  const a = segwitDecodificar('BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4');
  assert.equal(a.versao, 0);
  assert.equal(bytesParaHex(a.programa), '751e76e8199196d454941c45d1b3a323f1433bd6');
  const b = segwitDecodificar('bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0');
  assert.equal(b.versao, 1);
  assert.equal(bytesParaHex(b.programa), '79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798');
  const c = segwitDecodificar('bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3');
  assert.equal(bytesParaHex(c.programa), '1863143c14c5166804bd19203356da136c985678cd4d27a1b8c6329604903262');
  const d = segwitDecodificar('BC1SW50QGDZ25J');
  assert.equal(d.versao, 16);
  assert.equal(bytesParaHex(d.programa), '751e');
});

test('espaços, quebras de linha, aspas e prefixo bitcoin: são tolerados', () => {
  const alvo = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
  for (const txt of [
    '  ' + alvo + '\n',
    'bitcoin:' + alvo,
    'BITCOIN:' + alvo.toUpperCase() + '?amount=0.1&label=teste',
    '"' + alvo + '"',
    alvo.slice(0, 20) + ' \n' + alvo.slice(20),
  ]) {
    const c = classificarEndereco(txt);
    assert.equal(c.status, 'ok', JSON.stringify(txt));
    assert.equal(c.endereco, alvo);
  }
  assert.equal(classificarEndereco('bitcoin:1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa').tipo, 'p2pkh');
});

test('caractere trocado invalida o endereço (todos os formatos)', () => {
  const trocar = (s, i) => {
    const alfabeto = s.startsWith('bc1') ? 'qpzry9x8gf2tvdw0s3jn54khce6mua7l' : '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const novo = alfabeto[(alfabeto.indexOf(s[i]) + 1) % alfabeto.length];
    return s.slice(0, i) + novo + s.slice(i + 1);
  };
  for (const [end] of VALIDOS.slice(0, 6)) {
    for (const i of [5, 12, end.length - 1]) {
      const c = classificarEndereco(trocar(end, i));
      assert.equal(c.status, 'invalido', end + ' @' + i);
      assert.equal(c.mensagem, MSG_INVALIDO);
    }
    assert.equal(classificarEndereco(end.slice(0, -1)).status, 'invalido', 'truncado: ' + end);
  }
});

test('vetores inválidos do BIP-350', () => {
  const invalidos = [
    'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqh2y7hd', // v1 com checksum bech32
    'BC1S0XLXVLHEMJA6C4DQV22UAPCTQUPFHLXM9H8Z3K2E72Q4K9HCZ7VQ54WELL', // v16 com checksum bech32
    'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kemeawh', // v0 com checksum bech32m
    'bc1p38j9r5y49hruaue7wxjce0updqjuyyx0kh56v8s25huc6995vvpql3jow4', // caractere inválido
    'BC130XLXVLHEMJA6C4DQV22UAPCTQUPFHLXM9H8Z3K2E72Q4K9HCZ7VQ7ZWS8R', // versão witness inválida
    'bc1pw5dgrnzv', // programa de 1 byte
    'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7v8n0nx0muaewav253zgeav', // programa de 41 bytes
    'BC1QR508D6QEJXTDG4Y5R3ZARVARYV98GJ9P', // v0 com tamanho de programa inválido
    'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7v07qwwzcrf', // padding com mais de 4 bits
    'bc1gmk9yu', // sem dados
    'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vq47Zagq', // maiúsculas e minúsculas misturadas
  ];
  for (const end of invalidos) {
    assert.equal(segwitDecodificar(end), null, end);
    assert.equal(classificarEndereco(end).status, 'invalido', end);
  }
});

test('troca de bech32 por bech32m (e vice-versa), gerada aqui, é rejeitada', () => {
  // prova que a rejeição vem da constante do checksum, e não de um erro de digitação no vetor
  const prog20 = Array.from(hexParaBytes('751e76e8199196d454941c45d1b3a323f1433bd6'));
  const prog32 = Array.from(hexParaBytes('79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'));
  const dados = (v, prog) => [v].concat(converterBits(prog, 8, 5, true));

  const v0certo = bech32Codificar('bc', dados(0, prog20), 'bech32');
  assert.equal(v0certo, 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');
  const v1certo = bech32Codificar('bc', dados(1, prog32), 'bech32m');
  assert.equal(v1certo, 'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0');

  const v1errado = bech32Codificar('bc', dados(1, prog32), 'bech32');
  assert.equal(bech32Decodificar(v1errado).variante, 'bech32'); // o checksum fecha...
  assert.equal(segwitDecodificar(v1errado), null); // ...mas v1 exige bech32m
  assert.equal(classificarEndereco(v1errado).status, 'invalido');

  const v0errado = bech32Codificar('bc', dados(0, prog20), 'bech32m');
  assert.equal(segwitDecodificar(v0errado), null);
  assert.equal(classificarEndereco(v0errado).status, 'invalido');
});

test('versões witness futuras: tipo desconhecido, sem veredito', () => {
  for (const end of [
    'bc1zw508d6qejxtdg4y5r3zarvaryvaxxpcs', // v2
    'BC1SW50QGDZ25J', // v16
    'bc1pw508d6qejxtdg4y5r3zarvary0c5xw7kw508d6qejxtdg4y5r3zarvary0c5xw7kt5nd6y', // v1 com 40 bytes
  ]) {
    const c = classificarEndereco(end);
    assert.equal(c.status, 'aviso', end);
    assert.equal(c.codigo, 'witness_desconhecido', end);
    assert.match(c.titulo, /desconhecido ou novo/);
  }
});

test('testnet, signet e regtest: reconhecidos, só mainnet é analisada', () => {
  const prog20 = Array.from(hexParaBytes('751e76e8199196d454941c45d1b3a323f1433bd6'));
  const regtest = bech32Codificar('bcrt', [0].concat(converterBits(prog20, 8, 5, true)), 'bech32');
  for (const end of [
    'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx',
    'tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7',
    'tb1pqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesf3hn0c',
    regtest,
    'mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn',
    '2MzQwSSnBHWHqSAqtTVQ6v47XtaisrJa1Vc',
  ]) {
    const c = classificarEndereco(end);
    assert.equal(c.status, 'aviso', end);
    assert.equal(c.codigo, 'testnet', end);
    assert.match(c.mensagem, /mainnet/);
  }
  // tb1 com checksum errado é só inválido
  assert.equal(classificarEndereco('tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsq').status, 'invalido');
});

test('outras redes: mensagem "por enquanto só Bitcoin"', () => {
  const eth = classificarEndereco('0x742d35Cc6634C0532925a3b844Bc454e4438f44e');
  assert.equal(eth.status, 'aviso');
  assert.equal(eth.codigo, 'ethereum');
  assert.match(eth.titulo, /só Bitcoin/);
  assert.match(eth.mensagem, /primeira transação enviada/);

  const sol = classificarEndereco('11111111111111111111111111111111');
  assert.equal(sol.codigo, 'solana');
  assert.match(sol.titulo, /só Bitcoin/);
  const sol2 = classificarEndereco('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
  assert.equal(sol2.codigo, 'solana');

  const ltc = classificarEndereco('ltc1qw508d6qejxtdg4y5r3zarvary0c5xw7kgmn4n9');
  assert.equal(ltc.status, 'aviso');
  assert.equal(ltc.codigo, 'outra_rede');
});

test('segredos colados por engano geram alerta, nunca análise', () => {
  const wif = classificarEndereco('5HueCGU8rMjxEXxiPuD5BDku4MkFqeZyd4dZ1jvhTVqvbTLvyTJ');
  assert.equal(wif.status, 'aviso');
  assert.equal(wif.codigo, 'segredo');
  const seed = classificarEndereco('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about');
  assert.equal(seed.codigo, 'segredo');
  const xprv = classificarEndereco('xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHi');
  assert.equal(xprv.codigo, 'segredo');
  const xpub = classificarEndereco('xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8');
  assert.equal(xpub.codigo, 'xpub');
  const hex64 = classificarEndereco('4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b');
  assert.equal(hex64.codigo, 'hex64');
});

test('chave pública crua vira P2PK; ponto fora da curva é inválido', () => {
  assert.equal(chavePublicaValida(G_COMPRIMIDA), true);
  assert.equal(chavePublicaValida(G_INTEIRA), true);
  assert.equal(chavePublicaValida(GENESIS_PK), true);
  for (const pk of [G_COMPRIMIDA, G_INTEIRA.toUpperCase(), GENESIS_PK]) {
    const c = classificarEndereco(pk);
    assert.equal(c.status, 'ok');
    assert.equal(c.tipo, 'p2pk');
    assert.equal(c.endereco, pk.toLowerCase());
  }
  const ruim = G_INTEIRA.slice(0, -1) + '9';
  assert.equal(chavePublicaValida(ruim), false);
  assert.equal(classificarEndereco(ruim).status, 'invalido');
  // x = 5 não tem y na curva secp256k1
  const xSemPonto = '02' + '0'.repeat(63) + '5';
  assert.equal(chavePublicaValida(xSemPonto), false);
  assert.equal(classificarEndereco(xSemPonto).status, 'invalido');
});

test('scripthash de P2PK = sha256 do scriptPubKey', () => {
  const script = Buffer.concat([Buffer.from([0x41]), Buffer.from(GENESIS_PK, 'hex'), Buffer.from([0xac])]);
  assert.equal(scriptHashP2pk(GENESIS_PK), createHash('sha256').update(script).digest('hex'));
  const script2 = Buffer.concat([Buffer.from([0x21]), Buffer.from(G_COMPRIMIDA, 'hex'), Buffer.from([0xac])]);
  assert.equal(scriptHashP2pk(G_COMPRIMIDA), createHash('sha256').update(script2).digest('hex'));
});

test('lixo, vazio e textos longos: erro claro, sem exceção', () => {
  assert.equal(classificarEndereco('').status, 'invalido');
  assert.equal(classificarEndereco('   ').codigo, 'vazio');
  assert.equal(classificarEndereco(null).status, 'invalido');
  assert.equal(classificarEndereco(undefined).status, 'invalido');
  for (const txt of ['olá', 'bc1', '1', '3', 'bc1q', 'x'.repeat(5000), '1'.repeat(500), '<script>alert(1)</script>', 'satoshi@exemplo.com']) {
    const c = classificarEndereco(txt);
    assert.equal(c.status, 'invalido', txt.slice(0, 30));
    assert.equal(c.mensagem, MSG_INVALIDO);
  }
});
