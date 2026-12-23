import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SERVER_INFO } from '../server/protocol.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(root + path, 'utf8');

test('textos íntegros e página atualizada', () => {
  for (const script of ['build-manifest', 'build-site']) execFileSync(process.execPath, [`${root}scripts/${script}.mjs`, '--check']);
});

test('a mesma versão em todos os lugares, sem dependências', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.version, SERVER_INFO.version);
  assert.equal(pkg.dependencies ?? pkg.devDependencies, undefined);
  assert.ok(read('docs/pagina.js').includes(`o-semeador#v${pkg.version}`));
  assert.ok(read('README.md').includes(`o-semeador#v${pkg.version}`));
});

test('persona cabe nos campos de instruções e mantém os compromissos', () => {
  for (const [lang, phrases] of Object.entries({ pt: ['CVV 188', '1411', 'Nunca invente versículos'], en: ['988', '116 123', 'ever invent'], es: ['024', '112', 'unca inventes'] })) {
    const text = read(`persona/${lang}.md`);
    assert.ok(text.length < 7700, `${lang}: ${text.length}`);
    for (const phrase of phrases) assert.ok(text.includes(phrase), `${lang}: ${phrase}`);
  }
});

test('arquivo esquecido nas pastas do projeto não entra na extensão', () => {
  const stray = `${root}data/rascunho-de-teste.txt`;
  writeFileSync(stray, 'particular');
  try {
    assert.throws(() => execFileSync(process.execPath, [`${root}scripts/build-packages.mjs`], { stdio: 'pipe' }), /Arquivo inesperado: data\/rascunho-de-teste\.txt/);
  } finally {
    rmSync(stray);
  }
});

test('o nome da pessoa é opcional em todas as personas', () => {
  for (const [lang, phrase] of [['pt', 'o nome é opcional'], ['en', 'the name is optional'], ['es', 'el nombre es opcional']]) assert.ok(read(`persona/${lang}.md`).includes(phrase), lang);
});

test('a página não carrega nada de fora nem interpreta HTML', () => {
  const html = read('docs/index.html');
  assert.match(html, /default-src 'none'; script-src 'self'/);
  assert.doesNotMatch(html, /<script(?![^>]*src=)|\son\w+=|style=|(?:src|href)="(?:https?:)?\/\/(?!github\.com\/Pernalonga29)/);
  assert.doesNotMatch(read('docs/pagina.js'), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|document\.cookie|fetch\(/);
  assert.doesNotMatch(read('docs/estilo.css'), /@import|url\(/);
});
