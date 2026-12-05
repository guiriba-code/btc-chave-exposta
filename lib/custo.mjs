/* Modelo de custo de ataque a uma chave de curva elíptica.
   Funções puras: a página (public/custo/index.html) recebe este arquivo embutido pelo build-custo.mjs.
   Convenção: "bits" = bits de segurança, ou seja, o ataque faz 2^bits operações de curva. */

export const HORAS_ANO = 8766;            // 365,25 dias
export const IDADE_UNIVERSO_ANOS = 1.38e10;

/* Bits de segurança de uma curva de n bits sob um ataque de custo 2^(n/divisor).
   divisor 2 = Pollard rho (melhor ataque público hoje); divisor 3 = o boato de dezembro de 2026. */
export function bitsDeSeguranca(nCurva, divisor) {
  return nCurva / divisor;
}

/* GPUs alugadas. O custo não depende de quantas GPUs: mais GPUs só encurtam o prazo. */
export function custoGPU({ bits, opsPorSeg, usdPorHora, nGPUs }) {
  const gpuHoras = Math.pow(2, bits) / opsPorSeg / 3600;
  return {
    gpuHoras,
    custo: gpuHoras * usdPorHora,
    anos: gpuHoras / nGPUs / HORAS_ANO,
  };
}

/* ASICs, medidos contra a rede de mineração do Bitcoin (o único exemplo real de milhões de chips
   repetindo uma operação). Uma operação de curva vale `fator` hashes em energia e tempo.
   - eletricidade: não depende do tamanho da frota;
   - prazo e hardware: dependem de `fracRede` (frota do atacante como fração da rede inteira). */
export function custoASIC({ bits, fator, hashrateEHs, jPorTH, usdPorKWh, fracRede, usdPorTH }) {
  const hashesEquivalentes = Math.pow(2, bits) * fator;
  const kWh = hashesEquivalentes * (jPorTH / 1e12) / 3.6e6;
  const taxa = hashrateEHs * 1e18 * fracRede;                 // hashes equivalentes por segundo
  const segundos = hashesEquivalentes / taxa;
  return {
    kWh,
    eletricidade: kWh * usdPorKWh,
    anos: segundos / 3600 / HORAS_ANO,
    dias: segundos / 86400,
    potenciaGW: hashrateEHs * 1e6 * fracRede * jPorTH / 1e9,  // EH/s → TH/s (×1e6) × J/TH = W
    hardware: hashrateEHs * 1e6 * fracRede * usdPorTH,
  };
}

/* Computador quântico rodando Shor. O custo é quase todo a máquina; cada chave a mais sai barata. */
export function custoQuantico({ qubitsFisicos, usdPorQubit, horasPorChave, vidaUtilAnos, disponibilidade, potenciaMW, usdPorKWh }) {
  const maquina = qubitsFisicos * usdPorQubit;
  const chavesPorAno = HORAS_ANO * disponibilidade / horasPorChave;
  const energiaPorChave = potenciaMW * 1000 * horasPorChave * usdPorKWh;
  return {
    maquina,
    chavesPorAno,
    energiaPorChave,
    amortizadoPorChave: maquina / (vidaUtilAnos * chavesPorAno) + energiaPorChave,
  };
}

/* O que o atacante leva: saldo × preço, com desconto pela queda de preço quando o roubo aparece.
   Num multisig k-de-n é preciso quebrar k chaves, então o custo por alvo é k × o custo por chave. */
export function premio({ btc, precoUSD, queda }) {
  return btc * precoUSD * (1 - queda);
}

export function saldoDeEquilibrio({ custo, precoUSD, queda }) {
  return custo / (precoUSD * (1 - queda));
}

/* ---------- formatação pt-BR ---------- */

const UNIDADES = [[1e12, 'tri'], [1e9, 'bi'], [1e6, 'mi'], [1e3, 'mil']];

function casas(v) { return v >= 100 ? 0 : v >= 10 ? (Number.isInteger(+v.toFixed(1)) ? 0 : 1) : 1; }

function ptNum(v, d) {
  return v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: d });
}

/* 860e9 → "860 bi"; 1.5e9 → "1,5 bi"; 7.6e24 → "7,6 × 10^24" (o chamador troca ^ por <sup>). */
export function numCurto(v) {
  if (!isFinite(v)) return '∞';
  if (v < 0) return '−' + numCurto(-v);
  if (v >= 1e15) {
    let e = Math.floor(Math.log10(v));
    let m = v / Math.pow(10, e);
    if (+m.toFixed(1) >= 10) { m /= 10; e += 1; }
    return ptNum(m, 1) + ' × 10^' + e;
  }
  for (const [lim, nome] of UNIDADES) {
    if (v >= lim * 0.9995) { const x = v / lim; return ptNum(x, casas(x)) + ' ' + nome; }
  }
  if (v >= 1) return ptNum(v, casas(v));
  if (v === 0) return '0';
  return ptNum(v, 2);
}

export function usd(v) { return 'US$ ' + numCurto(v); }

export function tempo(anos) {
  if (!isFinite(anos)) return 'nunca';
  const horas = anos * HORAS_ANO;
  if (horas < 1) return ptNum(Math.max(1, Math.round(horas * 60)), 0) + ' min';
  if (horas < 48) return ptNum(horas, horas < 10 ? 1 : 0) + ' horas';
  const dias = horas / 24;
  if (dias < 60) return ptNum(dias, 0) + ' dias';
  if (anos < 2) return ptNum(dias / 30.44, 0) + ' meses';
  if (anos < IDADE_UNIVERSO_ANOS) return numCurto(anos) + ' anos';
  return numCurto(anos / IDADE_UNIVERSO_ANOS) + ' vezes a idade do universo';
}

/* "78 vezes" / "1,4 vez" / "14%" — razão custo ÷ prêmio em linguagem direta. */
export function razao(r) {
  if (!isFinite(r)) return '∞';
  if (r >= 10) return numCurto(Math.round(r)) + ' vezes';
  if (r >= 2) return ptNum(r, 1) + ' vezes';
  if (r >= 1) return ptNum(r, 1) + (+r.toFixed(1) < 2 ? ' vez' : ' vezes');
  return ptNum(r * 100, r < 0.1 ? 1 : 0) + '%';
}
