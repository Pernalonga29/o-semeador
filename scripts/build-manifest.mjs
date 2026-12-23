#!/usr/bin/env node
// Grava (ou confere, com --check) o SHA-256 dos textos bíblicos em data/manifest.json.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const data = fileURLToPath(new URL('../data/', import.meta.url));
const files = Object.fromEntries(readdirSync(`${data}bible`).filter((name) => name.endsWith('.tsv')).sort()
  .map((name) => [`bible/${name}`, createHash('sha256').update(readFileSync(`${data}bible/${name}`)).digest('hex')]));
const content = `${JSON.stringify({ algorithm: 'sha256', files }, null, 2)}\n`;

if (process.argv.includes('--check')) {
  if (readFileSync(`${data}manifest.json`, 'utf8') !== content) {
    console.error('data/manifest.json não corresponde aos textos.');
    process.exit(1);
  }
  console.log('Textos íntegros.');
} else {
  writeFileSync(`${data}manifest.json`, content);
  console.log('data/manifest.json atualizado.');
}
