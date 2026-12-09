# Notas do verificador de endereços

Estado em 05/12/2026. Cobre `public/index.html`, `lib/analise.mjs`, `lib/resumo.mjs`, `api/resumo.js`, `build.mjs`, os testes e a configuração da Vercel. A calculadora de `/custo/` é de outro time e não foi tocada.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `lib/analise.mjs` | Lógica pura: SHA-256, Base58Check, Bech32/Bech32m, classificação, fatos Esplora, leitura de script, motor de veredito, texto copiável. Fonte única. |
| `lib/resumo.mjs` | Lógica de `/api/resumo`: validação dos parâmetros, prompt, chamada à Venice, cache e teto diário. `DEFAULT_MODEL` fica no topo. |
| `api/resumo.js` | Entrada da função na Vercel (`export default { fetch }`). Só instancia o handler. |
| `src/index.template.html` | HTML, CSS da página e JS de interface. |
| `build.mjs` | Embute `src/tema.css` e `lib/analise.mjs` no template e grava `public/index.html`. `node build.mjs --check` acusa cópia desatualizada. |
| `scripts/render-check.mjs` | Abre a página no Chrome (Playwright) com a rede simulada, confere comportamento e grava capturas em `shots/verificador-*.png`. |
| `tests/enderecos.test.mjs`, `veredito.test.mjs`, `resumo-api.test.mjs`, `build.test.mjs` | `node:test`. |

Não edite `public/index.html` à mão: `tests/build.test.mjs` falha se ele divergir do template, do tema ou da lib.

## Decisões

1. **Sem `<form>`.** O campo é um `textarea` com botão `type="button"`. Em iframe com sandbox sem `allow-forms` o evento de envio nem dispara, então Enter e clique chamam a análise direto.
2. **CSP na própria página** (`<meta>`): só conecta ao próprio site, a mempool.space e a blockstream.info. Também `referrer: no-referrer`, para a API pública não saber de qual site veio a consulta.
3. **Endereço nunca vai na URL do nosso site.** Não há link do tipo `?endereco=`, para não cair em log da Vercel.
4. **Reserva em blockstream.info.** Se mempool.space falhar ou passar de 8 s, o endereço é consultado em blockstream.info. A linha de privacidade pedida cita só mempool.space; o relatório mostra a fonte usada em "Fonte dos dados". Vale decidir se a frase deve citar as duas.
5. **P2PK é consultado por scripthash** (`/api/scripthash/{sha256 do scriptPubKey}`), porque chave pública crua não tem endereço. A chave é validada na curva (ponto inexistente dá erro).
6. **Proteção contra colar segredo.** WIF, xprv, seed de 12 a 24 palavras e hex de 64 caracteres geram alerta e nunca são analisados; o campo é limpo. xpub gera aviso próprio.
7. **Níveis.** Os quatro pedidos, mais dois de modo offline: "Depende do histórico" (tipos com hash) e "Exposta por desenho" (Taproot e P2PK, saldo não consultado). Gasto pendente na mempool conta como chave exposta e muda a frase do veredito, sem criar nível novo.
8. **Estado "Informativo" / "Sem dado" nos critérios.** Além de OK, Atenção e Risco. Usado quando a pergunta não se aplica (multisig em endereço de chave única) ou quando não há dado (offline, script ainda não revelado).
9. **"Prioridade para este endereço" em vez de "urgente".** Marca o que vale para o endereço analisado sem sugerir perigo imediato, que o enquadramento condicional não sustenta. O resto fica em "Higiene geral".
10. **Frase do nível protegido:** "a chave pública não foi revelada por ele", e não "nunca foi publicada". A mesma chave pode ter aparecido por outro caminho (outro formato de endereço, assinatura de mensagem, fork). Por isso há um quinto item no autoexame: mesma chave usada em outro formato de endereço.
11. **Taproot e multisig.** O critério diz que quem quebrar a chave do endereço gasta sozinho, mesmo com MuSig por trás. Vale também para Taproot com script: a chave de saída sempre permite o gasto pelo caminho da chave.
12. **Exemplos (chips).** "SegWit nunca gasto" usa o P2WPKH de hash zerado (`bc1qqqq…9e75rs`), para o qual ninguém conhece chave. "Taproot" usa o vetor do BIP-86. "Legacy reutilizado" usa `1BgGZ9…SAMH`, que é a mesma chave do vetor do BIP-173 (chave privada 1, conhecida de todos). Nenhum é carteira de alguém. Não usei o endereço do bloco gênese: ele nunca gastou por P2PKH, mas a chave dele está publicada no próprio bloco gênese, e o relatório diria "protegido".
13. **Resumo por IA.** A API aceita só a query string canônica (mesmos nomes, mesma ordem, sem parâmetro extra) e recusa combinações incoerentes (Taproot com `e=0`, multisig em P2WPKH etc.). São 4.512 combinações válidas, 160 sem contar as variações de k-de-n. A saída do modelo passa por um filtro que descarta texto com ano, porcentagem, link, lista, emoji ou afirmação de roubo; nesse caso a resposta é 204.
14. **Tema.** Paleta, raio e fontes vêm de `src/tema.css`, embutido pelo build. A única cor ajustada na página é o texto das etiquetas de estado e do erro, misturado com `--text`: no tema claro, `--up`, `--warn` e `--down` sobre o próprio fundo tingido ficam entre 3,9:1 e 4,2:1, abaixo do AA. Com o ajuste ficam acima de 5,5:1. O mesmo problema existe em qualquer página que use `.tag.up/.warn/.down` do tema sem ajuste.
15. **Build na Vercel.** `vercel.json` roda só `node build.mjs`. `build-custo.mjs` não entra no build: a saída de `/custo/` vai como está no repositório.
16. **Cache da fonte.** `/assets/*` sai com `max-age=31536000, immutable`. Se a fonte for trocada, mude o nome do arquivo.
17. **Mesma chave em P2PK (09/12/2026).** A Esplora (mempool.space e blockstream.info) guarda as saídas P2PK fora do endereço 1… da mesma chave, então um Legacy que nunca gastou saía como protegido mesmo com a chave crua na blockchain (caso real: `12cbQL…`, chave da recompensa do bloco 9). Para endereços 1…, a página consulta `blockchain.info/balance?active=…&cors=true`, que junta P2PK e P2PKH. Se o total recebido lá passa o da Esplora, a diferença é P2PK e o veredito vira exposto. O `/rawaddr` foi descartado: bloqueia com "Rate limited" depois de poucas consultas. Se a conferência falhar, o veredito não muda e aparece uma nota sugerindo colar a chave pública.

## Uso de cota (Vercel e Venice)

- A página é estática. Cada análise faz no máximo uma chamada a `/api/resumo`.
- Com resposta 200, o cache de borda guarda por 30 dias, por combinação e por região. Repetições não invocam a função.
- Respostas 204 (sem chave, falha, teto) não ficam em cache: sem chave configurada, cada análise custa uma invocação curta, sem chamada externa.
- Venice: cerca de 850 tokens de entrada e até 350 de saída por chamada. Com `claude-haiku-5-5` a US$ 0,10 / US$ 0,50 por milhão, dá uns US$ 0,00026 por chamada. As 4.512 combinações inteiras custariam perto de US$ 1,20. O teto é de 500 chamadas por dia por instância (cerca de US$ 0,13 por dia por instância, no pior caso).
- O teto e o cache em memória são por instância. Com várias instâncias ou regiões o limite real é um múltiplo disso.

## O que foi testado

- `node --test "tests/*.test.mjs"`: 57 testes meus (endereços 16, veredito 18, API do resumo 16, build 7), todos passando. A suíte completa, com os 8 de `/custo/`, dá 65 de 65.
- Endereços: os sete vetores pedidos, vetores inválidos do BIP-350, troca de bech32 por bech32m gerada no próprio teste, caractere trocado em cada formato, testnet/signet/regtest, Ethereum, Solana, segredos, P2PK. SHA-256 e checksum Base58 conferidos contra `node:crypto`.
- Veredito: matriz completa de 6 tipos × gastou × saldo × pendente (48 combinações), modo offline, leitura de script, recomendações, texto copiável, e uma varredura de todos os textos gerados contra frases de certeza, datas, porcentagens e enchimento.
- API: sem chave, três nomes de variável, corpo enviado à Venice, cabeçalhos de cache, 29 casos de parâmetro inválido, falhas e tempo limite da Venice, cache em memória, pedidos simultâneos, teto diário, filtro de saída. Tudo com `fetch` simulado.
- Navegador: `node scripts/render-check.mjs` com Chrome real e rede simulada, 149 verificações passando. Cenários: bc1q nunca gasto, bc1q gasto com saldo (com resumo), bc1p com saldo, rede fora (offline), reserva em blockstream, P2SH multisig lido de `/txs`, `/txs` fora do ar, P2PK, arquivo aberto por `file://`. Capturas em 390 px e 1280 px, claro e escuro, mais 360 px. Sem estouro horizontal e sem erro de script no console.

## O que não foi testado

- **Nenhuma chamada real a mempool.space, blockstream.info ou api.venice.ai.** O ambiente bloqueia os três. Formato das respostas, CORS e limites de taxa foram tomados da documentação Esplora, não observados.
- **Caminho `/api/scripthash/` para P2PK** nas duas APIs: implementado pelo formato documentado (SHA-256 do script, sem inverter), sem chamada real.
- **O modelo `claude-haiku-5-5` na Venice**: o identificador veio da coordenação e não foi conferido na lista de modelos. Se a Venice recusar, a API responde 204 e a página só não mostra o resumo. Os parâmetros `venice_parameters` também não foram exercitados contra a API real.
- **Estado on-chain dos três exemplos.** Uma tentativa de conferir por outra fonte de dados expirou. O Taproot é verdadeiro por definição e o de hash zerado não tem como ter gasto; o "Legacy reutilizado" (chave privada 1) é reutilizado e gasto com quase toda certeza, mas confira no ar antes de divulgar.
- **Deploy na Vercel**: `vercel.json`, o formato `export default { fetch }` e o cache de borda não foram exercitados num deploy.
- Safari, Firefox e leitores de tela. Só Chrome.

## Pendências

- O resumo por IA entra depois do relatório e empurra o conteúdo para baixo. Com cache de borda a resposta chega rápido; na primeira vez de cada combinação pode levar alguns segundos.
- A leitura de script olha só a primeira página de `/txs`. Endereço com muitos recebimentos recentes e gasto antigo cai em "script não identificado".
- O relatório é longo no celular (perto de 4.500 px). "Higiene geral" poderia vir recolhida.
- `aria-live` na região do resultado faz o leitor de tela ler o relatório inteiro. Foi pedido assim; uma alternativa é anunciar só o veredito e mover o foco.
- A página não detecta a mesma chave usada em outros tipos de endereço. Está no autoexame, não na análise.
