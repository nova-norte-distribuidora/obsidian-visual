#!/usr/bin/env node
// Instala o visual do Obsidian numa pasta que já existe. Só módulos do Node (18+), sem internet.
// Uso:  node instalar.mjs --cofre="CAMINHO DA PASTA" [--simular] [--sem-pastas] [--com-obsidian-aberto]
//       node instalar.mjs --cofre="CAMINHO DA PASTA" --desfazer
// Mexe SÓ em <pasta>/.obsidian (com cópia antes) e cria as 5 pastas-base que faltarem. Nunca apaga nem altera notas.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const VISUAL = path.join(path.dirname(fileURLToPath(import.meta.url)), 'visual');
const BASE = [
  ['0-Caixa-de-Entrada', '#9aa0a6'],
  ['1-Projetos', '#f5873c'],
  ['2-Areas', '#46b9de'],
  ['3-Recursos', '#a98cff'],
  ['4-Arquivo', '#4a4c57'],
];
const CORES = ['#57c77e', '#0090ff', '#efd34f', '#ab4aba', '#12a594', '#ef5f6b', '#00a2c7', '#f76b15', '#bdee63', '#d6409f', '#6e56cf', '#a18072'];
const IGNORAR = new Set(['node_modules', '__pycache__']);

const args = process.argv.slice(2);
const tem = (n) => args.includes(`--${n}`);
const valor = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const parar = (msg, codigo = 1) => { console.error(`PAROU: ${msg}`); process.exit(codigo); };

const conhecidos = ['simular', 'sem-pastas', 'com-obsidian-aberto', 'desfazer'];
for (const a of args) if (!a.startsWith('--cofre=') && !conhecidos.includes(a.replace(/^--/, ''))) parar(`opção desconhecida: ${a}`);

let cofre = valor('cofre');
if (!cofre) parar('diga a pasta: --cofre="CAMINHO DA PASTA"');
if (process.platform === 'win32' && /^\/[a-z]\//i.test(cofre)) cofre = `${cofre[1].toUpperCase()}:${cofre.slice(2)}`; // caminho do Git Bash
if (cofre === '~' || /^~[\\/]/.test(cofre)) cofre = path.join(os.homedir(), cofre.slice(1));
cofre = path.resolve(cofre);
if (!fs.existsSync(cofre) || !fs.statSync(cofre).isDirectory()) parar(`a pasta não existe: ${cofre}`);
if (cofre === path.parse(cofre).root || cofre === path.resolve(os.homedir())) parar('escolha a pasta das notas, não o disco inteiro nem a pasta do usuário');
if (path.basename(cofre) === '.obsidian') parar('aponte para a pasta das notas, não para a .obsidian');

const simular = tem('simular');
const conf = path.join(cofre, '.obsidian');
const d = new Date();
const dois = (n) => String(n).padStart(2, '0');
const carimbo = `${d.getFullYear()}${dois(d.getMonth() + 1)}${dois(d.getDate())}-${dois(d.getHours())}${dois(d.getMinutes())}${dois(d.getSeconds())}`;
const feito = [];
const faz = (texto, fn) => { feito.push(texto); if (!simular) fn(); };

function obsidianAberto() {
  try {
    if (process.platform === 'win32') return /obsidian\.exe/i.test(execFileSync('tasklist', ['/FI', 'IMAGENAME eq Obsidian.exe', '/NH'], { encoding: 'utf8' }));
    execFileSync('pgrep', ['-x', process.platform === 'darwin' ? 'Obsidian' : 'obsidian']);
    return true;
  } catch { return false; }
}
if (!simular && !tem('com-obsidian-aberto') && obsidianAberto()) parar('o Obsidian está aberto e gravaria por cima. Feche o programa e rode de novo.', 3);

const livre = (base) => { let p = base, i = 2; while (fs.existsSync(p)) p = `${base}-${i++}`; return p; };
const escreve = (arq, dado) => { fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, JSON.stringify(dado, null, 2) + '\n'); };
function le(arq, padrao) {
  if (!fs.existsSync(arq)) return padrao;
  const texto = fs.readFileSync(arq, 'utf8').replace(/^\uFEFF/, '').trim();
  if (!texto) return padrao;
  try { return JSON.parse(texto); } catch { return parar(`não consegui ler ${arq}. Nada foi mudado.`); }
}

if (tem('desfazer')) {
  const marca = le(path.join(conf, 'visual-instalado.json'), null);
  if (!marca) parar('não achei instalação deste pacote nesta pasta');
  const antes = marca.copia && path.join(cofre, marca.copia);
  if (antes && !fs.existsSync(antes)) parar(`a cópia de antes sumiu: ${antes}`);
  faz(`guardar a configuração de agora em .obsidian-desfeito-${carimbo}`, () => fs.renameSync(conf, livre(path.join(cofre, `.obsidian-desfeito-${carimbo}`))));
  if (antes) faz(`voltar a configuração de antes (${marca.copia})`, () => fs.cpSync(antes, conf, { recursive: true }));
  console.log(`${simular ? 'SIMULAÇÃO (nada mudou)' : 'DESFEITO'}\n- ${feito.join('\n- ')}\nAs pastas-base criadas continuam lá; nenhuma nota foi tocada.`);
  process.exit(0);
}

// Lê tudo ANTES de gravar: arquivo quebrado para aqui, sem deixar pela metade.
const novo = (n) => JSON.parse(fs.readFileSync(path.join(VISUAL, n), 'utf8'));
const atual = {
  aparencia: le(path.join(conf, 'appearance.json'), {}),
  app: le(path.join(conf, 'app.json'), {}),
  comunidade: le(path.join(conf, 'community-plugins.json'), []),
  grafo: le(path.join(conf, 'graph.json'), {}),
  marca: le(path.join(conf, 'visual-instalado.json'), null),
};
const uniao = (a, b) => [...new Set([...(Array.isArray(a) ? a : []), ...b])];

// 1. Cópia do que existe. Reinstalar mantém a cópia original, para o --desfazer voltar ao começo.
let copia = atual.marca ? atual.marca.copia : null;
if (fs.existsSync(conf) && !atual.marca) {
  copia = path.basename(livre(path.join(cofre, `.obsidian-antes-${carimbo}`)));
  faz(`guardar a configuração atual em ${copia}`, () => fs.cpSync(conf, path.join(cofre, copia), { recursive: true }));
}

// 2. Pastas-base que faltam.
if (!tem('sem-pastas')) for (const [p] of BASE) if (!fs.existsSync(path.join(cofre, p))) faz(`criar a pasta ${p}`, () => fs.mkdirSync(path.join(cofre, p)));

// 3. Tema, paleta e plugins. O data.json de um plugin já em uso fica como está.
for (const parte of ['themes/Darkyan', 'snippets', 'plugins/new-3d-graph', 'plugins/synapse-graph']) {
  for (const f of fs.readdirSync(path.join(VISUAL, parte))) {
    if (f === 'data.json') continue;
    faz(`copiar ${parte}/${f}`, () => { fs.mkdirSync(path.join(conf, parte), { recursive: true }); fs.copyFileSync(path.join(VISUAL, parte, f), path.join(conf, parte, f)); });
  }
}

// 4. Uma cor por pasta: projetos primeiro (a regra mais específica tem de vir antes), depois as outras pastas, depois as bases.
const subpastas = (dir) => {
  const ehPasta = (n) => { try { return fs.statSync(path.join(dir, n)).isDirectory(); } catch { return false; } };
  if (!ehPasta('.')) return [];
  return fs.readdirSync(dir).filter((n) => !n.startsWith('.') && !IGNORAR.has(n) && ehPasta(n)).sort((x, y) => x.localeCompare(y, 'pt-BR'));
};
const bases = new Set(BASE.map(([p]) => p));
const proprias = [...subpastas(path.join(cofre, '1-Projetos')).map((n) => `1-Projetos/${n}`), ...subpastas(cofre).filter((n) => !bases.has(n))];
const grupos = [...proprias.map((p, i) => [p, CORES[i % CORES.length]]), ...BASE];
const consulta = (p) => (/[^\p{L}\p{N}_./-]/u.test(p) ? `path:"${p}"` : `path:${p}`);

// 5. Ajustes: soma com o que já existe.
faz('ligar o tema, a cor e a paleta', () => {
  const v = novo('appearance.json');
  escreve(path.join(conf, 'appearance.json'), { ...atual.aparencia, ...v, enabledCssSnippets: uniao(atual.aparencia.enabledCssSnippets, v.enabledCssSnippets) });
});
faz('esconder node_modules e __pycache__ da busca e do gráfico', () => {
  const v = novo('app.json');
  escreve(path.join(conf, 'app.json'), { ...atual.app, userIgnoreFilters: uniao(atual.app.userIgnoreFilters, v.userIgnoreFilters) });
});
faz('ligar os dois gráficos', () => escreve(path.join(conf, 'community-plugins.json'), uniao(atual.comunidade, novo('community-plugins.json'))));
if (!fs.existsSync(path.join(conf, 'core-plugins.json'))) faz('ligar os recursos do Obsidian', () => escreve(path.join(conf, 'core-plugins.json'), novo('core-plugins.json')));
faz(`dar cor a ${grupos.length} pastas no gráfico comum`, () => {
  const nossas = grupos.map(([p, cor]) => ({ query: consulta(p), color: { a: 1, rgb: parseInt(cor.slice(1), 16) } }));
  const tenho = new Set(nossas.map((g) => g.query));
  const dele = (Array.isArray(atual.grafo.colorGroups) ? atual.grafo.colorGroups : []).filter((g) => !tenho.has(g.query));
  escreve(path.join(conf, 'graph.json'), { ...atual.grafo, ...novo('graph.json'), colorGroups: [...dele, ...nossas] });
});
for (const id of ['new-3d-graph', 'synapse-graph']) {
  const arq = path.join(conf, 'plugins', id, 'data.json');
  if (fs.existsSync(arq)) continue;
  faz(`ajustar ${id}`, () => {
    const v = novo(`plugins/${id}/data.json`);
    if (id === 'new-3d-graph') v.groups = grupos.map(([p, cor]) => ({ query: `path:${p}`, color: cor }));
    escreve(arq, v);
  });
}
faz('anotar a instalação', () => escreve(path.join(conf, 'visual-instalado.json'), { versao: 1, em: carimbo, copia }));

console.log(`${simular ? 'SIMULAÇÃO (nada mudou)' : 'INSTALADO'} em ${cofre}\n- ${feito.join('\n- ')}`);
