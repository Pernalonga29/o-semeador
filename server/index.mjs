#!/usr/bin/env node
// Servidor MCP local (stdio). Só conversa com o programa que o iniciou:
// não abre portas, não acessa a internet, não grava arquivos e não guarda conversas.
import { StringDecoder } from 'node:string_decoder';
import { handle } from './protocol.mjs';

const MAX_LINE = 256 * 1024;
const decoder = new StringDecoder('utf8');
let buffer = '';
let discarding = false;
let waiting = false;

// Se quem lê as respostas está lento, para tudo até ele alcançar: nada se acumula na memória.
function send(message) {
  if (!message || process.stdout.write(`${JSON.stringify(message)}\n`) || waiting) return;
  waiting = true;
  process.stdin.pause();
  process.stdout.once('drain', () => {
    waiting = false;
    readLines();
    if (!waiting) process.stdin.resume();
  });
}

function receive(line) {
  if (!line.trim()) return;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  send(handle(message));
}

function readLines() {
  for (let end = buffer.indexOf('\n'); end >= 0 && !waiting; end = buffer.indexOf('\n')) {
    const line = buffer.slice(0, end);
    buffer = buffer.slice(end + 1);
    if (discarding) discarding = false;
    else if (line.length > MAX_LINE) send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Message too large' } });
    else receive(line);
  }
  if (!waiting && buffer.length > MAX_LINE) {
    if (!discarding) send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Message too large' } });
    discarding = true;
    buffer = '';
  }
}

process.stdin.on('data', (chunk) => {
  buffer += decoder.write(chunk);
  readLines();
});
process.stdout.on('error', () => process.exit(0));
