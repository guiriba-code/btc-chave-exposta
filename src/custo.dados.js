/* Dados e textos da calculadora. Cada número tem a fonte em NOTAS_CAMPOS ou FONTES.
   PADRAO reproduz o tweet de Charles Guillemet de 5/12/2026, salvo onde a nota diz o contrário.
   Levantamento completo, com ressalvas: research/custo-ataque.md */
const PADRAO = {
  cenario: 'boato',
  bits: 85,
  gpu: { opsPorSeg: 5e9, usdPorHora: 0.40, nGPUs: 1e6 },
  asic: { fatorMin: 100, fatorMax: 1000, hashrateEHs: 895, jPorTH: 17, usdPorKWh: 0.082, fracRede: 1, usdPorTH: 18 },
  q: { qubitsFisicos: 500e3, usdPorQubit: 1000, horasPorChave: 0.38, vidaUtilAnos: 5, disponibilidade: 0.5, potenciaMW: 3 },
  qEstId: 'google',
  alvoId: 'binance', alvoBTC: 248597.59, k: 1, meio: 'ambos',
  precoUSD: 44250, queda: 0,
};

/* Valores medidos em 5/12/2026, para o botão "Usar dados de 5/12". */
const MEDIDO = { precoUSD: 43178, hashrateEHs: 970, jPorTH: 17, usdPorKWh: 0.05 };

/* Saldos: mempool.space em 5/12/2026. Tipo de script e chaves: consulta on-chain (Dune 9251769). */
const ALVOS = [
  { id: 'binance', curto: 'a carteira fria da Binance', nome: 'Maior endereço do Bitcoin: carteira fria da Binance, chave única', frase: 'o maior endereço do Bitcoin, uma carteira fria da Binance', btc: 248597.59, k: 1,
    nota: 'É o alvo do tweet. A chave pública já apareceu na blockchain e o endereço usa uma chave só (P2SH-P2WPKH), não multisig.' },
  { id: 'bitfinex', curto: 'o multisig da Bitfinex', nome: 'Carteira fria da Bitfinex: multisig 3-de-5', frase: 'uma carteira fria da Bitfinex, protegida por multisig 3-de-5', btc: 157010.08, k: 3,
    nota: 'O script já foi revelado. Para gastar, o atacante precisa quebrar 3 das 5 chaves.' },
  { id: 'robinhood', curto: 'um endereço de 140 mil BTC atribuído à Robinhood', nome: 'Endereço de 140 mil BTC atribuído à Robinhood, chave única', frase: 'um endereço de chave única atribuído à Robinhood', btc: 140849.99, k: 1,
    nota: 'SegWit nativo (P2WPKH) que já gastou, então a chave está exposta. A atribuição à Robinhood vem de exploradores de blocos.' },
  { id: 'satoshi', curto: 'uma moeda minerada em 2009', nome: 'Um bloco minerado em 2009: 50 BTC pagos direto a uma chave pública', frase: 'uma das saídas de 50 BTC mineradas em 2009, pagas direto a uma chave pública', btc: 50, k: 1,
    nota: 'O cerca de 1,1 milhão de BTC atribuído a Satoshi está em umas 22 mil saídas desse tipo. Cada uma é uma chave e um ataque separado.' },
  { id: 'livre', curto: 'uma chave com outro saldo', nome: 'Outro saldo', frase: 'a chave escolhida', btc: null, nota: 'Digite o saldo e o número de chaves nos campos abaixo.' },
];

/* Estimativas de ataque completo com Shor. Potência: 6 W por qubit físico (RAND 2023, citado em postquantum.com). */
const DEMO = 'A maior demonstração até hoje tem 48 qubits lógicos; o ataque pede cerca de 1.200.';
const QUANTICO = [
  { id: 'google', nome: 'Google Quantum AI, março de 2026: menos de 500 mil qubits, cerca de 20 min', qubitsFisicos: 500e3, horasPorChave: 0.38, potenciaMW: 3,
    frase: 'A estimativa do Google Quantum AI, de março de 2026, pede menos de 500 mil qubits físicos supercondutores e de 18 a 23 minutos por chave. ' + DEMO,
    nota: 'Até 1.200 qubits lógicos e 90 milhões de portas Toffoli, com taxa de erro de 0,1%.' },
  { id: 'alicebob', nome: 'Alice & Bob, outubro de 2026: 30 mil qubits de gato, 1 hora', qubitsFisicos: 30e3, horasPorChave: 1, potenciaMW: 0.18,
    frase: 'A estimativa da Alice & Bob, de outubro de 2026, pede até 30 mil qubits de gato e cerca de 1 hora por chave, num hardware que ainda não existe: a maior máquina da empresa tem 18 desses qubits. ' + DEMO,
    nota: 'Supõe qubits de gato praticamente sem erros de bit-flip. Aplicar o mesmo custo por qubit de outras tecnologias é uma simplificação.' },
  { id: 'ionq', nome: 'IonQ, setembro de 2026: 19,4 mil íons, 26 dias', qubitsFisicos: 19397, horasPorChave: 617, potenciaMW: 0.12,
    frase: 'A estimativa da IonQ, de setembro de 2026, pede 19.397 íons e 25,7 dias por tentativa, com cerca de 63% de chance de sucesso em cada uma. ' + DEMO,
    nota: 'Poucos qubits, mas lento: a máquina quebra uma dúzia de chaves por ano.' },
  { id: 'litinski', nome: 'Litinski, 2023: 6,9 milhões de qubits fotônicos, 10 min', qubitsFisicos: 6.9e6, horasPorChave: 0.167, potenciaMW: 41,
    frase: 'A estimativa de Litinski, de 2023, pede cerca de 6,9 milhões de qubits fotônicos e 10 minutos por chave. ' + DEMO,
    nota: 'Mostra quanto as estimativas caíram em três anos.' },
  { id: 'webber', nome: 'Webber e outros, 2022: 317 milhões de qubits, 1 hora', qubitsFisicos: 317e6, horasPorChave: 1, potenciaMW: 1902,
    frase: 'A estimativa de Webber e colegas, de 2022, pedia 317 milhões de qubits físicos para quebrar uma chave em 1 hora. ' + DEMO,
    nota: 'Referência antiga, 600 vezes acima da estimativa do Google de 2026.' },
];

const NOTAS_CAMPOS = {
  precoNota: 'US$ 44.250 é o preço implícito no tweet. Na manhã de 5/12/2026 o bitcoin estava perto de US$ 43.178 (CoinGecko).',
  gpuOpsNota: 'Tweet: cerca de 5 bi/s. O RCKangaroo declara 14,5 bi/s numa RTX 4090 e 19,3 bi/s numa RTX 5090. Um paper de outubro de 2026 mediu 1,6 bi/s na curva P-256.',
  gpuUsdNota: 'Implícito no tweet. Uma RTX 5090 saía por US$ 0,69/h na RunPod em 5/12/2026. Não existem tantas GPUs para alugar a esse preço.',
  fNota: 'Tweet: de 100 a 1.000. É premissa, não medição: ninguém publicou um ASIC para esse cálculo. A faixa defensável vai de 10 a 2.000, e é o número que mais mexe no resultado.',
  hashrateNota: 'Implícito no tweet (2<sup>85</sup> hashes em meio dia). Em 5/12/2026 a rede estava em cerca de 970 EH/s (mempool.space).',
  jthNota: 'Média estimada da frota em outubro de 2026 (cerca de 16 GW para 940 EH/s). As melhores máquinas chegam a 9,5 J/TH.',
  kwhNota: 'É o valor que fecha os US$ 15 mi do tweet. A mediana dos mineradores é US$ 0,045 (Cambridge, 2025), o que daria uns US$ 8 mi.',
  usdthNota: 'Não está no tweet. Máquinas novas custavam US$ 18,28/TH em 15/11/2026 (índice da Luxor).',
  qUsdNota: 'Chute informado: uma máquina de 1 milhão de qubits é estimada entre US$ 500 mi e 1 bi. Hoje, um sistema de 127 qubits sai por mais de US$ 10 mi, ou uns US$ 79 mil por qubit.',
  qMWNota: 'Cerca de 6 W por qubit físico (RAND, 2023).',
};

const FATOS = [
  { tipo: 'Fato', cor: 'up', texto: 'Em 1/12/2026, a NSA mandou os sistemas de segurança nacional dos EUA acelerarem a migração para criptografia pós-quântica e deixou fora da lista aprovada as curvas elípticas menores que a P-384. O texto não cita o Bitcoin nem a curva dele, a secp256k1.' },
  { tipo: 'Fato', cor: 'up', texto: 'Ninguém publicou paper, algoritmo ou demonstração de um ataque novo. O melhor ataque público contra uma curva de 256 bits continua custando cerca de 2<sup>128</sup> operações.' },
  { tipo: 'Fato', cor: 'up', texto: 'Um ataque de custo 2<sup>n/3</sup> existe desde 2013 (Bernstein e Lange), mas exige uma pré-computação de 2<sup>170</sup> operações e uma tabela com cerca de 2<sup>85</sup> entradas. Por isso nunca foi ameaça.' },
  { tipo: 'Boato', cor: 'warn', texto: 'Uma IA teria achado uma versão desse ataque sem a pré-computação. A ideia é uma inferência: combina com a NSA manter a P-384 e retoma uma especulação de Koblitz e Menezes, de 2015. Quem a levantou não apresentou detalhe técnico.' },
  { tipo: 'Negado', cor: 'down', texto: 'Uma prova de P=BQP, que permitiria a um computador comum fazer o que um quântico faz. O boato veio de uma única fonte, sem evidência, e pesquisadores da OpenAI o negaram.' },
  { tipo: 'Hipótese', cor: '', texto: 'Um computador quântico capaz de rodar o algoritmo de Shor contra uma curva de 256 bits. As estimativas do que ele precisa caem todo ano, mas a máquina não existe: a maior demonstração tem 48 qubits lógicos, contra cerca de 1.200 necessários.' },
  { tipo: 'Fato', cor: 'up', texto: 'Entre 6 e 7 milhões de BTC, perto de um terço da oferta, estão em endereços com a chave pública já exposta. Só esses podem ser atacados por quem quebrar a curva.' },
];

const FONTES = [
  { titulo: 'Charles Guillemet, post de 5/12/2026', url: 'https://x.com/p3b7_/status/2129152247799947571', nota: 'A conta que esta página reproduz' },
  { titulo: 'NSA, "Immediate Actions to Push Toward Post-Quantum" (1/12/2026)', url: 'https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF' },
  { titulo: 'Bernstein e Lange, "Non-uniform cracks in the concrete" (2013)', url: 'https://cr.yp.to/nonuniform/nonuniform-20130914.pdf', nota: 'O ataque 2^(n/3) com pré-computação' },
  { titulo: 'Koblitz e Menezes, "A riddle wrapped in an enigma" (2015)', url: 'https://eprint.iacr.org/2015/1018', nota: 'A especulação sobre a NSA e a P-384' },
  { titulo: 'Filippo Valsorda, leitura do alerta da NSA (2/12/2026)', url: 'https://words.filippo.io/nsa-advisory/' },
  { titulo: 'Bernstein, "Break a dozen secret keys, get a million more for free" (2015)', url: 'https://blog.cr.yp.to/20151120-batchattacks.html', nota: 'Por que atacar muitas chaves de uma vez sai mais barato por chave' },
  { titulo: 'RCKangaroo', url: 'https://github.com/RetiredC/RCKangaroo', nota: 'Velocidade de GPU em operações na secp256k1, declarada pelo autor' },
  { titulo: 'Buran e Nguyen, ePrint 2026/2469', url: 'https://eprint.iacr.org/2026/2469', nota: 'Velocidade de GPU medida na curva P-256' },
  { titulo: 'RunPod, preço da RTX 5090', url: 'https://www.runpod.io/gpu-models/rtx-5090' },
  { titulo: 'mempool.space, hashrate da rede', url: 'https://mempool.space/graphs/mining/hashrate-difficulty' },
  { titulo: 'Índice de preço de ASICs da Luxor, via Simple Mining', url: 'https://www.simplemining.io/asic-price-index' },
  { titulo: 'Google Quantum AI, arXiv 2603.28846 (2026)', url: 'https://arxiv.org/abs/2603.28846', nota: 'Recursos quânticos para quebrar a secp256k1 e BTC exposto' },
  { titulo: 'Alice & Bob, ePrint 2026/2665', url: 'https://eprint.iacr.org/2026/2665' },
  { titulo: 'IonQ, ePrint 2026/1916', url: 'https://eprint.iacr.org/2026/1916' },
  { titulo: 'Litinski, arXiv 2306.08585 (2023)', url: 'https://arxiv.org/abs/2306.08585' },
  { titulo: 'Webber e outros, arXiv 2108.12371 (2022)', url: 'https://arxiv.org/abs/2108.12371' },
  { titulo: 'ECDSA.fail, placar de estimativas quânticas', url: 'https://quantum.starkware.co/research/ecdsa-resource-estimates' },
  { titulo: 'Glassnode, oferta de bitcoin exposta (2026)', url: 'https://research.glassnode.com/measuring-bitcoins-quantum-exposed-supply/' },
  { titulo: 'Chaincode Labs, "Bitcoin and Quantum Computing" (2025)', url: 'https://chaincode.com/bitcoin-post-quantum.pdf' },
  { titulo: 'Consulta on-chain dos maiores endereços expostos', url: 'https://dune.com/queries/9251769', nota: 'Tipo de script e chaves reveladas. Saldos de 5/12/2026 em mempool.space' },
];
