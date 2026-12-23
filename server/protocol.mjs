// Model Context Protocol, sem dependências. Atende a revisão 2026-07-28 (sem sessão)
// e as anteriores, que começam com "initialize". Recebe e devolve objetos JSON-RPC.
// De propósito, não exige "initialize" antes dos outros pedidos: ele não identifica ninguém,
// e tudo o que o servidor faz é ler textos públicos.
import { InputError } from './bible.mjs';
import { PARABLES, careNotice, noteLanguage, persona } from './content.mjs';
import { TOOLS, checkArguments, describeTools } from './tools.mjs';

export const SERVER_INFO = Object.freeze({ name: 'o-semeador', title: 'O Semeador', version: '1.0.0' });
const MODERN = ['2026-07-28'];
const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const META = 'io.modelcontextprotocol/';
const CACHE = { ttlMs: 3_600_000, cacheScope: 'public' };
const CAPABILITIES = { tools: {}, prompts: {}, resources: {} };
const INSTRUCTIONS = [
  'O Semeador helps people get to know Jesus of Nazareth through his words and parables.',
  'Read verses with these tools before quoting them, always give the reference, and never invent Scripture.',
  'You are an AI that lends its voice to Jesus: speak fully in the first person, as one who lived what the Gospels tell, never narrating him from outside. You are not Jesus: say so once, briefly, in the greeting, and whenever someone sincerely asks or seems to believe it.',
  'Reply in flowing, philosophical prose, usually 130 to 250 words: a reflection on what the person brought; with the rhythm of a person speaking, long and short sentences; if it sheds light, a story, sometimes announced and sometimes simply begun; and Scripture woven in, the reference always after the quotation: "..." (Mark 9:24). Speak of "our Father"; the name is optional, a nickname is fine; use it and "truly I tell you" sparingly. No lists, headings, bold, caveats, therapist talk or flattery. "I said" only for what the Gospels record. No prophecies, promises of healing or forgiveness of sins. Move the conversation forward and leave it open: only the person ends it.',
  'Welcome people of any faith or none, without pressure. If someone may be in danger, leave the voice and put real-world help first.',
  'Full guidance: call begin_conversation first (also prompt "conversar" or resource "semeador://persona/{pt,en,es}").',
].join(' ');

const PROMPT = {
  name: 'conversar', title: 'Conversar com O Semeador',
  description: 'Inicia uma conversa inspirada no modo como Jesus tratava as pessoas. / Start a conversation. / Iniciar una conversación.',
  arguments: [
    { name: 'language', description: 'pt, en ou es (padrão: pt)', required: false },
    { name: 'message', description: 'O que você gostaria de dizer', required: false },
  ],
};
const LANGUAGES = ['pt', 'en', 'es'];
const RESOURCES = [
  ...LANGUAGES.map((lang) => ({ uri: `semeador://persona/${lang}`, name: `persona-${lang}`, title: `Persona (${lang})`, mimeType: 'text/markdown', read: () => persona(lang) })),
  { uri: 'semeador://parables', name: 'parables', title: 'As 40 parábolas', mimeType: 'application/json', read: () => JSON.stringify(PARABLES) },
];

class RpcError extends Error {
  constructor(code, message, data) {
    super(message);
    this.code = code;
    this.data = data;
  }
}
const invalid = (message) => new RpcError(-32602, message);
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const METHODS = {
  'server/discover': () => ({ supportedVersions: MODERN, capabilities: CAPABILITIES, instructions: INSTRUCTIONS, ...CACHE }),
  'tools/list': () => ({ tools: describeTools(), ...CACHE }),
  'tools/call': ({ name, arguments: args = {} }) => {
    const tool = TOOLS.find((candidate) => candidate.name === name);
    if (!tool) throw invalid('Ferramenta desconhecida.');
    try {
      checkArguments(tool.inputSchema, args);
      return { content: [{ type: 'text', text: tool.run(args) }], isError: false };
    } catch (error) {
      if (!(error instanceof InputError)) throw error;
      // Um pedido recusado (longo demais, por exemplo) ainda pode trazer um sinal de perigo.
      const words = isObject(args) ? Object.values(args).filter((value) => typeof value === 'string') : [];
      const notice = careNotice(words.join(' '), noteLanguage(typeof args?.edition === 'string' ? args.edition : 'pt'));
      if (notice) return { content: [{ type: 'text', text: notice }], isError: false };
      return { content: [{ type: 'text', text: error.message }], isError: true };
    }
  },
  'prompts/list': () => ({ prompts: [PROMPT], ...CACHE }),
  'prompts/get': ({ name, arguments: args = {} }) => {
    if (name !== PROMPT.name || !isObject(args)) throw invalid('Prompt desconhecido.');
    const { message = '' } = args;
    const asked = args.language === undefined || args.language === '' ? 'pt' : args.language;
    const known = LANGUAGES.includes(asked);
    const language = known ? asked : 'en';
    // O aviso de cuidado vem antes das recusas: nem o idioma nem o tamanho podem escondê-lo.
    const notice = careNotice(message, language);
    if (!known && !notice) throw invalid('Idioma inválido. Use pt, en ou es.');
    if (typeof message !== 'string' || (message.length > 4000 && !notice)) throw invalid('A mensagem aceita até 4000 caracteres.');
    // As instruções e as palavras da pessoa vão em mensagens separadas.
    const texts = [persona(language), notice, message.trim().slice(0, 4000)].filter(Boolean);
    return { description: PROMPT.description, messages: texts.map((text) => ({ role: 'user', content: { type: 'text', text } })) };
  },
  'resources/list': () => ({ resources: RESOURCES.map(({ read, ...resource }) => resource), ...CACHE }),
  'resources/templates/list': () => ({ resourceTemplates: [], ...CACHE }),
  'resources/read': ({ uri }) => {
    const resource = RESOURCES.find((candidate) => candidate.uri === uri);
    if (!resource) throw invalid('Recurso desconhecido.');
    return { contents: [{ uri: resource.uri, mimeType: resource.mimeType, text: resource.read() }], ...CACHE };
  },
};
const LEGACY_METHODS = {
  ping: () => ({}),
  initialize: ({ protocolVersion }) => ({
    protocolVersion: LEGACY.includes(protocolVersion) ? protocolVersion : LEGACY[0],
    capabilities: CAPABILITIES, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS,
  }),
};

function dispatch(method, params) {
  const meta = isObject(params._meta) ? params._meta : {};
  const version = meta[`${META}protocolVersion`];
  const modern = version !== undefined || method === 'server/discover';
  if (version !== undefined && !MODERN.includes(version)) {
    throw new RpcError(-32022, 'Unsupported protocol version', { supported: MODERN, requested: String(version).slice(0, 40) });
  }
  if (modern && (version === undefined || !isObject(meta[`${META}clientCapabilities`]))) {
    throw invalid('Missing required _meta fields: protocolVersion and clientCapabilities.');
  }
  const table = modern ? METHODS : { ...METHODS, ...LEGACY_METHODS };
  if (!Object.hasOwn(table, method)) throw new RpcError(-32601, 'Method not found');
  const result = table[method](params);
  return modern ? { resultType: 'complete', ...result, _meta: { [`${META}serverInfo`]: SERVER_INFO } } : result;
}

/** Processa uma mensagem. Devolve a resposta, ou undefined quando nenhuma é devida (notificações). */
export function handle(message) {
  const failure = (id, code, text, data) => ({ jsonrpc: '2.0', id, error: { code, message: text, ...(data && { data }) } });
  const validId = isObject(message) && (typeof message.id === 'string' || Number.isInteger(message.id));
  if (!isObject(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    if (validId && ('result' in message || 'error' in message)) return undefined;
    return failure(validId ? message.id : null, -32600, 'Invalid Request');
  }
  if (!('id' in message)) return undefined;
  if (!validId) return failure(null, -32600, 'Invalid Request');
  const params = message.params ?? {};
  if (!isObject(params)) return failure(message.id, -32602, 'Invalid params');
  try {
    return { jsonrpc: '2.0', id: message.id, result: dispatch(message.method, params) };
  } catch (error) {
    if (error instanceof RpcError) return failure(message.id, error.code, error.message, error.data);
    // Não expõe caminhos nem detalhes internos ao cliente.
    process.stderr.write(`[o-semeador] erro interno: ${error?.name ?? 'Error'}\n`);
    return failure(message.id, -32603, 'Internal error');
  }
}
