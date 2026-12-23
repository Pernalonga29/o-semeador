#!/usr/bin/env node
// Gera docs/data/{pt,en,es}.js a partir dos textos do projeto (com --check, só confere).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bookName, readPassage } from '../server/bible.mjs';
import { MOMENTS, PARABLES, persona } from '../server/content.mjs';

const SEEDS = ['MAT 11:28', 'JHN 14:27', 'LUK 6:31', 'MAT 5:9', 'JHN 8:12', 'MAT 7:7', 'LUK 12:32', 'MAT 5:4', 'JHN 15:12', 'MAT 6:34', 'LUK 19:10', 'MAT 5:8', 'JHN 6:35', 'MAT 18:20', 'LUK 6:36', 'MAT 6:21'];
const passage = (ref, lang) => {
  const { reference, verses } = readPassage(ref, lang);
  return { ref: reference, verses: verses.map((v) => [v.number, v.text]) };
};
let stale = false;
for (const lang of ['pt', 'en', 'es']) {
  const data = {
    seeds: SEEDS.map((ref) => passage(ref, lang)),
    parables: PARABLES.map((p) => ({
      id: p.id, title: p.title[lang], ...passage(p.refs[0], lang),
      also: p.refs.slice(1).map((ref) => ref.replace(/^\S+/, (book) => bookName(book, lang))),
      context: p.context[lang], heart: p.heart[lang], question: p.question[lang],
    })),
    moments: MOMENTS.map((m) => ({ id: m.id, label: m.label[lang], passages: m.refs.map((ref) => passage(ref, lang)), parables: m.parables })),
    persona: persona(lang),
  };
  const content = `// Gerado por scripts/build-site.mjs. Não edite.\nwindow.SEMEADOR = window.SEMEADOR || {};\nwindow.SEMEADOR.${lang} = ${JSON.stringify(data)};\n`;
  const file = fileURLToPath(new URL(`../docs/data/${lang}.js`, import.meta.url));
  if (!process.argv.includes('--check')) writeFileSync(file, content);
  else if (readFileSync(file, 'utf8') !== content) stale = true;
}
if (stale) {
  console.error('docs/data está desatualizado. Rode: npm run site');
  process.exit(1);
}
