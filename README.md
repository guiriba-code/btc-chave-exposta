# Chave exposta

Duas ferramentas sobre o risco à curva elíptica do Bitcoin (secp256k1):

- `/` — verificador: cole um endereço e veja se a chave pública dele está exposta, com critérios e recomendações.
- `/custo/` — calculadora: quanto custaria quebrar uma chave em cada cenário (hoje, boato do ataque 2^(n/3), computador quântico).

## Como funciona

- Páginas estáticas, um HTML por ferramenta, geradas por `node build.mjs` e `node build-custo.mjs` a partir de `src/` e `lib/`.
- O endereço é consultado do navegador direto em mempool.space (reserva: blockstream.info). Ele nunca passa pelo servidor.
- `/api/resumo` (opcional) pede à Venice um resumo em linguagem simples. Recebe só fatos anônimos (tipo, exposta ou não, faixa de saldo) e fica 30 dias em cache de borda.

## Variáveis de ambiente (Vercel)

- `Venice` (ou `VENICE_API_KEY`): chave da Venice. Sem ela, o site funciona e só não mostra o resumo.
- `RESUMO_MODEL` (opcional): modelo da Venice. Padrão: `claude-haiku-5-5`.

## Desenvolvimento

    npm test                 # 65 testes
    node build.mjs           # gera public/index.html
    node build-custo.mjs     # gera public/custo/index.html
    node scripts/render-check.mjs   # confere a página no Chrome com a rede simulada

Notas: `NOTAS-verificador.md` (decisões e pendências do verificador) e `research/custo-ataque.md` (pesquisa e fontes da calculadora).
