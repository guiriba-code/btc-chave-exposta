# Custo para atacar as chaves de curva elíptica do Bitcoin — brief de pesquisa

Data do levantamento: 2026-12-05. Convenções: `[F]` = lido na fonte primária nesta sessão; `[S]` = fonte secundária (notícia/tracker/resumo); `[C]` = conta minha a partir de números citados; **NOT VERIFIED** = não consegui confirmar. Posts no X não puderam ser abertos (robots.txt); o que vem deles está marcado como tal. Os números do tweet de 5/dez de Guillemet vêm do contexto passado pelo solicitante, não de leitura direta.

---

## 1. Teoria por trás do 2^(n/3)

### 1.1 Bernstein & Lange 2013 — "Non-uniform cracks in the concrete"
Fonte: https://cr.yp.to/nonuniform/nonuniform-20130914.pdf (versão 2013-09-14; ePrint 2012/318) `[F]`

| Item | Valor (P-256, ℓ ≈ 2^256) |
|---|---|
| Custo online | ~2·ℓ^(1/3) adições de curva → segurança cai para ~2^86 (ℓ^(1/3) ≈ 2^85,3) |
| Pré-computação | escala de 2^170 (ℓ^(2/3)) |
| Memória (tabela) | ~ℓ^(1/3) pontos distinguidos (≈2^86 entradas) |
| Probabilidade de sucesso por rodada | ≥ (1−1/e)/e ≈ 0,23 (subestimativa) |
| Métrica AT (área×tempo) | custo ∝ ℓ^(2/3) > √ℓ: a pré-computação não dá ganho nenhum nessa métrica |

- Refinamento: Bernstein & Lange, "Computing small discrete logarithms faster", https://eprint.iacr.org/2012/458 (2012-08-13, rev. 2012-09-20) `[F]`: grupo de ordem ℓ → ~1,77·ℓ^(1/3) multiplicações online, tabela de tamanho ℓ^(1/3), pré-computação ~1,24·ℓ^(2/3).
- Os próprios autores tratam o ataque como inviável na prática (o paper é sobre definições de segurança não-uniforme, não sobre quebrar chaves).
- `[C]` Só a tabela de 2^85 entradas × 32 bytes ≈ 1,2×10^27 bytes. Qualquer variante "sem pré-computação enorme" também teria de dispensar essa tabela.
- Confiabilidade: alta (paper revisado, Asiacrypt 2013).

### 1.2 Koblitz & Menezes 2015 — "A riddle wrapped in an enigma"
Fonte: https://eprint.iacr.org/2015/1018 (recebido 2015-10-21, última revisão 2018-05-20) `[F resumo]`; texto integral lido em cópia: https://cosc312.cspages.otago.ac.nz/resources/Koblitz.pdf `[F]`

- Seção 3.2 pergunta se a NSA teria um algoritmo n^(1/3) para ECDLP. Contexto: em 2015 a NSA tirou a P-256 da Suite B e manteve só a P-384. Com n^(1/2), P-256 dá 128 bits; se existisse n^(1/3), seria preciso P-384 para o mesmo nível.
- Citam o algoritmo de Bernstein–Lange (n^(1/3) online com n^(2/3) de pré-computação) e o consideram sem valor prático justamente pela pré-computação.
- Especulação: a NSA poderia ter achado (ou acreditar que exista) algo parecido com pré-computação muito menor. Nota de rodapé 11 dá a alternativa: melhorias clássicas do rho ao longo de décadas.
- É especulação declarada dos autores, sem evidência técnica.

### 1.3 O rumor de dezembro de 2026 — quem disse o quê

| Quem | Data | O que disse | Fonte |
|---|---|---|---|
| NSA (PP-26-4956) | 2026-12-01 | Lista como não aprovados: DSA, curvas elípticas fora de P-384/P-521, EdDSA, grupos DH antigos, criptografia de pareamento. RSA não aparece na lista; P-256 e secp256k1 não são citadas pelo nome. | https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF via https://postquantum.com/security-pqc/nsa-post-quantum-advisory/ `[S]` |
| ONCD/NSA/CISA | 2026-12-02 | Empresas de IA de fronteira revelaram descobertas que afetam criptografia em uso; não há ameaça "imediata e generalizada". Nenhum algoritmo nomeado. | mesma fonte `[S]` |
| Filippo Valsorda | 2026-12-02 (follow-up 12-04) | Lê a lista por exclusão: curvas de 256 bits (P-256, Curve25519) provavelmente quebradas ou bem mais fracas; ataque clássico, não quântico; RSA e P-384 só como tapa-buraco. Não menciona 2^(n/3). | https://words.filippo.io/nsa-advisory/ `[F]` |
| Justin Drake | 2026-12-03 | Ataque clássico descoberto por IA; tempo de execução não é público; candidatos que ele cita: 2^(n/3) ou subexponencial fraco L[1/2]; secp256k1 poderia cair de 128 para ~85 bits. Ele mesmo rotula como palpite especulativo. Janela de migração de 8–12 semanas para custodiantes. | post: https://x.com/drakefjustin/status/2128545577956782355 (não aberto); resumo: https://defiprime.com/drake-cryptographic-risk-warning (2026-12-04) `[S]` |
| Alfred Menezes | ~2026-12-03/04 | Post no LinkedIn: os sinais são compatíveis com um ataque de raiz cúbica (~85 bits para curvas de 256); não se surpreenderia se a NSA já conhecesse desde 2015. Especulação sem informação interna. | post: https://www.linkedin.com/feed/update/urn:li:activity:7534562438206275584/ (não aberto); relatos: https://neilmadden.blog/2026/12/04/is-elliptic-curve-crypto-broken/ `[S]` e https://news.ycombinator.com/item?id=50762585 `[S]` |
| Benedikt Bünz | 2026-12-04 | Rumor de ataque n^(1/3): 2^128 → 2^85; quebrar uma chave ainda custaria mais de US$ 12 milhões, usando mineração de Bitcoin como régua. Conta detalhada NOT VERIFIED. | post: https://x.com/benediktbuenz/status/2128869023299277221 (não aberto); https://cryptobriefing.com/bunz-elliptic-curve-attack-12m-cost/ `[S]` |
| Bruce Schneier | início de dez/2026 | Teria ouvido de fonte confiável que a P-256 foi quebrada (citação de segunda mão em comentário do HN). NOT VERIFIED na origem. | https://news.ycombinator.com/item?id=50763592 `[S]` |
| Ensaio anônimo (an.dywa.ng) | 2026-12 | Tese: a IA redescobriu algo que a NSA conhece desde 2015. | https://an.dywa.ng/ecc.html `[F]` |

**Existe paper ou detalhe técnico?** Não. Nenhuma fonte encontrada traz algoritmo, prova, implementação ou tempo de execução. Madden e a cobertura de Bünz dizem isso explicitamente. O expoente 1/3 é inferência (Koblitz–Menezes 2015 + manutenção da P-384), não divulgação.

### 1.4 Paper "subexponencial" de Bochum/MPI-SP e a alegação da OpenAI (post de Guillemet de ~31/out)
Post: https://x.com/P3b7_/status/2116208032539451532 (não aberto; pelo trecho indexado, fala em dois resultados sobre ECC que não quebram nenhuma chave em uso). Detalhes abaixo de https://postquantum.com/security-pqc/subexponential-ecdlp-attacks/ `[S]` (consultado 2026-12-05).

| Trabalho | Data | Alegação | Condição | Impacto em 256 bits |
|---|---|---|---|---|
| OpenAI (preprint) | 2026-10-17, rev. 10-25, anunciado 10-26 | Modelo interno refuta a Exponential Time Hypothesis | Revisão externa (Impagliazzo, Paturi, Williams) sem conclusão publicada até 12-03 | OpenAI diz estar razoavelmente confiante de que não implica quebra de criptossistemas |
| Bochum / MPI-SP (Akshima, Bacho, Huang, Kiltz et al.) https://github.com/bochum-crypto/subexponential-ecdl | 2026-10-28 (v0.2 em 10-29) | Log discreto em curvas sobre corpos primos de b bits em tempo esperado 2^{O(b/(log b)^{1/4})} | Depende do Teorema 2 do preprint da OpenAI | Menezes (11-01): o primo precisaria ter ~2^(2^17) bits para ganhar do rho. Autores dizem que nada muda para P-256/Ed25519 |
| Zhejiang (Liu, Zhang, Ren) https://eprint.iacr.org/2026/3020 | 2026-11-24 (rev. 11-28) | Primeiro algoritmo determinístico subexponencial: tempo 2^{O(b/√(log log b))} | Depende do Apêndice D da OpenAI | Sem constantes nem ponto de cruzamento |
| Kaarelson https://github.com/kaarelkaarelson/fast-ecdlp | 2026 | Las Vegas, p^{2/m+o(1)} | Usa resultado da Anthropic | Cruzamento com rho em log₂log₂p ≥ ~6×10^7 (P-256 tem ≈ 8) |

Steven Galbraith (2026-10-29) avaliou que o método não afeta sistemas reais. Curvas afetadas em teoria: curvas de ordem prima sobre corpos primos (inclui secp256k1 e P-256 assintoticamente); nenhuma vantagem em tamanhos usados. O segundo resultado citado por Guillemet em 31/out: NOT VERIFIED (candidato provável: paper da Alice & Bob de 2026-10-28, ver §3).

### 1.5 Rumor "P = BQP"
Fonte: https://the-decoder.com/openai-denies-martin-shkrelis-unsupported-claim-of-a-pbqp-proof-that-could-threaten-rsa-and-bitcoin-encryption/ (2026-12-05) `[S]`

- Martin Shkreli postou (https://x.com/MartinShkreli/status/2128941103760220336) que a OpenAI teria reportado uma prova de P=BQP à inteligência dos EUA, citando fontes anônimas e sem evidência.
- Dan Roberts (https://x.com/danintheory/status/2128996152158904401) e Mark Chen (https://x.com/markchen90/status/2129032404861907422), da OpenAI, negaram.
- Shkreli depois atribuiu a prova a um matemático próximo da OpenAI e admitiu que só repassou um telefonema. Nadim Kobeissi criticou.
- Credibilidade: baixa. `[C]` Também é incoerente com o advisory: P=BQP construtivo derrubaria RSA e ECC de qualquer tamanho, e a NSA manteve P-384/RSA-3072 como interinos.
- Rumor separado (28–29/nov) de que um laboratório teria quebrado RSA-2048: sem evidência (https://venturebeat.com/security/the-great-cryptography-crisis-of-2026-whats-happening-and-what-should-you-do-about-it `[S]`).

### 1.6 Críticas ou refinamentos publicados à estimativa de Guillemet de 5/dez
**NOT VERIFIED / não encontrado.** Nenhuma resposta técnica indexada (amortização multi-alvo, memória, custo por passo, tempo). O único número comparável é o de Bünz (> US$ 12 mi por chave), que equivale ao custo de 2^85 hashes sem o multiplicador de 100–1000× — ver §2.3 e Divergências.

### 1.7 K chaves custam K vezes mais?
- **Rho/kangaroo (2^(n/2)):** não. Bernstein, https://blog.cr.yp.to/20151120-batchattacks.html (2015-11-20) `[F]`: em curva de 255 bits, 2^40 chaves saem por ≈2^147 adições no total, contra ≈2^127 para a primeira. Ou seja, custo total ∝ √(K·ℓ) e custo por chave cai por √K; achar a primeira chave não fica mais barato. Origem da ideia: Escott et al. 1999; histórico no paper 2012/458.
- **Bernstein–Lange (pré-computação):** a tabela é por curva e reutilizável; depois dela cada chave custa só a fase online (~1,77·ℓ^(1/3)). https://eprint.iacr.org/2012/458 `[F]`
- **Ataque rumoreado:** desconhecido. A calculadora deve oferecer três modos: linear (K), √K, e "fixo + K × online". `[C]` Ex.: √22.000 ≈ 148 para as saídas P2PK de Satoshi.

---

## 2. Benchmarks de hardware clássico

### 2.1 Operações de ponto secp256k1 por GPU

| Fonte | Hardware | Taxa | Data | Nota |
|---|---|---|---|---|
| RCKangaroo (README) https://github.com/RetiredC/RCKangaroo `[F]` | RTX 4090 | ~14,5 G saltos/s | v4.0, copyright 2024–2026 | Declarado pelo autor; método SOTA, K=1,15 |
| idem | RTX 5090 | ~19,3 G saltos/s | idem | idem |
| JeanLucPons Kangaroo https://github.com/JeanLucPons/Kangaroo `[F]` | 4× Tesla V100 | 7.828 MKey/s no total (~2 G/s cada `[C]`) | ~2020 | Custo esperado 2,08·√(intervalo) |
| Buran & Nguyen https://eprint.iacr.org/2026/2469 `[F]` | RTX PRO 6000 Blackwell | P-256: 1,632 G iter/s; P-384: 0,548 G; ECC2K-130 (binária): 14,64–15,88 G | 2026-10-14 | Rho; código não especializado em secp256k1 |
| Guillemet (contexto) | "uma GPU" | 5 G ops/s | 2026-12-05 | 3–4× abaixo do RCKangaroo, 3× acima do P-256 do ePrint |

`[C]` 2^85 = 3,87×10^25 ops. A 5 G/s: 2,15×10^12 GPU-horas (bate com "2.000 bilhões"). A US$ 0,40/h: US$ 860 bi (o preço implícito de Guillemet é US$ 0,40/GPU-h). Com 19,3 G/s e US$ 0,25–0,69/h: US$ 139–384 bi. Com 1,6 G/s e US$ 0,69/h: US$ 4,5 tri.

### 2.2 Aluguel de GPU

| Item | Preço | Fonte / data |
|---|---|---|
| RTX 5090, RunPod Community | US$ 0,69/h | https://www.runpod.io/gpu-models/rtx-5090 (lido 2026-12-05) `[F]` |
| RTX 5090, RunPod Secure | US$ 1,39/h | idem `[F]` |
| RTX 5090, piso de marketplace | a partir de US$ 0,25/h | manchete TechRadar https://www.techradar.com/pro/security/you-can-now-rent-a-usd3000-nvidia-rtx-5090-gpu-from-just-usd0-25-hour-when-you-need-it-for-as-long-as-you-need-it (data não conferida) `[S]` |
| RTX 4090 | NOT VERIFIED (páginas de preço carregam via JS) | — |
| H100 (referência) | US$ 0,90/h (Vast, piso) a US$ 2,99–6,16/h | https://vast.ai/products/gpu-cloud e https://vast.ai/blog/how-much-does-it-cost-to-rent-a-gpu-in-the-cloud (2026-11-13) `[F]` |

Sugestão: baixo 0,25 / típico 0,40 / alto 1,39. Ressalva: não existem ~10^8 GPUs para alugar; o preço de mercado não escala para 2×10^12 GPU-horas.

### 2.3 Rede Bitcoin: hashrate, eficiência, energia

| Parâmetro | Valor | Fonte / data |
|---|---|---|
| Hashrate atual | ~978 EH/s (médias diárias de 28/nov a 4/dez: 904–1.056 EH/s) | https://mempool.space/api/v1/mining/hashrate/1m (2026-12-05) `[F]` |
| Hashrate (outra medição) | 916 EH/s no bloco 978.808 | https://www.coinwarz.com/mining/bitcoin/hashrate-chart (2026-12-05) `[F]` |
| Dificuldade | 145,09 T | mempool.space, idem `[F]` |
| Pico histórico | 1,43 ZH/s (2026-02-15) | coinwarz, idem `[F]` |
| Potência da rede | ~16 GW (CBECI, citado) | https://hoge.gg/bitcoin-hashrate-growth-energy-efficiency-2026/ (out/2026) `[S]`; painel CBECI não abriu (https://ccaf.io/cbnsi/cbeci) |
| Eficiência média da frota | ~17 J/TH (cálculo do artigo: 16 GW ÷ 940 EH/s); Cambridge mediu 28,2 J/TH em jun/2024 | hoge.gg `[S]`; https://sqmagazine.co.uk/bitcoin-energy-consumption-statistics/ `[S]` |
| Melhores máquinas | S23 Hydro ~9,5 J/TH; S21 XP 13,5 J/TH | hoge.gg `[S]` |
| Preço de energia dos mineradores | mediana US$ 45/MWh (pesquisa Cambridge, relatório abr/2025) | sqmagazine `[S]` |
| Receita da rede | ~450 BTC/dia ≈ US$ 19,4 mi/dia a US$ 43.178 `[C]` | preço: CoinGecko 2026-12-05 |

**Checagem de "2^85 hashes ≈ meio dia ≈ US$ 15 mi"** `[C]`
- Tempo: 2^85 ÷ 978 EH/s = 11,0 h (11,7 h a 916 EH/s). Confere.
- Energia: 183 GWh a 17 J/TH (145 GWh a 13,5; 303 GWh a 28,2).
- Custo: US$ 8,2 mi (17 J/TH, US$ 0,045/kWh) a US$ 15,2 mi (28,2 J/TH, US$ 0,05/kWh). US$ 15 mi é o topo da faixa; com dados de 2026 fica em US$ 8–13 mi. Teto econômico: meio dia de receita total da rede ≈ US$ 9,7 mi no preço de hoje.
- Bate com o "> US$ 12 mi" de Bünz. Mesma ordem de grandeza.

### 2.4 Razão de custo entre uma adição de ponto e um hash SHA-256d em hardware dedicado

Não achei nenhum ASIC/FPGA publicado para ECDLP em curva prima de 256 bits com ops/s por watt. **A razão 100–1000× é premissa de Guillemet, não medida.** O que existe:

| Evidência | Número | Fonte |
|---|---|---|
| GPU, hash | RTX 5090: ~27,6–28,3 GH/s em SHA-256 simples (hashcat) | https://gist.github.com/ZephrFish/086b1700912cfedd9800405373a210fd (2025-03-18) `[F]` |
| GPU, EC | RTX 5090: ~19,3 G saltos/s | RCKangaroo `[F]` |
| → Razão em GPU `[C]` | 1 salto EC ≈ 1,4 SHA-256 simples ≈ 0,7 SHA-256d. Em GPU a razão é ~1×, não 100× | — |
| ASIC, hash | 13,5–17 J/TH → 1,35–1,7×10^-11 J por hash | §2.3 |
| GPU, EC, energia `[C]` | ~3×10^-8 J por salto (5090 a ~575 W nominais; TDP não conferido em fonte) → ~1.750× a energia de um hash em ASIC | — |
| ECC2K-130 (curva binária de 131 bits) | ASIC 90 nm estimado: 800 M iter/s por núcleo, 0,138–0,185 mm² (41–55 mil GE); GPU GTX 295: 25 M/s; FPGA Spartan-3: 33,7 M/s. Menos de 100 ASICs quebrariam em 1 ano; ~€ 60 mil por 50–250 protótipos. Total 2^60,9 iterações | https://www.cryptojedi.org/papers/breaking-20091106.pdf (2009-11-06; ePrint 2009/541) `[F]` |
| FPGA moderno, binária | AWS F2: 8,25 G iter/s em ECC2K-130 | https://eprint.iacr.org/2026/2469 `[F]` |
| FPGA, 112–113 bits | Spartan-6 LX150: ~300 M iter/s por FPGA (3 núcleos a 100 MHz) | https://cr.yp.to/dlog/sect113r2-20160806.pdf (2016-08-06) `[F]` |
| Custo em FPGA para ECCp-131 | paper estima o custo monetário; números NOT VERIFIED (só li o resumo) | https://eprint.iacr.org/2015/638 (2015-06-30) |

Leitura `[C]`: 100–1000× equivale a supor que um ASIC de EC seria só 2–20× mais eficiente em energia que uma RTX 5090. Para SHA-256d o ganho ASIC/GPU é da ordem de milhares; para aritmética de 256 bits (multiplicadores grandes) o ganho é menor, mas provavelmente acima de 20×. Faixa defensável: **10× (otimista para o atacante, sem fonte publicada) a ~2.000× (paridade de energia com GPU)**; 100–1000× é o miolo conservador. Marcar como parâmetro de maior incerteza da calculadora.

Ressalva maior `[C]`: "eletricidade de meio dia × 100–1000" pressupõe uma frota do tamanho da rede Bitcoin (~16 GW) rodando 50–500 dias. O capex e a potência dessa frota, e não a conta de luz, são o gargalo.

### 2.5 Maiores ECDLP resolvidos e os puzzles do Bitcoin

| Marco | Bits | Hardware / esforço | Data | Fonte |
|---|---|---|---|---|
| secp112r1 (prima) | ordem ≈ 2^111,78 | cluster de PlayStation 3 | 2009 | citado em https://cr.yp.to/dlog/sect113r2-20160806.pdf `[F]` |
| Koblitz 113 bits | 113 | cluster Virtex-6 de 18 núcleos, 24 dias extrapolados | 2014 | https://eprint.iacr.org/2014/368 `[F]` |
| sect113r2 | subgrupo de 112 bits | 120 FPGAs Spartan-6, ~48 dias | 2016 | https://cr.yp.to/dlog/sect113r2-20160806.pdf `[F]` |
| target117 (binária, F_2^127) | 117,35 | 128 FPGAs, ~123 dias previstos; conclusão NOT VERIFIED nesta sessão | 2016 | idem `[F]` |
| Curva BN 114 bits | 114 | detalhes NOT VERIFIED (página bloqueada) | 2017 | https://hal.archives-ouvertes.fr/hal-01633653 |
| Puzzle #110 (intervalo) | chave de 109 bits, 2^55,55 ops | 256 Tesla V100, 2,1 dias | ~2020 | https://github.com/JeanLucPons/Kangaroo `[F]` |
| Puzzle #115 | chave de 114 bits, 2^58,36 ops | 13 dias | ~2020 | idem `[F]` |
| Puzzle #130 | — | data, autor e custo NOT VERIFIED | 2024–2026 | https://btcpuzzlesearch.com/puzzle-135-solved `[S]` |
| **Puzzle #135** | intervalo de 2^134 → ~2^67 ops de kangaroo | RetiredCoder, RCKangaroo, 200 GPUs por ~5 meses (~83 GPU-anos); prêmio 13,5 BTC; bloco 959.946 | 2026-07-28 | https://btcpuzzlesearch.com/puzzle-135-solved `[S]` |

`[C]` #135: 83 GPU-anos a US$ 0,40/h ≈ US$ 290 mil (a fonte não dá custo). Inconsistência: 1,15·2^67 ops em 200 GPUs × 150 dias exigiria ~65 G ops/s por GPU, 3–4× o que o README declara; ou houve sorte, ou mais hardware. 2^85 é 2^18 ≈ 262 mil vezes o #135.

### 2.6 Desenvolvimento de ASIC (ordens de grandeza)

| Item | Valor | Fonte / data | Confiabilidade |
|---|---|---|---|
| Custo de projeto de SoC em 5 nm | US$ 542 mi (IBS 2018); autor do artigo desconta para ~US$ 280 mi | https://semiengineering.com/what-will-that-chip-cost (2023-10-30) `[F]` | Números de SoC complexo; superestimam um chip de datapath repetitivo |
| 7 nm | ~US$ 160 mi (estimativa descontada) | idem | idem |
| 16/14 nm; 28 nm | US$ 106 mi; US$ 51 mi (IBS posterior) | idem | idem |
| ASIC simples de mineração (histórico) | US$ 150–500 mil para lote inicial em 130–65 nm | https://blog.zorinaq.com/asic-development-costs-are-lower-than-you-think (2013-04-19) `[F]` | Antigo; só mostra que chips simples custam muito menos que SoCs |
| Wafer TSMC 2 nm | ~US$ 30 mil (manchete; página não aberta) | https://tech-insider.org/ca/tsmc-2nm-wafer-price-2026/ `[S]` | Baixa |
| Máscaras de ponta, prazo de tape-out | NOT VERIFIED (referência usual do setor: dezenas de milhões de dólares e 12–24 meses até volume; sem fonte nesta sessão) | — | — |

---

## 3. Estimativas de recursos quânticos (Shor, ECDLP de 256 bits / secp256k1)

Atenção: a métrica do ECDSA.fail (qubits × Toffolis) mede **uma adição de ponto**, não o ataque completo. No paper do Google o ataque inteiro usa ~33 adições equivalentes `[C: 70 M ÷ 2,1 M]`.

### 3.1 Ataque completo

| Trabalho | Data | Qubits lógicos | Toffoli / T | Qubits físicos | Tempo | Hardware suposto | Fonte |
|---|---|---|---|---|---|---|---|
| Roetteler, Naehrig, Svore, Lauter | 2017-06 | 2.330 (9n+2⌈log₂n⌉+10) | ≤ ~1,29×10^11 Toffoli (fórmula) `[C]` | — | — | circuito lógico | https://arxiv.org/abs/1706.06752 `[F]` |
| Häner, Jaques, Naehrig, Roetteler, Soeken | 2020-01 | 2.124 (variante estreita) | ~2^30 portas (segundo comparação em ePrint 2026/280) | — | — | circuito lógico | https://arxiv.org/abs/2001.09580 `[F resumo]`; https://eprint.iacr.org/2026/280 `[F]` |
| Webber, Elfving, Weidt, Hensinger | 2021-08 (pub. 2022) | 2.871 `[S]` | — | 317 mi (1 h); 13 mi (1 dia); ~1,9 bi (10 min) `[S]` | 1 h / 1 dia / 10 min | código de superfície, ciclo 1 µs, reação 10 µs, erro 10^-3 | https://arxiv.org/abs/2108.12371 `[F]`; 10 min e 2.871 via https://www.mintlayer.com/blog/quantum-computing-bitcoin-ecdsa-energy-cost/ e https://www.postquantumsecurity.org/trackers/qubit-estimates.html `[S]` |
| Litinski | 2023-06 | — | ~50 mi Toffoli (título) | 6.000 módulos × 1.152 = ~6,9 mi `[C]` | 1 chave a cada 10 min (com conexões não locais); 38 h em 2D local | fotônico/active volume, ciclo 10 µs | https://arxiv.org/abs/2306.08585 `[F]` |
| Gidney (RSA-2048, contexto) | 2025-05 | ~1.537 `[S]` | ~6,5 bi `[S]` | < 1 mi (~898 mil `[S]`) | < 1 semana (~5 dias) | superfície, erro 0,1%, ciclo 1 µs | https://arxiv.org/abs/2505.15917 `[F]`; detalhes do tracker `[S]` |
| Chevignard, Fouque, Schrottenloher | 2026-02 (rev. 06-04) | 1.193 | ~2^38,98 por rodada, 22 rodadas | — | — | circuito lógico | https://eprint.iacr.org/2026/280 `[F]` |
| Cain et al. (Oratomic/Caltech/Berkeley) | 2026-03 | — | — | ~26.000 átomos | ~10 dias ("alguns dias" no resumo) | átomos neutros, qLDPC, ciclo 1 ms | arXiv 2603.28627 via tracker `[S]` |
| **Google Quantum AI** (Babbush, Gidney, Neven, Drake, Boneh et al.) | 2026-03-30 (v2 04-15) | ≤ 1.200 **ou** ≤ 1.450 | ≤ 90 mi **ou** ≤ 70 mi Toffoli | < 500 mil | 18 ou 23 min; ~9 min a partir de estado "preparado" | supercondutor, erro 10^-3, conectividade planar, reação 10 µs | https://arxiv.org/abs/2603.28846 e https://eprint.iacr.org/2026/625 `[F]` |
| Luo et al. | 2026-04 | 1.333 | O(n³) | — | — | lógico | https://arxiv.org/abs/2604.02311 `[F]` |
| Luo et al. (v3) | 2026-07-15 (v3 09-05) | 835 | 1056n³/log₂n ≈ 2,2×10^9 `[C]` | — | — | lógico | https://arxiv.org/abs/2607.13816 `[F]` |
| **IonQ** (Häner, Naehrig, Roetteler et al.) | 2026-09-08 | ~1.450 | ~40 mi | 19.397 íons | 25,7 dias por tentativa; sucesso ~63% | íons aprisionados, arquitetura Walking Cat | https://eprint.iacr.org/2026/1916 `[F]` |
| **Georgia Tech** (Jo & Lee) | 2026-09-14 | 5n/2 + o(n) (≈ 640 + o(n) para n=256 `[C]`) | Õ(n²) | — | — | só assintótico, sem número concreto para 256 bits | https://eprint.iacr.org/2026/2014 `[F]` |
| **Alice & Bob** (Pappalardo et al.) | 2026-10-28 (rev. 11-19) | — | — | ≤ 30.000 qubits de gato | ~1 h | ciclo 1 µs, reação 10 µs, phase-flip 5×10^-4, sem bit-flips (tempo de bit-flip ~100 anos) | https://eprint.iacr.org/2026/2665 `[F]` |
| Guang, Xiong, Chen, Gao | 2026-11-25 | divide em várias rodadas; maior rodada 3,87× menor a 8,79× o volume total | — | — | — | lógico, sobre núcleo do ECDSA.fail | https://arxiv.org/abs/2611.31585 `[F]` |

### 3.2 Só a adição de ponto (placar ECDSA.fail)
Fonte: https://quantum.starkware.co/research/ecdsa-resource-estimates (conferido 2026-12-05) `[F]`; paper https://arxiv.org/abs/2609.09582 (2026-09-09, v2 09-19) `[F]`

| Data | Circuito | Qubits lógicos | Toffolis | Q×T |
|---|---|---|---|---|
| 2026-03 | Google (limite por adição) | até 1.425 | até 2,1 mi | 2,99 bi |
| 2026-05-30 | ponto de partida ECDSA.fail | 2.715 | 3.960.753 | 10,75 bi |
| 2026-06 | Schrottenloher (https://eprint.iacr.org/2026/1128) | 1.462 | 2,06 mi | 3,01 bi |
| 2026-07-26 | melhor no corte do paper | **1.151** | 1.299.453 | 1,496 bi |
| 2026-09 (reportado) | pós-corte | 1.321 | ~953 mil | 1,259 bi |
| 2026-10-14 | Jieyi Long, baixa largura | 874 | ~2.398.215 | ~2,10 bi `[C]` — https://postquantum.com/security-pqc/ecdsa-fail-low-qubit-circuit/ `[S]` |
| **2026-12-05** | **recorde atual** | **1.227** | **721.606** | **0,885 bi** |

- O circuito de 1.151 qubits é de 26/jul/2026 (publicado em set/2026), não de nov/2026.
- `[C]` Extrapolação ingênua, não publicada: 721.606 × ~33 adições ≈ 24 mi Toffolis para o ataque completo. Nenhuma estimativa de Shor completo sobre os circuitos novos foi publicada (postquantum.com).
- Qubits físicos, tempo e correção de erro estão fora do escopo do placar.

### 3.3 Hardware em dez/2026 e roadmaps
Fonte principal: https://qdaycountdown.com/trackers/quantum-hardware/ (revisado 2026-10-21) `[S]`; IBM: https://postquantum.com/industry-news/ibm-10-billion-quantum-starling-anderon/ `[S]`

| Empresa | Máquina atual | Qubits físicos | Lógicos demonstrados | Roadmap |
|---|---|---|---|---|
| Google | Willow (dez/2024) | 105 | 1 (memória de distância 7) | marcos finais: 100 lógicos e 1 mi físicos, sem ano |
| IBM | Condor (2023) / Nighthawk (nov/2025) | 1.121 / 120 | nenhum reportado | Starling 2029: 200 lógicos, 100 mi portas; Blue Jay 2033+: 2.000 lógicos, 1 bi operações |
| Quantinuum | Helios (nov/2025) | 98 | 48 com correção; 94 com detecção | Apollo até 2029/2030: centenas de lógicos |
| IonQ | Tempo (set/2025) | 100 | nenhum reportado | 2027: 800; 2028: 1.600; 2029: 8.000; 2030: 80.000 lógicos |
| PsiQuantum | chipset Omega (fev/2025) | sem máquina operante | nenhum | escala de "milhão de qubits" em Brisbane e Chicago |
| Alice & Bob | Helium (jun/2026) | 18 qubits de gato | nenhum | Graphene 2030: 100 lógicos com 2.000 qubits de gato |
| QuEra | Gemini (2025) | 260 | 48 com detecção (experimento Harvard 2023) | 2028: 256 lógicos em 10.000+ físicos |
| Atom Computing | 2023 | 1.180 | 24 emaranhados (com Microsoft, 2024) | Magne ~2027: 50 lógicos |
| Pasqal | H1 2026 | 200 | — | 2029: 200+ lógicos |
| Microsoft | Majorana 2 (jun/2026) | arranjo de 4 qubits | nenhum | 2029, sem contagem |

Distância até o alvo: melhor demonstração ≈ 48 lógicos; ataque pede ~1.200 lógicos e 2×10^7–9×10^7 Toffolis. Taxas de erro por máquina: NOT VERIFIED nesta sessão.

### 3.4 Custo

| Item | Valor | Fonte | Confiabilidade |
|---|---|---|---|
| IBM, investimento | US$ 10 bi em 5 anos (anúncio 2026-06-02), ~US$ 2 bi na fundição Anderon | postquantum.com (IBM) `[S]` | média |
| PsiQuantum Brisbane | A$ 940 mi (~US$ 620 mi) de governos australianos (2024) | https://www.sdxcentral.com/press-releases/psiquantum-to-build-worlds-first-utility-scale-fault-tolerant-quantum-computer-in-australia/ (título) `[S]` | média |
| PsiQuantum Chicago | ~US$ 1 bi, operação prevista para 2028 | https://www.bloomberg.com/news/articles/2025-07-21/chicago-s-1-billion-quantum-computer-to-start-operating-in-2028 (título) `[S]` | média |
| CRQC supercondutor de ~1 mi qubits | US$ 500 mi – 1 bi+ de capex → ~US$ 500–1.000 por qubit físico `[C]`; US$ 2–5 mi por chave RSA na 1ª geração | https://postquantum.com/quantum-computing/total-cost-breaking-rsa-2048-crqc/ (2025-06-24, mod. 2026-04-11) `[S]` | baixa: quase tudo é estimativa do autor |
| Hoje | IBM System One de 127 qubits por "> US$ 10 mi" → ~US$ 79 mil por qubit `[C]` | idem | baixa, sem fonte oficial |
| Energia | ~6 W por qubit (RAND 2023, citado) | idem | média |
| Quantinuum Apollo, IBM Starling/Blue Jay: custo do sistema | NOT VERIFIED | — | — |

`[C]` Energia por execução na configuração do Google (500 mil qubits, ~20 min): 1 MWh a 6 W/qubit; ~12 MWh a 73 W/qubit (premissa da Mintlayer). Menos de US$ 1.500 de eletricidade por chave. O custo é capex, não energia.

**Artigo da Mintlayer** (https://www.mintlayer.com/blog/quantum-computing-bitcoin-ecdsa-energy-cost/, 2026-06-12) `[F]`: usa Webber 2022 e Roetteler 2017 (2.330 lógicos, 5,6×10^9 Toffolis); 1,9 bi / 317 mi / 13 mi qubits para 10 min / 1 h / 1 dia; 63 W por qubit de controle + 10 kW por criostato de 1.000 qubits; ~23 GWh e ~US$ 1,15 mi por chave a US$ 0,05/kWh; capex de US$ 7,9–59,6 tri (US$ 10–75 mi por sistema de 399 qubits, valores que o próprio artigo diz não serem oficiais). Está 600× acima do Google 2026 em qubits (317 mi vs < 500 mil); serve só como teto histórico.

---

## 4. O butim

### 4.1 BTC atrás de chaves públicas expostas

| Fonte | Data | Total exposto | Detalhe |
|---|---|---|---|
| Chaincode Labs, "Bitcoin and Quantum Computing" https://chaincode.com/bitcoin-post-quantum.pdf `[F]` | 2025-05 | ~6,26 mi BTC (~30%), ~11,1 mi endereços (número atribuído à Project Eleven); faixa 4–10 mi (20–50%) | P2PK ~1.720.747 BTC (8,68% do valor, 0,025% dos UTXOs); P2MS ~57 BTC; P2TR ~146.715 BTC (0,74% do valor, 32,5% dos UTXOs); reuso sem abertura por tipo |
| Google Quantum AI https://arxiv.org/abs/2603.28846 `[F]` | 2026-03 | 6,7–6,9 mi BTC contando reuso | P2PK ~1,7 mi (quase 9%); dormentes vulneráveis até 2,3 mi; cita Binance, Robinhood e Bitfinex |
| Glassnode https://research.glassnode.com/measuring-bitcoins-quantum-exposed-supply/ `[F]` | 2026-05-20 (mod. 10-06) | 6,04 mi BTC (30,2%) | estrutural (P2PK, P2MS, P2TR) 1,92 mi (9,6%); operacional (reuso) 4,12 mi (20,6%); exchanges ~1,63–1,66 mi. Parcela exposta por entidade: Binance 85%, Bitfinex 100%, Robinhood 100%, Coinbase ~5% |
| BIP-361 | 2026-04 | ~34% (6,5–6,9 mi) | via https://www.tftc.io/post-quantum-bitcoin-f2pool-wang-chun-core-developers-bips-january-2027 `[S]` |
| TokenPost https://www.tokenpost.com/news/technology/68010 `[S]` | 2026-12-03 | 7.222.274,847 BTC (35,9%), ~US$ 380,5 bi | origem dos dados não informada; dois maiores são cold wallets da Binance (248.597,593 e 164.878,396 BTC) |
| Project Eleven, Bitcoin Risq List https://bitcoin-risq-list.projecteleven.com/ | — | número ao vivo NOT VERIFIED (página carrega por JS) | — |
| CoinShares | 2026-02 | só ~10.200 BTC em "risco real" (visão contrária; manchete) | https://www.theblock.co/news/ecosystems/2026-02-08-coinshares-says-only-10200-btc-face-real-quantum-risk-pushing-back-on-overblown-estimates-388969 `[S]` |
| Drake "8,1 mi BTC" | 2026-12 | manchete apenas; NOT VERIFIED | https://shattered.io/ai-risk-bitcoin-8-1-million-btc-exposed-drake-2026/ |
| Deloitte, River | — | NOT VERIFIED nesta sessão | — |

Sugestão de padrão: 6,7 mi (faixa 6,0–7,2 mi).

### 4.2 Maiores endereços com chave exposta
Saldos: API do mempool.space (https://mempool.space/api/address/<endereço>, 2026-12-05) `[F]`. Tipo de script e chave revelada: consulta própria em `bitcoin.inputs` no Dune, https://dune.com/queries/9251769 (2026-12-05) `[F]`. USD a US$ 43.178.

| # | Endereço | Rótulo | BTC | US$ bi | Script | Multisig? | Gastos (TXOs) / último |
|---|---|---|---|---|---|---|---|
| 1 | 34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo | Binance cold wallet | 248.597,59 | 10,73 | P2SH-P2WPKH | **Não, chave única** (pubkey 02a720e5…17f695 no witness) | 451 / 2023-01-07 |
| 2 | 3M219KR5vEneNb47ewrPfWyb5jQ2DjxRP6 | Binance cold wallet (rótulo não reconfirmado) | 170.895,69 | 7,38 | P2SH-P2WPKH | Não, chave única | 436 / 2026-12-03 |
| 3 | bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97 | Bitfinex | 157.010,08 | 6,78 | P2WSH | **Sim, 3-de-5** (witness script OP_3 … OP_5 OP_CHECKMULTISIG) | 296 / 2025-06-03 |
| 4 | bc1ql49ydapnjafl5t2cp9zqpjwe6pdgmxy98859v2 | Robinhood (rótulo não reconfirmado) | 140.849,99 | 6,08 | P2WPKH | Não, chave única | 600 / 2026-05-05 |
| 5 | bc1qjasf9z3h7w3jspkhtgatgpyvvzgpa2wwd2lr0eh5tx44reyn2k7sfc27a4 | Tether (rótulo não reconfirmado) | 96.932,41 | 4,19 | P2WSH | m-de-n NOT VERIFIED | 204 / — |
| — | bc1qazcm763858nkj2dj986etajv6wquslv8uxwczt | (não exposto) | 94.643,49 | 4,09 | P2WPKH | chave nunca revelada (0 gastos) | 0 |

- O endereço da Binance confere com Guillemet: 248.598 BTC ≈ US$ 10,7 bi, chave exposta, e é chave única (P2WPKH embrulhado em P2SH), não multisig.
- O 2º maior segundo a TokenPost tem 164.878 BTC; meu saldo para 3M219… é 170.896 BTC. Pode ser outro endereço ou snapshot diferente.
- Não montei um top 10 completo: itens 6–10 NOT VERIFIED. Rótulos 2, 4 e 5 vêm de conhecimento geral/exploradores, não de fonte aberta nesta sessão.
- Multisig 3-de-5 exige quebrar 3 chaves; com custo por chave na casa de US$ bi, isso muda a conta.

### 4.3 Satoshi
- ~1,1 mi BTC em ~22.000 saídas P2PK antigas (CoinDesk 2026-02-22, citado em https://postquantum.com/quantum-threat-crypto/bitcoin-quantum-vulnerability/, 2026-05-12) `[S]`. Chaincode: 600 mil–1,1 mi BTC, na maioria UTXOs P2PK de 50 BTC `[F]`.
- `[C]` Cada saída é uma chave separada de ~50 BTC ≈ US$ 2,16 mi. Com custo clássico de US$ 1,5–15 bi por chave, o ataque a Satoshi é antieconômico por 3–4 ordens de grandeza, mesmo com amortização √K (÷148).

### 4.4 Preço e oferta
CoinGecko, 2026-12-05 `[F]`: BTC **US$ 43.178** (−15,6% em 24 h), market cap US$ 868,7 bi, oferta circulante 20.119.925 BTC, máximo 21 mi. Há sete dias estava em ~US$ 59–60 mil. O contexto do solicitante falava em US$ 48–51 mil; o preço caiu mais em 5/dez.

---

## 5. Roteiro de mitigação do Bitcoin (dez/2026)

| Proposta | Status | O que faz | Fonte |
|---|---|---|---|
| **BIP-360 (P2MR, ex-P2QRH)** — Hunter Beast, Ethan Heilman, Isabel Foxen Duke | Draft; numerado 2024-12-18; mesclado como P2MR em 2026-02-11; v0.12.1 de 2026-07-24; sem parâmetros de ativação | SegWit v2, prefixo `bc1z`. Compromete só com a raiz de Merkle do script (Taproot sem key-path). Protege contra exposição longa; **não** protege contra exposição curta (chave revelada na mempool) e **não** traz assinatura pós-quântica | https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki `[F]` |
| **BIP-361** (Lopp e outros 5) — migração e fim das assinaturas legadas | Draft informativo, 2026-04-14 | Fase A (~3 anos após ativação): moedas só podem ir para scripts pós-quânticos. Fase B (2 anos depois): gastos ECDSA/Schnorr só via protocolo de resgate. Assinatura PQ exigida ainda "TBD" | https://postquantum.com/security-pqc/ethereum-bitcoin-post-quantum-deadlines/ (2026-12-01) `[S]`; https://bip361.org |
| **Hourglass** | proposta | 1 gasto de P2PK por bloco: limita o ritmo do saque em vez de congelar | idem `[S]`; Chaincode `[F]` |
| Commit-Delay-Reveal / variantes "lifted" | pesquisa | migração opt-in com atraso de ~6 meses | Chaincode `[F]` |
| Assinaturas PQ | sem BIP numerado | candidatos: SLH-DSA/SPHINCS+, FALCON, ML-DSA (rascunho com ML-DSA-65 em 2026-11-13), SHRINCS (hash-based, Blockstream, rascunho em ago/2026); Lamport via OP_CAT (BIP-347) | postquantum.com e tftc.io `[S]`; Chaincode `[F]` |
| Fireblocks PQB (Binohash + QSB da StarkWare) | produto, sem soft fork | transações resistentes sem mudar consenso; sem auditoria independente; não-padrão para a maioria dos nós | postquantum.com `[S]` |

**Linha do tempo:** nenhum rascunho tem data de ativação. Estimativa ilustrativa (postquantum.com): se um BIP de assinatura PQ fosse numerado hoje e andasse no ritmo do Taproot (22 meses), migração começaria por volta de out/2028, Fase A ~2031, Fase B ~2033. Chaincode: trilha curta de ~2 anos e completa de ~7 anos; migrar todos os UTXOs levaria ~76 dias com 100% do espaço de bloco. Hunter Beast: ~7 anos a partir do consenso.

**O que mudou depois do advisory:**
- 2026-12-03: nove contribuidores do Core (Poinsot, Fields, instagibbs, Nick, Corallo, fanquake, Murch, Wuille, Ruffing) dizem que pretendem publicar BIPs pós-quânticos antes do fim de jan/2027: esquema de assinatura, integração no Script e ao menos um novo tipo de saída. https://www.tftc.io/post-quantum-bitcoin-f2pool-wang-chun-core-developers-bips-january-2027 `[S]`
- 2026-12-04: Wang Chun (F2Pool, ~17% dos blocos) diz que sinalizaria por proposta bem revisada; não vê ameaça iminente. Idem `[S]`
- Coinbase "Code Red" (Armstrong, https://x.com/brian_armstrong/status/2128548577576104301, não aberto): acelerar proteções pós-quânticas internas; criptógrafo sênior da empresa diz que ativos não estão em risco hoje. https://fortune.com/2026/12/03/bitcoin-anthropic-coinbase-ai-encryption/ `[S]`. O prazo de "28 dias" aparece só em manchete (https://cryptonews.net/news/market/33847663/): NOT VERIFIED.
- Adam Back: espera que custodiantes, ETFs e exchanges adotem primeiro os endereços novos quando os rascunhos saírem em janeiro; critica o advisory por não tratar o efeito sobre reticulados. https://en.coinotag.com/adam-back-bitcoin-btc-quantum-ready-drafts-january (2026-12-05) e https://www.gncrypto.news/news/nsa-quantum-resistant-encryption-bitcoin-quantum-attack-fixes/ (2026-12-02) `[S]`
- Lopp defende congelar moedas dormentes; Back é contra congelamento pré-determinado (CoinDesk 2026-11-22, via postquantum.com) `[S]`.
- Cloudflare antecipou meta pós-quântica de 2029 para 2027; Chrome deixa de confiar em CAs ECDSA P-256 em 2027-03-15 (Valsorda) `[F]`.

**Orientação prática a holders:**

| Quem | Orientação | Fonte |
|---|---|---|
| Justin Drake | Abaixo de US$ 10 mi: não fazer nada agora e cuidado com golpes. Custodiantes: "modo bunker", endereço novo a cada gasto, tratar chave pública como dado sensível. Pediu à Binance mover fundos dos dois endereços expostos | defiprime `[S]`; https://www.tokenpost.com/news/technology/67693 (2026-12-03) `[S]` |
| Google Quantum AI | Não reutilizar chave pública; evitar P2TR por ora; P2MR (BIP-360) como remendo; mempools privadas e commit-reveal contra ataque no gasto | arXiv 2603.28846 `[F]` |
| Chaincode | Endereços com hash e sem reuso seguram exposição longa; P2PK, P2MS e P2TR expõem a chave por construção | chaincode.com `[F]` |
| VentureBeat (genérico) | Evitar reuso e manter firmware atualizado | `[S]` |
| Ledger, Casa, River, Unchained | orientação específica pós-advisory NOT VERIFIED | — |

`[C]` Para o modelo clássico de Guillemet (meses e bilhões por chave) só existe ataque de exposição longa. Consequências para a calculadora:
- Seguro neste modelo: P2PKH/P2WPKH/P2SH/P2WSH nunca gastos.
- Exposto: P2PK, P2TR (chave no output), qualquer endereço já gasto e reutilizado.
- Multisig m-de-n multiplica o custo por m (sem contar amortização).
- xpub: quem tem o xpub conhece todas as chaves públicas filhas não-hardened, mesmo de endereços nunca gastos; servidores de carteira e watch-only viram ponto de exposição (coerente com o conselho de Drake). Propriedade do BIP-32, não reconferida em fonte nesta sessão.

---

## PARAMS

```json
{
  "PARAMS": {
    "attack_ops_log2": {"value": 85, "low": 85, "high": 128, "unit": "log2(operacoes)", "source": "https://cr.yp.to/nonuniform/nonuniform-20130914.pdf", "date": "2013-09-14", "note": "2^(n/3) hipotetico; BL real: ~2*l^(1/3)=2^86 online + 2^170 de pre-computacao. Hoje: 2^128 (rho)."},
    "gpu_ops_per_sec": {"value": 5.0e9, "low": 1.6e9, "high": 1.93e10, "unit": "ops EC/s por GPU", "source": "https://github.com/RetiredC/RCKangaroo", "date": "2026-12-05", "note": "5e9 = premissa de Guillemet. RCKangaroo v4.0 declara 14,5e9 (RTX 4090) e 19,3e9 (RTX 5090). Piso: P-256 rho 1,632e9 em RTX PRO 6000 Blackwell (https://eprint.iacr.org/2026/2469, 2026-10-14)."},
    "gpu_usd_per_hour": {"value": 0.40, "low": 0.25, "high": 1.39, "unit": "USD/GPU-hora", "source": "https://www.runpod.io/gpu-models/rtx-5090", "date": "2026-12-05", "note": "0,40 = implicito na conta de Guillemet (860 bi / 2,15e12 GPU-h). RunPod RTX 5090: 0,69 community, 1,39 secure. 0,25 = piso de marketplace (manchete TechRadar, data nao conferida). Preco de RTX 4090 NOT VERIFIED."},
    "network_hashrate_ehs": {"value": 970, "low": 904, "high": 1056, "unit": "EH/s", "source": "https://mempool.space/api/v1/mining/hashrate/1m", "date": "2026-12-05", "note": "Atual 978 EH/s; faixa = medias diarias de 28/nov a 4/dez. CoinWarz: 916 EH/s."},
    "fleet_j_per_th": {"value": 17, "low": 13.5, "high": 28.2, "unit": "J/TH", "source": "https://hoge.gg/bitcoin-hashrate-growth-energy-efficiency-2026/", "date": "2026-10-15", "note": "17 = CBECI ~16 GW / 940 EH/s (calculo do artigo, secundario; dia aproximado). 13,5 = S21 XP. 28,2 = Cambridge jun/2024 (https://sqmagazine.co.uk/bitcoin-energy-consumption-statistics/)."},
    "network_power_gw": {"value": 16, "low": 13, "high": 27, "unit": "GW", "source": "https://hoge.gg/bitcoin-hashrate-growth-energy-efficiency-2026/", "date": "2026-10-15", "note": "CBECI citado em fonte secundaria; faixa derivada de J/TH x hashrate."},
    "electricity_usd_per_kwh": {"value": 0.05, "low": 0.045, "high": 0.085, "unit": "USD/kWh", "source": "https://sqmagazine.co.uk/bitcoin-energy-consumption-statistics/", "date": "2025-04-01", "note": "Mediana de mineradores US$ 45/MWh (Cambridge, relatorio abr/2025, via secundaria). 0,085 = valor que reproduz os US$ 15 mi de Guillemet a 17 J/TH."},
    "hash_equiv_cost_2pow85_usd": {"value": 9.1e6, "low": 6.5e6, "high": 1.52e7, "unit": "USD por 2^85 SHA-256d (so eletricidade)", "source": "calculo proprio a partir dos parametros acima", "date": "2026-12-05", "note": "Guillemet: US$ 15 mi; Bunz: > US$ 12 mi. ~11 h da rede inteira."},
    "ec_vs_hash_factor": {"value": 300, "low": 10, "high": 2000, "unit": "x (custo de 1 op EC / 1 SHA-256d em ASIC)", "source": "https://x.com/p3b7_/status/2129152247799947571", "date": "2026-12-05", "note": "PREMISSA, nao medida. Guillemet: 100-1000 (300 = media geometrica aprox.). Sem ASIC publicado para ECDLP primo de 256 bits. Em GPU a razao e ~1x (RTX 5090: 19,3 G saltos/s vs ~28 GH/s SHA-256). 2000 = paridade de energia com GPU; 10 = chute otimista sem fonte."},
    "multi_target_scaling": {"value": "sqrt", "low": "fixo+online", "high": "linear", "unit": "modo", "source": "https://blog.cr.yp.to/20151120-batchattacks.html", "date": "2015-11-20", "note": "Rho: K chaves custam ~sqrt(K) x uma chave. BL: pre-computacao reutilizavel (https://eprint.iacr.org/2012/458). Ataque rumoreado: desconhecido."},
    "btc_price_usd": {"value": 43178, "low": 43000, "high": 60900, "unit": "USD", "source": "https://www.coingecko.com/en/coins/bitcoin", "date": "2026-12-05", "note": "CoinGecko; -15,6% em 24 h; faixa = minimo/maximo aproximados de 7 dias."},
    "btc_market_cap_usd": {"value": 8.687e11, "low": null, "high": null, "unit": "USD", "source": "https://www.coingecko.com/en/coins/bitcoin", "date": "2026-12-05", "note": "Oferta circulante 20.119.925 BTC."},
    "btc_supply": {"value": 20119925, "low": null, "high": 21000000, "unit": "BTC", "source": "https://www.coingecko.com/en/coins/bitcoin", "date": "2026-12-05", "note": ""},
    "exposed_btc_total": {"value": 6700000, "low": 6040000, "high": 7222275, "unit": "BTC", "source": "https://arxiv.org/abs/2603.28846", "date": "2026-03-30", "note": "Google: 6,7-6,9 mi. Glassnode 6,04 mi (2026-05-20). TokenPost 7,22 mi (2026-12-03, origem dos dados nao informada). Chaincode/Project Eleven 6,26 mi (2025)."},
    "exposed_btc_p2pk": {"value": 1720747, "low": 1700000, "high": 1720747, "unit": "BTC", "source": "https://chaincode.com/bitcoin-post-quantum.pdf", "date": "2025-05-01", "note": "Google 2026: ~1,7 mi."},
    "exposed_btc_p2tr": {"value": 146715, "low": null, "high": null, "unit": "BTC", "source": "https://chaincode.com/bitcoin-post-quantum.pdf", "date": "2025-05-01", "note": "Desatualizado; P2TR cresceu desde entao."},
    "exposed_btc_reuse": {"value": 4120000, "low": null, "high": null, "unit": "BTC", "source": "https://research.glassnode.com/measuring-bitcoins-quantum-exposed-supply/", "date": "2026-05-20", "note": "Exposicao operacional (reuso/gasto parcial)."},
    "satoshi_btc": {"value": 1100000, "low": 600000, "high": 1100000, "unit": "BTC", "source": "https://chaincode.com/bitcoin-post-quantum.pdf", "date": "2025-05-01", "note": "~22.000 saidas P2PK de ~50 BTC, cada uma com chave propria (CoinDesk 2026-02-22 via https://postquantum.com/quantum-threat-crypto/bitcoin-quantum-vulnerability/)."},
    "satoshi_outputs": {"value": 22000, "low": null, "high": null, "unit": "saidas P2PK", "source": "https://postquantum.com/quantum-threat-crypto/bitcoin-quantum-vulnerability/", "date": "2026-05-12", "note": "Secundaria."},
    "top_exposed_addresses": [
      {"label": "Binance cold wallet", "address": "34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo", "btc": 248597.59, "script_type": "P2SH-P2WPKH", "multisig": false, "keys_needed": 1, "source": "https://dune.com/queries/9251769", "date": "2026-12-05"},
      {"label": "Binance cold wallet (rotulo nao reconfirmado)", "address": "3M219KR5vEneNb47ewrPfWyb5jQ2DjxRP6", "btc": 170895.69, "script_type": "P2SH-P2WPKH", "multisig": false, "keys_needed": 1, "source": "https://dune.com/queries/9251769", "date": "2026-12-05"},
      {"label": "Bitfinex", "address": "bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97", "btc": 157010.08, "script_type": "P2WSH", "multisig": true, "keys_needed": 3, "source": "https://dune.com/queries/9251769", "date": "2026-12-05"},
      {"label": "Robinhood (rotulo nao reconfirmado)", "address": "bc1ql49ydapnjafl5t2cp9zqpjwe6pdgmxy98859v2", "btc": 140849.99, "script_type": "P2WPKH", "multisig": false, "keys_needed": 1, "source": "https://dune.com/queries/9251769", "date": "2026-12-05"},
      {"label": "Tether (rotulo nao reconfirmado)", "address": "bc1qjasf9z3h7w3jspkhtgatgpyvvzgpa2wwd2lr0eh5tx44reyn2k7sfc27a4", "btc": 96932.41, "script_type": "P2WSH", "multisig": null, "keys_needed": null, "source": "https://mempool.space/api/address/bc1qjasf9z3h7w3jspkhtgatgpyvvzgpa2wwd2lr0eh5tx44reyn2k7sfc27a4", "date": "2026-12-05"}
    ],
    "quantum_estimates": [
      {"label": "Roetteler et al. 2017", "date": "2017-06-21", "logical_qubits": 2330, "toffolis": 1.29e11, "physical_qubits": null, "runtime_hours": null, "source": "https://arxiv.org/abs/1706.06752"},
      {"label": "Haner et al. 2020", "date": "2020-01-27", "logical_qubits": 2124, "toffolis": null, "physical_qubits": null, "runtime_hours": null, "source": "https://arxiv.org/abs/2001.09580"},
      {"label": "Webber et al. 2022 (1 hora)", "date": "2021-08-27", "logical_qubits": 2871, "toffolis": null, "physical_qubits": 3.17e8, "runtime_hours": 1, "source": "https://arxiv.org/abs/2108.12371"},
      {"label": "Webber et al. 2022 (1 dia)", "date": "2021-08-27", "logical_qubits": 2871, "toffolis": null, "physical_qubits": 1.3e7, "runtime_hours": 24, "source": "https://arxiv.org/abs/2108.12371"},
      {"label": "Litinski 2023", "date": "2023-06-14", "logical_qubits": null, "toffolis": 5.0e7, "physical_qubits": 6.9e6, "runtime_hours": 0.167, "source": "https://arxiv.org/abs/2306.08585"},
      {"label": "Gidney 2025 (RSA-2048, contexto)", "date": "2025-05-21", "logical_qubits": 1537, "toffolis": 6.5e9, "physical_qubits": 8.98e5, "runtime_hours": 120, "source": "https://arxiv.org/abs/2505.15917"},
      {"label": "Chevignard-Fouque-Schrottenloher 2026", "date": "2026-02-17", "logical_qubits": 1193, "toffolis": 5.4e11, "physical_qubits": null, "runtime_hours": null, "source": "https://eprint.iacr.org/2026/280"},
      {"label": "Oratomic/Caltech (atomos neutros)", "date": "2026-03-30", "logical_qubits": null, "toffolis": null, "physical_qubits": 26000, "runtime_hours": 240, "source": "https://www.postquantumsecurity.org/trackers/qubit-estimates.html"},
      {"label": "Google Quantum AI 2026 (poucos qubits)", "date": "2026-03-30", "logical_qubits": 1200, "toffolis": 9.0e7, "physical_qubits": 5.0e5, "runtime_hours": 0.38, "source": "https://arxiv.org/abs/2603.28846"},
      {"label": "Google Quantum AI 2026 (poucas portas)", "date": "2026-03-30", "logical_qubits": 1450, "toffolis": 7.0e7, "physical_qubits": 5.0e5, "runtime_hours": 0.30, "source": "https://arxiv.org/abs/2603.28846"},
      {"label": "Luo et al. 2026 v3", "date": "2026-09-05", "logical_qubits": 835, "toffolis": 2.2e9, "physical_qubits": null, "runtime_hours": null, "source": "https://arxiv.org/abs/2607.13816"},
      {"label": "IonQ 2026 (ions)", "date": "2026-09-08", "logical_qubits": 1450, "toffolis": 4.0e7, "physical_qubits": 19397, "runtime_hours": 617, "source": "https://eprint.iacr.org/2026/1916"},
      {"label": "Georgia Tech (Jo & Lee) 2026, so assintotico", "date": "2026-09-14", "logical_qubits": 640, "toffolis": null, "physical_qubits": null, "runtime_hours": null, "source": "https://eprint.iacr.org/2026/2014"},
      {"label": "Alice & Bob 2026 (qubits de gato)", "date": "2026-10-28", "logical_qubits": null, "toffolis": null, "physical_qubits": 30000, "runtime_hours": 1, "source": "https://eprint.iacr.org/2026/2665"},
      {"label": "ECDSA.fail 1.151 qubits (SO adicao de ponto)", "date": "2026-07-26", "logical_qubits": 1151, "toffolis": 1299453, "physical_qubits": null, "runtime_hours": null, "source": "https://arxiv.org/abs/2609.09582"},
      {"label": "ECDSA.fail recorde atual (SO adicao de ponto, QxT=0,885 bi)", "date": "2026-12-05", "logical_qubits": 1227, "toffolis": 721606, "physical_qubits": null, "runtime_hours": null, "source": "https://quantum.starkware.co/research/ecdsa-resource-estimates"}
    ],
    "point_additions_per_full_attack": {"value": 33, "low": null, "high": null, "unit": "adicoes equivalentes", "source": "https://arxiv.org/abs/2603.28846", "date": "2026-03-30", "note": "Derivado: 70 mi / 2,1 mi. Usar so para escalar o placar do ECDSA.fail, com aviso de extrapolacao."},
    "qubit_cost": {
      "usd_per_physical_qubit_today": {"value": 79000, "low": 25000, "high": 188000, "unit": "USD/qubit", "source": "https://postquantum.com/quantum-computing/total-cost-breaking-rsa-2048-crqc/", "date": "2026-04-11", "note": "Derivado de precos de sistema nao oficiais: 127 qubits por > US$ 10 mi; Mintlayer: US$ 10-75 mi por 399 qubits. Baixa confiabilidade."},
      "usd_per_physical_qubit_projected": {"value": 1000, "low": 500, "high": 10000, "unit": "USD/qubit", "source": "https://postquantum.com/quantum-computing/total-cost-breaking-rsa-2048-crqc/", "date": "2026-04-11", "note": "Derivado de US$ 500 mi-1 bi+ para ~1 mi qubits supercondutores (estimativa do autor). Teto de 10.000 e chute meu."},
      "watts_per_physical_qubit": {"value": 6, "low": 6, "high": 73, "unit": "W/qubit", "source": "https://postquantum.com/quantum-computing/total-cost-breaking-rsa-2048-crqc/", "date": "2026-04-11", "note": "6 W = RAND 2023 (citado). 73 W = Mintlayer (63 W controle + 10 W criogenia), https://www.mintlayer.com/blog/quantum-computing-bitcoin-ecdsa-energy-cost/ (2026-06-12)."},
      "announced_system_costs_usd": {"value": 1.0e9, "low": 6.2e8, "high": 1.0e10, "unit": "USD", "source": "https://www.bloomberg.com/news/articles/2025-07-21/chicago-s-1-billion-quantum-computer-to-start-operating-in-2028", "date": "2025-07-21", "note": "PsiQuantum Chicago ~US$ 1 bi; Brisbane ~US$ 620 mi publicos; IBM US$ 10 bi em 5 anos (programa inteiro, nao uma maquina)."}
    }
  }
}
```

---

## Divergências e ressalvas

1. **O expoente 2^(n/3) é inferência, não fato.** Não há paper, algoritmo nem tempo de execução públicos. Drake diz que o tempo de execução não é público e lista também L[1/2]; Menezes especula; Valsorda não fala em expoente. A calculadora deve tratar 85 bits como cenário.
2. **Preço do BTC:** US$ 43.178 em 5/dez (CoinGecko), abaixo dos ~US$ 48–51 mil do contexto. Os "US$ 11 bi" da Binance fecham a US$ 43 mil (US$ 10,7 bi).
3. **Taxa de GPU:** Guillemet usa 5 G ops/s; o RCKangaroo declara 14,5–19,3 G/s (autodeclarado), e o único paper acadêmico de 2026 mede 1,6 G/s em P-256. A faixa de custo em GPU vai de ~US$ 140 bi a ~US$ 4,5 tri. Um "passo" do ataque hipotético pode custar mais que um salto de kangaroo.
4. **"US$ 15 mi de eletricidade"** está no topo; com 17 J/TH e US$ 0,045–0,05/kWh dá US$ 8–9 mi. Meio dia de receita total da rede hoje é ~US$ 9,7 mi. Bünz chegou a > US$ 12 mi.
5. **Fator 100–1000× EC/hash:** sem fonte medida. Em GPU a razão é ~1×. Em ASIC o intervalo plausível é mais largo (10–2.000×). É o parâmetro que mais move o resultado.
6. **Bünz vs. Guillemet:** os dois partem da mesma régua (mineração). Bünz para em ~US$ 12 mi por chave; Guillemet multiplica por 100–1000 e chega a US$ 1,5–15 bi. A diferença inteira é o item 5.
7. **Capex e tempo ficam de fora do modelo de Guillemet:** a conta de eletricidade pressupõe uma frota de ~16 GW de ASICs de EC rodando 50–500 dias. Com menos hardware, o tempo cresce na mesma proporção.
8. **Memória:** a versão de Bernstein–Lange precisa de ~2^85 entradas de tabela (~10^27 bytes). O rumor só faz sentido se o ataque dispensar tabela e pré-computação.
9. **Multi-alvo:** para rho, K chaves custam √K; para BL, a pré-computação é reutilizável. Tratar "custo por chave" como constante superestima o custo de saquear muitas chaves e ignora que a primeira chave é a mais cara.
10. **Endereço da Binance é chave única** (P2SH-P2WPKH), não multisig — verificado on-chain. Já o da Bitfinex é 3-de-5.
11. **Segundo maior endereço exposto:** TokenPost dá 164.878 BTC; meu saldo para 3M219… é 170.896 BTC. Rótulos de Robinhood, Tether e do 2º endereço da Binance não foram reconfirmados em fonte.
12. **Total exposto varia de 6,0 a 7,2 mi BTC** conforme metodologia e data; a CoinShares fala em só ~10 mil BTC de "risco real" (critério bem mais restrito). O número de 8,1 mi atribuído a Drake não foi verificado.
13. **Placar ECDSA.fail ≠ ataque completo.** Os 2,99 bi / 0,885 bi são qubits × Toffolis de uma adição de ponto. O ataque inteiro do Google é ≤ 1.200 qubits × ≤ 90 mi Toffolis.
13b. **Google, tempo por variante:** o paper dá 18 ou 23 min; no PARAMS associei 23 min à variante de ≤ 1.200 qubits e 18 min à de ≤ 1.450. Essa associação é suposição minha, não conferida no texto.
14. **Circuito de 1.151 qubits:** as fontes datam de 26/jul/2026 (paper de set/2026), não nov/2026. Em out/2026 já havia circuitos de 874 qubits (com mais Toffolis) e menção a 813.
15. **"Georgia Tech set/2026"** (Jo & Lee, ePrint 2026/2014) só dá assintóticos (5n/2 qubits, Õ(n²) Toffolis); o resumo tem uma inconsistência interna (Õ(n) vs Õ(n²)). O valor 640 no PARAMS é só 5n/2, sem o termo o(n).
16. **Mintlayer:** usa Webber 2022 (317 mi de qubits) e preços de sistema não oficiais; os US$ 7,9–59,6 tri de capex estão obsoletos frente a < 500 mil qubits (Google), 30 mil (Alice & Bob) ou 19 mil íons em 26 dias (IonQ). Energia por execução nas estimativas de 2026 é irrisória.
17. **Alice & Bob e IonQ** dependem de hardware que não existe: tempo de bit-flip de ~100 anos; 19 mil íons com arquitetura ainda não construída. Maior demonstração real: 48 qubits lógicos.
18. **Custo por qubit:** todos os números são derivações de estimativas de terceiros, sem preço oficial de fornecedor.
19. **Puzzle #135:** "200 GPUs por 5 meses" não fecha com ~2^67 operações às taxas declaradas (faltaria um fator 3–4). Puzzle #130 não verificado.
20. **Papers subexponenciais (Bochum, Zhejiang, Kaarelson)** são condicionais a preprints de OpenAI/Anthropic ainda sem revisão concluída e só ganham do rho em tamanhos astronômicos. Não sustentam o rumor de dezembro.
21. **P = BQP (Shkreli):** negado pela OpenAI, sem evidência, e incoerente com a NSA manter P-384/RSA.
22. **Não acessados diretamente:** todos os posts no X (Guillemet, Drake, Bünz, Armstrong, Shkreli), o post de Menezes no LinkedIn, o PDF do advisory da NSA (lido via Valsorda e postquantum.com), CBECI ao vivo, Project Eleven Risq List, HAL. Não encontrei críticas publicadas à estimativa de Guillemet de 5/dez.
23. **Fontes fracas usadas por falta de alternativa:** hoge.gg (eficiência da frota), sqmagazine, btcpuzzlesearch, trackers qdaycountdown e postquantumsecurity.org, manchetes de preço de GPU e de wafer.
