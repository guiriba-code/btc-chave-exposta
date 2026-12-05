/* Gera public/custo/index.html: um arquivo só, com o modelo (lib/custo.mjs) e os dados embutidos.
   Uso: node build-custo.mjs */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
const ler = (p) => readFileSync(join(raiz, p), 'utf8');

const lib = ler('lib/custo.mjs').replace(/^export /gm, '');
const dados = ler('src/custo.dados.js');
let html = ler('src/custo.template.html');
for (const [marca, texto] of [['/*__TEMA__*/', ler('src/tema.css')], ['/*__LIB__*/', lib], ['/*__DADOS__*/', dados]]) {
  if (html.split(marca).length !== 2) throw new Error('marca ausente ou repetida: ' + marca);
  html = html.replace(marca, () => texto);
}
mkdirSync(join(raiz, 'public/custo'), { recursive: true });
writeFileSync(join(raiz, 'public/custo/index.html'), html);
console.log('public/custo/index.html', (html.length / 1024).toFixed(1) + ' KB');
