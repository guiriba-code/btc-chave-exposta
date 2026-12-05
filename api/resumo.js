// /api/resumo — função serverless da Vercel (runtime Node, handler no padrão Web).
// Devolve um resumo opcional em linguagem simples, escrito por IA (Venice).
// Recebe só tipo, flags e faixa de saldo: o endereço nunca chega aqui.
// Sem chave configurada (VENICE_API_KEY, VENICE ou Venice) responde 204 e a página não mostra nada.
// Toda a lógica está em lib/resumo.mjs (o modelo padrão, DEFAULT_MODEL, fica no topo daquele arquivo).

import { criarHandler } from '../lib/resumo.mjs';

const handler = criarHandler();

export default {
  fetch(request) {
    return handler(request);
  },
};
