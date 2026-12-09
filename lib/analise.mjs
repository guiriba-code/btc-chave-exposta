// analise.mjs — lógica pura do verificador (sem DOM, sem rede, sem dependências).
// Fonte única: este arquivo é importado pelos testes e pela função /api/resumo,
// e é embutido em public/index.html por build.mjs. Não edite a cópia embutida.
// Regras para o build: sem "import", só "export function" / "export const".

// ---------------------------------------------------------------------------
// SHA-256 síncrono
// ---------------------------------------------------------------------------

const SHA_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256(dados) {
  const msg = dados instanceof Uint8Array ? dados : Uint8Array.from(dados);
  const tam = msg.length;
  const total = (((tam + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(total);
  buf.set(msg);
  buf[tam] = 0x80;
  const bits = tam * 8;
  buf[total - 4] = (bits >>> 24) & 0xff;
  buf[total - 3] = (bits >>> 16) & 0xff;
  buf[total - 2] = (bits >>> 8) & 0xff;
  buf[total - 1] = bits & 0xff;
  // mensagens aqui têm no máximo algumas centenas de bytes; os 32 bits altos do tamanho ficam em zero

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) {
      const j = off + i * 4;
      w[i] = ((buf[j] << 24) | (buf[j + 1] << 16) | (buf[j + 2] << 8) | buf[j + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + SHA_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }
  const out = new Uint8Array(32);
  for (let i = 0; i < 8; i++) {
    out[i * 4] = h[i] >>> 24;
    out[i * 4 + 1] = (h[i] >>> 16) & 0xff;
    out[i * 4 + 2] = (h[i] >>> 8) & 0xff;
    out[i * 4 + 3] = h[i] & 0xff;
  }
  return out;
}

export function bytesParaHex(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
  return s;
}

export function hexParaBytes(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || /[^0-9a-fA-F]/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

// ---------------------------------------------------------------------------
// Base58Check
// ---------------------------------------------------------------------------

const B58_ALFABETO = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function base58Decodificar(texto) {
  if (typeof texto !== 'string' || texto.length === 0 || texto.length > 120) return null;
  const bytes = [];
  for (let i = 0; i < texto.length; i++) {
    let carry = B58_ALFABETO.indexOf(texto[i]);
    if (carry < 0) return null;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (let i = 0; i < texto.length && texto[i] === '1'; i++) bytes.push(0);
  return Uint8Array.from(bytes.reverse());
}

// Devolve { versao, dados } (dados sem o byte de versão) ou null se o checksum não fechar.
export function base58CheckDecodificar(texto) {
  const bruto = base58Decodificar(texto);
  if (!bruto || bruto.length < 5) return null;
  const corpo = bruto.subarray(0, bruto.length - 4);
  const soma = sha256(sha256(corpo));
  for (let i = 0; i < 4; i++) {
    if (soma[i] !== bruto[bruto.length - 4 + i]) return null;
  }
  return { versao: corpo[0], dados: corpo.slice(1), corpo: corpo.slice() };
}

// ---------------------------------------------------------------------------
// Bech32 / Bech32m (BIP-173, BIP-350)
// ---------------------------------------------------------------------------

const BECH32_ALFABETO = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BECH32_GERADOR = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
const BECH32_CONST = 1;
const BECH32M_CONST = 0x2bc830a3;

function bech32Polymod(valores) {
  let chk = 1;
  for (let i = 0; i < valores.length; i++) {
    const topo = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ valores[i];
    for (let j = 0; j < 5; j++) {
      if ((topo >>> j) & 1) chk ^= BECH32_GERADOR[j];
    }
  }
  return chk >>> 0;
}

function bech32ExpandirHrp(hrp) {
  const out = [];
  for (let i = 0; i < hrp.length; i++) out.push(hrp.charCodeAt(i) >>> 5);
  out.push(0);
  for (let i = 0; i < hrp.length; i++) out.push(hrp.charCodeAt(i) & 31);
  return out;
}

// Devolve { hrp, dados (valores de 5 bits, sem checksum), variante: 'bech32'|'bech32m' } ou null.
export function bech32Decodificar(texto) {
  if (typeof texto !== 'string' || texto.length < 8 || texto.length > 90) return null;
  let temMinuscula = false;
  let temMaiuscula = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    if (c < 33 || c > 126) return null;
    if (c >= 97 && c <= 122) temMinuscula = true;
    if (c >= 65 && c <= 90) temMaiuscula = true;
  }
  if (temMinuscula && temMaiuscula) return null;
  const s = texto.toLowerCase();
  const pos = s.lastIndexOf('1');
  if (pos < 1 || pos + 7 > s.length) return null;
  const hrp = s.slice(0, pos);
  const dados = [];
  for (let i = pos + 1; i < s.length; i++) {
    const v = BECH32_ALFABETO.indexOf(s[i]);
    if (v < 0) return null;
    dados.push(v);
  }
  const pm = bech32Polymod(bech32ExpandirHrp(hrp).concat(dados));
  let variante;
  if (pm === BECH32_CONST) variante = 'bech32';
  else if (pm === BECH32M_CONST) variante = 'bech32m';
  else return null;
  return { hrp, dados: dados.slice(0, dados.length - 6), variante };
}

// Usado só por testes e ferramentas (gera vetores); a página não codifica endereços.
export function bech32Codificar(hrp, dados, variante) {
  const constante = variante === 'bech32m' ? BECH32M_CONST : BECH32_CONST;
  const valores = bech32ExpandirHrp(hrp).concat(dados, [0, 0, 0, 0, 0, 0]);
  const pm = bech32Polymod(valores) ^ constante;
  let out = hrp + '1';
  for (let i = 0; i < dados.length; i++) out += BECH32_ALFABETO[dados[i]];
  for (let i = 0; i < 6; i++) out += BECH32_ALFABETO[(pm >>> (5 * (5 - i))) & 31];
  return out;
}

export function converterBits(dados, de, para, preencher) {
  let acc = 0;
  let bits = 0;
  const out = [];
  const maxv = (1 << para) - 1;
  for (let i = 0; i < dados.length; i++) {
    const v = dados[i];
    if (v < 0 || v >> de !== 0) return null;
    acc = (acc << de) | v;
    bits += de;
    while (bits >= para) {
      bits -= para;
      out.push((acc >> bits) & maxv);
    }
    acc &= (1 << bits) - 1;
  }
  if (preencher) {
    if (bits > 0) out.push((acc << (para - bits)) & maxv);
  } else if (bits >= de || ((acc << (para - bits)) & maxv) !== 0) {
    return null;
  }
  return out;
}

// Endereço SegWit: devolve { hrp, versao, programa (Uint8Array) } ou null.
// Aplica as regras do BIP-173/350: v0 exige bech32 e programa de 20 ou 32 bytes;
// v1 a v16 exigem bech32m; programa de 2 a 40 bytes.
export function segwitDecodificar(texto) {
  const dec = bech32Decodificar(texto);
  if (!dec || dec.dados.length < 1) return null;
  const versao = dec.dados[0];
  if (versao > 16) return null;
  const prog = converterBits(dec.dados.slice(1), 5, 8, false);
  if (!prog || prog.length < 2 || prog.length > 40) return null;
  if (versao === 0 && prog.length !== 20 && prog.length !== 32) return null;
  if (versao === 0 && dec.variante !== 'bech32') return null;
  if (versao !== 0 && dec.variante !== 'bech32m') return null;
  return { hrp: dec.hrp, versao, programa: Uint8Array.from(prog) };
}

// ---------------------------------------------------------------------------
// secp256k1: só a checagem "este ponto está na curva?" para chaves públicas cruas
// ---------------------------------------------------------------------------

function potenciaMod(base, exp, mod) {
  let r = 1n;
  let b = base % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % mod;
    b = (b * b) % mod;
    e >>= 1n;
  }
  return r;
}

export function chavePublicaValida(hex) {
  if (typeof hex !== 'string') return false;
  const h = hex.toLowerCase();
  const P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
  if (/^0[23][0-9a-f]{64}$/.test(h)) {
    const x = BigInt('0x' + h.slice(2));
    if (x >= P) return false;
    const lado = (x * x * x + 7n) % P;
    return potenciaMod(lado, (P - 1n) / 2n, P) === 1n;
  }
  if (/^04[0-9a-f]{128}$/.test(h)) {
    const x = BigInt('0x' + h.slice(2, 66));
    const y = BigInt('0x' + h.slice(66));
    if (x >= P || y >= P) return false;
    return (y * y) % P === (x * x * x + 7n) % P;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Tipos de endereço
// ---------------------------------------------------------------------------

export const TIPOS = {
  p2pkh: { nome: 'Legacy (P2PKH)', hashBits: 160, comHash: true, deScript: false },
  p2sh: { nome: 'Script (P2SH)', hashBits: 160, comHash: true, deScript: true },
  p2wpkh: { nome: 'SegWit nativo (P2WPKH)', hashBits: 160, comHash: true, deScript: false },
  p2wsh: { nome: 'SegWit script (P2WSH)', hashBits: 256, comHash: true, deScript: true },
  p2tr: { nome: 'Taproot (P2TR)', hashBits: 0, comHash: false, deScript: false },
  p2pk: { nome: 'Chave pública crua (P2PK)', hashBits: 0, comHash: false, deScript: false },
};

export const MSG_INVALIDO = 'Endereço inválido: confira se copiou inteiro.';

function invalido(codigo, mensagem) {
  return { status: 'invalido', codigo, mensagem: mensagem || MSG_INVALIDO };
}

function aviso(codigo, titulo, mensagem) {
  return { status: 'aviso', codigo, titulo, mensagem };
}

function ok(tipo, endereco, extra) {
  return Object.assign({ status: 'ok', tipo, endereco, rede: 'mainnet' }, extra || {});
}

const AVISO_SO_MAINNET = [
  'Endereço de rede de teste',
  'Este endereço é de testnet, signet ou regtest. O verificador só consulta a rede principal do Bitcoin (mainnet).',
];

const AVISO_SEGREDO = [
  'Isso parece uma chave privada ou seed',
  'Não cole chave privada, seed nem frase de recuperação em nenhum site, nem neste. Apague o campo e cole só o endereço público. Se esse segredo protege moedas e já foi colado em outro lugar, considere mover os fundos para uma carteira nova.',
];

// Classifica o texto colado pelo usuário.
// Retornos:
//   { status:'ok', tipo, endereco, rede:'mainnet', ... }
//   { status:'aviso', codigo, titulo, mensagem }   — reconhecido, mas fora do escopo
//   { status:'invalido', codigo, mensagem }
export function classificarEndereco(entrada) {
  let s = String(entrada == null ? '' : entrada).trim();
  // aspas e sinais que costumam vir colados junto
  s = s.replace(/^[\s"'“”‘’<(\[]+|[\s"'“”‘’>)\].,;]+$/g, '');
  if (!s) return invalido('vazio', 'Cole um endereço de Bitcoin para analisar.');

  // frase de recuperação: 12 a 24 palavras só com letras
  const palavras = s.split(/\s+/);
  if (palavras.length >= 12 && palavras.length <= 24 && palavras.every((p) => /^[a-zA-Z]{3,8}$/.test(p))) {
    return aviso('segredo', AVISO_SEGREDO[0], AVISO_SEGREDO[1]);
  }

  // URI BIP-21: bitcoin:<endereço>?amount=...
  s = s.replace(/^bitcoin:(\/\/)?/i, '');
  const interrogacao = s.indexOf('?');
  if (interrogacao >= 0) s = s.slice(0, interrogacao);
  s = s.replace(/\s+/g, '');
  if (!s) return invalido('vazio', 'Cole um endereço de Bitcoin para analisar.');

  const minusculo = s.toLowerCase();

  if (/^ln(bc|tb|bcrt|url)/.test(minusculo) && s.length > 60) {
    return aviso(
      'lightning',
      'Isso é uma fatura Lightning',
      'Faturas e endereços Lightning não são endereços on-chain. Cole um endereço de Bitcoin que comece com 1, 3 ou bc1.',
    );
  }

  if (s.length > 140) return invalido('formato');

  // Ethereum e redes compatíveis
  if (/^0x[0-9a-f]{40}$/.test(minusculo)) {
    return aviso(
      'ethereum',
      'Por enquanto só Bitcoin',
      'Isso parece um endereço de Ethereum ou de rede compatível. No Ethereum, a chave pública fica exposta depois da primeira transação enviada pela conta.',
    );
  }
  if (/^(0x)?[0-9a-f]{64}$/.test(minusculo)) {
    return aviso(
      'hex64',
      'Isso não é um endereço',
      'Parece um ID de transação ou uma chave privada em hexadecimal. Se for chave privada, não cole em nenhum site. Cole um endereço de Bitcoin que comece com 1, 3 ou bc1.',
    );
  }

  // Chave pública crua (P2PK)
  if (/^0[23][0-9a-f]{64}$/.test(minusculo) || /^04[0-9a-f]{128}$/.test(minusculo)) {
    if (!chavePublicaValida(minusculo)) {
      return invalido('chave_publica', 'Chave pública inválida: esse ponto não existe na curva do Bitcoin. Confira se copiou inteiro.');
    }
    return ok('p2pk', minusculo, { comprimida: minusculo.length === 66 });
  }

  // Bech32 / Bech32m
  const temUm = minusculo.lastIndexOf('1');
  if (/^(bc|tb|bcrt)1/.test(minusculo)) {
    const sw = segwitDecodificar(s);
    if (!sw) return invalido('checksum');
    if (sw.hrp !== 'bc') return aviso('testnet', AVISO_SO_MAINNET[0], AVISO_SO_MAINNET[1]);
    if (sw.versao === 0 && sw.programa.length === 20) return ok('p2wpkh', minusculo, { versaoWitness: 0 });
    if (sw.versao === 0 && sw.programa.length === 32) return ok('p2wsh', minusculo, { versaoWitness: 0 });
    if (sw.versao === 1 && sw.programa.length === 32) return ok('p2tr', minusculo, { versaoWitness: 1 });
    return aviso(
      'witness_desconhecido',
      'Tipo de endereço desconhecido ou novo',
      'O endereço é válido (SegWit versão ' + sw.versao + ', programa de ' + sw.programa.length +
        ' bytes), mas este verificador ainda não conhece esse tipo e não tira conclusões sobre ele.',
    );
  }
  if (temUm > 0 && /^[a-z0-9]+$/.test(minusculo.slice(0, temUm))) {
    const dec = bech32Decodificar(s);
    if (dec) {
      return aviso(
        'outra_rede',
        'Por enquanto só Bitcoin',
        'Isso parece um endereço de outra rede (prefixo "' + dec.hrp + '"). O verificador só analisa endereços de Bitcoin.',
      );
    }
  }
  if (/^(bitcoincash|bchtest|ecash):/.test(minusculo)) {
    return aviso('outra_rede', 'Por enquanto só Bitcoin', 'Isso parece um endereço de Bitcoin Cash ou de outro fork. O verificador só analisa endereços de Bitcoin.');
  }

  // Base58Check
  if (/^[1-9A-HJ-NP-Za-km-z]+$/.test(s)) {
    const b58 = base58CheckDecodificar(s);
    if (b58) {
      const n = b58.dados.length;
      if (n === 20 && b58.versao === 0x00) return ok('p2pkh', s);
      if (n === 20 && b58.versao === 0x05) return ok('p2sh', s);
      if (n === 20 && (b58.versao === 0x6f || b58.versao === 0xc4)) {
        return aviso('testnet', AVISO_SO_MAINNET[0], AVISO_SO_MAINNET[1]);
      }
      if ((b58.versao === 0x80 || b58.versao === 0xef) && (n === 32 || n === 33)) {
        return aviso('segredo', AVISO_SEGREDO[0], AVISO_SEGREDO[1]);
      }
      if (b58.corpo.length === 78) {
        const v = bytesParaHex(b58.corpo.subarray(0, 4));
        const privadas = ['0488ade4', '049d7878', '04b2430c', '04358394', '044a4e28', '045f18bc', '0295b005', '02aa7a99'];
        if (privadas.indexOf(v) >= 0) return aviso('segredo', AVISO_SEGREDO[0], AVISO_SEGREDO[1]);
        return aviso(
          'xpub',
          'Isso é uma chave pública estendida (xpub)',
          'O verificador analisa um endereço por vez. Evite colar a xpub em sites: quem tem a xpub enxerga todos os endereços e todas as chaves públicas da carteira.',
        );
      }
      return aviso(
        'outra_rede',
        'Por enquanto só Bitcoin',
        'O texto tem formato válido, mas não é um endereço da rede principal do Bitcoin. Pode ser de outra moeda.',
      );
    }
    const bruto = base58Decodificar(s);
    if (bruto && bruto.length === 32 && s.length >= 32 && s.length <= 44) {
      return aviso(
        'solana',
        'Por enquanto só Bitcoin',
        'Isso parece um endereço de Solana. Na Solana, o endereço de uma carteira comum é a própria chave pública.',
      );
    }
    return invalido('checksum');
  }

  return invalido('formato');
}

// ---------------------------------------------------------------------------
// Fatos on-chain (formato Esplora: mempool.space, blockstream.info)
// ---------------------------------------------------------------------------

function inteiroNaoNegativo(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && Math.floor(v) === v;
}

// Recebe o JSON de /api/address/{endereço} e devolve os fatos derivados.
// Lança Error se o formato não for o esperado.
export function fatosDeEsplora(tipo, json) {
  if (!TIPOS[tipo]) throw new Error('tipo desconhecido');
  const c = json && json.chain_stats;
  const m = json && json.mempool_stats;
  const campos = ['funded_txo_count', 'funded_txo_sum', 'spent_txo_count', 'spent_txo_sum'];
  if (!c || !m) throw new Error('resposta sem chain_stats/mempool_stats');
  for (const campo of campos) {
    if (!inteiroNaoNegativo(c[campo]) || !inteiroNaoNegativo(m[campo])) {
      throw new Error('campo inválido na resposta: ' + campo);
    }
  }
  const recebido = c.funded_txo_sum + m.funded_txo_sum;
  const gasto = c.spent_txo_sum + m.spent_txo_sum;
  const saldo = Math.max(0, recebido - gasto);
  const recebimentos = c.funded_txo_count + m.funded_txo_count;
  const gastos = c.spent_txo_count + m.spent_txo_count;
  const expostaPorDesenho = !TIPOS[tipo].comHash;
  const chaveExposta = expostaPorDesenho || gastos > 0;
  return {
    saldo,
    recebido,
    recebimentos,
    gastos,
    gastoPendente: m.spent_txo_count > 0,
    entradaPendente: m.funded_txo_count > 0,
    expostaPorDesenho,
    chaveExposta,
    recebeuMaisDeUmaVez: recebimentos > 1,
    saldoAtrasDeChaveExposta: chaveExposta && saldo > 0,
  };
}

// Mesma chave em P2PK. Um endereço Legacy (1…) é o hash de uma chave pública. Nos primeiros
// anos, a mesma chave costumava receber em P2PK (chave crua no script, sem hash), e as APIs
// Esplora guardam essas saídas fora do endereço 1…. A blockchain.com junta as duas no mesmo
// endereço. Se ela mostra mais recebido do que a Esplora, a diferença veio em P2PK (ou num
// multisig antigo com a mesma chave): a chave pública já está na blockchain.
// jsonBc: o objeto do endereço em blockchain.info/balance?active={endereço} (mesmos campos de /rawaddr); fatos: fatosDeEsplora do mesmo endereço.
// Devolve { detectada, recebido, saldo } em satoshis. Lança Error se o formato não for o esperado.
export function mesmaChaveEmP2pk(jsonBc, fatos) {
  if (!fatos || !inteiroNaoNegativo(fatos.recebido) || !inteiroNaoNegativo(fatos.saldo)) throw new Error('fatos inválidos');
  const tr = jsonBc && jsonBc.total_received;
  const fb = jsonBc && jsonBc.final_balance;
  if (!inteiroNaoNegativo(tr) || !inteiroNaoNegativo(fb)) throw new Error('resposta da blockchain.com sem total_received/final_balance');
  const recebido = tr - fatos.recebido;
  if (recebido <= 0) return { detectada: false, recebido: 0, saldo: 0 };
  return { detectada: true, recebido, saldo: Math.max(0, fb - fatos.saldo) };
}

// scriptPubKey de um P2PK (para consultar por scripthash quando a API não aceita a chave crua)
export function scriptHashP2pk(chaveHex) {
  const chave = hexParaBytes(chaveHex);
  if (!chave || (chave.length !== 33 && chave.length !== 65)) return null;
  const script = new Uint8Array(chave.length + 2);
  script[0] = chave.length;
  script.set(chave, 1);
  script[script.length - 1] = 0xac; // OP_CHECKSIG
  return bytesParaHex(sha256(script));
}

// ---------------------------------------------------------------------------
// Script revelado em gastos de P2SH / P2WSH
// ---------------------------------------------------------------------------

function numeroPushnum(token) {
  const m = /^OP_PUSHNUM_(\d{1,2})$/.exec(token || '');
  if (!m) return 0;
  const n = Number(m[1]);
  return n >= 1 && n <= 16 ? n : 0;
}

// Interpreta o asm (formato Esplora) de um redeem script / witness script.
// Devolve { m:'multi', k, n } | { m:'single', aninhado } | { m:'wsh' } | { m:'unk' }
export function analisarScriptAsm(asm) {
  if (typeof asm !== 'string') return { m: 'unk' };
  const t = asm.trim().split(/\s+/).filter(Boolean);
  if (t.length === 0) return { m: 'unk' };

  // SegWit aninhado de chave única: OP_0 <hash de 20 bytes>
  if (t.length === 3 && t[0] === 'OP_0' && t[1] === 'OP_PUSHBYTES_20' && /^[0-9a-fA-F]{40}$/.test(t[2])) {
    return { m: 'single', aninhado: true };
  }
  // P2WSH aninhado: o script de verdade está no witness
  if (t.length === 3 && t[0] === 'OP_0' && t[1] === 'OP_PUSHBYTES_32' && /^[0-9a-fA-F]{64}$/.test(t[2])) {
    return { m: 'wsh' };
  }
  // chave única direta: <chave> OP_CHECKSIG
  if (t.length === 3 && t[2] === 'OP_CHECKSIG' && chaveNoAsm(t[0], t[1])) {
    return { m: 'single', aninhado: false };
  }
  // multisig: OP_PUSHNUM_k <chave>... OP_PUSHNUM_n OP_CHECKMULTISIG
  if (t.length >= 5 && t[t.length - 1] === 'OP_CHECKMULTISIG') {
    const k = numeroPushnum(t[0]);
    const n = numeroPushnum(t[t.length - 2]);
    const meio = t.slice(1, t.length - 2);
    if (k && n && k <= n && meio.length === n * 2) {
      for (let i = 0; i < meio.length; i += 2) {
        if (!chaveNoAsm(meio[i], meio[i + 1])) return { m: 'unk' };
      }
      return { m: 'multi', k, n };
    }
  }
  return { m: 'unk' };
}

function chaveNoAsm(push, hex) {
  if (push === 'OP_PUSHBYTES_33') return /^0[23][0-9a-fA-F]{64}$/.test(hex || '');
  if (push === 'OP_PUSHBYTES_65') return /^04[0-9a-fA-F]{128}$/.test(hex || '');
  return false;
}

// Procura, na primeira página de transações (formato Esplora), um input que gaste do endereço
// e lê o script revelado. Nunca lança: na dúvida devolve { m:'unk' }.
export function detectarScript(tipo, endereco, txs) {
  try {
    if (tipo !== 'p2sh' && tipo !== 'p2wsh') return { m: 'none' };
    if (!Array.isArray(txs)) return { m: 'unk' };
    for (const tx of txs) {
      const vins = tx && Array.isArray(tx.vin) ? tx.vin : [];
      for (const vin of vins) {
        if (!vin || !vin.prevout || vin.prevout.scriptpubkey_address !== endereco) continue;
        if (tipo === 'p2wsh') return semWsh(analisarScriptAsm(vin.inner_witnessscript_asm));
        const redeem = analisarScriptAsm(vin.inner_redeemscript_asm);
        if (redeem.m === 'wsh') return semWsh(analisarScriptAsm(vin.inner_witnessscript_asm));
        return redeem;
      }
    }
    // nenhum gasto nas transações lidas: o script foi revelado, mas num gasto mais antigo
    return { m: 'unk', longe: true };
  } catch (e) {
    return { m: 'unk' };
  }
}

function semWsh(r) {
  return r.m === 'wsh' ? { m: 'unk' } : r;
}

export function rotuloScript(script) {
  if (!script) return '';
  if (script.m === 'multi') return 'multisig ' + script.k + '-de-' + script.n;
  if (script.m === 'single') return script.aninhado ? 'chave única (SegWit aninhado)' : 'chave única';
  if (script.m === 'unk') return script.longe ? 'revelado num gasto antigo, não lido' : 'script não identificado';
  return '';
}

// ---------------------------------------------------------------------------
// Formatação
// ---------------------------------------------------------------------------

export function formatarBTC(sats) {
  const v = Math.max(0, Math.floor(Number(sats) || 0));
  const inteiro = Math.floor(v / 1e8);
  const fracao = String(v % 1e8).padStart(8, '0').replace(/0+$/, '');
  const inteiroTxt = String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return inteiroTxt + (fracao ? ',' + fracao : '') + ' BTC';
}

// Faixa de saldo usada no resumo: 0 = zero; 1 = menos de 0,1 BTC; 2 = de 0,1 a 10 BTC; 3 = mais de 10 BTC
export function faixaSaldo(sats) {
  if (!(sats > 0)) return 0;
  if (sats < 10000000) return 1;
  if (sats <= 1000000000) return 2;
  return 3;
}

export const FAIXAS_TEXTO = ['zero', 'menos de 0,1 BTC', 'entre 0,1 e 10 BTC', 'mais de 10 BTC'];

function vezes(n) {
  return n === 1 ? '1 vez' : n + ' vezes';
}

// ---------------------------------------------------------------------------
// Motor de veredito
// ---------------------------------------------------------------------------

export const NIVEIS = {
  protegido: { status: 'ok', rotulo: 'Protegido por hash' },
  exposta_sem_saldo: { status: 'atencao', rotulo: 'Exposta, sem saldo' },
  exposta_com_saldo: { status: 'risco', rotulo: 'Exposta com saldo' },
  desenho_sem_saldo: { status: 'atencao', rotulo: 'Exposta por desenho, sem saldo' },
  offline_hash: { status: 'neutro', rotulo: 'Depende do histórico' },
  offline_desenho: { status: 'atencao', rotulo: 'Exposta por desenho' },
};

export const ROTULOS_STATUS = { ok: 'OK', atencao: 'Atenção', risco: 'Risco', neutro: 'Informativo' };

export const SIGNIFICADO = [
  '"Exposta" quer dizer que a chave pública do endereço pode ser vista por qualquer pessoa na blockchain. Isso só vira problema se alguém conseguir quebrar curvas elípticas de 256 bits.',
  'Ninguém mostrou isso publicamente. Hoje ninguém consegue tirar moedas de um endereço só por conhecer a chave pública.',
  'Este site mede exposição. Ele não detecta ataque nem invasão, e nada aqui é recomendação de investimento.',
];

export const AUTOEXAME = [
  {
    id: 'xpub',
    texto: 'Compartilhei a chave pública estendida (xpub, ypub ou zpub) com um serviço, ou uso um aplicativo de carteira que consulta o servidor de outra pessoa.',
    detalhe: 'Quem tem a xpub conhece todas as chaves públicas da carteira. E com a xpub mais uma única chave privada filha quebrada (derivação não hardened), dá para calcular a chave-mãe e todas as irmãs.',
  },
  {
    id: 'assinatura',
    texto: 'Assinei uma mensagem com este endereço (prova de posse, login, cadastro em airdrop).',
    detalhe: 'A assinatura revela a chave pública, mesmo sem nenhum gasto.',
  },
  {
    id: 'fork',
    texto: 'Gastei moedas da mesma chave num fork (Bitcoin Cash, Bitcoin SV e outros).',
    detalhe: 'O gasto no fork publicou a mesma chave pública na outra blockchain.',
  },
  {
    id: 'outro_formato',
    texto: 'Usei a mesma chave em outro formato de endereço (por exemplo Legacy e SegWit da mesma chave) e já gastei por lá.',
    detalhe: 'Cada formato gera um endereço diferente, mas a chave pública revelada no gasto é a mesma. Carteiras antigas e chaves importadas costumam ter esse caso.',
  },
  {
    id: 'lightning',
    texto: 'Usei a chave num canal Lightning, ou compartilhei PSBTs ou descriptors da carteira.',
    detalhe: 'Esses protocolos e arquivos carregam chaves públicas. Quem recebeu, conhece.',
  },
];

export const AUTOEXAME_NOTA =
  'Se algum item se aplica, trate a chave como exposta, mesmo que o veredito diga "Protegido por hash".';

// Normaliza fatos reais (ou a ausência deles) para a entrada do motor.
// classif: retorno ok de classificarEndereco; fatos: retorno de fatosDeEsplora ou null (modo offline);
// script: retorno de detectarScript ou null.
// mesmaChave (só p2pkh): retorno de mesmaChaveEmP2pk, ou { erro: true } se a conferência falhou, ou null.
export function normalizar(tipo, fatos, script, mesmaChave) {
  const info = TIPOS[tipo];
  if (!info) throw new Error('tipo desconhecido: ' + tipo);
  const porDesenho = !info.comHash;
  if (!fatos) {
    return { tipo, offline: true, porDesenho, exposta: porDesenho ? true : null, script: { m: 'none' } };
  }
  const emP2pk = tipo === 'p2pkh' && !!(mesmaChave && mesmaChave.detectada);
  const exposta = porDesenho || fatos.gastos > 0 || emP2pk;
  const saldoTotal = fatos.saldo + (emP2pk ? mesmaChave.saldo : 0);
  let s = { m: 'none' };
  if (info.deScript && fatos.gastos > 0) s = script && script.m && script.m !== 'none' ? script : { m: 'unk' };
  return {
    tipo,
    offline: false,
    porDesenho,
    exposta,
    gastou: fatos.gastos > 0,
    saldoPositivo: saldoTotal > 0,
    faixa: faixaSaldo(saldoTotal),
    recebeuMaisDeUmaVez: fatos.recebimentos > 1,
    pendente: !!fatos.gastoPendente,
    script: s,
    // valores exatos, só para o texto exibido no navegador
    saldoTexto: formatarBTC(saldoTotal),
    recebimentos: fatos.recebimentos,
    gastos: fatos.gastos,
    chaveEmP2pk: emP2pk,
    saldoEnderecoTexto: formatarBTC(fatos.saldo),
    saldoP2pkTexto: emP2pk ? formatarBTC(mesmaChave.saldo) : '',
  };
}

export function nivelDoVeredito(n) {
  if (n.offline) return n.porDesenho ? 'offline_desenho' : 'offline_hash';
  if (!n.exposta) return 'protegido';
  if (n.saldoPositivo) return 'exposta_com_saldo';
  return n.porDesenho ? 'desenho_sem_saldo' : 'exposta_sem_saldo';
}

function fraseVeredito(n, nivel) {
  const info = TIPOS[n.tipo];
  const oQue = info.deScript ? 'o script e as chaves dele não foram revelados por ele' : 'a chave pública não foi revelada por ele';
  const saldo = n.saldoTexto ? n.saldoTexto : 'saldo';
  const pend = n.pendente
    ? ' Há uma transação de saída que ainda não confirmou: até a confirmação, as moedas dela ficam na janela de exposição.'
    : '';
  if (n.chaveEmP2pk) {
    const base = 'A chave pública deste endereço já está na blockchain: a mesma chave recebeu moedas no formato P2PK, que grava a chave crua, sem hash. Era o formato comum de 2009 a 2011.';
    if (nivel === 'exposta_com_saldo') {
      return base + ' Há ' + saldo + ' atrás dela (' + n.saldoEnderecoTexto + ' neste endereço e ' + n.saldoP2pkTexto + ' em P2PK).' + pend;
    }
    return base + ' O saldo é zero, então não há nada atrás dela agora. Não receba de novo neste endereço.' + pend;
  }
  switch (nivel) {
    case 'protegido':
      return 'Nenhum gasto saiu deste endereço, então ' + oQue + ': aqui a rede só conhece o hash.';
    case 'exposta_sem_saldo':
      return 'A chave pública já apareceu num gasto, mas o saldo é zero: não há nada parado atrás dela agora. Não receba de novo neste endereço.' + pend;
    case 'exposta_com_saldo':
      if (n.tipo === 'p2tr') return 'No Taproot a chave pública faz parte do próprio endereço, e há ' + saldo + ' guardado nele.' + pend;
      if (n.tipo === 'p2pk') return 'Uma chave pública crua fica visível desde o primeiro depósito, e há ' + saldo + ' nela.' + pend;
      return 'A chave pública já apareceu num gasto e ainda há ' + saldo + ' parado atrás dela.' + pend;
    case 'desenho_sem_saldo':
      if (n.tipo === 'p2tr') return 'No Taproot a chave pública faz parte do próprio endereço. O saldo é zero, então não há nada atrás dela agora.' + pend;
      return 'Uma chave pública crua fica visível por definição. O saldo é zero, então não há nada atrás dela agora.' + pend;
    case 'offline_hash':
      return 'Não deu para consultar a rede, então a resposta vem só do tipo de endereço. Se você nunca enviou a partir dele, a chave está protegida por hash. Se já enviou, ela está exposta.';
    case 'offline_desenho':
      return 'Não deu para consultar a rede, então a resposta vem só do tipo de endereço. Neste tipo a chave pública fica visível assim que o endereço é conhecido. Se houver saldo, ele está atrás de uma chave exposta.';
    default:
      return '';
  }
}

function criterio(id, pergunta, status, porque, rotulo) {
  return { id, pergunta, status, rotuloStatus: rotulo || ROTULOS_STATUS[status], porque };
}

function criterios(n) {
  const info = TIPOS[n.tipo];
  const lista = [];
  const SEM_DADO = 'Sem dado';

  // a
  if (info.comHash) {
    lista.push(criterio('a', 'O tipo de endereço esconde a chave atrás de um hash?', 'ok',
      'Sim. O endereço contém só um hash de ' + info.hashBits + ' bits ' + (info.deScript ? 'do script, não o script nem as chaves dele.' : 'da chave pública, não a chave.')));
  } else if (n.tipo === 'p2tr') {
    lista.push(criterio('a', 'O tipo de endereço esconde a chave atrás de um hash?', 'atencao',
      'Não. O endereço Taproot contém a própria chave pública.'));
  } else {
    lista.push(criterio('a', 'O tipo de endereço esconde a chave atrás de um hash?', 'atencao',
      'Não. Uma chave pública crua não tem hash nenhum na frente.'));
  }

  // b
  const pB = 'A chave pública já foi revelada por um gasto?';
  if (n.porDesenho) {
    lista.push(criterio('b', pB, 'atencao', 'Nem precisa de gasto: a chave já está visível no próprio endereço.'));
  } else if (n.offline) {
    lista.push(criterio('b', pB, 'neutro', 'Sem consulta à rede não dá para saber. Se você já enviou a partir dele, sim.', SEM_DADO));
  } else if (n.chaveEmP2pk && !n.gastou) {
    lista.push(criterio('b', pB, 'atencao',
      'Sim, por outro caminho. Nenhum gasto saiu deste endereço, mas a mesma chave recebeu moedas em P2PK, formato que deixa a chave pública visível desde o depósito.'));
  } else if (n.gastou) {
    const qtd = typeof n.gastos === 'number' ? (n.gastos === 1 ? 'Já saiu 1 gasto daqui' : 'Já saíram ' + n.gastos + ' gastos daqui') : 'Já saiu gasto daqui';
    lista.push(criterio('b', pB, 'atencao',
      'Sim. ' + qtd + ', e todo gasto mostra ' + (info.deScript ? 'o script e as chaves usadas' : 'a chave pública') + ' na blockchain.'));
  } else {
    lista.push(criterio('b', pB, 'ok', 'Não. Nenhum gasto saiu deste endereço.'));
  }

  // c
  const pC = 'Há saldo parado atrás de uma chave exposta?';
  if (n.offline) {
    lista.push(criterio('c', pC, 'neutro', 'Sem consulta à rede não dá para ver o saldo.', SEM_DADO));
  } else if (n.exposta && n.saldoPositivo) {
    lista.push(criterio('c', pC, 'risco', 'Sim. Há ' + (n.saldoTexto || 'saldo') + ' atrás de uma chave que já está visível.'));
  } else if (n.exposta) {
    lista.push(criterio('c', pC, 'ok', 'Não. O saldo é zero.'));
  } else if (n.saldoPositivo) {
    lista.push(criterio('c', pC, 'ok', 'Não. Há saldo, mas a chave não foi revelada.'));
  } else {
    lista.push(criterio('c', pC, 'ok', 'Não. A chave não foi revelada e o saldo é zero.'));
  }

  // d
  const pD = 'O endereço foi reutilizado (recebeu mais de uma vez)?';
  if (n.offline) {
    lista.push(criterio('d', pD, 'neutro', 'Sem consulta à rede não dá para contar os recebimentos.', SEM_DADO));
  } else if (n.recebeuMaisDeUmaVez) {
    const qtd = typeof n.recebimentos === 'number' ? 'Sim, recebeu ' + vezes(n.recebimentos) + '.' : 'Sim, recebeu mais de uma vez.';
    lista.push(criterio('d', pD, 'atencao', n.exposta
      ? qtd + ' Com a chave já visível, todo novo recebimento fica atrás de chave exposta.'
      : qtd + ' A chave segue protegida, mas no primeiro gasto ela aparece e vale para tudo o que continuar no endereço.'));
  } else {
    const qtd = typeof n.recebimentos === 'number' ? (n.recebimentos === 0 ? ' Ainda não recebeu nada.' : ' Recebeu uma vez só.') : '';
    lista.push(criterio('d', pD, 'ok', 'Não.' + qtd));
  }

  // e
  const pE = 'Há transação saindo ainda não confirmada?';
  if (n.offline) {
    lista.push(criterio('e', pE, 'neutro', 'Sem consulta à rede não dá para ver a mempool.', SEM_DADO));
  } else if (n.pendente) {
    lista.push(criterio('e', pE, 'atencao',
      'Sim. A chave fica visível na mempool e as moedas só mudam de dono na confirmação. É uma janela de exposição de minutos, ou de horas se a taxa for baixa.'));
  } else {
    lista.push(criterio('e', pE, 'ok', 'Não. Nenhuma saída pendente na mempool.'));
  }

  // f
  const pF = 'O script usa várias chaves (multisig)?';
  const s = n.script || { m: 'none' };
  if (n.tipo === 'p2tr') {
    lista.push(criterio('f', pF, 'neutro',
      'No Taproot não há esse ganho: quem quebrar a chave que está no endereço gasta sozinho, mesmo que por trás exista um multisig agregado (MuSig).'));
  } else if (!info.deScript) {
    lista.push(criterio('f', pF, 'neutro', 'Não. Este tipo usa uma chave só, então o custo de ataque é o de uma chave.'));
  } else if (n.offline) {
    lista.push(criterio('f', pF, 'neutro', 'Sem consulta à rede não dá para saber. O script só aparece depois de um gasto.', SEM_DADO));
  } else if (s.m === 'multi' && s.k >= 2) {
    lista.push(criterio('f', pF, 'ok',
      'Sim, multisig ' + s.k + '-de-' + s.n + '. Um atacante teria de quebrar ' + s.k + ' chaves, o que multiplica o custo do ataque por ' + s.k + '. Ajuda de forma linear; não torna imune.'));
  } else if (s.m === 'multi') {
    lista.push(criterio('f', pF, 'atencao',
      'É um multisig 1-de-' + s.n + ': basta quebrar uma das chaves, então não há ganho.'));
  } else if (s.m === 'single') {
    lista.push(criterio('f', pF, 'neutro',
      'Não. O script revelado usa uma chave só' + (s.aninhado ? ' (SegWit aninhado)' : '') + ', então o custo de ataque é o de uma chave.'));
  } else if (s.m === 'unk') {
    lista.push(criterio('f', pF, 'neutro', s.longe
      ? 'O script já foi revelado, mas num gasto antigo, fora das transações mais recentes que este site lê. Não deu para saber se é multisig.'
      : 'O script já foi revelado, mas não deu para identificar o formato dele.', SEM_DADO));
  } else {
    lista.push(criterio('f', pF, 'neutro',
      'Só dá para saber no primeiro gasto. Até lá o script fica escondido atrás do hash. Num multisig k-de-n, um atacante teria de quebrar k chaves: o custo é multiplicado por k, sem tornar imune.'));
  }
  return lista;
}

const REC = {
  mover: (n) => ({
    id: 'mover',
    titulo: 'Mova o saldo para um endereço novo',
    texto: 'Use um endereço que nunca gastou, de um tipo protegido por hash: SegWit nativo (bc1q…)' +
      (n.script && n.script.m === 'multi' ? ' ou, para manter o multisig, P2WSH' : ' ou, para multisig, P2WSH') +
      '. Mova o saldo inteiro numa transação só, sem deixar troco no endereço exposto.',
  }),
  moverSe: () => ({
    id: 'mover',
    titulo: 'Se você já enviou a partir deste endereço e ainda há saldo nele, mova o saldo',
    texto: 'Use um endereço novo, que nunca gastou, de um tipo protegido por hash: SegWit nativo (bc1q…) ou, para multisig, P2WSH. Mova tudo numa transação só, sem deixar troco no endereço antigo.',
  }),
  moverDesenhoSe: () => ({
    id: 'mover',
    titulo: 'Se houver saldo neste endereço, mova para um tipo protegido por hash',
    texto: 'Use um endereço novo, que nunca gastou: SegWit nativo (bc1q…) ou, para multisig, P2WSH. Mova tudo numa transação só.',
  }),
  pendente: () => ({
    id: 'pendente',
    titulo: 'Acompanhe a transação pendente até confirmar',
    texto: 'Se ela ficar parada por taxa baixa, acelere pela própria carteira (RBF ou CPFP) em vez de deixar horas na mempool.',
  }),
  aposentar: () => ({
    id: 'aposentar',
    titulo: 'Não receba mais neste endereço',
    texto: 'A chave dele já é pública. Qualquer valor novo que chegar aqui fica atrás de chave exposta. Gere um endereço novo para cada recebimento.',
  }),
  naoReutilizar: () => ({
    id: 'nao_reutilizar',
    titulo: 'Não reutilize endereços',
    texto: 'Um recebimento, um gasto. Depois de gastar, aposente o endereço e receba num novo.',
  }),
  taproot: () => ({
    id: 'taproot',
    titulo: 'Evite guardar reserva de longo prazo em Taproot (bc1p) por enquanto',
    texto: 'O Taproot publica a chave pública já no depósito. Para guardar por anos, prefira um tipo protegido por hash, como SegWit nativo (bc1q…).',
  }),
  p2pk: () => ({
    id: 'p2pk',
    titulo: 'Não receba em chave pública crua',
    texto: 'Esse formato deixa a chave visível desde o depósito. Use um endereço protegido por hash, como SegWit nativo (bc1q…).',
  }),
  multisig: () => ({
    id: 'multisig',
    titulo: 'Para valores altos, considere multisig em P2WSH',
    texto: 'Fica protegido por hash enquanto não gasta. Depois de um gasto, um atacante ainda teria de quebrar várias chaves em vez de uma.',
  }),
  xpub: () => ({
    id: 'xpub',
    titulo: 'Trate a xpub como dado sensível',
    texto: 'Quem tem a xpub conhece as chaves públicas de todos os seus endereços, mesmo os que nunca gastaram. Prefira consultar saldo pelo seu próprio node ou servidor Electrum.',
  }),
  gastarTudo: () => ({
    id: 'gastar_tudo',
    titulo: 'Quando for gastar de um endereço protegido, gaste tudo de uma vez',
    texto: 'No gasto a chave fica visível até a confirmação. Envie o saldo inteiro, com taxa adequada, e não deixe a transação parada por horas na mempool.',
  }),
  migracao: () => ({
    id: 'migracao',
    titulo: 'Acompanhe a migração para assinaturas pós-quânticas',
    texto: 'Para adotar esse tipo de assinatura o Bitcoin precisa de uma mudança de regras, e cada usuário terá de mover as próprias moedas. Desconfie de "carteira à prova de quântico" e de qualquer pessoa ou site que peça sua seed para "migrar": é golpe.',
  }),
};

function recomendacoes(n, nivel) {
  const prioridade = [];
  const geral = [];
  const usados = {};
  const p = (r) => { if (!usados[r.id]) { usados[r.id] = 1; prioridade.push(Object.assign({ prioridade: true }, r)); } };
  const g = (r) => { if (!usados[r.id]) { usados[r.id] = 1; geral.push(Object.assign({ prioridade: false }, r)); } };

  switch (nivel) {
    case 'exposta_com_saldo':
      p(REC.mover(n));
      if (n.pendente) p(REC.pendente());
      p(REC.aposentar());
      if (n.tipo === 'p2tr') p(REC.taproot());
      if (n.tipo === 'p2pk') p(REC.p2pk());
      break;
    case 'exposta_sem_saldo':
      p(REC.aposentar());
      if (n.pendente) p(REC.pendente());
      break;
    case 'desenho_sem_saldo':
      p(n.tipo === 'p2tr' ? REC.taproot() : REC.p2pk());
      if (n.pendente) p(REC.pendente());
      break;
    case 'protegido':
      p(REC.gastarTudo());
      if (n.recebeuMaisDeUmaVez) p(REC.naoReutilizar());
      break;
    case 'offline_hash':
      p(REC.moverSe());
      break;
    case 'offline_desenho':
      p(REC.moverDesenhoSe());
      p(n.tipo === 'p2tr' ? REC.taproot() : REC.p2pk());
      break;
    default:
      break;
  }
  g(REC.naoReutilizar());
  g(REC.taproot());
  g(REC.multisig());
  g(REC.xpub());
  g(REC.gastarTudo());
  g(REC.migracao());
  return prioridade.concat(geral);
}

// Motor: entrada normalizada -> veredito, critérios e recomendações. Função pura.
export function avaliar(n) {
  const nivel = nivelDoVeredito(n);
  const base = NIVEIS[nivel];
  const veredito = {
    nivel,
    status: base.status,
    rotulo: base.rotulo,
    rotuloStatus: nivel === 'offline_hash' ? 'Sem dado' : ROTULOS_STATUS[base.status],
    frase: fraseVeredito(n, nivel),
    ressalva: nivel === 'protegido'
      ? 'A chave vai aparecer no momento em que você gastar, e fica visível durante os minutos até a transação confirmar.'
      : '',
  };
  return { veredito, criterios: criterios(n), recomendacoes: recomendacoes(n, nivel) };
}

// Parâmetros de /api/resumo. Nunca incluem o endereço nem valores exatos.
// Ordem fixa: a mesma combinação gera sempre a mesma URL (cache de borda).
export function parametrosResumo(n) {
  if (!n || n.offline) return null;
  const s = n.script || { m: 'none' };
  let q = 'v=1&t=' + n.tipo + '&e=' + (n.exposta ? 1 : 0) + '&s=' + (n.faixa || 0) +
    '&r=' + (n.recebeuMaisDeUmaVez ? 1 : 0) + '&p=' + (n.pendente ? 1 : 0) + '&m=' + s.m;
  if (s.m === 'multi') q += '&k=' + s.k + '&n=' + s.n;
  return q;
}

// Relatório completo para a página.
// classif: retorno ok de classificarEndereco; fatos: fatosDeEsplora(...) ou null (offline);
// script: detectarScript(...) ou null; fonte: 'mempool.space' | 'blockstream.info' | null
// mesmaChave (só p2pkh): mesmaChaveEmP2pk(...), { erro: true } se a conferência falhou, ou null.
export function montarRelatorio(classif, fatos, script, fonte, mesmaChave) {
  if (!classif || classif.status !== 'ok') throw new Error('classificação inválida');
  const tipo = classif.tipo;
  const info = TIPOS[tipo];
  const n = normalizar(tipo, fatos, script, mesmaChave);
  const av = avaliar(n);
  const NC = 'não consultado';

  const listaFatos = [{ rotulo: 'Tipo', valor: info.nome }];
  if (fatos) {
    listaFatos.push({ rotulo: 'Saldo', valor: formatarBTC(fatos.saldo) });
    listaFatos.push({ rotulo: 'Recebimentos', valor: String(fatos.recebimentos) });
    listaFatos.push({ rotulo: 'Gastos', valor: String(fatos.gastos) });
    listaFatos.push({
      rotulo: 'Transação pendente',
      valor: fatos.gastoPendente ? 'Sim, de saída' : (fatos.entradaPendente ? 'Sim, só de entrada' : 'Não'),
    });
    if (n.script.m !== 'none') listaFatos.push({ rotulo: 'Script revelado', valor: rotuloScript(n.script) });
    if (tipo === 'p2pkh' && mesmaChave) {
      listaFatos.push({
        rotulo: 'Mesma chave em P2PK',
        valor: mesmaChave.erro ? 'não conferido'
          : mesmaChave.detectada ? 'Sim: ' + formatarBTC(mesmaChave.recebido) + ' recebidos, ' + formatarBTC(mesmaChave.saldo) + ' de saldo'
          : 'Não',
      });
    }
  } else {
    listaFatos.push({ rotulo: 'Saldo', valor: NC });
    listaFatos.push({ rotulo: 'Recebimentos', valor: NC });
    listaFatos.push({ rotulo: 'Gastos', valor: NC });
    listaFatos.push({ rotulo: 'Transação pendente', valor: NC });
  }
  listaFatos.push({
    rotulo: 'Tamanho do hash',
    valor: info.hashBits ? info.hashBits + ' bits' : 'nenhum (a chave está no endereço)',
  });
  const conferiuBc = tipo === 'p2pkh' && mesmaChave && !mesmaChave.erro;
  listaFatos.push({ rotulo: 'Fonte dos dados', valor: fatos ? (fonte || 'API pública') + (conferiuBc ? ' e blockchain.com' : '') : 'nenhuma (modo offline)' });

  const notas = [];
  if (!fatos) {
    notas.push('Modo offline: não foi possível consultar mempool.space nem blockstream.info a partir do seu navegador. O relatório abaixo usa só o formato do endereço. Tente de novo mais tarde para ver saldo e gastos.');
  }
  const notaP2pk = tipo === 'p2pkh' && fatos && mesmaChave && mesmaChave.erro
    ? 'Não deu para conferir se a mesma chave também recebeu em P2PK, formato dos primeiros anos que grava a chave sem hash. Se esta chave minerou ou recebeu bitcoin antes de 2012, cole a chave pública aqui para checar.'
    : '';
  if (notaP2pk) {
    notas.push('Não deu para conferir se a mesma chave também recebeu em P2PK, formato dos primeiros anos que grava a chave sem hash. Se esta chave minerou ou recebeu bitcoin antes de 2012, cole a chave pública aqui para checar.');
  }
  if (tipo === 'p2pk') {
    notas.push('A consulta cobre só as saídas pagas diretamente a esta chave (P2PK). A mesma chave pode ter endereços de outros tipos, que não entram aqui.');
  }

  return {
    versao: 1,
    endereco: classif.endereco,
    tipo,
    tipoNome: info.nome,
    offline: !fatos,
    veredito: av.veredito,
    chaveEmP2pk: !!n.chaveEmP2pk,
    saldoTotalTexto: n.saldoTexto || '',
    notaP2pk,
    significado: SIGNIFICADO.slice(),
    notas,
    fatos: listaFatos,
    criterios: av.criterios,
    autoexame: AUTOEXAME.map((x) => Object.assign({}, x)),
    autoexameNota: AUTOEXAME_NOTA,
    recomendacoes: av.recomendacoes,
    resumoParams: parametrosResumo(n),
  };
}

// Versão em texto puro, para o botão "Copiar relatório".
// marcados: ids dos itens de autoexame assinalados; resumo: texto do resumo por IA, se houver.
export function relatorioTexto(rel, marcados, resumo) {
  const L = [];
  L.push('Exposição do endereço de Bitcoin');
  L.push(rel.endereco);
  L.push('');
  L.push('Veredito: ' + rel.veredito.rotulo + ' [' + rel.veredito.rotuloStatus + ']');
  L.push(rel.veredito.frase);
  if (rel.veredito.ressalva) L.push(rel.veredito.ressalva);
  for (const nota of rel.notas) L.push(nota);
  if (resumo) {
    L.push('');
    L.push('Resumo em linguagem simples (gerado por IA)');
    L.push(resumo);
  }
  L.push('');
  L.push('O que isso significa');
  for (const p of rel.significado) L.push(p);
  L.push('');
  L.push('Fatos do endereço');
  for (const f of rel.fatos) L.push('- ' + f.rotulo + ': ' + f.valor);
  L.push('');
  L.push('Critérios avaliados');
  for (const c of rel.criterios) L.push('- [' + c.rotuloStatus + '] ' + c.pergunta + ' ' + c.porque);
  L.push('');
  L.push('O que o site não consegue ver');
  const set = marcados || [];
  for (const a of rel.autoexame) L.push('- [' + (set.indexOf(a.id) >= 0 ? 'x' : ' ') + '] ' + a.texto);
  if (set.length > 0) L.push(rel.autoexameNota);
  L.push('');
  L.push('O que fazer');
  const prio = rel.recomendacoes.filter((r) => r.prioridade);
  const geral = rel.recomendacoes.filter((r) => !r.prioridade);
  let i = 1;
  if (prio.length) {
    L.push('Prioridade para este endereço:');
    for (const r of prio) L.push(i++ + '. ' + r.titulo + '. ' + r.texto);
  }
  if (geral.length) {
    L.push('Higiene geral:');
    for (const r of geral) L.push(i++ + '. ' + r.titulo + '. ' + r.texto);
  }
  return L.join('\n');
}

// ---------------------------------------------------------------------------
// Resposta curta: o que a pessoa vê primeiro. Pergunta fixa, resposta em uma
// ou poucas palavras, um "por quê" de uma linha e a ação principal.
// ---------------------------------------------------------------------------
export function respostaSimples(rel) {
  const v = rel.veredito;
  const saldo = (rel.fatos.find((f) => f.rotulo === 'Saldo') || {}).valor || '';
  const prio = rel.recomendacoes.find((r) => r.prioridade);
  const R = {
    protegido: {
      resposta: 'Sim',
      porque: 'A chave pública deste endereço nunca apareceu na blockchain. Ela fica escondida atrás de um hash até o primeiro gasto.',
      acao: 'Quando for gastar, envie o saldo inteiro de uma vez e não receba mais aqui.',
    },
    exposta_com_saldo: {
      resposta: 'Não',
      porque: 'A chave pública já apareceu na blockchain' + (rel.tipo === 'p2tr' || rel.tipo === 'p2pk' ? ', porque este tipo de endereço a mostra desde o primeiro depósito,' : ' num gasto anterior,') + ' e há ' + saldo + ' atrás dela.',
      acao: 'Mova o saldo inteiro para um endereço novo que nunca enviou nada, de preferência SegWit nativo (bc1q).',
    },
    exposta_sem_saldo: {
      resposta: 'Vazio, mas exposto',
      porque: 'A chave pública já apareceu num gasto. Como o saldo é zero, não há nada em risco agora.',
      acao: 'Não receba mais neste endereço.',
    },
    desenho_sem_saldo: {
      resposta: 'Vazio, mas exposto',
      porque: 'Este tipo de endereço mostra a chave pública desde o primeiro depósito. Como o saldo é zero, não há nada em risco agora.',
      acao: 'Para guardar a longo prazo, prefira um endereço SegWit nativo (bc1q).',
    },
    offline_hash: {
      resposta: 'Depende',
      porque: 'Não conseguimos consultar a blockchain daqui. Se este endereço nunca enviou nada, a chave pública está escondida atrás de um hash.',
      acao: 'Tente de novo no site para ver saldo e gastos.',
    },
    offline_desenho: {
      resposta: 'Não',
      porque: 'Este tipo de endereço mostra a chave pública desde o primeiro depósito.',
      acao: 'Para guardar a longo prazo, prefira um endereço SegWit nativo (bc1q).',
    },
  }[v.nivel];
  if (rel.chaveEmP2pk && v.nivel === 'exposta_com_saldo') {
    R.porque = 'A chave pública deste endereço já está na blockchain: a mesma chave recebeu moedas em P2PK, formato antigo que grava a chave sem hash. Há ' + (rel.saldoTotalTexto || saldo) + ' atrás dela.';
    R.acao = 'Mova tudo, deste endereço e das saídas P2PK da mesma chave, para um endereço novo que nunca enviou nada, de preferência SegWit nativo (bc1q).';
  } else if (rel.chaveEmP2pk && v.nivel === 'exposta_sem_saldo') {
    R.porque = 'A mesma chave recebeu moedas em P2PK, formato antigo que grava a chave sem hash. Como o saldo é zero, não há nada em risco agora.';
  }
  return {
    pergunta: 'Este endereço está protegido?',
    resposta: R.resposta,
    status: v.status,
    porque: R.porque,
    acao: R.acao || (prio ? prio.titulo : ''),
    ressalva: v.nivel === 'protegido'
      ? 'Protegido não é à prova de tudo: no momento do gasto a chave fica visível até a transação confirmar.'
      : 'Exposto só é problema se alguém quebrar a curva do Bitcoin, o que ninguém mostrou até hoje.',
  };
}
