// build.mjs — gera public/index.html a partir de src/index.template.html.
// Embute, sem cópia manual:
//   - src/tema.css (tema compartilhado com /custo/) no topo do <style>;
//   - lib/analise.mjs (a mesma lógica usada pelos testes e por /api/resumo) no <script>.
// Uso:  node build.mjs          gera o arquivo
//       node build.mjs --check  sai com código 1 se public/index.html estiver desatualizado
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
const ler = (p) => readFileSync(join(raiz, p), 'utf8');
const DESTINO = 'public/index.html';

export function gerar() {
  const fonteLib = ler('lib/analise.mjs');
  if (/^\s*import\s/m.test(fonteLib)) throw new Error('lib/analise.mjs não pode ter import: ela é embutida na página');
  if (/^export\s+(default|\{|\*)/m.test(fonteLib)) throw new Error('lib/analise.mjs: use só "export function" e "export const"');
  const lib = fonteLib.replace(/^export\s+(?=(async\s+)?function\b|const\b|let\b|class\b)/gm, '');
  if (/^export\b/m.test(lib)) throw new Error('lib/analise.mjs: sobrou um export que o build não sabe embutir');
  const tema = ler('src/tema.css');

  let html = ler('src/index.template.html');
  for (const [marca, texto] of [['/*__TEMA__*/', tema], ['/*__ANALISE_MJS__*/', lib]]) {
    if (/<\/(script|style)/i.test(texto)) throw new Error('conteúdo embutido em ' + marca + ' não pode fechar <script> ou <style>');
    if (html.split(marca).length !== 2) throw new Error('marca ausente ou repetida no template: ' + marca);
    html = html.replace(marca, () => texto);
  }
  return html;
}

const direto = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (direto) {
  const html = gerar();
  const caminho = join(raiz, DESTINO);
  if (process.argv.includes('--check')) {
    const atual = existsSync(caminho) ? readFileSync(caminho, 'utf8') : '';
    if (atual !== html) {
      console.error(DESTINO + ' está desatualizado. Rode: node build.mjs');
      process.exit(1);
    }
    console.log(DESTINO + ' em dia');
  } else {
    mkdirSync(dirname(caminho), { recursive: true });
    writeFileSync(caminho, html);
    console.log(DESTINO, (html.length / 1024).toFixed(1) + ' KB');
  }
}
