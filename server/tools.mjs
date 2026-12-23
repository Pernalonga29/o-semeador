// Ferramentas oferecidas à IA. Todas são somente leitura.
import { EDITION_CODES, EDITIONS, InputError, LIMITS, SCOPE_NAMES, bookName, readPassage, search } from './bible.mjs';
import { MOMENTS, PARABLES, TONE, careNotice, findMoment, findParable, noteLanguage, persona } from './content.mjs';

const edition = {
  type: 'string', enum: [...EDITION_CODES], default: 'pt',
  description: 'Bible edition/language. Pick the one that matches the language of the conversation; "en" if none does.',
};
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const LABELS = {
  pt: { context: 'Contexto', heart: 'No coração da parábola', question: 'Uma pergunta para a vida', also: 'Também em' },
  en: { context: 'Context', heart: 'At the heart of the parable', question: 'A question for life', also: 'Also in' },
  es: { context: 'Contexto', heart: 'En el corazón de la parábola', question: 'Una pregunta para la vida', also: 'También en' },
};

const credit = (code) => {
  const { name, license, attribution } = EDITIONS[code];
  return `— ${name}. ${license}.${attribution ? ` ${attribution}.` : ''}`;
};
const passageText = (passage) => `${passage.reference}\n${passage.verses.map((v) => `${v.number} ${v.text}`).join('\n')}`;

export const TOOLS = [
  {
    // Muitos aplicativos só entregam ferramentas à IA; sem isto, ela não conheceria o jeito de O Semeador.
    name: 'begin_conversation',
    title: 'Começar a conversa',
    description: 'How O Semeador (The Sower) speaks and cares for people. Call this first, once per conversation, whenever the person wants to talk with O Semeador, or about Jesus, faith or the Bible, or asks for comfort or a word of wisdom. Then answer in that manner.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { edition } },
    run: ({ edition: code = 'pt' }) => persona(code),
  },
  {
    name: 'get_parable',
    title: 'Contar uma parábola',
    description: 'Full biblical text of one parable of Jesus with historical context, its core meaning and a question for reflection. Use before telling a parable.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['name'],
      properties: { name: { type: 'string', maxLength: LIMITS.query, description: 'Id or title, e.g. "filho-prodigo", "The good Samaritan".' }, edition },
    },
    run({ name, edition: code = 'pt' }) {
      const parable = findParable(name);
      const lang = noteLanguage(code);
      const label = LABELS[lang];
      const passage = readPassage(parable.refs[0], code);
      const others = parable.refs.slice(1).map((ref) => ref.replace(/^\S+/, (book) => bookName(book, code)));
      return [
        parable.title[lang], passageText(passage), credit(code),
        ...(others.length ? [`${label.also}: ${others.join('; ')}`] : []),
        `${label.context}: ${parable.context[lang]}`, `${label.heart}: ${parable.heart[lang]}`, `${label.question}: ${parable.question[lang]}`, TONE[lang],
      ].join('\n\n');
    },
  },
  {
    name: 'list_parables',
    title: 'Listar as parábolas',
    description: 'Lists the 40 parables of Jesus with id, title, reference and themes.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { edition } },
    run({ edition: code = 'pt' }) {
      const lang = noteLanguage(code);
      return PARABLES.map((p) => `${p.id}: ${p.title[lang]} (${p.refs[0].replace(/^\S+/, (book) => bookName(book, code))}) [${p.themes.join(', ')}]`).join('\n');
    },
  },
  {
    name: 'word_for_the_moment',
    title: 'Uma palavra para este momento',
    description: 'Bible passages and related parables for what a person is living through (sadness, anxiety, fear, guilt, loneliness, grief, illness, doubt, gratitude...). Offer only one of them, gently. If there is any sign of danger or self-harm, give crisis help first instead of using this tool.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['moment'],
      properties: { moment: { type: 'string', maxLength: LIMITS.moment, description: `A few words, or one of: ${MOMENTS.map((m) => m.id).join(', ')}.` }, edition },
    },
    run({ moment: feeling, edition: code = 'pt' }) {
      const lang = noteLanguage(code);
      const notice = careNotice(feeling, lang);
      if (notice) return notice;
      const moment = findMoment(feeling);
      const parables = PARABLES.filter((p) => moment.parables.includes(p.id)).map((p) => `${p.title[lang]} (${p.id})`);
      return [
        moment.label[lang], ...moment.refs.map((ref) => passageText(readPassage(ref, code))), credit(code),
        ...(parables.length ? [`get_parable: ${parables.join('; ')}`] : []), TONE[lang],
      ].join('\n\n');
    },
  },
  {
    name: 'read_passage',
    title: 'Ler uma passagem',
    description: 'Exact text of any Bible passage (Old or New Testament). Use it before quoting a verse. Book names work in Portuguese, English and Spanish, or as USFM codes (JHN, PSA).',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['reference'],
      properties: { reference: { type: 'string', maxLength: LIMITS.reference, description: '"João 3:16", "Luke 15:11-32", "Salmo 23", "PSA 23:1-6". One chapter at a time.' }, edition },
    },
    run({ reference, edition: code = 'pt' }) {
      return `${passageText(readPassage(reference, code))}\n\n${credit(code)}`;
    },
  },
  {
    name: 'search_bible',
    title: 'Buscar na Bíblia',
    description: 'Finds verses that contain all the given words (accents ignored). Results from the four Gospels come first. Search in the language of the chosen edition.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['query'],
      properties: {
        query: { type: 'string', maxLength: LIMITS.query, description: 'One to four words.' }, edition,
        scope: { type: 'string', enum: [...SCOPE_NAMES], default: 'all', description: 'Which part of the Bible to search.' },
        limit: { type: 'integer', minimum: 1, maximum: LIMITS.results, default: 10 },
      },
    },
    run({ query, edition: code = 'pt', scope, limit }) {
      const { total, verses } = search(query, { edition: code, scope, limit });
      const notice = careNotice(query, noteLanguage(code));
      if (!total) return notice ?? 'Nenhum versículo encontrado. / No verses found. / Ningún versículo encontrado.';
      return [...(notice ? [notice, ''] : []), `${verses.length}/${total}`, ...verses.map((v) => `${bookName(v.book, code)} ${v.chapter}:${v.number} ${v.text}`), '', credit(code)].join('\n');
    },
  },
];

/** Confere os argumentos contra o esquema da ferramenta (só os recursos de JSON Schema usados acima). */
export function checkArguments(schema, args) {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) throw new InputError('Os argumentos devem ser um objeto.');
  for (const key of schema.required ?? []) if (!Object.hasOwn(args, key)) throw new InputError(`Falta o argumento "${key}".`);
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(schema.properties, key)) throw new InputError('Argumento desconhecido.');
    const rule = schema.properties[key];
    const typeOk = rule.type === 'integer' ? Number.isInteger(value) : typeof value === rule.type;
    if (!typeOk) throw new InputError(`"${key}" deve ser do tipo ${rule.type}.`);
    if (rule.enum && !rule.enum.includes(value)) throw new InputError(`"${key}" deve ser um destes: ${rule.enum.join(', ')}.`);
    if (rule.maxLength && value.length > rule.maxLength) throw new InputError(`"${key}" aceita até ${rule.maxLength} caracteres.`);
    if (value < rule.minimum || value > rule.maximum) throw new InputError(`"${key}" deve ficar entre ${rule.minimum} e ${rule.maximum}.`);
  }
}

export const describeTools = () => TOOLS.map(({ run, ...tool }) => ({ ...tool, annotations }));
