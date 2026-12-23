import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { handle } from '../server/protocol.mjs';

const serverDir = fileURLToPath(new URL('../server/', import.meta.url));
const meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} };
const ask = (method, params, id = 1) => handle({ jsonrpc: '2.0', id, method, params });
const call = (name, args) => ask('tools/call', { name, arguments: args }).result;

test('protocolo atual: descoberta e metadados', () => {
  const { result } = ask('server/discover', { _meta: meta });
  assert.equal(result.resultType, 'complete');
  assert.deepEqual(result.supportedVersions, ['2026-07-28']);
  assert.equal(result._meta['io.modelcontextprotocol/serverInfo'].name, 'o-semeador');
  assert.equal(ask('server/discover', {}).error.code, -32602);
  const wrong = ask('tools/list', { _meta: { ...meta, 'io.modelcontextprotocol/protocolVersion': '1999-01-01' } }).error;
  assert.equal(wrong.code, -32022);
  assert.deepEqual(wrong.data, { supported: ['2026-07-28'], requested: '1999-01-01' });
  assert.equal(ask('initialize', { _meta: meta }).error.code, -32601);
});

test('protocolo anterior: initialize, ping e notificações', () => {
  assert.equal(ask('initialize', { protocolVersion: '2025-06-18' }).result.protocolVersion, '2025-06-18');
  assert.equal(ask('initialize', { protocolVersion: '2030-01-01' }).result.protocolVersion, '2025-11-25');
  assert.deepEqual(ask('ping').result, {});
  assert.equal(handle({ jsonrpc: '2.0', method: 'notifications/initialized' }), undefined);
});

test('ferramentas: somente leitura, com resultado e referência', () => {
  const { tools } = ask('tools/list').result;
  assert.deepEqual(tools.map((t) => t.name), ['begin_conversation', 'get_parable', 'list_parables', 'word_for_the_moment', 'read_passage', 'search_bible']);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint && t.inputSchema.additionalProperties === false && !t.run));
  assert.match(call('read_passage', { reference: 'João 3:16' }).content[0].text, /João 3:16\n16 .+Domínio público/s);
  assert.match(call('get_parable', { name: 'filho-prodigo', edition: 'es' }).content[0].text, /Lucas 15:11-32/);
  assert.match(call('read_passage', { reference: 'João 3:16', edition: 'pt-livre' }).content[0].text, /© 2018 Diego Santos/);
  assert.match(call('word_for_the_moment', { moment: 'quero morrer' }).content[0].text, /CVV 188/);
});

test('argumentos inválidos viram erro da ferramenta, sem detalhes internos', () => {
  const bad = [['read_passage', {}], ['read_passage', { reference: 5 }], ['read_passage', { reference: 'João 3:16', path: '/etc/passwd' }],
    ['read_passage', { reference: 'João 3:16', edition: '../../package' }], ['search_bible', { query: 'a'.repeat(9999) }],
    ['search_bible', { query: 'amor', limit: 1.5 }], ['search_bible', { query: 'amor', limit: -1 }], ['search_bible', null], ['read_passage', []]];
  for (const [name, args] of bad) {
    const result = call(name, args);
    assert.equal(result.isError, true, JSON.stringify(args)?.slice(0, 60));
    assert.doesNotMatch(result.content[0].text, /\/Users|\/home|node:|at .+\.mjs/);
  }
  assert.equal(ask('tools/call', { name: 'rm' }).error.code, -32602);
  assert.equal(ask('resources/read', { uri: 'file:///etc/passwd' }).error.code, -32602);
  assert.equal(ask('prompts/get', { name: 'conversar', arguments: { language: 'xx' } }).error.code, -32602);
});

test('mensagens malformadas não derrubam o servidor', () => {
  for (const message of [null, 5, [], 'x', {}, { jsonrpc: '1.0', id: 1, method: 'ping' }, { jsonrpc: '2.0', id: {}, method: 'ping' }]) assert.equal(handle(message).error.code, -32600);
  for (const method of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) assert.equal(ask(method).error.code, -32601);
  assert.equal(ask('tools/call', [1]).error.code, -32602);
});

test('prompt e recursos entregam a persona', () => {
  for (const [language, phrase] of [['pt', 'você não é Jesus'], ['en', 'you are not Jesus'], ['es', 'no eres Jesús']]) {
    assert.ok(ask('prompts/get', { name: 'conversar', arguments: { language } }).result.messages[0].content.text.includes(phrase), language);
    assert.ok(ask('resources/read', { uri: `semeador://persona/${language}` }).result.contents[0].text.includes(phrase), language);
  }
});

test('o tom chega à IA mesmo quando o aplicativo não entrega a persona', () => {
  const { instructions } = ask('initialize', { protocolVersion: '2025-06-18' }).result;
  assert.match(instructions, /first person/);
  assert.ok(instructions.length < 2000, `${instructions.length}`);
  for (const [edition, phrase] of [['pt', 'na primeira pessoa'], ['en', 'in the first person'], ['es', 'en primera persona']]) {
    assert.ok(call('begin_conversation', { edition }).content[0].text.includes(phrase), edition);
    assert.ok(call('get_parable', { name: 'bom-samaritano', edition }).content[0].text.includes(phrase), edition);
    assert.ok(call('word_for_the_moment', { moment: 'tristeza', edition }).content[0].text.includes(phrase), edition);
    assert.ok(ask('prompts/get', { name: 'conversar', arguments: { language: edition } }).result.messages[0].content.text.includes(phrase), edition);
  }
  assert.doesNotMatch(call('word_for_the_moment', { moment: 'quero morrer' }).content[0].text, /na primeira pessoa/);
});

test('processo real: lixo, linha gigante, texto partido e encerramento limpo', async () => {
  const child = spawn(process.execPath, [`${serverDir}index.mjs`], { stdio: ['pipe', 'pipe', 'pipe'] });
  let out = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => { out += chunk; });
  child.stdin.write('isto não é json\n');
  child.stdin.write(`${'x'.repeat(3_000_000)}\n`);
  const request = Buffer.from(`${JSON.stringify({ jsonrpc: '2.0', id: 'ã', method: 'tools/call', params: { name: 'read_passage', arguments: { reference: 'João 3:16' } } })}\n`);
  for (const byte of request) child.stdin.write(Buffer.from([byte]));
  child.stdin.end();
  const code = await new Promise((resolve) => { child.on('close', resolve); });
  const replies = out.trim().split('\n').map((line) => JSON.parse(line));
  assert.deepEqual(replies.map((r) => r.error?.code), [-32700, -32600, undefined]);
  assert.equal(replies[2].id, 'ã');
  assert.match(replies[2].result.content[0].text, /João 3:16/);
  assert.equal(code, 0);
});

test('o aviso de cuidado também aparece na busca e no prompt, separado das palavras da pessoa', () => {
  assert.match(call('search_bible', { query: 'quero morrer' }).content[0].text, /^CUIDADO PRIMEIRO/);
  assert.doesNotMatch(call('search_bible', { query: 'pastor' }).content[0].text, /CUIDADO/);
  const messages = (message) => ask('prompts/get', { name: 'conversar', arguments: { message } }).result.messages.map((m) => m.content.text);
  assert.deepEqual(messages('estou em paz').slice(1), ['estou em paz']);
  assert.match(messages('quero morrer')[1], /CVV 188/);
  assert.equal(messages('quero morrer')[2], 'quero morrer');
  assert.equal(messages('  ').length, 1);
});

test('um idioma não aceito no convite não esconde um sinal de perigo', () => {
  const open = (args) => ask('prompts/get', { name: 'conversar', arguments: args });
  for (const language of ['fr', 'xx', '__proto__', null, 5]) {
    const { messages } = open({ language, message: 'je veux mourir' }).result;
    assert.match(messages[0].content.text, /^# /);
    assert.match(messages[1].content.text, /^CARE FIRST/);
    assert.equal(messages[2].content.text, 'je veux mourir');
    assert.equal(open({ language, message: 'bonjour' }).error.code, -32602);
  }
  assert.match(open({ language: '', message: 'quero morrer' }).result.messages[1].content.text, /^CUIDADO PRIMEIRO/); // campo deixado em branco
});

test('um texto longo demais não esconde um sinal de perigo', () => {
  const long = `${'conto a minha história '.repeat(400)} quero morrer`;
  for (const [name, args] of [['word_for_the_moment', { moment: long }], ['search_bible', { query: long, edition: 'en' }]]) {
    const result = call(name, args);
    assert.equal(result.isError, false);
    assert.match(result.content[0].text, /^(CUIDADO PRIMEIRO|CARE FIRST)/);
  }
  const { messages } = ask('prompts/get', { name: 'conversar', arguments: { message: long } }).result;
  assert.match(messages[1].content.text, /CVV 188/);
  assert.ok(messages[2].content.text.length <= 4000);
  assert.equal(ask('prompts/get', { name: 'conversar', arguments: { message: 'paz '.repeat(2000) } }).error.code, -32602);
  assert.equal(call('word_for_the_moment', { moment: 'paz '.repeat(2000) }).isError, true);
  const start = performance.now();
  assert.equal(call('search_bible', { query: 'ﷺ'.repeat(250_000) }).isError, true); // cada letra destas vira dezoito
  assert.ok(performance.now() - start < 2000);
});

test('processo real: quem lê devagar não faz as respostas se acumularem', async () => {
  const child = spawn(process.execPath, [`${serverDir}index.mjs`], { stdio: ['pipe', 'pipe', 'pipe'] });
  let warnings = '';
  child.stderr.setEncoding('utf8').on('data', (chunk) => { warnings += chunk; });
  const total = 3000; // cerca de 25 MB de respostas
  const requests = Array.from({ length: total }, (_, id) => JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'begin_conversation' } }));
  child.stdin.end(`${requests.join('\n')}\n`);
  await new Promise((resolve) => { setTimeout(resolve, 300); }); // ninguém lê ainda
  let out = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => { out += chunk; });
  const code = await new Promise((resolve) => { child.on('close', resolve); });
  assert.deepEqual(out.trim().split('\n').map((line) => JSON.parse(line).id), Array.from({ length: total }, (_, id) => id));
  assert.equal(warnings, ''); // sem o aviso do Node sobre excesso de ouvintes
  assert.equal(code, 0);
});

test('o servidor não usa rede, processos, gravação nem código dinâmico', () => {
  const allowed = new Set(['node:crypto', 'node:fs', 'node:url', 'node:string_decoder']);
  for (const file of readdirSync(serverDir)) {
    const source = readFileSync(serverDir + file, 'utf8');
    for (const [, name] of source.matchAll(/from '([^']+)'/g)) assert.ok(name.startsWith('./') || allowed.has(name), `${file}: ${name}`);
    assert.doesNotMatch(source, /\bfetch\(|\beval\(|new Function|import\(|writeFile|appendFile|unlink|process\.env|require\(/, file);
  }
});
