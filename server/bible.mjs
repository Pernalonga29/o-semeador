// Leitura e busca nos textos bíblicos locais. Nenhum acesso à rede.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dataFile = (name) => fileURLToPath(new URL(`../data/${name}`, import.meta.url));
const readJson = (name) => JSON.parse(readFileSync(dataFile(name), 'utf8'));

export const LIMITS = Object.freeze({ reference: 80, query: 120, moment: 1000, verses: 200, results: 25, cachedEditions: 3 });
export const EDITIONS = Object.freeze(readJson('editions.json').editions);
export const EDITION_CODES = Object.freeze(Object.keys(EDITIONS));

/** Erro causado pelo pedido (e não por falha interna): a mensagem pode ser mostrada. */
export class InputError extends Error {}

const manifest = readJson('manifest.json');
const BOOKS = readJson('books.json').map(([code, pt, en, es, abbreviations], order) =>
  ({ code, order, names: { pt, en, es }, abbreviations }));
const bookByCode = new Map(BOOKS.map((book) => [book.code, book]));
const GOSPELS = new Set(['MAT', 'MRK', 'LUK', 'JHN']);
const ONE_CHAPTER = new Set(['OBA', 'PHM', '2JN', '3JN', 'JUD']);
const NT_START = bookByCode.get('MAT').order;

/** Remove acentos e pontuação para comparar textos em qualquer escrita. */
export function fold(text) {
  return text.normalize('NFKD').replace(/\p{M}+/gu, '').replace(/ٱ/gu, 'ا').replace(/[ىی]/gu, 'ي').replace(/ک/gu, 'ك').replace(/ـ/gu, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const bookKey = (name) => fold(name).replace(/ /g, '').replace(/^(iii|ii|i)(?=\p{L}{3})/u, (r) => String(r.length));
const aliases = new Map();
for (const book of BOOKS) {
  for (const name of [book.code, ...Object.values(book.names), ...book.abbreviations]) {
    const key = bookKey(name);
    if (!aliases.has(key)) aliases.set(key, book);
  }
}

function findBook(rawName, edition) {
  const name = rawName.replace(/[ªº]/gu, ' '); // "1ª Coríntios"
  const plain = fold(name).replace(/ /g, '');
  // "Jó" e "Jo" (João) só diferem no acento; "Jn" é Jonas em português e John/Juan nos demais idiomas.
  if (plain === 'jo') return bookByCode.get(/[óòô]/iu.test(name.normalize('NFC')) ? 'JOB' : 'JHN');
  if (plain === 'jn') return bookByCode.get(edition.startsWith('pt') ? 'JON' : 'JHN');
  return aliases.get(plain) ?? aliases.get(bookKey(name));
}

export function bookName(code, edition) {
  const names = bookByCode.get(code)?.names;
  if (!names) return code;
  if (edition.startsWith('pt')) return names.pt;
  return edition === 'es' ? names.es : names.en;
}

const cache = new Map();

export function loadEdition(code) {
  if (!Object.hasOwn(EDITIONS, code)) {
    throw new InputError(`Edição desconhecida. Use uma destas: ${EDITION_CODES.join(', ')}.`);
  }
  const cached = cache.get(code);
  if (cached) {
    cache.delete(code);
    cache.set(code, cached);
    return cached;
  }
  const bytes = readFileSync(dataFile(`bible/${code}.tsv`));
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== manifest.files[`bible/${code}.tsv`]) {
    throw new InputError(`O arquivo da edição "${code}" foi alterado ou está corrompido. Baixe o projeto novamente da fonte oficial.`);
  }
  const chapters = new Map();
  const verses = [];
  for (const line of bytes.toString('utf8').split('\n')) {
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const [book, position] = line.slice(0, tab).split(' ');
    const [chapter, number] = position.split(':').map(Number);
    const verse = { book, chapter, number, text: line.slice(tab + 1), folded: undefined };
    const key = `${book} ${chapter}`;
    if (!chapters.has(key)) chapters.set(key, []);
    chapters.get(key).push(verse);
    verses.push(verse);
  }
  const edition = { code, chapters, verses };
  cache.set(code, edition);
  if (cache.size > LIMITS.cachedEditions) cache.delete(cache.keys().next().value);
  return edition;
}

export function parseReference(reference, edition = 'pt') {
  if (typeof reference !== 'string' || !reference.trim()) throw new InputError('Informe uma referência, por exemplo "Lucas 15:11-32".');
  if (reference.length > LIMITS.reference) throw new InputError(`Referência longa demais (máximo de ${LIMITS.reference} caracteres).`);
  // O nome do livro termina em letra, em abreviatura com ponto, ou é o código PS2 (Salmo 151).
  const match = /^(PS2 |.*?\p{L}[^\d]*)(\d{1,3})(?:[:.,](\d{1,3})(?:[-–](\d{1,3}))?)?$/u.exec(reference.trim().replace(/\s*([:.,–-])\s*/gu, '$1'));
  const book = match && findBook(match[1], edition);
  if (!book) {
    throw new InputError('Não reconheci essa referência. Use livro, capítulo e versículos, como "João 3:16", "Luke 15:11-32" ou "PSA 23".');
  }
  const chapter = Number(match[2]);
  if (book.code === 'PSA' && chapter === 151) return parseReference(`PS2 1${match[3] ? `:${match[3]}${match[4] ? `-${match[4]}` : ''}` : ''}`, edition);
  if (ONE_CHAPTER.has(book.code) && match[3] === undefined && chapter > 1) return { book: book.code, chapter: 1, from: chapter, to: chapter };
  const from = match[3] === undefined ? 1 : Number(match[3]);
  const to = match[4] === undefined ? (match[3] === undefined ? Infinity : from) : Number(match[4]);
  if (to < from) throw new InputError('O versículo final vem antes do inicial.');
  return { book: book.code, chapter, from, to };
}

export function formatReference({ book, chapter, from, to }, edition) {
  const base = `${bookName(book, edition)} ${chapter}`;
  if (to === Infinity) return base;
  return from === to ? `${base}:${from}` : `${base}:${from}-${to}`;
}

export function readPassage(reference, edition = 'pt') {
  const target = parseReference(reference, edition);
  const all = loadEdition(edition).chapters.get(`${target.book} ${target.chapter}`) ?? [];
  const verses = all.filter((v) => v.number >= target.from && v.number <= target.to).slice(0, LIMITS.verses);
  if (!verses.length) {
    throw new InputError(`${formatReference(target, edition)} não existe na edição "${edition}" (${EDITIONS[edition].name}).`);
  }
  return { reference: formatReference(target, edition), edition, verses };
}

const SCOPES = {
  all: () => true,
  gospels: (book) => GOSPELS.has(book),
  nt: (book) => bookByCode.get(book).order >= NT_START,
  ot: (book) => bookByCode.get(book).order < NT_START,
};
export const SCOPE_NAMES = Object.freeze(Object.keys(SCOPES));

export function search(query, { edition = 'pt', scope = 'all', limit = 10 } = {}) {
  if (typeof query !== 'string' || query.length > LIMITS.query) throw new InputError(`Informe um texto de até ${LIMITS.query} caracteres.`);
  if (!Object.hasOwn(SCOPES, scope)) throw new InputError(`Escopo inválido. Use: ${SCOPE_NAMES.join(', ')}.`);
  const words = [...new Set(fold(query).split(' '))].filter(Boolean);
  if (!words.length) throw new InputError('Informe ao menos uma palavra para buscar.');
  const max = Math.min(Math.max(1, limit), LIMITS.results);
  const wholeWords = edition !== 'zh'; // o chinês não separa palavras com espaços
  const needles = wholeWords ? words.map((word) => ` ${word}`) : words;
  const gospelHits = [];
  const otherHits = [];
  let total = 0;
  for (const verse of loadEdition(edition).verses) {
    if (!SCOPES[scope](verse.book)) continue;
    verse.folded ??= wholeWords ? ` ${fold(verse.text)}` : fold(verse.text).replace(/ /g, '');
    if (!needles.every((needle) => verse.folded.includes(needle))) continue;
    total += 1;
    const bucket = GOSPELS.has(verse.book) ? gospelHits : otherHits;
    if (bucket.length < max) bucket.push(verse);
  }
  const verses = [...gospelHits, ...otherHits].slice(0, max);
  return { total, verses };
}
