#!/usr/bin/env node
// Monta em dist/ os pacotes prontos para cada IA. Uso: node scripts/build-packages.mjs
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { EDITIONS, bookName, loadEdition, readPassage } from '../server/bible.mjs';
import { MOMENTS, PARABLES, persona } from '../server/content.mjs';
import { SERVER_INFO } from '../server/protocol.mjs';
import { describeTools } from '../server/tools.mjs';
import { zip } from './zip.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = `${root}dist/`;
const read = (path) => {
  // Um link simbólico poderia levar para dentro do pacote algo de fora do projeto.
  if (!lstatSync(root + path).isFile()) throw new Error(`${path} não é um arquivo comum. Nada foi empacotado.`);
  return readFileSync(root + path);
};
const LANGS = ['pt', 'en', 'es'];
const ABOUT = 'Conversa sobre Jesus de Nazaré, suas parábolas e ensinamentos, com o texto da Bíblia à mão.';

const quote = (ref, lang) => {
  const { reference, verses } = readPassage(ref, lang);
  return `**${reference}**\n\n${verses.map((v) => `${v.number} ${v.text}`).join('\n')}`;
};
const localRef = (ref, lang) => ref.replace(/^\S+/, (book) => bookName(book, lang));
const creditLine = (lang) => `${EDITIONS[lang].name} (${EDITIONS[lang].license}).`;

const WORDS = {
  pt: { parables: 'As parábolas de Jesus', moments: 'Palavras para cada momento', context: 'Contexto', heart: 'No coração da parábola', question: 'Uma pergunta para a vida', also: 'Também em', related: 'Parábolas próximas', text: 'Texto bíblico' },
  en: { parables: 'The parables of Jesus', moments: 'Words for each moment', context: 'Context', heart: 'At the heart of the parable', question: 'A question for life', also: 'Also in', related: 'Related parables', text: 'Bible text' },
  es: { parables: 'Las parábolas de Jesús', moments: 'Palabras para cada momento', context: 'Contexto', heart: 'En el corazón de la parábola', question: 'Una pregunta para la vida', also: 'También en', related: 'Parábolas cercanas', text: 'Texto bíblico' },
};

const parablesDoc = (lang) => {
  const w = WORDS[lang];
  return `# ${w.parables}\n\n${w.text}: ${creditLine(lang)}\n\n${PARABLES.map((p) => [
    `## ${p.title[lang]}`, quote(p.refs[0], lang),
    ...(p.refs.length > 1 ? [`${w.also}: ${p.refs.slice(1).map((r) => localRef(r, lang)).join('; ')}`] : []),
    `**${w.context}:** ${p.context[lang]}`, `**${w.heart}:** ${p.heart[lang]}`, `**${w.question}:** ${p.question[lang]}`,
  ].join('\n\n')).join('\n\n')}\n`;
};
const momentsDoc = (lang) => {
  const w = WORDS[lang];
  const title = (id) => PARABLES.find((p) => p.id === id).title[lang];
  return `# ${w.moments}\n\n${w.text}: ${creditLine(lang)}\n\n${MOMENTS.map((m) => [
    `## ${m.label[lang]}`, ...m.refs.map((r) => quote(r, lang)), `**${w.related}:** ${m.parables.map(title).join('; ')}`,
  ].join('\n\n')).join('\n\n')}\n`;
};
const NT = new Set('MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' '));
const bibleDoc = (lang, wantNt) => {
  const verses = loadEdition(lang).verses.filter((v) => NT.has(v.book) === wantNt);
  return `${creditLine(lang)} https://ebible.org\n\n${verses.map((v) => `${bookName(v.book, lang)} ${v.chapter}:${v.number} ${v.text}`).join('\n')}\n`;
};

const research = read('pesquisa/personalidade-de-jesus.md').toString('utf8').replace(/\]\(\.\.\/[^)]*\)/g, '](https://github.com/Pernalonga29/o-semeador)');
const credits = read('CREDITS.md');
const license = read('LICENSE');

const DESCRIPTION = 'Companheiro de conversa que apresenta Jesus de Nazaré, suas parábolas e ensinamentos, com o texto da Bíblia. Use quando a pessoa quiser conversar sobre Jesus, fé, uma parábola ou um versículo, ou pedir uma palavra de conforto. '
  + 'Conversation companion about Jesus, his parables and teachings, with Bible text; use for questions about Jesus, faith, parables, Bible verses or words of comfort. '
  + 'Compañero de conversación sobre Jesús, sus parábolas y enseñanzas, con el texto de la Biblia.';
const skillFile = `---
name: o-semeador
description: ${JSON.stringify(DESCRIPTION)}
---

${persona('pt').trim()}

## Os arquivos desta skill

Leia o texto nos arquivos antes de citar. Abra só o que precisar, no idioma da pessoa (\`pt\`, \`en\` ou \`es\`; nos demais idiomas, leia em inglês e avise que a tradução é sua).

- \`references/parabolas-pt.md\` (também \`-en\` e \`-es\`): as ${PARABLES.length} parábolas com texto, contexto, sentido e uma pergunta.
- \`references/momentos-pt.md\` (também \`-en\` e \`-es\`): passagens para tristeza, medo, culpa, luto, gratidão e outros momentos.
- \`references/novo-testamento-pt.txt\` e \`references/antigo-testamento-pt.txt\` (também \`-en\` e \`-es\`): a Bíblia, um versículo por linha, no formato \`João 3:16 texto\`. São arquivos grandes: busque pela referência ou por uma palavra em vez de ler tudo.
- \`references/personalidade.md\`: a pesquisa sobre o modo de ser de Jesus nos Evangelhos.
`;
const skillEntries = [
  ['SKILL.md', skillFile], ['LICENSE.txt', license], ['CREDITS.md', credits], ['references/personalidade.md', research],
  ...LANGS.flatMap((lang) => [
    [`references/parabolas-${lang}.md`, parablesDoc(lang)], [`references/momentos-${lang}.md`, momentsDoc(lang)],
    [`references/novo-testamento-${lang}.txt`, bibleDoc(lang, true)], [`references/antigo-testamento-${lang}.txt`, bibleDoc(lang, false)],
  ]),
];

const chatgptNote = {
  pt: '\n## Arquivos do projeto\n\nLeia o texto nos arquivos deste projeto antes de citar: `parabolas.md`, `momentos.md`, `novo-testamento.txt`, `antigo-testamento.txt`.\n',
  en: '\n## Project files\n\nRead the text in this project\'s files before quoting: `parabolas.md` (parables), `momentos.md` (words for each moment), `novo-testamento.txt` (New Testament), `antigo-testamento.txt` (Old Testament).\n',
  es: '\n## Archivos del proyecto\n\nLee el texto en los archivos de este proyecto antes de citar: `parabolas.md`, `momentos.md`, `novo-testamento.txt` (Nuevo Testamento), `antigo-testamento.txt` (Antiguo Testamento).\n',
};
const chatgptEntries = (lang) => [
  ['INSTRUCOES.txt', persona(lang) + chatgptNote[lang]],
  ['parabolas.md', parablesDoc(lang)], ['momentos.md', momentsDoc(lang)],
  ['novo-testamento.txt', bibleDoc(lang, true)], ['antigo-testamento.txt', bibleDoc(lang, false)],
];

const mcpbManifest = {
  manifest_version: '0.3', name: SERVER_INFO.name, display_name: SERVER_INFO.title, version: SERVER_INFO.version,
  description: ABOUT,
  long_description: 'Lê e busca passagens da Bíblia em 10 edições (9 idiomas), conta as 40 parábolas de Jesus com contexto e encontra uma palavra para cada momento da vida. A extensão funciona no seu computador, sem internet, sem conta e sem guardar conversas. A conversa em si acontece na IA que você usa e segue as regras de privacidade dela. Você não precisa se identificar.',
  author: { name: 'Pernalonga29', url: 'https://github.com/Pernalonga29' },
  repository: { type: 'git', url: 'https://github.com/Pernalonga29/o-semeador' },
  license: 'MIT', icon: 'icon.png', keywords: ['jesus', 'parábolas', 'bíblia', 'bible', 'parables'],
  server: { type: 'node', entry_point: 'server/index.mjs', mcp_config: { command: 'node', args: ['${__dirname}/server/index.mjs'] } },
  tools: describeTools().map(({ name, description }) => ({ name, description })),
  compatibility: { runtimes: { node: '>=22' } },
};
// Lista fechada do que vai na extensão: um arquivo esquecido numa dessas pastas interrompe a montagem.
const EXTENSION_FILES = [
  ...['bible', 'content', 'index', 'protocol', 'tools'].map((name) => `server/${name}.mjs`),
  ...['books', 'crisis', 'editions', 'manifest', 'moments', 'parables'].map((name) => `data/${name}.json`),
  ...Object.keys(EDITIONS).map((code) => `data/bible/${code}.tsv`),
  ...LANGS.map((lang) => `persona/${lang}.md`),
].sort();
const listed = (dir) => readdirSync(root + dir, { withFileTypes: true }).flatMap((item) => {
  const path = `${dir}/${item.name}`;
  return item.isDirectory() ? listed(path) : [path];
});
const extra = ['server', 'data', 'persona'].flatMap(listed).filter((path) => !path.endsWith('/.DS_Store') && !EXTENSION_FILES.includes(path));
if (extra.length) throw new Error(`Arquivo inesperado: ${extra.join(', ')}. Nada foi empacotado.`);

const packages = {
  'o-semeador-claude.zip': skillEntries.map(([path, content]) => [`o-semeador/${path}`, content]),
  'o-semeador-gemini.zip': skillEntries,
  ...Object.fromEntries(LANGS.map((lang) => [`o-semeador-chatgpt-${lang}.zip`, chatgptEntries(lang)])),
  'o-semeador.mcpb': [
    ['manifest.json', JSON.stringify(mcpbManifest, null, 2)], ['icon.png', read('docs/icon.png')],
    ['LICENSE', license], ['CREDITS.md', credits], ...EXTENSION_FILES.map((path) => [path, read(path)]),
  ],
};
rmSync(`${root}dist`, { recursive: true, force: true });
mkdirSync(dist);
const sums = [];
for (const [name, entries] of Object.entries(packages)) {
  const bytes = zip(entries);
  writeFileSync(dist + name, bytes);
  sums.push(`${createHash('sha256').update(bytes).digest('hex')}  ${name}`);
  console.log(name.padEnd(30), `${(bytes.length / 1e6).toFixed(1)} MB`);
}
writeFileSync(`${dist}SHA256SUMS.txt`, `${sums.join('\n')}\n`);
