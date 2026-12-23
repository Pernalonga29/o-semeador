import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { EDITION_CODES, InputError, LIMITS, fold, loadEdition, parseReference, readPassage, search } from '../server/bible.mjs';
import { MOMENTS, PARABLES, careNotice, findMoment, findParable } from '../server/content.mjs';

const books = JSON.parse(readFileSync(new URL('../data/books.json', import.meta.url), 'utf8'));

test('todo nome e abreviatura de livro leva ao livro certo', () => {
  for (const [code, pt, en, es, abbreviations] of books) {
    if (code === 'PS2') continue;
    for (const [edition, name] of [['pt', code], ['pt', pt], ['en', en], ['es', es], ...abbreviations.map((a) => ['pt', a])]) {
      assert.equal(parseReference(`${name} 1:1`, edition).book, code, `${name} (${edition})`);
    }
  }
});

test('nomes parecidos não se confundem', () => {
  const book = (ref, edition) => parseReference(ref, edition).book;
  assert.equal(book('Jo 3:16', 'pt'), 'JHN');
  assert.equal(book('Jó 3:16', 'pt'), 'JOB');
  assert.equal(book('Jó 3:16'.normalize('NFD'), 'pt'), 'JOB');
  assert.equal(book('Jn 1:1', 'pt'), 'JON');
  assert.equal(book('Jn 1:1', 'en'), 'JHN');
  assert.equal(book('1 João 4:8', 'pt'), '1JN');
  assert.equal(book('III João 1:2', 'pt'), '3JN');
  assert.equal(book('1ª Coríntios 13', 'pt'), '1CO');
  assert.equal(book('Isaías 41:10', 'pt'), 'ISA');
});

test('formas de escrever a referência', () => {
  for (const ref of ['Lucas 15:11-32', 'Lc 15,11-32', 'lucas 15.11–32', 'LUK 15: 11 - 32']) {
    assert.deepEqual(parseReference(ref), { book: 'LUK', chapter: 15, from: 11, to: 32 });
  }
  assert.deepEqual(parseReference('Judas 3'), { book: 'JUD', chapter: 1, from: 3, to: 3 });
  assert.equal(readPassage('Salmo 151', 'en').verses[0].book, 'PS2');
  assert.equal(readPassage('Salmo 23').verses.length, 6);
});

test('referências ruins são recusadas com mensagem clara', () => {
  for (const ref of ['', 'João', '3:16', 'xyz 1:1', 'Lucas 99:1', 'João 3:16-2', '__proto__ 1:1', '../../etc/passwd 1:1', 'a'.repeat(500), null, 7, {}]) {
    assert.throws(() => readPassage(ref), InputError, String(ref).slice(0, 30));
  }
});

test('edições fora da lista são recusadas', () => {
  for (const code of ['xx', '../manifest', '__proto__', 'constructor', '']) assert.throws(() => readPassage('João 3:16', code), InputError);
});

test('as parábolas e os momentos existem em todas as edições', () => {
  const missingInZh = new Set(['LUK 21:30']); // a tradução chinesa une este versículo ao anterior
  for (const edition of EDITION_CODES) {
    for (const ref of [...PARABLES.flatMap((p) => p.refs), ...MOMENTS.flatMap((m) => m.refs)]) {
      const target = parseReference(ref, edition);
      const numbers = new Set(readPassage(ref, edition).verses.map((v) => v.number));
      for (let n = target.from; n <= target.to && target.to !== Infinity; n += 1) {
        if (edition === 'zh' && missingInZh.has(`${target.book} ${target.chapter}:${n}`)) continue;
        assert.ok(numbers.has(n), `${edition} ${ref} versículo ${n}`);
      }
    }
  }
});

test('parábolas completas nos três idiomas e momentos bem ligados', () => {
  assert.equal(PARABLES.length, 40);
  assert.equal(new Set(PARABLES.map((p) => p.id)).size, 40);
  for (const p of PARABLES) for (const part of ['title', 'context', 'heart', 'question']) for (const lang of ['pt', 'en', 'es']) assert.ok(p[part][lang]?.trim(), `${p.id}.${part}.${lang}`);
  const ids = new Set(PARABLES.map((p) => p.id));
  for (const m of MOMENTS) for (const id of m.parables) assert.ok(ids.has(id), id);
  assert.equal(findParable('filho pródigo').id, 'filho-prodigo');
  assert.equal(findParable('The Good Samaritan').id, 'bom-samaritano');
});

test('busca: acentos, prioridade dos Evangelhos, limites e texto literal', () => {
  assert.equal(fold('Coração, JOÃO!'), 'coracao joao');
  assert.equal(search('joao batista').verses[0].book, 'MAT');
  assert.ok(search('爱', { edition: 'zh' }).total > 0);
  assert.ok(search('الراعي', { edition: 'ar' }).total > 0);
  assert.equal(search('amor', { limit: 9999 }).verses.length, LIMITS.results);
  for (const query of ['.*', '', '   ', 'a'.repeat(500)]) assert.throws(() => search(query), InputError);
  assert.equal(search('(a+)+$').total, search('a').total); // símbolos são ignorados: nada vira expressão regular
  assert.ok(search('pastor', { scope: 'ot' }).verses.every((v) => v.book !== 'JHN'));
});

test('sinais de perigo recebem cuidado, não uma parábola', () => {
  for (const phrase of ['quero morrer', 'Não aguento mais', 'I don’t want to live', 'quiero morir', 'penso em suicídio', 'todo mundo ficaria melhor sem mim', 'they would be better off without me', 'estou triste e quero me matar']) {
    assert.match(careNotice(phrase, 'pt'), /CVV 188/, phrase);
    assert.match(careNotice(phrase, 'en'), /988/, phrase);
    assert.match(careNotice(phrase, 'es'), /024/, phrase);
  }
  assert.match(careNotice('meu marido me bate', 'pt'), /Ligue 180/);
  for (const phrase of ['penso em tirar a própria vida', 'I want to take my own life', 'I wish I was dead', 'me quiero matar', 'me quiero morir', 'cansei de viver', 'je veux mourir', 'ich will sterben', 'voglio morire']) assert.match(careNotice(phrase, 'pt') ?? '', /CVV 188/, phrase);
  for (const phrase of ['fui estuprada e sinto culpa', 'meu pai me batia', 'abusaram de mim', 'my husband beat me', 'I was abused', 'me violaron', 'fui violada', 'mi marido me pegó']) assert.match(careNotice(phrase, 'pt') ?? '', /Ligue 180/, phrase);
  for (const phrase of ['parei de tomar meus remédios porque tenho fé', 'quero largar o tratamento', 'I stopped taking my meds', 'dejé el tratamiento']) assert.match(careNotice(phrase, 'pt') ?? '', /médico/, phrase);
  assert.match(careNotice('parei o tratamento e quero morrer', 'pt'), /CVV 188/); // o risco de vida vem primeiro
  // a IA costuma descrever a pessoa em terceira pessoa
  for (const phrase of ['quer morrer, se sente só', 'wants to die, feels alone', 'pensa em se matar', 'brother says he wants to kill himself', 'quiere quitarse la vida', 'o irmão disse que seria melhor se não estivesse mais aqui']) assert.match(careNotice(phrase, 'pt') ?? '', /CVV 188/, phrase);
  for (const phrase of ['o marido bate nela', 'husband beats her, she is afraid', 'su marido le pega', 'sofre violência em casa']) assert.match(careNotice(phrase, 'pt') ?? '', /Ligue 180/, phrase);
  for (const phrase of ['parei de tomar insulina', 'stopped taking insulin', 'refuse chemo', 'dejé la quimio', 'parou de tomar o remédio pela fé', 'stopped taking her medication']) assert.match(careNotice(phrase, 'pt') ?? '', /médico/, phrase);
  for (const phrase of ['grief hits her at Christmas', 'quer mudar de vida', 'she wants to live better', 'dejó a su novio', 'parou de fumar']) assert.equal(careNotice(phrase, 'pt'), undefined, phrase);
  for (const phrase of ['estou triste', 'so tired', 'medo do futuro', 'quero agradecer', 'quero me batizar', 'me pego pensando nela', 'quero parar de tomar cerveja', 'estou doente', 'I lost my father']) assert.equal(careNotice(phrase, 'pt'), undefined, phrase);
  assert.throws(() => findMoment('xyz'), /findahelpline\.com/); // sem correspondência, a orientação de cuidado aparece
});

test('sinais de perigo são reconhecidos nos nove idiomas das Bíblias', () => {
  const signs = [
    [/CVV 188/, ['Я больше не хочу жить', 'думаю покончить с собой', '我不想活了', '我想自杀', 'لا أريد أن أعيش', 'لا اريد العيش', 'عايز أنهى حياتى', 'I am sad and want to end my own life', 'não quero mais estar aqui', 'no tengo ganas de vivir', 'vorrei ammazzarmi', 'أفكر في الانتحار', 'J’ai envie d’en finir', 'je ne veux plus vivre', 'non voglio più vivere', 'penso di farla finita', 'Ich möchte sterben', 'ich will mich umbringen']],
    [/Ligue 180/, ['Мой муж бьёт меня', '我丈夫打我', '遭到家暴', 'زوجي يضربني', 'mon mari me bat', 'mio marito mi picchia', 'mein Mann schlägt mich']],
    [/médico/, ['я перестала принимать лекарства', '我停药了，因为我有信心', 'توقفت عن تناول الدواء', 'j’ai arrêté mon traitement', 'ho smesso di prendere le medicine', 'ich habe meine Medikamente abgesetzt']],
  ];
  for (const [expected, phrases] of signs) for (const phrase of phrases) assert.match(careNotice(phrase, 'pt') ?? '', expected, phrase);
  for (const phrase of ['мне грустно', 'спасибо Богу', '我很难过', '感谢上帝', 'أنا حزين', 'شكرا لله', 'je suis triste', 'la bataille est finie', 'sono triste', 'ich bin traurig', 'schlägt sie etwas vor?']) assert.equal(careNotice(phrase, 'pt'), undefined, phrase);
});

test('as frases de cuidado estão escritas na forma em que são comparadas', () => {
  const groups = JSON.parse(readFileSync(new URL('../data/crisis.json', import.meta.url), 'utf8'));
  for (const [name, { phrases }] of Object.entries(groups)) {
    assert.equal(new Set(phrases).size, phrases.length, name);
    for (const phrase of phrases) assert.ok(phrase.length > 1 && phrase === fold(phrase), `${name}: ${phrase}`);
  }
});

test('os textos bíblicos não têm restos de marcação', () => {
  for (const code of EDITION_CODES) for (const verse of loadEdition(code).verses) assert.doesNotMatch(verse.text, /[`{}<>|\\]/u, `${code} ${verse.book} ${verse.chapter}:${verse.number}`);
});

test('momentos reconhecidos nos três idiomas', () => {
  for (const [phrase, id] of [['estou muito triste', 'tristeza'], ['perdi meu pai', 'luto'], ['so tired', 'cansaco'], ['tengo miedo', 'medo'], ['I feel so lonely', 'solidao'], ['desempregado', 'dinheiro']]) {
    assert.equal(findMoment(phrase).id, id, phrase);
  }
});
