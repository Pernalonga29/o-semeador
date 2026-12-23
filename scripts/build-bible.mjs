#!/usr/bin/env node
// Converte os arquivos "VPL" (um versículo por linha) do eBible.org para data/bible/*.tsv.
// Uso: node scripts/build-bible.mjs <pasta com as subpastas extraídas dos .zip>
// Só é necessário para atualizar os textos. Quem usa o projeto não precisa rodar isto.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = process.argv[2];
if (!source) {
  console.error('Uso: node scripts/build-bible.mjs <pasta-de-origem>');
  process.exit(1);
}

// Códigos próprios do formato VPL que diferem do padrão USFM usado neste projeto.
const TO_USFM = {
  SOL: 'SNG', EZE: 'EZK', JOE: 'JOL', NAH: 'NAM', MAR: 'MRK', JOH: 'JHN', PHI: 'PHP',
  JAM: 'JAS', '1JO': '1JN', '2JO': '2JN', '3JO': '3JN', '4ES': '2ES', PRM: 'MAN', PSX: 'PS2', DNG: 'DAG',
};

const { editions } = JSON.parse(readFileSync(join(root, 'data/editions.json'), 'utf8'));
for (const [code, edition] of Object.entries(editions)) {
  const id = edition.ebibleId;
  const raw = readFileSync(join(source, id, `${id}_vpl.txt`), 'utf8').replace(/^\uFEFF/, '');
  const out = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = /^([0-9A-Z]{3}) (\d+:\d+)\s?(.*)$/u.exec(line);
    if (!m) throw new Error(`${id}: linha inesperada: ${line.slice(0, 60)}`);
    const text = m[3]
      .replace(/[\t\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s*(?:```(?:usfm)?|[{}])/g, '') // restos de marcação que vieram na fonte
      .replace(/\s+/gu, ' ')
      .replace(/\s+\]/g, ']')
      .replace(code === 'fr' ? /\s+([,.])/g : /\s+([,.;:!?])/g, '$1')
      .trim();
    if (!text) continue; // versículos ausentes nos manuscritos usados pela tradução
    out.push(`${TO_USFM[m[1]] ?? m[1]} ${m[2]}\t${text}`);
  }
  writeFileSync(join(root, 'data/bible', `${code}.tsv`), out.join('\n') + '\n');
  console.log(code.padEnd(9), String(out.length).padStart(6), 'versículos');
}
